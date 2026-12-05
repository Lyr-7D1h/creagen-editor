import {
  autocompletion,
  type Completion,
  type CompletionContext,
  type CompletionResult,
} from '@codemirror/autocomplete'
import { linter, lintGutter, type LintSource } from '@codemirror/lint'
import {
  StateEffect,
  StateField,
  type ChangeSpec,
  type Extension,
} from '@codemirror/state'
import {
  EditorView,
  hoverTooltip,
  keymap,
  showTooltip,
  type Tooltip,
} from '@codemirror/view'
import type ts from 'typescript'
import { LruCache, recordToCacheKey } from '../LruCache'
import { createContextLogger } from '../logs/logger'
import {
  getTsClient,
  MAIN_FILE,
  type TsCompletionEntry,
  type TsCompletionEntryDetails,
  type TsFormattingEdit,
} from '../workers/tsClient'
import {
  canCopy,
  canCut,
  canPaste,
  runCopy,
  runCut,
  runPaste,
  showContextMenu,
  type ContextMenuGroup,
} from './contextMenu'
import { findReferences, peekDefinition } from './peekPanel'
import { popupExtension } from './popup'
import { renameSymbol } from './rename'

const logger = createContextLogger('ts-language-support')

/* ------------------------------ completion ---------------------------- */

const IDENT_RE = /[\w$]+/

const DETAILS_CACHE_MAX_ENTRIES = 400
const CACHE_KEY_SEPARATOR = '\u001f'

interface AutoImportMeta {
  position: number
  /** Document version the completion was computed against (see docVersionField) */
  version: number
  entryName: string
  source?: string
  data?: ts.CompletionEntryData
}

function buildDetailsCacheKey(meta: AutoImportMeta): string {
  return [
    String(meta.version),
    String(meta.position),
    meta.entryName,
    meta.source ?? '',
    meta.data == null
      ? ''
      : recordToCacheKey(meta.data as unknown as Record<string, unknown>),
  ].join(CACHE_KEY_SEPARATOR)
}

const detailsCache = new LruCache<
  string,
  Promise<TsCompletionEntryDetails | undefined>
>(DETAILS_CACHE_MAX_ENTRIES)

function getDetails(
  meta: AutoImportMeta,
): Promise<TsCompletionEntryDetails | undefined> {
  const cacheKey = buildDetailsCacheKey(meta)
  const cached = detailsCache.get(cacheKey)
  if (cached != null) return cached

  const request = getTsClient()
    .then((client) =>
      client.getCompletionEntryDetails(
        meta.position,
        meta.entryName,
        meta.source,
        meta.data,
      ),
    )
    .catch((error) => {
      // Never cache failures: a transient worker error would otherwise keep
      // the entry poisoned until it is evicted from the LRU.
      detailsCache.delete(cacheKey)
      throw error
    })
  detailsCache.set(cacheKey, request)
  return request
}

/**
 * Bumped on every document change. Included in the auto-import details cache
 * key so a cached entry can never be served once the content it was computed
 * against has moved on.
 */
const docVersionField = StateField.define<number>({
  create: () => 0,
  update: (value, tr) => (tr.docChanged ? value + 1 : value),
})

/** Map a TS script element kind to a CodeMirror completion type */
function tsKindToCMType(kind: string): Completion['type'] {
  switch (kind) {
    case 'method':
    case 'getter':
    case 'setter':
    case 'constructor':
    case 'function':
    case 'local function':
    case 'call':
    case 'construct':
      return 'function'
    case 'property':
    case 'accessor':
    case 'member':
    case 'enum member':
    case 'parameter':
      return 'property'
    case 'var':
    case 'local var':
    case 'const':
    case 'let':
    case 'using':
    case 'await using':
    case 'alias':
      return 'variable'
    case 'class':
    case 'local class':
      return 'class'
    case 'interface':
      return 'interface'
    case 'module':
    case 'external module name':
      return 'namespace'
    case 'type':
    case 'type parameter':
    case 'primitive type':
      return 'type'
    case 'enum':
      return 'enum'
    case 'keyword':
      return 'keyword'
    default:
      return 'text'
  }
}

function tsKindLabel(kind: string): string {
  return kind || 'item'
}

/** A completion entry with its auto-import metadata attached */
interface OptionsEntry {
  entry: TsCompletionEntry
  isImport: boolean
  meta: AutoImportMeta
}

