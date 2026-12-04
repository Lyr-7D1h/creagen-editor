import type * as m from 'monaco-editor'
import * as monaco from 'monaco-editor'
import {
  ModuleKind,
  ModuleResolutionKind,
  ScriptTarget,
  typescriptDefaults,
} from 'monaco-editor/esm/vs/language/typescript/monaco.contribution'
import { localStorage } from '../storage/LocalStorage'

import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'
import cssWorker from 'monaco-editor/esm/vs/language/css/css.worker?worker'
import htmlWorker from 'monaco-editor/esm/vs/language/html/html.worker?worker'
import jsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker'
import tsWorker from '../workers/TsWrapperWorker.ts?worker'

import './editor.css'

import { initVimMode } from 'monaco-vim'
import { editorEvents } from '../events/events'
import { createContextLogger } from '../logs/logger'
import type { Settings } from '../settings/Settings'
import type { ThemeValue } from '../settings/SettingsConfig'
import type { EditorBackend } from './createEditor'
import { registerCompletionProvider } from './registerCompletionProvider'

const logger = createContextLogger('editor')

export type Monaco = typeof m

/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-return */
self.MonacoEnvironment = {
  getWorker(_, label) {
    if (label === 'json') {
      return new jsonWorker()
    }
    if (label === 'css' || label === 'scss' || label === 'less') {
      return new cssWorker()
    }
    if (label === 'html' || label === 'handlebars' || label === 'razor') {
      return new htmlWorker()
    }
    if (label === 'typescript' || label === 'javascript') {
      return new tsWorker()
    }
    return new editorWorker()
  },
}

// https://github.com/brijeshb42/monaco-themes/tree/master
const creagenLightTheme: monaco.editor.IStandaloneThemeData = {
  base: 'vs',
  inherit: true,
  colors: {},
  rules: [],
}
const creagenDarkTheme: monaco.editor.IStandaloneThemeData = {
  base: 'vs-dark',
  inherit: true,
  colors: {},
  rules: [],
}
const creagenFullscreenTheme: monaco.editor.IStandaloneThemeData = {
  base: 'hc-black',
  inherit: true,
  colors: {
    'editor.background': '#00000000',
    'editor.lineHighlightBackground': '#00000088',
    'editorCursor.foreground': '#ffffff',
  },
  rules: [],
}
export type EditorTheme = 'creagen-light' | 'creagen-dark'

export const typescriptCompilerOptions: m.typescript.CompilerOptions = {
  target: ScriptTarget.ESNext,
  allowNonTsExtensions: true,
  moduleResolution:
    ModuleResolutionKind.NodeJs as unknown as m.typescript.ModuleResolutionKind,
  esModuleInterop: true,
  module: ModuleKind.ESNext,
  noEmit: true,
} as const
export interface EditorSettings {
  value?: string
}

function handleBeforeMount(monaco: Monaco) {
  typescriptDefaults.setDiagnosticsOptions({
    noSemanticValidation: false,
    noSyntaxValidation: false,
    // 1378,1375: allow await on top level
    diagnosticCodesToIgnore: [1375, 1378],
  })
  typescriptDefaults.setCompilerOptions(typescriptCompilerOptions)
  monaco.editor.defineTheme('creagen-light', creagenLightTheme)
  monaco.editor.defineTheme('creagen-dark', creagenDarkTheme)
  monaco.editor.defineTheme('creagen-fullscreen', creagenFullscreenTheme)
}

export function getTheme(theme: ThemeValue): EditorTheme {
  if (theme === 'system') {
    // Check OS preference
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'creagen-dark'
        : 'creagen-light'
    }
    return 'creagen-light'
  }
  return theme === 'light' ? 'creagen-light' : 'creagen-dark'
}

/** The actual code editor, responsible for text modification */
export class Editor implements EditorBackend {
  private theme!: EditorTheme // NOTE: set by updateFromSettings
  private readonly editor: m.editor.IStandaloneCodeEditor
  private vimMode: m.editor.IStandaloneCodeEditor | null
  private vimRef?: HTMLElement
  private fullscreendecorators: m.editor.IEditorDecorationsCollection | null
  private readonly typings = new Map<string, monaco.IDisposable>()
  private readonly _html

