import type * as ts from 'typescript'
import { createContextLogger } from '../logs/logger'
import TsCMWorker from './TsCMWorker?worker'

const logger = createContextLogger('ts-client')

/** The single document the sketch lives in (mirrored in TsCMWorker) */
export const MAIN_FILE = 'main.ts'

/* ---------------------------- result types ---------------------------- */

export interface TextSpan {
  start: number
  length: number
}

export interface ModuleImport {
  module: string
  start: number
  end: number
}

export interface TsCompletionEntry {
  name: string
  kind: string
  kindModifiers: string
  sortText: string
  insertText?: string
  replacementSpan?: TextSpan
  data?: ts.CompletionEntryData
  source?: string
}

export interface TsCompletionInfo {
  entries: TsCompletionEntry[]
}

export interface TsCodeActionChange {
  fileName: string
  textChanges: Array<{ span: TextSpan; newText: string }>
}

export interface TsCompletionEntryDetails {
  name: string
  kind: string
  kindModifiers: string
  displayParts: Array<{ text: string; kind?: string }>
  documentation: Array<{ text: string }>
  source?: string
  codeActions?: Array<{ description: string; changes: TsCodeActionChange[] }>
}

export interface TsQuickInfo {
  kind: string
  kindModifiers: string
  displayParts: Array<{ text: string; kind?: string }>
  documentation: Array<{ text: string }>
  start?: number
  length?: number
}

export interface TsArgumentOption {
  /** 'string' | 'boolean' | 'number' | 'enum' */
  kind: string
  /** Raw literal value, e.g. 'range-slider', 'true', 'Bold' */
  value: string
}

export interface TsArgumentOptions {
  /** Document offset the completion should replace (opening quote / slot start) */
  from: number
  options: TsArgumentOption[]
}

export interface TsDiagnostic {
  code: number
  message: string
  severity: 'error' | 'warning' | 'info'
  start: number
  length: number
}

export interface TsDefinition {
  fileName: string
  start: number
  end: number
}

export interface TsReference {
  fileName: string
  start: number
  end: number
  isDefinition: boolean
}

export interface TsRenameInfo {
  canRename: boolean
  localizedErrorMessage?: string
  displayName?: string
  fullDisplayName?: string
  kind?: string
  kindModifiers?: string
  triggerSpan?: TextSpan
}

export interface TsRenameLocation {
  fileName: string
  start: number
  end: number
}

export interface TsFormattingEdit {
  span: TextSpan
  newText: string
}

/* ------------------------------ the client ---------------------------- */

export interface TsClient {
  setMainFile(content: string): Promise<void>
  addExtraLib(content: string, uri: string): Promise<void>
  removeExtraLib(uri: string): Promise<void>
  clearExtraLibs(): Promise<void>
  getModuleImports(fileName: string, content: string): Promise<ModuleImport[]>
  getCompletionsAtPosition(
    position: number,
  ): Promise<TsCompletionInfo | undefined>
  getCompletionEntryDetails(
    position: number,
    entryName: string,
    source?: string,
    data?: ts.CompletionEntryData,
  ): Promise<TsCompletionEntryDetails | undefined>
  getQuickInfoAtPosition(position: number): Promise<TsQuickInfo | undefined>
  getArgumentOptions(position: number): Promise<TsArgumentOptions | undefined>
  getDefinitionAtPosition(position: number): Promise<TsDefinition[] | undefined>
  getReferencesAtPosition(position: number): Promise<TsReference[] | undefined>
  getRenameInfo(position: number): Promise<TsRenameInfo | undefined>
  findRenameLocations(position: number): Promise<TsRenameLocation[] | undefined>
  getFormattingEditsForDocument(): Promise<TsFormattingEdit[]>
  getDiagnostics(): Promise<TsDiagnostic[]>
}

let clientPromise: Promise<TsClient> | null = null

/** Get (and lazily create) the shared TypeScript worker client */
export function getTsClient(): Promise<TsClient> {
  clientPromise ??= Promise.resolve(createClient())
  return clientPromise
}

interface PendingRequest {
  resolve: (value: unknown) => void
  reject: (reason?: unknown) => void
  /** Fired when the worker doesn't answer in time; triggers a worker restart */
  timer: ReturnType<typeof setTimeout>
}

