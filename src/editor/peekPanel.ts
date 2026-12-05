import { EditorView } from '@codemirror/view'
import { createContextLogger } from '../logs/logger'
import { getTsClient, MAIN_FILE, type TsDefinition } from '../workers/tsClient'
import { closePopup, flashRange, showPopup } from './popup'

/**
 * "Find All References" (Shift-F12) and "Peek Definition" — a small panel
 * anchored below the cursor listing matching locations. Clicking a location
 * that lives in the editor's own file jumps to it (select + flash); locations
 * in worker-owned extra libs are shown read-only, since those files aren't
 * editable in the editor.
 */

const logger = createContextLogger('editor-peek')

interface Located {
  fileName: string
  start: number
  end: number
  /** one-line preview of the defining token (syntax-highlight-free) */
  preview: string
  /** true when the location is in the editable main document */
  inFile: boolean
}

function toLineCol(
  view: EditorView,
  offset: number,
): { line: number; col: number } {
  const line = view.state.doc.lineAt(Math.min(offset, view.state.doc.length))
  return { line: line.number, col: offset - line.from + 1 }
}

function previewAt(view: EditorView, start: number, end: number): string {
  const line = view.state.doc.lineAt(Math.min(start, view.state.doc.length))
  const from = line.from
  const to = Math.min(line.to, end)
  return view.state.sliceDoc(from, to).trim()
}

function describe(view: EditorView, item: Located): string {
  const file = item.fileName === MAIN_FILE ? 'main.ts' : item.fileName
  // Offset is only meaningful for locations in the editor's own document;
  // external lib locations live in a separate worker doc, so omit line:col.
  const { line, col } = toLineCol(view, item.start)
  const position = item.inFile ? `:${line}:${col}` : ''
  const preview = item.preview.length ? ` — ${item.preview}` : ''
  return `${file}${position}${preview}`
}

function jumpTo(view: EditorView, item: Located): void {
  if (!item.inFile) return
  view.dispatch({
    selection: { anchor: item.start },
    effects: EditorView.scrollIntoView(item.start, { y: 'center' }),
  })
  flashRange(view, item.start, item.end)
}

function buildPanelDom(
  view: EditorView,
  title: string,
  items: Located[],
): HTMLElement {
  const dom = document.createElement('div')
  dom.className = 'cm-peek-panel'

  const header = document.createElement('div')
  header.className = 'cm-peek-header'
  header.textContent = `${title} (${items.length})`
  dom.appendChild(header)

  if (items.length === 0) {
    const empty = document.createElement('div')
    empty.className = 'cm-peek-empty'
    empty.textContent = 'No references found.'
    dom.appendChild(empty)
    return dom
  }

  for (const item of items) {
    const row = document.createElement('button')
    row.type = 'button'
    row.className = 'cm-peek-row' + (item.inFile ? '' : ' cm-peek-external')
    row.textContent = describe(view, item)
    row.title = item.inFile
      ? 'Jump to location'
      : 'Location in a library file (read-only)'
    row.addEventListener('mousedown', (event) => event.preventDefault())
    row.addEventListener('click', (event) => {
      event.preventDefault()
      if (!item.inFile) {
        closePopup(view)
        return
      }
      jumpTo(view, item)
    })
    dom.appendChild(row)
  }
  return dom
}

/** Shared path: build the located list and open the anchored panel. */
function openPanel(view: EditorView, title: string, items: Located[]): void {
  if (items.length === 0) return
  const pos = view.state.selection.main.head
  const dom = buildPanelDom(view, title, items)
  showPopup(view, pos, dom, false)
}

function mapDefinitions(
  view: EditorView,
  definitions: TsDefinition[] | undefined,
): Located[] {
  if (!definitions) return []
  return definitions.map((definition) => ({
    fileName: definition.fileName,
    start: definition.start,
    end: definition.end,
    inFile: definition.fileName === MAIN_FILE,
    preview:
      definition.fileName === MAIN_FILE
        ? previewAt(view, definition.start, definition.end)
        : '',
  }))
}

/** Find All References at the cursor and open the panel. */
export async function findReferences(view: EditorView): Promise<void> {
  try {
    const client = await getTsClient()
    const pos = view.state.selection.main.head
    const references = await client.getReferencesAtPosition(pos)
    if (!references || references.length === 0) return
    const items: Located[] = references.map((reference) => ({
      fileName: reference.fileName,
      start: reference.start,
      end: reference.end,
      inFile: reference.fileName === MAIN_FILE,
      preview:
        reference.fileName === MAIN_FILE
          ? previewAt(view, reference.start, reference.end)
          : '',
    }))
    openPanel(view, 'References', items)
  } catch (error) {
    logger.error('Find references failed', error)
  }
}

/** Peek Definition at the cursor — condensed list of def locations. */
export async function peekDefinition(view: EditorView): Promise<void> {
  try {
    const client = await getTsClient()
    const pos = view.state.selection.main.head
    const definitions = await client.getDefinitionAtPosition(pos)
    if (!definitions || definitions.length === 0) return
    openPanel(view, 'Definition', mapDefinitions(view, definitions))
  } catch (error) {
    logger.error('Peek definition failed', error)
  }
}
