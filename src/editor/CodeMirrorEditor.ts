import {
  closeBrackets,
  closeBracketsKeymap,
  completionKeymap,
} from '@codemirror/autocomplete'
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from '@codemirror/commands'
import { javascript } from '@codemirror/lang-javascript'
import {
  bracketMatching,
  defaultHighlightStyle,
  foldGutter,
  foldKeymap,
  HighlightStyle,
  indentOnInput,
  indentUnit,
  syntaxHighlighting,
} from '@codemirror/language'
import { highlightSelectionMatches, searchKeymap } from '@codemirror/search'
import type { Extension } from '@codemirror/state'
import { Compartment, EditorState, Prec } from '@codemirror/state'
import type { KeyBinding, ViewUpdate } from '@codemirror/view'
import {
  crosshairCursor,
  drawSelection,
  dropCursor,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  highlightSpecialChars,
  keymap,
  lineNumbers,
  rectangularSelection,
  ViewPlugin,
} from '@codemirror/view'
import { tags as t } from '@lezer/highlight'
import { getCM, vim } from '@replit/codemirror-vim'
import { monacoKeyToBrowserKey } from '../creagen-editor/keybindings'
import { editorEvents } from '../events/events'
import { createContextLogger } from '../logs/logger'
import type { Settings } from '../settings/Settings'
import { localStorage } from '../storage/LocalStorage'
import { getTsClient } from '../workers/tsClient'
import type { EditorBackend } from './createEditor'
import type { EditorTheme } from './Editor'
import { getTheme } from './Editor'
import { relativeLineNumbers } from './relativeLineNumbers'
import { formatDocument, tsLanguageSupport } from './tsLanguageSupport'

const logger = createContextLogger('editor-codemirror')

const DOC_SYNC_DEBOUNCE_MS = 250

/* ---------------------------------- themes --------------------------------- */

const baseTheme = EditorView.theme({
  '&': {
    height: '100%',
    fontSize: '14px',
    fontFamily: 'monospace',
  },
})

const lightTheme = EditorView.theme(
  {
    '&': { backgroundColor: '#ffffff', color: '#1e1e1e' },
    '&.cm-focused': { outline: 'none' },
    '.cm-content': { caretColor: '#1e1e1e' },
    '.cm-cursor, .cm-dropCursor': { borderLeftColor: '#1e1e1e' },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection':
      {
        backgroundColor: '#add6ff',
      },
    '.cm-activeLine': { backgroundColor: 'rgba(0,0,0,0.05)' },
    '.cm-activeLineGutter': {
      backgroundColor: 'rgba(0,0,0,0.05)',
      color: '#1e1e1e',
    },
    '.cm-gutters': {
      backgroundColor: '#f3f3f3',
      color: '#6e6e6e',
      border: 'none',
    },
    ...tsTooltipTheme(false),
  },
  { dark: false },
)

const darkTheme = EditorView.theme(
  {
    '&': { backgroundColor: '#1e1e1e', color: '#d4d4d4' },
    '&.cm-focused': { outline: 'none' },
    '.cm-content': { caretColor: '#ffffff' },
    '.cm-cursor, .cm-dropCursor': { borderLeftColor: '#ffffff' },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection':
      {
        backgroundColor: '#264f78',
      },
    '.cm-activeLine': { backgroundColor: 'rgba(255,255,255,0.05)' },
    '.cm-activeLineGutter': {
      backgroundColor: 'rgba(255,255,255,0.05)',
      color: '#c6c6c6',
    },
    '.cm-gutters': {
      backgroundColor: '#252526',
      color: '#858585',
      border: 'none',
    },
    ...tsTooltipTheme(true),
  },
  { dark: true },
)

/** Replicates the monaco 'creagen-fullscreen' theme (transparent bg, white text) */
const fullscreenTheme = EditorView.theme(
  {
    '&': { backgroundColor: 'transparent', color: '#ffffff' },
    '&.cm-focused': { outline: 'none' },
    '.cm-content': { caretColor: '#ffffff' },
    '.cm-cursor, .cm-dropCursor': { borderLeftColor: '#ffffff' },
    // Per-line translucent background that only surrounds the text
    '.cm-line': {
      backgroundColor: 'rgba(30, 30, 30, 0.9)',
      width: 'fit-content',
      // Override the base theme's line padding so empty lines have zero width
      padding: '0',
    },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection':
      {
        backgroundColor: 'rgba(255,255,255,0.2)',
      },
    '.cm-activeLine': { backgroundColor: 'rgba(0,0,0,0.53)' },
    '.cm-activeLineGutter': {
      backgroundColor: 'rgba(0,0,0,0.53)',
      color: '#ffffff',
    },
    '.cm-gutters': { backgroundColor: 'transparent', color: '#ffffffcc' },
    ...tsTooltipTheme(true),
  },
  { dark: true },
)

