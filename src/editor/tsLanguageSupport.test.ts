/* eslint-disable @typescript-eslint/no-explicit-any */

/* eslint-disable @typescript-eslint/no-unsafe-argument */

import { startCompletion } from '@codemirror/autocomplete'
import { javascript } from '@codemirror/lang-javascript'
import { EditorView } from '@codemirror/view'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../workers/tsClient', () => ({
  getTsClient: vi.fn(),
  MAIN_FILE: 'file:///main.ts',
}))

// Now import the module under test
import type { TsCompletionEntry, TsCompletionInfo } from '../workers/tsClient'
import { getTsClient } from '../workers/tsClient'
import { tsLanguageSupport } from './tsLanguageSupport'

function mockClient(overrides: Record<string, unknown> = {}) {
  return {
    setMainFile: vi.fn().mockResolvedValue(undefined),
    getCompletionsAtPosition: vi.fn().mockResolvedValue({
      entries: [] as TsCompletionInfo['entries'],
    }),
    getCompletionEntryDetails: vi.fn().mockResolvedValue(undefined),
    getArgumentOptions: vi.fn().mockResolvedValue(undefined),
    getDiagnostics: vi.fn().mockResolvedValue([]),
    ...overrides,
  }
}

function entry(
  name: string,
  kind: string,
  sortText: string,
  extra: Partial<TsCompletionEntry> = {},
): TsCompletionEntry {
  return { name, kind, kindModifiers: '', sortText, ...extra }
}

const MEMBER_ENTRIES: TsCompletionEntry[] = [
  entry('timeout', 'property', '11'),
  entry('retries', 'property', '11'),
  entry('url', 'property', '11'),
]

const MIXED_ENTRIES: TsCompletionEntry[] = [
  entry('retryCount', 'const', '11'),
  entry('abstract', 'keyword', '15'),
  entry('as', 'keyword', '15'),
  entry('break', 'keyword', '15'),
  entry('return', 'keyword', '15'),
]

function makeView(doc: string, includeJsLang = false) {
  const parent = document.createElement('div')
  document.body.appendChild(parent)
  const view = new EditorView({
    doc,
    parent,
    extensions: [
      includeJsLang ? javascript({ typescript: true }) : [],
      tsLanguageSupport(),
    ],
  })
  return { view, parent }
}

async function openCompletion(view: EditorView, expectOpen = true) {
  view.focus()
  startCompletion(view)
  // Wait for the async tsCompletionSource promise to resolve and the
  // completion field to process it.
  try {
    await vi.waitFor(
      () => {
        const tooltip = document.querySelector('.cm-tooltip-autocomplete')
        if (!tooltip) throw new Error('no autocomplete tooltip yet')
      },
      { timeout: expectOpen ? 2000 : 300 },
    )
  } catch (error) {
    if (expectOpen) throw error
  }
}

function visibleLabels(): string[] {
  const tooltip = document.querySelector('.cm-tooltip-autocomplete')
  if (!tooltip) return []
  return [...tooltip.querySelectorAll('.cm-completionLabel')].map(
    (el) => el.textContent ?? '',
  )
}

