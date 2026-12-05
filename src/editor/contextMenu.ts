import type { EditorView } from '@codemirror/view'
import { closePopup, showPopup } from './popup'

/**
 * Right-click / Shift-F10 context menu (Monaco parity). The menu is a plain
 * absolutely-positioned element anchored via the shared popup infrastructure;
 * the actual action list is supplied by the editor implementation so this
 * module has no dependency on the TypeScript feature modules.
 */

export interface ContextMenuAction {
  label: string
  /** Optional short key hint rendered right-aligned (e.g. "F12") */
  keyHint?: string
  run: (view: EditorView) => void
}

export type ContextMenuGroup = ContextMenuAction[]

function menuItem(action: ContextMenuAction, view: EditorView): HTMLElement {
  const item = document.createElement('button')
  item.type = 'button'
  item.className = 'cm-context-item'
  item.textContent = action.label
  if (action.keyHint) {
    const hint = document.createElement('span')
    hint.className = 'cm-context-hint'
    hint.textContent = action.keyHint
    item.appendChild(hint)
  }
  item.addEventListener('mousedown', (event) => event.preventDefault())
  item.addEventListener('click', (event) => {
    event.preventDefault()
    closePopup(view)
    action.run(view)
  })
  return item
}

/** Render a context menu into a detached element, without opening it. */
export function renderContextMenu(
  groups: ContextMenuGroup[],
  view: EditorView,
): HTMLElement {
  const dom = document.createElement('div')
  dom.className = 'cm-context-menu'
  const separated = groups.filter((group) => group.length > 0)
  separated.forEach((group, index) => {
    if (index > 0) {
      const separator = document.createElement('div')
      separator.className = 'cm-context-separator'
      dom.appendChild(separator)
    }
    for (const action of group) dom.appendChild(menuItem(action, view))
  })
  return dom
}

/**
 * Open the context menu at a document position (or the current cursor if
 * `pos` is omitted). Rendering above the cursor mirrors Monaco's menu which
 * favors action items under the pointer.
 */
export function showContextMenu(
  view: EditorView,
  groups: ContextMenuGroup[],
  pos?: number,
): void {
  const anchor = pos ?? view.state.selection.main.head
  const dom = renderContextMenu(groups, view)
  showPopup(view, anchor, dom, true)
}

/* ------------------------------ clipboard ----------------------------- */

function selectionText(view: EditorView): string {
  const { from, to } = view.state.selection.main
  return from === to ? '' : view.state.sliceDoc(from, to)
}

function hasClipboard(): boolean {
  return typeof navigator !== 'undefined' && navigator.clipboard != null
}

/** env-aware guards so the items can be enabled/disabled in the editor */

export function canCopy(view: EditorView): boolean {
  return selectionText(view).length > 0
}

export function canCut(view: EditorView): boolean {
  return hasClipboard() && canCopy(view)
}

export function canPaste(): boolean {
  return hasClipboard()
}

export function runCopy(view: EditorView): void {
  void navigator.clipboard?.writeText(selectionText(view))
}

export async function runCut(view: EditorView): Promise<void> {
  const { from, to } = view.state.selection.main
  if (from === to) return
  if (!navigator.clipboard) return
  try {
    await navigator.clipboard.writeText(view.state.sliceDoc(from, to))
  } catch {
    // Only delete the selection once the text is actually on the clipboard,
    // so a denied/unavailable clipboard doesn't silently lose user text.
    return
  }
  view.dispatch({ changes: { from, to, insert: '' }, userEvent: 'delete.cut' })
}

export async function runPaste(view: EditorView): Promise<void> {
  const text = await navigator.clipboard?.readText()
  if (text == null) return
  view.dispatch({
    changes: {
      from: view.state.selection.main.from,
      to: view.state.selection.main.to,
      insert: text,
    },
    userEvent: 'input.paste',
  })
}