function applyAutoImport(
  view: EditorView,
  entry: TsCompletionEntry,
  meta: AutoImportMeta,
  fallbackFrom: number,
  fallbackTo: number,
) {
  void (async () => {
    try {
      const details = await getDetails(meta)
      const changes: Array<{ from: number; to: number; insert: string }> = []
      for (const action of details?.codeActions ?? []) {
        for (const change of action.changes) {
          if (change.fileName !== MAIN_FILE) continue
          for (const textChange of change.textChanges) {
            changes.push({
              from: textChange.span.start,
              to: textChange.span.start + textChange.span.length,
              insert: textChange.newText,
            })
          }
        }
      }
      const replacementSpan = entry.replacementSpan
      const spanFrom = replacementSpan?.start ?? fallbackFrom
      const spanTo = replacementSpan
        ? replacementSpan.start + replacementSpan.length
        : fallbackTo
      changes.push({
        from: spanFrom,
        to: spanTo,
        insert: entry.insertText ?? entry.name,
      })
      changes.sort((a, b) => a.from - b.from)
      try {
        view.dispatch({ changes, userEvent: 'input.complete' })
      } catch {
        // Overlapping edits (e.g. after the document moved on): fall back to
        // inserting just the completion text.
        view.dispatch({
          changes: [
            {
              from: spanFrom,
              to: spanTo,
              insert: entry.insertText ?? entry.name,
            },
          ],
          userEvent: 'input.complete',
        })
      }
    } catch (error) {
      logger.error('Failed to resolve auto-import', error)
    }
  })()
}

async function tsCompletionSource(
  context: CompletionContext,
): Promise<CompletionResult | null> {
  try {
    const client = await getTsClient()
    const info = await client.getCompletionsAtPosition(context.pos)
    if (!info || info.entries.length === 0) return null

    const word = context.matchBefore(IDENT_RE)
    const wordFrom = word?.from ?? context.pos

    const options: Completion[] = []
    // The first auto-import suggestion is prefetched so the import edit is
    // ready when the user picks it (port of the monaco provider behavior).
    let firstImport: OptionsEntry | null = null

    for (const entry of info.entries) {
      const moduleSpecifier = entry.data?.moduleSpecifier
      const isImport = moduleSpecifier != null
      if (!isImport || entry.data == null) {
        options.push({
          label: entry.name,
          detail: tsKindLabel(entry.kind),
          type: tsKindToCMType(entry.kind),
          boost: 0,
        })
        continue
      }

      const meta: AutoImportMeta = {
        position: context.pos,
        version: context.state.field(docVersionField),
        entryName: entry.name,
        source: entry.source,
        data: entry.data,
      }
      options.push({
        label: entry.name,
        detail: moduleSpecifier,
        type: tsKindToCMType(entry.kind),
        boost: -50, // auto-imports sort after local completions, like monaco
        apply: (view, _completion, from, to) =>
          applyAutoImport(view, entry, meta, from, to),
      })
      if (firstImport == null) {
        firstImport = { entry, isImport, meta }
      }
    }

    if (firstImport != null) {
      void getDetails(firstImport.meta)
    }

    return { from: wordFrom, options, validFor: IDENT_RE }
  } catch (error) {
    logger.error('TypeScript completion failed', error)
    return null
  }
}

/* ------------------------------ diagnostics --------------------------- */

const tsLinter: LintSource = (_view) =>
  getTsClient()
    .then((client) => client.getDiagnostics())
    .then((diagnostics) =>
      diagnostics.map((diagnostic) => ({
        from: diagnostic.start,
        to: diagnostic.start + diagnostic.length,
        severity: diagnostic.severity,
        message: diagnostic.message,
        source: 'typescript',
      })),
    )
    .catch((error) => {
      logger.error('TypeScript diagnostics failed', error)
      return []
    })

/* -------------------------------- hover ------------------------------- */

interface TsHoverInfo {
  displayParts: Array<{ text: string; kind?: string }>
  documentation: Array<{ text: string }>
}

interface TsHoverPart {
  text: string
  kind?: string
}

/** Map a TS symbol display-part kind to a tooltip highlight class (or null). */
function partClass(kind: string | undefined): string | null {
  if (!kind) return null
  if (kind === 'keyword' || kind === 'modifier' || kind === 'meta')
    return 'cm-ts-kw'
  if (kind === 'functionName' || kind === 'methodName') return 'cm-ts-fn'
  if (
    kind === 'typeName' ||
    kind === 'interfaceName' ||
    kind === 'enumName' ||
    kind === 'typeParameterName'
  )
    return 'cm-ts-type'
  if (kind === 'className' || kind === 'aliasName') return 'cm-ts-cls'
  if (
    kind === 'stringLiteral' ||
    kind === 'string' ||
    kind === 'jsxAttributeStringLiteralValue'
  )
    return 'cm-ts-str'
  if (kind === 'parameterName' || kind === 'propertyName') return 'cm-ts-lt'
  if (kind === 'numericLiteral' || kind === 'number') return 'cm-ts-num'
  if (kind === 'punctuation') return 'cm-ts-punct'
  return null
}