describe('ts completion ordering', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    document.body.innerHTML = ''
  })

  it('shows object members before globals/keywords when typing on an object', async () => {
    vi.mocked(getTsClient).mockResolvedValue(
      mockClient({
        getCompletionsAtPosition: vi.fn().mockResolvedValue({
          entries: [...MEMBER_ENTRIES, ...MIXED_ENTRIES],
        }),
      }) as any,
    )

    const { view, parent } = makeView(
      'const config = { timeout: 1 }\nconfig.ti',
      true,
    )
    view.dispatch({
      changes: { from: view.state.doc.length, insert: 'mo' },
      selection: { anchor: view.state.doc.length + 2 },
    })
    await openCompletion(view)

    // The object member `timeout` must be the first suggestion
    const labels = visibleLabels()
    expect(labels[0]).toBe('timeout')
    expect(labels.includes('class')).toBe(false)
    parent.remove()
  })

  it('keeps local declarations above keywords for bare-word completion', async () => {
    vi.mocked(getTsClient).mockResolvedValue(
      mockClient({
        getCompletionsAtPosition: vi.fn().mockResolvedValue({
          entries: MIXED_ENTRIES,
        }),
      }) as any,
    )

    const { view, parent } = makeView(
      'const retryCount = 3\nlet x = retr',
      true,
    )
    view.dispatch({
      changes: { from: view.state.doc.length, insert: 'y' },
      selection: { anchor: view.state.doc.length + 1 },
    })
    await openCompletion(view)

    const labels = visibleLabels()
    expect(labels[0]).toBe('retryCount')
    parent.remove()
  })

  it('suppresses javascript() built-in completions via the override', async () => {
    // TS worker returns nothing — if javascript()'s keyword/snippet sources
    // were leaking through the override, `return` (matching "ret") would
    // still appear. With the override active, no tooltip should open at all.
    vi.mocked(getTsClient).mockResolvedValue(mockClient() as any)

    const { view, parent } = makeView('let x = retr', true)
    view.dispatch({
      changes: { from: view.state.doc.length, insert: 'y' },
      selection: { anchor: view.state.doc.length + 1 },
    })
    await openCompletion(view, false)

    const labels = visibleLabels()
    expect(labels).not.toContain('return')
    expect(labels).toEqual([])
    parent.remove()
  })

  it('syncs the worker document before requesting completions', async () => {
    const client = mockClient({
      getCompletionsAtPosition: vi.fn().mockResolvedValue({
        entries: [entry('retries', 'property', '11')],
      }),
    })
    vi.mocked(getTsClient).mockResolvedValue(client as any)

    const { view, parent } = makeView(
      'const config = { timeout: 1 }\nconfig.ret',
      true,
    )
    view.dispatch({
      changes: { from: view.state.doc.length, insert: 'ries' },
      selection: { anchor: view.state.doc.length + 4 },
    })
    await openCompletion(view)

    // The completion source must hand the worker the exact editor snapshot
    // first, so results are computed against a fresh (non-stale) document.
    const setMainFile = vi.mocked(client.setMainFile)
    expect(setMainFile).toHaveBeenCalledTimes(1)
    expect(setMainFile).toHaveBeenCalledWith(view.state.doc.toString())
    parent.remove()
  })

  it('uses a method icon class for methods and a property icon class for properties', async () => {
    vi.mocked(getTsClient).mockResolvedValue(
      mockClient({
        getCompletionsAtPosition: vi.fn().mockResolvedValue({
          entries: [
            entry('getRetries', 'method', '11'),
            entry('getters', 'property', '11'),
            entry('get', 'method', '11'),
          ],
        }),
      }) as any,
    )

    const { view, parent } = makeView('const config = {}\nconfig.g', true)
    view.dispatch({
      changes: { from: view.state.doc.length, insert: 'et' },
      selection: { anchor: view.state.doc.length + 2 },
    })
    await openCompletion(view)

    const tooltip = document.querySelector('.cm-tooltip-autocomplete')
    expect(tooltip).not.toBeNull()
    const icons = [...tooltip!.querySelectorAll('.cm-completionIcon')].map(
      (el) => el.className,
    )
    expect(icons.some((cls) => cls.includes('cm-completionIcon-method'))).toBe(
      true,
    )
    expect(
      icons.some((cls) => cls.includes('cm-completionIcon-property')),
    ).toBe(true)
    expect(
      icons.some((cls) => cls.includes('cm-completionIcon-function')),
    ).toBe(false)
    parent.remove()
  })

  it('tags method and property options for label colouring', async () => {
    vi.mocked(getTsClient).mockResolvedValue(
      mockClient({
        getCompletionsAtPosition: vi.fn().mockResolvedValue({
          entries: [
            entry('getRetries', 'method', '11'),
            entry('getters', 'property', '11'),
            entry('getterCount', 'class', '11'),
          ],
        }),
      }) as any,
    )

    const { view, parent } = makeView('const config = {}\nconfig.g', true)
    view.dispatch({
      changes: { from: view.state.doc.length, insert: 'et' },
      selection: { anchor: view.state.doc.length + 2 },
    })
    await openCompletion(view)

    const tooltip = document.querySelector('.cm-tooltip-autocomplete')
    const classes = [...tooltip!.querySelectorAll('li')].map(
      (el) => el.className,
    )
    expect(classes.some((c) => c.includes('cm-ts-kind-method'))).toBe(true)
    expect(classes.some((c) => c.includes('cm-ts-kind-property'))).toBe(true)
    // Other kinds keep no kind class, and every option keeps its gray detail
    expect(classes.some((c) => c.includes('cm-ts-kind-class'))).toBe(false)
    expect(
      [...tooltip!.querySelectorAll('.cm-completionDetail')].some(
        (el) => el.textContent === 'class',
      ),
    ).toBe(true)
    parent.remove()
  })

  it('shows a signature preview for the selected completion', async () => {
    vi.mocked(getTsClient).mockResolvedValue(
      mockClient({
        getCompletionsAtPosition: vi.fn().mockResolvedValue({
          entries: [entry('showInfo', 'method', '11')],
        }),
        getCompletionEntryDetails: vi.fn().mockResolvedValue({
          name: 'showInfo',
          kind: 'method',
          kindModifiers: '',
          displayParts: [
            { text: '(', kind: 'punctuation' },
            { text: 'callback', kind: 'parameterName' },
            { text: ':', kind: 'punctuation' },
            { text: ' ', kind: 'space' },
            { text: '() => void', kind: 'type' },
            { text: ',', kind: 'punctuation' },
            { text: ' ', kind: 'space' },
            { text: 'delay', kind: 'parameterName' },
            { text: ':', kind: 'punctuation' },
            { text: ' ', kind: 'space' },
            { text: 'number', kind: 'type' },
            { text: ')', kind: 'punctuation' },
            { text: ':', kind: 'punctuation' },
            { text: ' ', kind: 'space' },
            { text: 'number', kind: 'type' },
          ],
        }),
      }) as any,
    )

    const { view, parent } = makeView('function f() {}\nf.sho', true)
    view.dispatch({
      changes: { from: view.state.doc.length, insert: 'w' },
      selection: { anchor: view.state.doc.length + 1 },
    })
    await openCompletion(view)

    // The first (auto-selected) option renders its info panel to the right.
    await vi.waitFor(() => {
      const info = document.querySelector('.cm-completionInfo')
      expect(info).not.toBeNull()
    })
    const text = document
      .querySelector('.cm-completionInfo')!
      .textContent.replace(/\s+/g, ' ')
      .trim()
    // Parameter list plus return type, all on one line.
    expect(text).toBe('(callback: () => void, delay: number): number')
    parent.remove()
  })
})
