import { type Extension, StateEffect, StateField } from '@codemirror/state'
import {
  Decoration,
  type DecorationSet,
  EditorView,
  keymap,
  showTooltip,
  type Tooltip,
} from '@codemirror/view'

/**
 * Shared anchored-popup plumbing for the step 3 UX features: the context
 * menu, the references/peek panel and the inline rename input. All three
 * render an absolutely-positioned element anchored to a document position via
 * `showTooltip` (which gives viewport clamping/edge-flipping for free) and
 * dismiss on Escape, a click outside the popup, scrolling, or a document
 * change.
 *
 * Also carries a small "flash a range" decoration used to briefly highlight
 * the target after a jump.
 */

export interface PopupContent {
  pos: number
  above?: boolean
  dom: HTMLElement
}

const openPopupEffect = StateEffect.define<PopupContent | null>()
/** Range whose enclosing token should be flashed (from/to are token bounds) */
const flashEffect = StateEffect.define<{ from: number; to: number } | null>()

const popupField = StateField.define<PopupContent | null>({
  create: () => null,
  update: (value, tr) => {
    for (const effect of tr.effects) {
      if (effect.is(openPopupEffect)) return effect.value
    }
    // A content change invalidates whatever was anchored against it.
    if (tr.docChanged) return null
    return value
  },
  provide: (field) =>
    showTooltip.from(field, (content): Tooltip | null =>
      content
        ? {
            pos: content.pos,
            above: content.above === true,
            create: () => ({ dom: content.dom }),
          }
        : null,
    ),
})

const FLASH_MS = 1500

const flashField = StateField.define<{ from: number; to: number } | null>({
  create: () => null,
  update: (value, tr) => {
    for (const effect of tr.effects) {
      if (effect.is(flashEffect)) return effect.value
    }
    if (tr.docChanged) return null
    return value
  },
  provide: (field) => EditorView.decorations.from(field, renderFlash),
})

function renderFlash(
  range: { from: number; to: number } | null,
): DecorationSet {
  if (!range) return Decoration.none
  const mark = Decoration.mark({ class: 'cm-flash' })
  return Decoration.set([mark.range(range.from, range.to)])
}

let flashTimer: ReturnType<typeof setTimeout> | null = null

function scheduleFlashClear(view: EditorView) {
  if (flashTimer != null) clearTimeout(flashTimer)
  flashTimer = setTimeout(() => {
    flashTimer = null
    // A destroyed view may still own the timer; drop the dispatch if so.
    if (!view.dom.isConnected) return
    view.dispatch({ effects: flashEffect.of(null) })
  }, FLASH_MS)
}

/** Open (or replace) the anchored popup rooted at `pos`. */
export function showPopup(
  view: EditorView,
  pos: number,
  dom: HTMLElement,
  above = false,
): void {
  view.dispatch({ effects: openPopupEffect.of({ pos, dom, above }) })
}

/** Close whatever popup is open, if any. */
export function closePopup(view: EditorView): void {
  view.dispatch({ effects: openPopupEffect.of(null) })
  // The popup may own the focused element (e.g. the rename input); removing
  // it hands focus to <body>, so reclaim it for the editor.
  view.focus()
}

export function popupOpen(view: EditorView): boolean {
  return view.state.field(popupField) != null
}

/** Flash (highlight) the token spanning [from, to), clearing after ~1.5s. */
export function flashRange(view: EditorView, from: number, to: number): void {
  view.dispatch({ effects: flashEffect.of({ from, to }) })
  scheduleFlashClear(view)
}

const popupTheme = EditorView.theme({
  '.cm-tooltip': {
    backgroundColor: 'var(--color-surface)',
    color: 'var(--color-text-primary)',
    border: '1px solid var(--color-border)',
    borderRadius: '6px',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.18)',
  },
  '.cm-flash': {
    backgroundColor: 'rgba(52, 134, 235, 0.28)',
    borderRadius: '2px',
  },
})

function dismissHandler(view: EditorView, event: MouseEvent): boolean {
  const content = view.state.field(popupField)
  if (!content) return false
  if (content.dom.contains(event.target as Node)) return false
  closePopup(view)
  return false
}

/**
 * Extension enabling anchored popups + the flash range. Add once to the
 * editor so all three UX features share the same dismissal/keymap behaviour.
 */
export function popupExtension(): Extension {
  return [
    popupField,
    flashField,
    popupTheme,
    keymap.of([
      {
        key: 'Escape',
        run: (view) => {
          if (!popupOpen(view)) return false
          closePopup(view)
          return true
        },
      },
    ]),
    EditorView.domEventHandlers({
      // Swallowed here so the editor doesn't move the cursor when a menu item
      // is pressed; the actual click still fires.
      mousedown: (event, view) => dismissHandler(view, event),
      mouseup: (event, view) => dismissHandler(view, event),
      scroll: (_event, view) => {
        if (popupOpen(view)) closePopup(view)
        return false
      },
    }),
  ]
}