/**
 * Split a flat list of TS display parts into signature blocks, where a blank
 * line separates distinct overloads of a function.
 */
function splitOverloads(parts: TsHoverPart[]): TsHoverPart[][] {
  // Break into individual lines first.
  const lines: TsHoverPart[][] = []
  let line: TsHoverPart[] = []
  for (const part of parts) {
    if (part.kind === 'lineBreak') {
      lines.push(line)
      line = []
    } else {
      line.push(part)
    }
  }
  lines.push(line)

  // Group consecutive non-blank lines into a single signature block. TS emits
  // a blank line between each overload, so each block maps to one overload.
  const blocks: TsHoverPart[][] = []
  let current: TsHoverPart[] = []
  for (const l of lines) {
    const blank = l.every((part) => part.text.trim() === '')
    if (blank) {
      if (current.length > 0) {
        blocks.push(current)
        current = []
      }
    } else {
      // Preserve the original line break between non-blank lines of a single
      // signature; only blank lines (overload boundaries) split blocks.
      if (current.length > 0) current.push({ text: '\n' })
      current.push(...l)
    }
  }
  if (current.length > 0) blocks.push(current)

  // No line breaks at all: treat everything as a single signature.
  return blocks.length > 0 ? blocks : [parts]
}

function renderSignature(parts: TsHoverPart[]): HTMLElement {
  const sig = document.createElement('div')
  sig.className = 'cm-ts-tooltip-sig'
  for (const part of parts) {
    if (part.text === '') continue
    const cls = partClass(part.kind)
    if (cls != null) {
      const span = document.createElement('span')
      span.className = cls
      span.textContent = part.text
      sig.appendChild(span)
    } else {
      sig.appendChild(document.createTextNode(part.text))
    }
  }
  return sig
}

function renderTooltipDom(info: TsHoverInfo): HTMLElement {
  const blocks = splitOverloads(info.displayParts)

  const root = document.createElement('div')
  root.className = 'cm-ts-tooltip'

  // Signatures. Multiple overloads go into a scrollable list.
  if (blocks.length === 1) {
    root.appendChild(renderSignature(blocks[0]!))
  } else {
    const list = document.createElement('div')
    list.className = 'cm-ts-tooltip-overloads'
    for (const block of blocks) list.appendChild(renderSignature(block))
    root.appendChild(list)
  }

  const doc = info.documentation
    .map((part) => part.text)
    .join('')
    .trim()
  if (doc) {
    const docEl = document.createElement('div')
    docEl.className = 'cm-ts-tooltip-doc'
    docEl.textContent = doc
    root.appendChild(docEl)
  }

  return root
}

const tsHover = hoverTooltip(
  async (_view, pos) => {
    try {
      const client = await getTsClient()
      const info = await client.getQuickInfoAtPosition(pos)
      if (!info || info.displayParts.length === 0) return null

      const end = pos + (info.length ?? 0)
      return {
        pos,
        end: end > pos ? end : pos,
        above: true,
        create: () => ({ dom: renderTooltipDom(info) }),
      }
    } catch (error) {
      logger.error('TypeScript hover failed', error)
      return null
    }
  },
  { hoverTime: 300 },
)

/* --------------------------- go to definition ------------------------- */

export async function goToDefinition(
  view: EditorView,
  position?: number,
): Promise<void> {
  try {
    const client = await getTsClient()
    const definitions = await client.getDefinitionAtPosition(
      position ?? view.state.selection.main.head,
    )
    if (!definitions || definitions.length === 0) return
    const target =
      definitions.find((definition) => definition.fileName === MAIN_FILE) ??
      definitions[0]
    if (!target || target.fileName !== MAIN_FILE) return
    view.dispatch({
      selection: { anchor: target.start },
      effects: EditorView.scrollIntoView(target.start, { y: 'center' }),
    })
  } catch (error) {
    logger.error('Go to definition failed', error)
  }
}

/* ----------------------------- quick info ----------------------------- */

const showQuickInfo = StateEffect.define<Tooltip>()
const hideQuickInfo = StateEffect.define()

