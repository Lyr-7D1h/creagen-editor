import type { Settings } from '../settings/Settings'
import { CodeMirrorEditor } from './CodeMirrorEditor'
import type { EditorTheme } from './Editor'
import { Editor } from './Editor'

/**
 * The editor backend abstraction. The rest of the application only talks
 * to this surface, so the Monaco and CodeMirror implementations can be
 * swapped behind the `editor.backend` setting.
 */
export interface EditorBackend {
  /** The DOM element to insert into the page */
  html(): HTMLElement
  /** Re-measure the editor (CodeMirror is automatic, kept for parity) */
  layout(): void
  /** Format the whole document */
  format(): Promise<void>
  /**
   * Add a keybinding that works inside the editor.
   * @param keybinding Monaco-style keybinding code (see creagen-editor/keybindings)
   * @param handler Function to call when the keybinding is triggered
   */
  addKeybind(keybinding: number, handler: (...args: unknown[]) => void): void
  /** Remove all app keybindings registered via addKeybind */
  clearKeybinds(): void
  /** Set the element that displays the current vim mode */
  setVimStatusElement(element: HTMLElement): void
  setTheme(theme: EditorTheme): void
  setFullscreenMode(value: boolean): void
  clearTypings(): void
  typingsExist(uri: string): boolean
  addTypings(typings: string, uri: string): void
  removeTypings(uri: string): void
  getValue(): string
  isDirty(): boolean
  markClean(): void
  setValue(value: string): void
  setScrollPosition(scrollTop: number, scrollLeft?: number): void
}

export type EditorBackendName = 'monaco' | 'codemirror'

/**
 * Creates the editor backend configured in the `editor.backend` setting.
 * Changing the setting only takes effect on reload (the editor is created
 * once per CreagenEditor instance).
 */
export function createEditor(settings: Settings): EditorBackend {
  const backend = settings.get('editor.backend')
  if (backend === 'codemirror') {
    return CodeMirrorEditor.create(settings)
  }
  return Editor.create(settings)
}