const darkHighlightStyle = HighlightStyle.define([
  { tag: [t.keyword, t.modifier], color: '#569cd6' },
  { tag: [t.string, t.special(t.string)], color: '#ce9178' },
  { tag: [t.number, t.bool, t.null], color: '#b5cea8' },
  { tag: [t.comment], color: '#6a9955', fontStyle: 'italic' },
  {
    tag: [t.function(t.variableName), t.function(t.propertyName)],
    color: '#dcdcaa',
  },
  { tag: [t.typeName, t.className, t.namespace], color: '#4ec9b0' },
  { tag: [t.propertyName], color: '#9cdcfe' },
  { tag: [t.variableName, t.definition(t.variableName)], color: '#9cdcfe' },
  { tag: [t.operator, t.punctuation], color: '#d4d4d4' },
])

/**
 * Styling shared by the code editor themes for the TypeScript hover tooltip
 * (`cm-ts-tooltip`), including syntax highlight colours for signature parts.
 * `dark` switches between a light and dark colour scheme.
 */
function tsTooltipTheme(dark: boolean) {
  const frame = dark ? '#3c3c3c' : '#d8d8dc'
  const surface = dark ? '#252526' : '#ffffff'
  const text = dark ? '#d4d4d4' : '#24292f'
  const sub = dark ? '#9a9a9a' : '#6e6e6e'
  const mono =
    "'SF Mono', 'JetBrains Mono', Consolas, 'Liberation Mono', Menlo, monospace"
  return {
    '.cm-tooltip': {
      backgroundColor: surface,
      color: text,
      border: `1px solid ${frame}`,
      borderRadius: '6px',
      boxShadow: '0 6px 24px rgba(0, 0, 0, 0.28)',
    },
    '.cm-ts-tooltip': {
      padding: '8px 10px',
      fontSize: '12px',
      lineHeight: '1.55',
      maxWidth: '520px',
      fontFamily: mono,
    },
    '.cm-ts-tooltip-sig': {
      whiteSpace: 'pre-wrap',
      overflowWrap: 'break-word',
    },
    // Compact completion argument preview: single clipped line.
    '.cm-ts-tooltip-info': {
      maxWidth: '320px',
    },
    '.cm-ts-tooltip-info .cm-ts-tooltip-sig': {
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    },
    '.cm-ts-tooltip-overloads': {
      maxHeight: '220px',
      overflowY: 'auto',
    },
    '.cm-ts-tooltip-overloads .cm-ts-tooltip-sig + .cm-ts-tooltip-sig': {
      marginTop: '6px',
      // A subtle, non-boxed divider keeps overloads visually distinct.
      paddingTop: '6px',
      borderTop: `1px solid ${frame}`,
    },
    '.cm-ts-tooltip-doc': {
      marginTop: '8px',
      paddingTop: '8px',
      borderTop: `1px solid ${frame}`,
      color: sub,
      whiteSpace: 'pre-wrap',
      overflowWrap: 'break-word',
    },
    '.cm-ts-tooltip .cm-ts-kw': { color: dark ? '#569cd6' : '#0000ff' },
    '.cm-ts-tooltip .cm-ts-fn': { color: dark ? '#dcdcaa' : '#795e26' },
    '.cm-ts-tooltip .cm-ts-type': { color: dark ? '#4ec9b0' : '#af00db' },
    '.cm-ts-tooltip .cm-ts-cls': { color: dark ? '#4ec9b0' : '#267f99' },
    '.cm-ts-tooltip .cm-ts-str': { color: dark ? '#ce9178' : '#a31515' },
    '.cm-ts-tooltip .cm-ts-lt': { color: dark ? '#9cdcfe' : '#0451a5' },
    '.cm-ts-tooltip .cm-ts-num': { color: dark ? '#b5cea8' : '#098658' },
    '.cm-ts-tooltip .cm-ts-punct': { color: dark ? '#d4d4d4' : '#383a42' },
    // The kind is conveyed by the coloured detail text; hide the empty icon slot.
    '.cm-completionIcon-method, .cm-completionIcon-property': {
      display: 'none',
    },
    '.cm-tooltip-autocomplete li.cm-ts-kind-method .cm-completionLabel': {
      color: dark ? '#3794ff' : '#005fb8',
    },
    '.cm-tooltip-autocomplete li.cm-ts-kind-property .cm-completionLabel': {
      color: dark ? '#f97583' : '#a1260d',
    },
    // Muted VS Code-like tint so kind-coloured labels stay readable.
    '.cm-tooltip-autocomplete > ul > li[aria-selected]': {
      backgroundColor: dark ? '#04395e' : '#d4e5f9',
      color: text,
    },
  }
}

