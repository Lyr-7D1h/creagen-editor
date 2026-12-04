import type { Extension } from '@codemirror/state'
import type { EditorView } from '@codemirror/view'
import { gutter, GutterMarker } from '@codemirror/view'

/**
 * Relative line numbers for CodeMirror 6.
 *
 * Replicates Monaco's `editor.relative_lines` option: every line shows its
 * distance to the line containing the cursor, the cursor line shows its own
 * (absolute) number. Updates when the selection moves or the document
 * changes.
 *
 * `@codemirror/view` used to ship `relativeLineNumbers` but removed it in
 * newer versions, so this implements it on top of the `gutter` API.
 */
export function relativeLineNumbers(): Extension {
  class RelativeNumberMarker extends GutterMarker {
    override elementClass = 'cm-relative-line-number'

    constructor(private readonly value: string) {
      super()
    }

    override toDOM() {
      return document.createTextNode(this.value)
    }
  }

  return gutter({
    class: 'cm-lineNumbers cm-relative-line-numbers',
    initialSpacer: () => new RelativeNumberMarker('0000'),
    lineMarker(view: EditorView, line: { from: number }) {
      const doc = view.state.doc
      const lineNo = doc.lineAt(line.from).number
      const cursorLine = doc.lineAt(view.state.selection.main.head).number
      const diff = Math.abs(lineNo - cursorLine)
      return new RelativeNumberMarker(
        diff === 0 ? String(lineNo) : String(diff),
      )
    },
    lineMarkerChange: (update) =>
      update.selectionSet || update.docChanged || update.viewportChanged,
  })
}