const quickInfoField = StateField.define<Tooltip | null>({
  create: () => null,
  update: (value, tr) => {
    if (tr.docChanged) return null
    for (const effect of tr.effects) {
      if (effect.is(showQuickInfo)) return effect.value
      if (effect.is(hideQuickInfo)) return null
    }
    return value
  },
  provide: (field) => showTooltip.from(field, (tooltip) => tooltip),
})

async function showQuickInfoAtCursor(view: EditorView) {
  try {
    const client = await getTsClient()
    const pos = view.state.selection.main.head
    const info = await client.getQuickInfoAtPosition(pos)
    if (!info || info.displayParts.length === 0) return
    view.dispatch({
      effects: showQuickInfo.of({
        pos,
        above: true,
        create: () => ({ dom: renderTooltipDom(info) }),
      }),
    })
  } catch (error) {
    logger.error('Show quick info failed', error)
  }
}

/* ------------------------------- format ------------------------------- */

export async function formatDocument(view: EditorView): Promise<void> {
  try {
    const client = await getTsClient()
    const edits = await client.getFormattingEditsForDocument()
    if (!edits || edits.length === 0) return
    const changes: ChangeSpec[] = edits.map((edit: TsFormattingEdit) => ({
      from: edit.span.start,
      to: edit.span.start + edit.span.length,
      insert: edit.newText,
    }))
    view.dispatch({ changes })
  } catch (error) {
    logger.error('Format failed', error)
  }
}

/* ------------------------------- keymap ------------------------------- */

function buildContextMenuGroups(): ContextMenuGroup[] {
  return [
    [
      {
        label: 'Copy',
        keyHint: 'Ctrl-C',
        run: (view) => {
          if (canCopy(view)) void runCopy(view)
        },
      },
      {
        label: 'Cut',
        keyHint: 'Ctrl-X',
        run: (view) => {
          if (canCut(view)) void runCut(view)
        },
      },
      {
        label: 'Paste',
        keyHint: 'Ctrl-V',
        run: (view) => {
          if (canPaste()) void runPaste(view)
        },
      },
    ],
    [
      {
        label: 'Go to Definition',
        keyHint: 'F12',
        run: (view) => void goToDefinition(view),
      },
      { label: 'Peek Definition', run: (view) => void peekDefinition(view) },
      {
        label: 'Find All References',
        keyHint: 'Shift-F12',
        run: (view) => void findReferences(view),
      },
      {
        label: 'Rename Symbol',
        keyHint: 'F2',
        run: (view) => void renameSymbol(view),
      },
    ],
    [
      {
        label: 'Format Document',
        keyHint: 'Ctrl-Shift-Alt-F',
        run: (view) => void formatDocument(view),
      },
    ],
  ]
}

function openContextMenuAt(view: EditorView, pos: number): void {
  showContextMenu(view, buildContextMenuGroups(), pos)
}

const tsKeymap: Array<{
  key: string
  run: (view: EditorView) => boolean
}> = [
  { key: 'F12', run: (view) => (void goToDefinition(view), true) },
  {
    key: 'Shift-F12',
    run: (view) => (void findReferences(view), true),
  },
  { key: 'F2', run: (view) => (void renameSymbol(view), true) },
  {
    key: 'Shift-F10',
    run: (view) => (
      openContextMenuAt(view, view.state.selection.main.head),
      true
    ),
  },
  { key: 'Alt-F1', run: (view) => (void showQuickInfoAtCursor(view), true) },
  { key: 'Ctrl-Shift-Alt-F', run: (view) => (void formatDocument(view), true) },
]

/* ------------------------------ extensions ---------------------------- */

export function tsLanguageSupport(): Extension {
  return [
    popupExtension(),
    docVersionField,
    autocompletion({ override: [tsCompletionSource] }),
    linter(tsLinter, { delay: 400 }),
    lintGutter(),
    tsHover,
    quickInfoField,
    keymap.of(tsKeymap),
    EditorView.domEventHandlers({
      contextmenu: (event, view) => {
        event.preventDefault()
        const pos = view.posAtCoords({ x: event.clientX, y: event.clientY })
        if (pos == null) return true
        openContextMenuAt(view, pos)
        return true
      },
      click: (event, view) => {
        if (!(event.ctrlKey || event.metaKey)) return false
        if (event.altKey || event.shiftKey) return false
        if (event.detail === 0) return false
        const pos = view.posAtCoords({ x: event.clientX, y: event.clientY })
        if (pos == null) return false
        const char = view.state.sliceDoc(pos, pos + 1)
        if (char === '' || !IDENT_RE.test(char)) return false
        void goToDefinition(view, pos)
        return true
      },
    }),
  ]
}