/* ------------------------- monaco keycode -> cm keymap ----------------------- */

const CM_KEY_ALIASES: Record<string, string> = {
  ' ': 'Space',
  PauseBreak: 'Pause',
  CapsLock: 'CapsLock',
  ContextMenu: 'ContextMenu',
  Insert: 'Insert',
  Delete: 'Delete',
  Home: 'Home',
  End: 'End',
  PageUp: 'PageUp',
  PageDown: 'PageDown',
  ArrowLeft: 'ArrowLeft',
  ArrowUp: 'ArrowUp',
  ArrowRight: 'ArrowRight',
  ArrowDown: 'ArrowDown',
  Escape: 'Escape',
  Enter: 'Enter',
  Tab: 'Tab',
  Backspace: 'Backspace',
}

/** Browser key values that have no (useful) CodeMirror keymap name */
const CM_KEY_UNSUPPORTED = new Set([
  'Unknown',
  'Shift',
  'Ctrl',
  'Alt',
  'Meta',
  'NumLock',
  'ScrollLock',
  'Clear',
  'OEM_8',
  'IntlBackslash',
  'AudioVolumeMute',
  'AudioVolumeUp',
  'AudioVolumeDown',
  'BrowserSearch',
  'BrowserHome',
  'BrowserBack',
  'BrowserForward',
  'MediaTrackNext',
  'MediaTrackPrevious',
  'MediaStop',
  'MediaPlayPause',
  'LaunchMediaPlayer',
  'LaunchMail',
  'LaunchApp2',
])

function browserKeyToCMKeyName(key: string): string | null {
  if (CM_KEY_UNSUPPORTED.has(key)) return null
  if (key in CM_KEY_ALIASES) return CM_KEY_ALIASES[key] ?? null
  if (/^F\d{1,2}$/.test(key)) return key
  if (key.length === 1) return key
  return null
}

/**
 * Translate a Monaco keybinding code (as produced by
 * `getMonacoKeybinding`) to a CodeMirror 6 keymap key string, e.g.
 * "ctrl+alt+f" -> "Ctrl-Alt-f" and chords like "ctrl+k 1" -> "Ctrl-k 1".
 * Returns null for keys CodeMirror cannot represent (the browser-level
 * fallback in keybindings.ts still handles global commands in that case).
 */
export function monacoKeybindingToCMKeymap(keybinding: number): string | null {
  // Chords: monaco packs the first part in the high 16 bits
  if ((keybinding & 0xffff0000) !== 0) {
    const firstPart = (keybinding >> 16) & 0xffff
    const secondPart = keybinding & 0xffff
    const first = monacoKeyToBrowserKey(firstPart)
    const second = monacoKeyToBrowserKey(secondPart)
    if (!first || !second) return null
    const a = browserKeyInfoToCMKey(first)
    const b = browserKeyInfoToCMKey(second)
    if (!a || !b) return null
    return `${a} ${b}`
  }

  const info = monacoKeyToBrowserKey(keybinding)
  if (!info) return null
  return browserKeyInfoToCMKey(info)
}

function browserKeyInfoToCMKey(info: {
  ctrlKey: boolean
  altKey: boolean
  shiftKey: boolean
  metaKey: boolean
  key: string
}): string | null {
  const modifiers: string[] = []
  if (info.ctrlKey) modifiers.push('Ctrl')
  if (info.altKey) modifiers.push('Alt')
  if (info.shiftKey) modifiers.push('Shift')
  if (info.metaKey) modifiers.push('Mod')
  const key = browserKeyToCMKeyName(info.key)
  if (key === null) return null
  return [...modifiers, key].join('-')
}

