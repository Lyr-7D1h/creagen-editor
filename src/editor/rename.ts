import { type ChangeSpec } from '@codemirror/state'
import type { EditorView } from '@codemirror/view'
import { createContextLogger } from '../logs/logger'
import { getTsClient, MAIN_FILE } from '../workers/tsClient'
import { closePopup, showPopup } from './popup'

/**
 * Inline rename (F2 / context menu). Shows a small input pre-filled with the
 * current identifier, anchored at the cursor; Enter applies all editor-file
 * occurrences as a single transaction (one undo step), Escape or a click
 * outside cancels. Occurrences in worker-owned extra libs are skipped because
 * those files can't be edited from the editor.
 */

const logger = createContextLogger('editor-rename')

/** JS/TS identifier character run (matches the worker's completion logic) */
const IDENT_RE = /[\w$]/

function cancelRename(view: EditorView): void {
  closePopup(view)
}

function applyRename(view: EditorView, anchor: number, text: string): void {
  closePopup(view)
  void (async () => {
    try {
      const client = await getTsClient()
      // Force the worker's program onto the current document first: the
      // editor syncs on a debounce, so rename locations computed against
      // stale content would map to wrong offsets and leave old characters
      // behind. `setMainFile` is cheap when the content is unchanged.
      await client.setMainFile(view.state.doc.toString())
      const locations = await client.findRenameLocations(anchor)
      if (!locations) return
      const doc = view.state.doc.toString()
      const target = locations.filter(
        (location) =>
          location.fileName === MAIN_FILE && location.end >= location.start,
      )
      // Expand each location to its full identifier word boundaries so a
      // trailing character is never left behind (TS occasionally returns a
      // slightly short span for the anchor occurrence). Rename spans are
      // always identifiers, so this can't over-reach into adjacent tokens.
      const changes: ChangeSpec[] = target.map((location) => {
        let from = location.start
        while (from > 0 && IDENT_RE.test(doc[from - 1] ?? '')) from--
        let to = location.end
        while (to < doc.length && IDENT_RE.test(doc[to] ?? '')) to++
        return { from, to, insert: text }
      })
      // A single dispatch = a single undo step; the worker picks the new doc
      // up via the editor's debounced sync.
      view.dispatch({ changes, userEvent: 'input' })
    } catch (error) {
      logger.error('Rename failed', error)
    }
  })()
}

/** Start an inline rename at the current cursor position, if renameable. */
export async function renameSymbol(view: EditorView): Promise<void> {
  try {
    const client = await getTsClient()
    const anchor = view.state.selection.main.head
    const info = await client.getRenameInfo(anchor)
    if (!info?.canRename) return

    const dom = document.createElement('div')
    dom.className = 'cm-rename'

    const input = document.createElement('input')
    input.type = 'text'
    input.className = 'cm-rename-input'
    input.value = info.displayName ?? ''
    input.spellcheck = false

    const apply = () => applyRename(view, anchor, input.value)
    const cancel = () => cancelRename(view)

    input.addEventListener('keydown', (event) => {
      event.stopPropagation()
      if (event.key === 'Enter') apply()
      else if (event.key === 'Escape') cancel()
    })
    input.addEventListener('mousedown', (event) => event.stopPropagation())

    dom.appendChild(input)
    showPopup(view, anchor, dom, false)

    // Focus after the tooltip has been laid out so the selection sticks.
    requestAnimationFrame(() => {
      input.focus()
      input.select()
    })
  } catch (error) {
    logger.error('Rename start failed', error)
  }
}