  private cleanAlternativeVersionId: number
  private dirty = false
  /** Bumped on clearKeybinds() to invalidate previously registered commands */
  private keybindGeneration = 0
  private keybindGenerationContext: m.editor.IContextKey<number> | null = null

  static create(settings: Settings) {
    handleBeforeMount(monaco)

    const html = document.createElement('div')
    html.style.width = '100%'
    html.style.height = '100%'
    const editor = monaco.editor.create(html, {
      folding: settings.get('editor.folding'),
      showFoldingControls: 'always',
      foldingHighlight: true,
      foldingMaximumRegions: 5000,
      minimap: { enabled: false },
      tabSize: 2,
      autoIndent: 'full',
      formatOnPaste: true,
      formatOnType: true,
      automaticLayout: true,
      language: 'typescript',
      theme: 'creagen',
      scrollBeyondLastLine: false,
      fixedOverflowWidgets: true,
    })

    return new Editor(html, settings, editor)
  }

  constructor(
    html: HTMLElement,
    settings: Settings,
    editor: m.editor.IStandaloneCodeEditor,
  ) {
    this._html = html
    this.editor = editor
    registerCompletionProvider()
    this.vimMode = null
    this.fullscreendecorators = null
    this.cleanAlternativeVersionId = this.getAlternativeVersionId()
    this.keybindGenerationContext = this.editor.createContextKey(
      'creagenEditorKeybindGeneration',
      0,
    )

    settings.onAny(({ key }) => {
      if (key.startsWith('editor')) this.updateFromSettings(settings)
    })

    this.updateFromSettings(settings)

    this.editor.onDidChangeModelContent(() => {
      const wasDirty = this.dirty
      this.updateDirtyState()
      if (this.dirty === wasDirty) return
      editorEvents.emit('editor:code-dirty', undefined)
    })

    // Save scroll position when the page is about to unload
    const scrollPosition = localStorage.get('editor-scroll-position')
    if (scrollPosition != null) this.setScrollPosition(scrollPosition)
    window.addEventListener('beforeunload', (event) => {
      const position = this.editor.getScrollTop()
      localStorage.set('editor-scroll-position', position)

      if (!this.isDirty()) return
      event.preventDefault()
      // Required for some browsers to show the native unsaved changes prompt.
      event.returnValue = ''
    })
  }

  updateFromSettings(settings: Settings) {
    this.setRelativeLines(settings.get('editor.relative_lines'))
    this.setFullscreenMode(settings.get('editor.fullscreen'))
    this.setVimMode(settings.get('editor.vim'))
    this.setFolding(settings.get('editor.folding'))
    this.setTheme(getTheme(settings.get('editor.theme')))
  }

  html() {
    return this._html
  }

  layout(dimension?: monaco.editor.IDimension) {
    this.editor.layout(dimension)
  }

  async format() {
    await this.editor.getAction('editor.action.formatDocument')!.run()
  }

  /**
   * Adds a keybinding that works in both the editor and at the browser level
   * @param keybinding Monaco keybinding code
   * @param handler Function to call when the keybinding is triggered
   * @param preventDefault Whether to prevent default browser behavior (default: true)
   */
  addKeybind(keybinding: number, handler: (...args: unknown[]) => void) {
    // Register with Monaco editor, scoped to the current generation so that
    // clearKeybinds() can disable all previously registered commands.
    this.editor.addCommand(
      keybinding,
      handler,
      `creagenEditorKeybindGeneration == ${this.keybindGeneration}`,
    )
  }

  /** Remove all app keybindings registered via addKeybind */
  clearKeybinds() {
    this.keybindGeneration++
    this.keybindGenerationContext?.set(this.keybindGeneration)
  }

  private setRelativeLines(value: boolean) {
    if (value) {
      this.editor.updateOptions({ lineNumbers: 'relative' })
    } else {
      this.editor.updateOptions({ lineNumbers: 'on' })
    }
  }