/* ------------------------------ the backend ------------------------------ */

interface EditorOptions {
  vim: boolean
  folding: boolean
  relativeLines: boolean
}

/**
 * CodeMirror 6 implementation of the editor backend. Same surface as the
 * Monaco `Editor`, selectable via the `editor.backend` setting.
 *
 * TypeScript language features run in a dedicated worker (TsCMWorker) and
 * are wired up via `tsLanguageSupport` extensions: completion, diagnostics,
 * hover, go to definition, quick info and formatting.
 */
export class CodeMirrorEditor implements EditorBackend {
  private view!: EditorView
  private readonly _html: HTMLElement

  private readonly vimCompartment = new Compartment()
  private readonly lineNumberCompartment = new Compartment()
  private readonly foldCompartment = new Compartment()
  private readonly themeCompartment = new Compartment()
  private readonly keymapCompartment = new Compartment()

  private options: EditorOptions
  private theme: EditorTheme
  private fullscreen = false

  /** Custom app keybindings registered via addKeybind, as CM keymap bindings */
  private keymaps: KeyBinding[] = []

  /** The document content at the last markClean() */
  private cleanValue = ''

  /** Dirty state at the last emitted editor:code-dirty (flip-only emission) */
  private lastDirtyState = false

  private vimStatusEl: HTMLElement | null = null

  /** URIs of typings added via addTypings (extra libs live in the TS worker) */
  private readonly typingUris = new Set<string>()

  private pendingScrollTop: number | null = null
  private pendingScrollLeft: number | null = null

  static create(settings: Settings) {
    const html = document.createElement('div')
    html.style.width = '100%'
    html.style.height = '100%'

    const editor = new CodeMirrorEditor(html, settings)
    const view = new EditorView({
      parent: html,
      state: EditorState.create({
        doc: '',
        extensions: editor.buildExtensions(),
      }),
    })
    editor.attach(view, settings)
    return editor
  }

  private constructor(html: HTMLElement, settings: Settings) {
    this._html = html
    this.theme = getTheme(settings.get('editor.theme'))
    this.options = {
      vim: settings.get('editor.vim'),
      folding: settings.get('editor.folding'),
      relativeLines: settings.get('editor.relative_lines'),
    }
    this.fullscreen = settings.get('editor.fullscreen')
  }

  private attach(view: EditorView, settings: Settings) {
    this.view = view
    this.cleanValue = view.state.doc.toString()

    settings.onAny(({ key }) => {
      if (key.startsWith('editor')) this.updateFromSettings(settings)
    })
    this.updateFromSettings(settings)

    // Save scroll position when the page is about to unload (parity with monaco)
    const scrollPosition = localStorage.get('editor-scroll-position')
    if (scrollPosition != null) this.setScrollPosition(scrollPosition)
    requestAnimationFrame(() => this.applyPendingScroll())
    window.addEventListener('beforeunload', (event) => {
      localStorage.set('editor-scroll-position', this.view.scrollDOM.scrollTop)

      if (!this.isDirty()) return
      event.preventDefault()
      // Required for some browsers to show the native unsaved changes prompt.
      event.returnValue = ''
    })
  }

  /**
   * All extensions for the current editor state. Also used to rebuild the
   * state on setValue so undo history and selection reset like monaco.
   */
  private buildExtensions(): Extension[] {
    const { vim: vimEnabled, folding, relativeLines } = this.options
    return [
      javascript({ typescript: true }),
      tsLanguageSupport(),

      // Core defaults (subset of basicSetup, without line numbers which are
      // controlled by the lineNumberCompartment / vim which is toggled below)
      highlightSpecialChars(),
      history(),
      drawSelection(),
      dropCursor(),
      EditorState.allowMultipleSelections.of(true),
      indentOnInput(),
      bracketMatching(),
      closeBrackets(),
      rectangularSelection(),
      crosshairCursor(),
      highlightActiveLine(),
      highlightSelectionMatches(),
      EditorState.tabSize.of(2),
      indentUnit.of('  '),
      keymap.of([
        ...defaultKeymap,
        ...closeBracketsKeymap,
        ...searchKeymap,
        ...historyKeymap,
        ...foldKeymap,
        ...completionKeymap,
      ]),

      // Vim mode first so it can override the default keymaps; without vim,
      // keep Tab as indentation like monaco.
      this.vimCompartment.of(
        vimEnabled ? vim({ status: false }) : keymap.of([indentWithTab]),
      ),

      // App keybindings take precedence over the built-in keymaps above
      this.keymapCompartment.of(Prec.high(keymap.of(this.keymaps))),

      // Settings-controlled extensions
      this.lineNumberCompartment.of(
        relativeLines
          ? [relativeLineNumbers(), highlightActiveLineGutter()]
          : [lineNumbers(), highlightActiveLineGutter()],
      ),
      this.foldCompartment.of(folding ? foldGutter() : []),
      this.themeCompartment.of(this.currentTheme()),

      this.vimStatusPlugin(),
      EditorView.updateListener.of((update) => this.handleUpdate(update)),
      baseTheme,
    ]
  }