interface RpcResponseMessage {
  id: number
  result?: unknown
  error?: string
}

/** A request that stays in flight this long means the worker is wedged. */
const REQUEST_TIMEOUT_MS = 15_000

function createClient(): TsClient {
  let worker = new TsCMWorker()
  let nextId = 0
  const pending = new Map<number, PendingRequest>()
  // Requests are serialized so that e.g. a doc sync always lands before the
  // diagnostics/completions request that follows it.
  let queue: Promise<unknown> = Promise.resolve()

  // Last known program state (main file + extra libs), replayed onto a fresh
  // worker after a crash so language features keep working without the editor
  // having to re-sync everything.
  let mainContent: string | null = null
  const extraLibs = new Map<string, string>()

  function handleMessage(event: MessageEvent<RpcResponseMessage>) {
    const { id, result, error } = event.data
    const request = pending.get(id)
    if (!request) return
    pending.delete(id)
    clearTimeout(request.timer)
    if (error !== undefined) request.reject(new Error(error))
    else request.resolve(result)
  }

  /**
   * Replace a dead or unresponsive worker. In-flight requests are rejected
   * (callers retry naturally) and the last known program state is replayed so
   * the replacement worker is ready to serve diagnostics/completions at once.
   */
  function restartWorker(reason: string) {
    logger.warn('Restarting TypeScript worker:', reason)
    const failed = [...pending.values()]
    pending.clear()
    for (const request of failed) {
      clearTimeout(request.timer)
      request.reject(new Error(reason))
    }

    worker.onmessage = null
    worker.onerror = null
    worker.terminate()
    worker = new TsCMWorker()
    worker.onmessage = handleMessage
    worker.onerror = (event) =>
      restartWorker(`TypeScript worker error: ${event.message}`)

    if (mainContent !== null) {
      void post('setMainFile', { content: mainContent })
    }
    for (const [uri, content] of extraLibs) {
      void post('addExtraLib', { uri, content })
    }
  }

  function post<T>(method: string, params?: unknown): Promise<T> {
    const id = nextId++
    const request = queue.then(
      () =>
        new Promise<T>((resolve, reject) => {
          const timer = setTimeout(
            () =>
              restartWorker(`TypeScript worker request timed out: ${method}`),
            REQUEST_TIMEOUT_MS,
          )
          pending.set(id, {
            resolve: resolve as PendingRequest['resolve'],
            reject,
            timer,
          })
          worker.postMessage({ id, method, params })
        }),
    )
    // Keep the queue alive even when a request rejects
    queue = request.catch(() => undefined)
    return request
  }

  worker.onmessage = handleMessage
  worker.onerror = (event) =>
    restartWorker(`TypeScript worker error: ${event.message}`)

  const client: TsClient = {
    setMainFile(content) {
      mainContent = content
      return post('setMainFile', { content })
    },
    addExtraLib(content, uri) {
      extraLibs.set(uri, content)
      return post('addExtraLib', { uri, content })
    },
    removeExtraLib(uri) {
      extraLibs.delete(uri)
      return post('removeExtraLib', { uri })
    },
    clearExtraLibs() {
      extraLibs.clear()
      return post('clearExtraLibs')
    },
    getModuleImports(fileName, content) {
      return post('getModuleImports', { fileName, content })
    },
    getCompletionsAtPosition(position) {
      return post('getCompletionsAtPosition', { position })
    },
    getCompletionEntryDetails(position, entryName, source, data) {
      return post('getCompletionEntryDetails', {
        position,
        entryName,
        source,
        data,
      })
    },
    getQuickInfoAtPosition(position) {
      return post('getQuickInfoAtPosition', { position })
    },
    getArgumentOptions(position) {
      return post('getArgumentOptions', { position })
    },
    getDefinitionAtPosition(position) {
      return post('getDefinitionAtPosition', { position })
    },
    getReferencesAtPosition(position) {
      return post('getReferencesAtPosition', { position })
    },
    getRenameInfo(position) {
      return post('getRenameInfo', { position })
    },
    findRenameLocations(position) {
      return post('findRenameLocations', { position })
    },
    getFormattingEditsForDocument() {
      return post('getFormattingEditsForDocument')
    },
    getDiagnostics() {
      return post('getDiagnostics')
    },
  }
  return client
}