  private setFolding(value: boolean) {
    this.editor.updateOptions({ folding: value })
  }

  setVimStatusElement(element: HTMLElement) {
    this.vimRef = element
    // If vim mode is already enabled, reinitialize it with the new element
    if (this.vimMode !== null) {
      this.vimMode.dispose()
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      this.vimMode = initVimMode(this.editor, element)
    }
  }

  private setVimMode(value: boolean) {
    if (value && this.vimMode === null) {
      // Use the provided vim ref if available, otherwise fall back to getElementById
      const vimStatusElement =
        this.vimRef ?? document.getElementById('vim-status')
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      this.vimMode = initVimMode(this.editor, vimStatusElement)
    } else if (!value && this.vimMode !== null) {
      this.vimMode.dispose()
      this.vimMode = null
    }
  }

  setTheme(theme: EditorTheme) {
    if (this.fullscreendecorators) return
    if (this.theme === theme) return
    monaco.editor.setTheme(theme)
    this.theme = theme
  }

  /** set background transparent and make code highly visable */
  setFullscreenMode(value: boolean) {
    if (value) {
      monaco.editor.setTheme('creagen-fullscreen')
      const value = this.getValue()
      this.fullscreendecorators = this.editor.createDecorationsCollection([
        {
          range: new monaco.Range(0, 0, value.length + 1, 0),
          options: {
            inlineClassName: 'creagen-fullscreen',
          },
        },
      ])
    } else {
      // restore previous theme
      if (this.fullscreendecorators) this.fullscreendecorators.clear()
      this.fullscreendecorators = null
      monaco.editor.setTheme(this.theme)
    }
  }

  clearTypings() {
    logger.info('clearing typings')
    // Dispose all individual typings
    for (const disposable of this.typings.values()) {
      disposable.dispose()
    }
    // Clear the typings map
    this.typings.clear()
    // Also clear all extra libs as a fallback
    typescriptDefaults.setExtraLibs([])
  }

  typingsExist(uri: string) {
    return this.typings.has(uri)
  }

  addTypings(typings: string, uri: string) {
    if (this.typingsExist(uri)) return
    logger.info(`Adding typings for ${uri}`)
    const disposable = typescriptDefaults.addExtraLib(typings, uri)
    this.typings.set(uri, disposable)
  }

  removeTypings(uri: string) {
    const disposable = this.typings.get(uri)
    if (disposable) {
      logger.info(`Removing typings for ${uri}`)
      disposable.dispose()
      this.typings.delete(uri)
    }
  }

  getValue() {
    return this.editor.getValue()
  }

  isDirty() {
    return this.dirty
  }

  markClean() {
    this.cleanAlternativeVersionId = this.getAlternativeVersionId()
    this.updateDirtyState()
    editorEvents.emit('editor:code-dirty', undefined)
  }

  setValue(value: string) {
    this.editor.setValue(value)
    this.markClean()

    if (this.fullscreendecorators) {
      this.fullscreendecorators.clear()
      this.fullscreendecorators = this.editor.createDecorationsCollection([
        {
          range: new monaco.Range(0, 0, value.length + 1, 0),
          options: {
            inlineClassName: 'creagen-fullscreen',
          },
        },
      ])
    }
  }

  /**
   * Set the scroll position of the editor
   * @param scrollTop Vertical scroll position in pixels
   * @param scrollLeft Horizontal scroll position in pixels (optional, default: current position)
   */
  setScrollPosition(scrollTop: number, scrollLeft?: number) {
    this.editor.setScrollPosition({
      scrollTop,
      scrollLeft: scrollLeft ?? this.editor.getScrollLeft(),
    })
  }

  private getAlternativeVersionId() {
    return this.editor.getModel()?.getAlternativeVersionId() ?? 0
  }

  private updateDirtyState() {
    this.dirty =
      this.getAlternativeVersionId() !== this.cleanAlternativeVersionId
  }
}