  private currentTheme(): Extension {
    const theme = this.fullscreen
      ? fullscreenTheme
      : this.theme === 'creagen-dark'
        ? darkTheme
        : lightTheme
    const highlight =
      this.fullscreen || this.theme === 'creagen-dark'
        ? syntaxHighlighting(darkHighlightStyle, { fallback: true })
        : syntaxHighlighting(defaultHighlightStyle, { fallback: true })
    return [theme, highlight]
  }

  private applyTheme() {
    this.view.dispatch({
      effects: this.themeCompartment.reconfigure(this.currentTheme()),
    })
  }

  private vimSync: (() => void) | null = null

  private vimStatusPlugin(): Extension {
    const sync = () => {
      const element = this.vimStatusEl
      if (!element) return
      const vimState = getCM(this.view)?.state.vim
      if (!vimState) {
        element.textContent = ''
        return
      }
      element.textContent =
        vimState.status ||
        (vimState.mode ? `-- ${vimState.mode.toUpperCase()} --` : '')
    }
    this.vimSync = sync
    return ViewPlugin.fromClass(
      class {
        update() {
          sync()
        }
      },
    )
  }

  private handleUpdate(update: ViewUpdate) {
    if (!update.docChanged) return
    this.scheduleDocSync()
    const wasDirty = this.lastDirtyState
    const isDirty = this.dirty
    this.lastDirtyState = isDirty
    if (isDirty === wasDirty) return
    editorEvents.emit('editor:code-dirty', undefined)
  }

  private docSyncTimer: ReturnType<typeof setTimeout> | null = null

  private scheduleDocSync() {
    if (this.docSyncTimer !== null) clearTimeout(this.docSyncTimer)
    this.docSyncTimer = setTimeout(() => {
      this.docSyncTimer = null
      void this.syncMainFile()
    }, DOC_SYNC_DEBOUNCE_MS)
  }

  private syncMainFile() {
    return getTsClient()
      .then((client) => client.setMainFile(this.getValue()))
      .catch((error) => logger.error('Failed to sync document', error))
  }

  html() {
    return this._html
  }

  layout() {
    this.view.requestMeasure()
    this.applyPendingScroll()
  }

  async format(): Promise<void> {
    await formatDocument(this.view)
  }

  addKeybind(keybinding: number, handler: (...args: unknown[]) => void) {
    const key = monacoKeybindingToCMKeymap(keybinding)
    if (key === null) {
      logger.warn(`Unsupported keybinding code: ${keybinding}`)
      return
    }
    this.keymaps.push({
      key,
      // Match Monaco: prevent the browser default and stop the event from
      // reaching the document-level keydown handler in keybindings.ts,
      // which would otherwise execute the command a second time.
      preventDefault: true,
      stopPropagation: true,
      run: () => {
        handler()
        return true
      },
    })
    this.view.dispatch({
      effects: this.keymapCompartment.reconfigure(
        Prec.high(keymap.of(this.keymaps)),
      ),
    })
  }

  /** Remove all app keybindings registered via addKeybind */
  clearKeybinds() {
    if (this.keymaps.length === 0) return
    this.keymaps = []
    this.view.dispatch({
      effects: this.keymapCompartment.reconfigure(Prec.high(keymap.of([]))),
    })
  }

  setVimStatusElement(element: HTMLElement) {
    this.vimStatusEl = element
    // Render the current mode immediately; the ViewPlugin only runs on updates
    this.vimSync?.()
  }

  updateFromSettings(settings: Settings) {
    this.setRelativeLines(settings.get('editor.relative_lines'))
    this.setFullscreenMode(settings.get('editor.fullscreen'))
    this.setVimMode(settings.get('editor.vim'))
    this.setFolding(settings.get('editor.folding'))
    this.setTheme(getTheme(settings.get('editor.theme')))
  }

  private setRelativeLines(value: boolean) {
    if (this.options.relativeLines === value) return
    this.options.relativeLines = value
    this.view.dispatch({
      effects: this.lineNumberCompartment.reconfigure(
        value
          ? [relativeLineNumbers(), highlightActiveLineGutter()]
          : [lineNumbers(), highlightActiveLineGutter()],
      ),
    })
  }

  private setFolding(value: boolean) {
    if (this.options.folding === value) return
    this.options.folding = value
    this.view.dispatch({
      effects: this.foldCompartment.reconfigure(value ? foldGutter() : []),
    })
  }

  private setVimMode(value: boolean) {
    if (this.options.vim === value) return
    this.options.vim = value
    this.view.dispatch({
      effects: this.vimCompartment.reconfigure(
        value ? vim({ status: false }) : keymap.of([indentWithTab]),
      ),
    })
    this.vimSync?.()
  }

  setTheme(theme: EditorTheme) {
    if (this.fullscreen) return
    if (this.theme === theme) return
    this.theme = theme
    this.applyTheme()
  }

  setFullscreenMode(value: boolean) {
    if (this.fullscreen === value) return
    this.fullscreen = value
    this.view.dom.classList.toggle('creagen-fullscreen', value)
    this.applyTheme()
  }

  clearTypings() {
    this.typingUris.clear()
    getTsClient()
      .then((client) => client.clearExtraLibs())
      .catch((error) => logger.error('Failed to clear typings', error))
  }

  typingsExist(uri: string) {
    return this.typingUris.has(uri)
  }

  addTypings(typings: string, uri: string) {
    if (this.typingsExist(uri)) return
    this.typingUris.add(uri)
    getTsClient()
      .then((client) => client.addExtraLib(typings, uri))
      .catch((error) => logger.error('Failed to add typings', error))
  }

  removeTypings(uri: string) {
    if (!this.typingUris.delete(uri)) return
    getTsClient()
      .then((client) => client.removeExtraLib(uri))
      .catch((error) => logger.error('Failed to remove typings', error))
  }

  getValue() {
    return this.view.state.doc.toString()
  }

  get dirty() {
    return this.view.state.doc.toString() !== this.cleanValue
  }

  isDirty() {
    return this.dirty
  }

  markClean() {
    this.cleanValue = this.view.state.doc.toString()
    this.lastDirtyState = false
    editorEvents.emit('editor:code-dirty', undefined)
  }

  setValue(value: string) {
    // Rebuild the state so undo history and selection reset like monaco's
    // setValue. Compartments are re-initialized from the current options.
    const nextState = EditorState.create({
      doc: value,
      extensions: this.buildExtensions(),
    })
    this.view.setState(nextState)
    this.markClean()
    void this.syncMainFile()
    // The content just changed; re-attempt restoring the scroll position
    // (a pending position that couldn't stick on the empty doc).
    this.applyPendingScroll()
  }

  setScrollPosition(scrollTop: number, scrollLeft?: number) {
    this.pendingScrollTop = scrollTop
    if (scrollLeft !== undefined) this.pendingScrollLeft = scrollLeft
    this.applyPendingScroll()
  }

  private applyPendingScroll() {
    const scrollDOM = this.view?.scrollDOM
    if (!scrollDOM) return
    // Only clear a pending value once it actually stuck: on a document that
    // is too short the browser clamps the assignment, so keep it pending
    // until the content is long enough (e.g. after setValue). This also
    // prevents layout() from re-applying a stale position forever.
    if (this.pendingScrollTop !== null) {
      scrollDOM.scrollTop = this.pendingScrollTop
      if (scrollDOM.scrollTop === this.pendingScrollTop) {
        this.pendingScrollTop = null
      }
    }
    if (this.pendingScrollLeft !== null) {
      scrollDOM.scrollLeft = this.pendingScrollLeft
      if (scrollDOM.scrollLeft === this.pendingScrollLeft) {
        this.pendingScrollLeft = null
      }
    }
  }
}
