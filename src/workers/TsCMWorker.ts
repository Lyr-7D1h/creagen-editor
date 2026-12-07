/// <reference lib="webworker" />

/**
 * Standalone TypeScript language service worker for the CodeMirror backend.
 *
 * Replaces Monaco's `TsWrapperWorker`: the program lives here (a single main
 * file + a set of extra libs) and the main thread talks to it over a simple
 * JSON-RPC protocol (`postMessage`).
 *
 * The npm `typescript` package contains no lib files at runtime, so the full
 * `lib.esnext.full` closure (es5..esnext + dom + webworker.importscripts +
 * scripthost) is embedded at build time via Vite `?raw` imports.
 */
import ts from 'typescript'

import libDecorators from 'typescript/lib/lib.decorators.d.ts?raw'
import libDecoratorsLegacy from 'typescript/lib/lib.decorators.legacy.d.ts?raw'
import libDomAsynciterable from 'typescript/lib/lib.dom.asynciterable.d.ts?raw'
import libDom from 'typescript/lib/lib.dom.d.ts?raw'
import libDomIterable from 'typescript/lib/lib.dom.iterable.d.ts?raw'
import libEs2015Collection from 'typescript/lib/lib.es2015.collection.d.ts?raw'
import libEs2015Core from 'typescript/lib/lib.es2015.core.d.ts?raw'
import libEs2015 from 'typescript/lib/lib.es2015.d.ts?raw'
import libEs2015Generator from 'typescript/lib/lib.es2015.generator.d.ts?raw'
import libEs2015Iterable from 'typescript/lib/lib.es2015.iterable.d.ts?raw'
import libEs2015Promise from 'typescript/lib/lib.es2015.promise.d.ts?raw'
import libEs2015Proxy from 'typescript/lib/lib.es2015.proxy.d.ts?raw'
import libEs2015Reflect from 'typescript/lib/lib.es2015.reflect.d.ts?raw'
import libEs2015Symbol from 'typescript/lib/lib.es2015.symbol.d.ts?raw'
import libEs2015SymbolWellknown from 'typescript/lib/lib.es2015.symbol.wellknown.d.ts?raw'
import libEs2016ArrayInclude from 'typescript/lib/lib.es2016.array.include.d.ts?raw'
import libEs2016 from 'typescript/lib/lib.es2016.d.ts?raw'
import libEs2016Intl from 'typescript/lib/lib.es2016.intl.d.ts?raw'
import libEs2017Arraybuffer from 'typescript/lib/lib.es2017.arraybuffer.d.ts?raw'
import libEs2017 from 'typescript/lib/lib.es2017.d.ts?raw'
import libEs2017Date from 'typescript/lib/lib.es2017.date.d.ts?raw'
import libEs2017Intl from 'typescript/lib/lib.es2017.intl.d.ts?raw'
import libEs2017Object from 'typescript/lib/lib.es2017.object.d.ts?raw'
import libEs2017Sharedmemory from 'typescript/lib/lib.es2017.sharedmemory.d.ts?raw'
import libEs2017String from 'typescript/lib/lib.es2017.string.d.ts?raw'
import libEs2017Typedarrays from 'typescript/lib/lib.es2017.typedarrays.d.ts?raw'
import libEs2018Asyncgenerator from 'typescript/lib/lib.es2018.asyncgenerator.d.ts?raw'
import libEs2018Asynciterable from 'typescript/lib/lib.es2018.asynciterable.d.ts?raw'
import libEs2018 from 'typescript/lib/lib.es2018.d.ts?raw'
import libEs2018Intl from 'typescript/lib/lib.es2018.intl.d.ts?raw'
import libEs2018Promise from 'typescript/lib/lib.es2018.promise.d.ts?raw'
import libEs2018Regexp from 'typescript/lib/lib.es2018.regexp.d.ts?raw'
import libEs2019Array from 'typescript/lib/lib.es2019.array.d.ts?raw'
import libEs2019 from 'typescript/lib/lib.es2019.d.ts?raw'
import libEs2019Intl from 'typescript/lib/lib.es2019.intl.d.ts?raw'
import libEs2019Object from 'typescript/lib/lib.es2019.object.d.ts?raw'
import libEs2019String from 'typescript/lib/lib.es2019.string.d.ts?raw'
import libEs2019Symbol from 'typescript/lib/lib.es2019.symbol.d.ts?raw'
import libEs2020Bigint from 'typescript/lib/lib.es2020.bigint.d.ts?raw'
import libEs2020 from 'typescript/lib/lib.es2020.d.ts?raw'
import libEs2020Date from 'typescript/lib/lib.es2020.date.d.ts?raw'
import libEs2020Intl from 'typescript/lib/lib.es2020.intl.d.ts?raw'
import libEs2020Number from 'typescript/lib/lib.es2020.number.d.ts?raw'
import libEs2020Promise from 'typescript/lib/lib.es2020.promise.d.ts?raw'
import libEs2020Sharedmemory from 'typescript/lib/lib.es2020.sharedmemory.d.ts?raw'
import libEs2020String from 'typescript/lib/lib.es2020.string.d.ts?raw'
import libEs2020SymbolWellknown from 'typescript/lib/lib.es2020.symbol.wellknown.d.ts?raw'
import libEs2021 from 'typescript/lib/lib.es2021.d.ts?raw'
import libEs2021Intl from 'typescript/lib/lib.es2021.intl.d.ts?raw'
import libEs2021Promise from 'typescript/lib/lib.es2021.promise.d.ts?raw'
import libEs2021String from 'typescript/lib/lib.es2021.string.d.ts?raw'
import libEs2021Weakref from 'typescript/lib/lib.es2021.weakref.d.ts?raw'
import libEs2022Array from 'typescript/lib/lib.es2022.array.d.ts?raw'
import libEs2022 from 'typescript/lib/lib.es2022.d.ts?raw'
import libEs2022Error from 'typescript/lib/lib.es2022.error.d.ts?raw'
import libEs2022Intl from 'typescript/lib/lib.es2022.intl.d.ts?raw'
import libEs2022Object from 'typescript/lib/lib.es2022.object.d.ts?raw'
import libEs2022Regexp from 'typescript/lib/lib.es2022.regexp.d.ts?raw'
import libEs2022String from 'typescript/lib/lib.es2022.string.d.ts?raw'
import libEs2023Array from 'typescript/lib/lib.es2023.array.d.ts?raw'
import libEs2023Collection from 'typescript/lib/lib.es2023.collection.d.ts?raw'
import libEs2023 from 'typescript/lib/lib.es2023.d.ts?raw'
import libEs2023Intl from 'typescript/lib/lib.es2023.intl.d.ts?raw'
import libEs2024Arraybuffer from 'typescript/lib/lib.es2024.arraybuffer.d.ts?raw'
import libEs2024Collection from 'typescript/lib/lib.es2024.collection.d.ts?raw'
import libEs2024 from 'typescript/lib/lib.es2024.d.ts?raw'
import libEs2024Object from 'typescript/lib/lib.es2024.object.d.ts?raw'
import libEs2024Promise from 'typescript/lib/lib.es2024.promise.d.ts?raw'
import libEs2024Regexp from 'typescript/lib/lib.es2024.regexp.d.ts?raw'
import libEs2024Sharedmemory from 'typescript/lib/lib.es2024.sharedmemory.d.ts?raw'
import libEs2024String from 'typescript/lib/lib.es2024.string.d.ts?raw'
import libEs2025Collection from 'typescript/lib/lib.es2025.collection.d.ts?raw'
import libEs2025 from 'typescript/lib/lib.es2025.d.ts?raw'
import libEs2025Float16 from 'typescript/lib/lib.es2025.float16.d.ts?raw'
import libEs2025Intl from 'typescript/lib/lib.es2025.intl.d.ts?raw'
import libEs2025Iterator from 'typescript/lib/lib.es2025.iterator.d.ts?raw'
import libEs2025Promise from 'typescript/lib/lib.es2025.promise.d.ts?raw'
import libEs2025Regexp from 'typescript/lib/lib.es2025.regexp.d.ts?raw'
import libEs5 from 'typescript/lib/lib.es5.d.ts?raw'
import libEsNextArray from 'typescript/lib/lib.esnext.array.d.ts?raw'
import libEsNextCollection from 'typescript/lib/lib.esnext.collection.d.ts?raw'
import libEsNext from 'typescript/lib/lib.esnext.d.ts?raw'
import libEsNextDate from 'typescript/lib/lib.esnext.date.d.ts?raw'
import libEsNextDecorators from 'typescript/lib/lib.esnext.decorators.d.ts?raw'
import libEsNextDisposable from 'typescript/lib/lib.esnext.disposable.d.ts?raw'
import libEsNextError from 'typescript/lib/lib.esnext.error.d.ts?raw'
import libEsNextFull from 'typescript/lib/lib.esnext.full.d.ts?raw'
import libEsNextIntl from 'typescript/lib/lib.esnext.intl.d.ts?raw'
import libEsNextSharedmemory from 'typescript/lib/lib.esnext.sharedmemory.d.ts?raw'
import libEsNextTemporal from 'typescript/lib/lib.esnext.temporal.d.ts?raw'
import libEsNextTypedarrays from 'typescript/lib/lib.esnext.typedarrays.d.ts?raw'
import libScripthost from 'typescript/lib/lib.scripthost.d.ts?raw'
import libWebworkerImportscripts from 'typescript/lib/lib.webworker.importscripts.d.ts?raw'

/** The single file the app edits (the sketch). Kept in sync by the client. */
const MAIN_FILE = 'main.ts'

/** The entry lib file: pulls in esnext + dom + ... via `/// <reference lib>` */
const DEFAULT_LIB = 'lib.esnext.full.d.ts'

/** All embedded lib files, by file name. */
const libs: Record<string, string> = {
  'lib.es5.d.ts': libEs5,
  'lib.es2015.d.ts': libEs2015,
  'lib.es2015.core.d.ts': libEs2015Core,
  'lib.es2015.collection.d.ts': libEs2015Collection,
  'lib.es2015.iterable.d.ts': libEs2015Iterable,
  'lib.es2015.generator.d.ts': libEs2015Generator,
  'lib.es2015.promise.d.ts': libEs2015Promise,
  'lib.es2015.proxy.d.ts': libEs2015Proxy,
  'lib.es2015.reflect.d.ts': libEs2015Reflect,
  'lib.es2015.symbol.d.ts': libEs2015Symbol,
  'lib.es2015.symbol.wellknown.d.ts': libEs2015SymbolWellknown,
  'lib.es2016.d.ts': libEs2016,
  'lib.es2016.array.include.d.ts': libEs2016ArrayInclude,
  'lib.es2016.intl.d.ts': libEs2016Intl,
  'lib.es2017.d.ts': libEs2017,
  'lib.es2017.arraybuffer.d.ts': libEs2017Arraybuffer,
  'lib.es2017.date.d.ts': libEs2017Date,
  'lib.es2017.intl.d.ts': libEs2017Intl,
  'lib.es2017.object.d.ts': libEs2017Object,
  'lib.es2017.sharedmemory.d.ts': libEs2017Sharedmemory,
  'lib.es2017.string.d.ts': libEs2017String,
  'lib.es2017.typedarrays.d.ts': libEs2017Typedarrays,
  'lib.es2018.d.ts': libEs2018,
  'lib.es2018.asyncgenerator.d.ts': libEs2018Asyncgenerator,
  'lib.es2018.asynciterable.d.ts': libEs2018Asynciterable,
  'lib.es2018.intl.d.ts': libEs2018Intl,
  'lib.es2018.promise.d.ts': libEs2018Promise,
  'lib.es2018.regexp.d.ts': libEs2018Regexp,
  'lib.es2019.d.ts': libEs2019,
  'lib.es2019.array.d.ts': libEs2019Array,
  'lib.es2019.intl.d.ts': libEs2019Intl,
  'lib.es2019.object.d.ts': libEs2019Object,
  'lib.es2019.string.d.ts': libEs2019String,
  'lib.es2019.symbol.d.ts': libEs2019Symbol,
  'lib.es2020.d.ts': libEs2020,
  'lib.es2020.bigint.d.ts': libEs2020Bigint,
  'lib.es2020.date.d.ts': libEs2020Date,
  'lib.es2020.intl.d.ts': libEs2020Intl,
  'lib.es2020.number.d.ts': libEs2020Number,
  'lib.es2020.promise.d.ts': libEs2020Promise,
  'lib.es2020.sharedmemory.d.ts': libEs2020Sharedmemory,
  'lib.es2020.string.d.ts': libEs2020String,
  'lib.es2020.symbol.wellknown.d.ts': libEs2020SymbolWellknown,
  'lib.es2021.d.ts': libEs2021,
  'lib.es2021.intl.d.ts': libEs2021Intl,
  'lib.es2021.promise.d.ts': libEs2021Promise,
  'lib.es2021.string.d.ts': libEs2021String,
  'lib.es2021.weakref.d.ts': libEs2021Weakref,
  'lib.es2022.d.ts': libEs2022,
  'lib.es2022.array.d.ts': libEs2022Array,
  'lib.es2022.error.d.ts': libEs2022Error,
  'lib.es2022.intl.d.ts': libEs2022Intl,
  'lib.es2022.object.d.ts': libEs2022Object,
  'lib.es2022.regexp.d.ts': libEs2022Regexp,
  'lib.es2022.string.d.ts': libEs2022String,
  'lib.es2023.d.ts': libEs2023,
  'lib.es2023.array.d.ts': libEs2023Array,
  'lib.es2023.collection.d.ts': libEs2023Collection,
  'lib.es2023.intl.d.ts': libEs2023Intl,
  'lib.es2024.d.ts': libEs2024,
  'lib.es2024.arraybuffer.d.ts': libEs2024Arraybuffer,
  'lib.es2024.collection.d.ts': libEs2024Collection,
  'lib.es2024.object.d.ts': libEs2024Object,
  'lib.es2024.promise.d.ts': libEs2024Promise,
  'lib.es2024.regexp.d.ts': libEs2024Regexp,
  'lib.es2024.sharedmemory.d.ts': libEs2024Sharedmemory,
  'lib.es2024.string.d.ts': libEs2024String,
  'lib.es2025.d.ts': libEs2025,
  'lib.es2025.collection.d.ts': libEs2025Collection,
  'lib.es2025.float16.d.ts': libEs2025Float16,
  'lib.es2025.intl.d.ts': libEs2025Intl,
  'lib.es2025.iterator.d.ts': libEs2025Iterator,
  'lib.es2025.promise.d.ts': libEs2025Promise,
  'lib.es2025.regexp.d.ts': libEs2025Regexp,
  'lib.esnext.d.ts': libEsNext,
  'lib.esnext.full.d.ts': libEsNextFull,
  'lib.esnext.array.d.ts': libEsNextArray,
  'lib.esnext.collection.d.ts': libEsNextCollection,
  'lib.esnext.date.d.ts': libEsNextDate,
  'lib.esnext.decorators.d.ts': libEsNextDecorators,
  'lib.esnext.disposable.d.ts': libEsNextDisposable,
  'lib.esnext.error.d.ts': libEsNextError,
  'lib.esnext.intl.d.ts': libEsNextIntl,
  'lib.esnext.sharedmemory.d.ts': libEsNextSharedmemory,
  'lib.esnext.temporal.d.ts': libEsNextTemporal,
  'lib.esnext.typedarrays.d.ts': libEsNextTypedarrays,
  'lib.decorators.d.ts': libDecorators,
  'lib.decorators.legacy.d.ts': libDecoratorsLegacy,
  'lib.dom.d.ts': libDom,
  'lib.dom.iterable.d.ts': libDomIterable,
  'lib.dom.asynciterable.d.ts': libDomAsynciterable,
  'lib.scripthost.d.ts': libScripthost,
  'lib.webworker.importscripts.d.ts': libWebworkerImportscripts,
}

/* ----------------------------- rpc types ----------------------------- */

interface RequestMessage {
  id: number
  method: string
  params?: unknown
}

interface ResponseMessage {
  id: number
  result?: unknown
  error?: string
}

/* --------------------------- program state --------------------------- */

const EXTRA_LIB_VERSION = 1
const extraLibs = new Map<string, string>()
let mainContent = ''
let mainVersion = 0

const compilerOptions: ts.CompilerOptions = {
  target: ts.ScriptTarget.ESNext,
  allowNonTsExtensions: true,
  // Ported from `typescriptCompilerOptions` in src/editor/Editor.ts
  moduleResolution: ts.ModuleResolutionKind.NodeJs,
  esModuleInterop: true,
  module: ts.ModuleKind.ESNext,
  noEmit: true,
  lib: [DEFAULT_LIB],
  // Don't report errors inside injected library typings (parity with monaco)
  skipLibCheck: true,
}

// TS defaults give prettier-like spacing; override indent to match the editor
const formatOptions: ts.FormatCodeSettings = {
  ...ts.getDefaultFormatCodeSettings('\n'),
  tabSize: 2,
  indentSize: 2,
  insertSpaceAfterOpeningAndBeforeClosingEmptyBraces: true,
}

/** 1378,1375: allow `await` on top level (parity with monaco) */
const DIAGNOSTIC_CODES_TO_IGNORE: readonly number[] = [1375, 1378]

function lookupContent(fileName: string): string | undefined {
  if (fileName === MAIN_FILE) return mainContent
  // Hosts may ask with a full path like `/typescript/lib/lib.es5.d.ts`
  const base = fileName.slice(fileName.lastIndexOf('/') + 1)
  if (base.startsWith('lib.')) return libs[base]
  return extraLibs.get(fileName)
}

const host: ts.LanguageServiceHost = {
  getCompilationSettings: () => compilerOptions,
  getScriptFileNames: () => [MAIN_FILE, ...extraLibs.keys()],
  getScriptVersion: (fileName) =>
    fileName === MAIN_FILE ? String(mainVersion) : String(EXTRA_LIB_VERSION),
  getScriptSnapshot: (fileName) => {
    const content = lookupContent(fileName)
    if (content === undefined) return undefined
    return ts.ScriptSnapshot.fromString(content)
  },
  getCurrentDirectory: () => '/',
  getDefaultLibFileName: () => DEFAULT_LIB,
  fileExists: (fileName) => lookupContent(fileName) !== undefined,
  readFile: (fileName) => lookupContent(fileName),
  readDirectory: () => [],
  getDirectories: () => [],
  directoryExists: () => false,
  getNewLine: () => '\n',
  useCaseSensitiveFileNames: () => true,
}

let languageService: ts.LanguageService | null = null
function getLanguageService(): ts.LanguageService {
  languageService ??= ts.createLanguageService(host)
  return languageService
}

/* ------------------------- result conversions ------------------------ */

interface TextChangeResult {
  span: { start: number; length: number }
  newText: string
}

function textSpan(span: ts.TextSpan): { start: number; length: number } {
  return { start: span.start, length: span.length }
}

function symbolDisplay(parts: ts.SymbolDisplayPart[] | undefined) {
  return (parts ?? []).map((part) => ({ text: part.text }))
}

/**
 * Like {@link symbolDisplay} but also keeps each part's TS semantic kind
 * (e.g. 'keyword', 'typeName', 'functionName') so hover tooltips and the
 * completion signature preview can render syntax-highlighted text instead
 * of flat text.
 */
function quickInfoDisplay(parts: ts.SymbolDisplayPart[] | undefined) {
  return (parts ?? []).map((part) => ({ text: part.text, kind: part.kind }))
}

/* -------------------- argument literal options ------------------------- */

/**
 * Literal values a call argument may take (string literal unions, booleans,
 * number literals, enum members), for the argument slot under `position`.
 *
 * Works for any function or method: the innermost call around the cursor is
 * resolved against the current program, the parameter matching the argument
 * slot is looked up, and its type is decomposed into literal values across all
 * overloads. Returns `null` when the cursor isn't editing a string or empty
 * argument slot, or the parameter has no enumerable literals.
 */
function argumentOptions(
  position: number,
): { from: number; options: Array<{ kind: string; value: string }> } | null {
  const program = getLanguageService().getProgram()
  if (!program || mainContent == null) return null
  const sourceFile = program.getSourceFile(MAIN_FILE)
  if (!sourceFile) return null
  const checker = program.getTypeChecker()

  // Innermost call whose argument region contains the position. Later (deeper)
  // matches overwrite earlier ones, so nested calls win.
  let call: ts.CallExpression | null = null
  const visit = (node: ts.Node): void => {
    if (
      ts.isCallExpression(node) &&
      position >= node.expression.end &&
      position < node.end
    ) {
      call = node
    }
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  if (!call) return null

  const args = call.arguments
  // Slot index at the cursor: commas leave trailing holes, so count the
  // arguments before the cursor like tsserver's signature-help argumentIndex.
  let index = 0
  for (const arg of args) {
    if (position < arg.getStart(sourceFile)) break
    if (position <= arg.end) break
    index++
  }

  // Only string slots (typed or unterminated) and empty slots are completed
  // with literal values; anywhere else (identifiers, objects, arrows, ...) the
  // regular TypeScript completion is the better fit.
  const arg = args[index]
  const inString =
    arg != null &&
    ts.isStringLiteral(arg) &&
    position >= arg.getStart(sourceFile) &&
    position <= arg.end + 1
  const inGap =
    arg == null || position <= arg.getStart(sourceFile) || position > arg.end
  if (!inString && !inGap) return null
  // A trailing hole only counts as an empty slot when a comma already separates
  // it from the previous argument; otherwise the cursor is just past a
  // finished argument and normal completion applies.
  if (
    index >= args.length &&
    args.length > 0 &&
    !mainContent.slice(args[args.length - 1].end, position).includes(',')
  ) {
    return null
  }

  // Collect the literal values from every overload for the same parameter, so
  // e.g. `useParam(|)` offers all overloaded type strings, not just the one TS
  // would resolve first.
  const options: Array<{ kind: string; value: string }> = []
  const seen = new Set<string>()
  const signatures = checker
    .getTypeAtLocation(call.expression)
    .getCallSignatures()
  for (const signature of signatures) {
    const params = signature.getParameters()
    if (params.length === 0) continue
    const param = params[Math.min(index, params.length - 1)]
    collectLiteralOptions(
      checker.getTypeOfSymbolAtLocation(param, call),
      options,
      seen,
    )
  }
  if (options.length === 0) return null

  const from =
    inString && arg != null
      ? arg.getStart(sourceFile)
      : argumentSlotStart(call, index, position)
  return { from, options }
}

/**
 * Start of the empty slot at `index` (right after `(` / `,`, skipping
 * whitespace) — the span the completion replaces.
 */
function argumentSlotStart(
  call: ts.CallExpression,
  index: number,
  position: number,
): number {
  const args = call.arguments
  let start: number
  if (args.length === 0) {
    start = call.expression.end + 1
  } else if (index >= args.length) {
    start = args[args.length - 1].end
  } else if (index === 0) {
    start = call.expression.end + 1
  } else {
    start = args[index - 1].end
  }
  while (start < position && /\s/.test(mainContent[start] ?? '')) start++
  return start
}

/**
 * Append the literal values of a type (unions are flattened) to `out`, keeping
 * `seen` free of duplicates. Mirrors how tsserver suggests literal completions
 * in argument positions.
 */
function collectLiteralOptions(
  type: ts.Type | undefined,
  out: Array<{ kind: string; value: string }>,
  seen: Set<string>,
): void {
  if (!type) return
  if (type.isUnion()) {
    for (const member of type.types) {
      collectLiteralOptions(member, out, seen)
    }
    return
  }
  const flags = type.flags
  let kind: string | null = null
  let values: string[] = []
  if (flags & ts.TypeFlags.StringLiteral) {
    kind = 'string'
    values = [type.value]
  } else if (flags & ts.TypeFlags.NumberLiteral) {
    kind = 'number'
    values = [String(type.value)]
  } else if (flags & ts.TypeFlags.BooleanLiteral) {
    // `boolean` itself is a union of these two literals in current TS.
    kind = 'boolean'
    values = [type.intrinsicName === 'false' ? 'false' : 'true']
  } else if (flags & ts.TypeFlags.Boolean) {
    kind = 'boolean'
    values = ['true', 'false']
  } else if (flags & (ts.TypeFlags.EnumLiteral | ts.TypeFlags.Enum)) {
    kind = 'enum'
    values = [type.value ?? type.symbol?.name]
  }
  if (kind == null) return
  for (const value of values) {
    const key = `${kind}\u0000${value}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push({ kind, value })
  }
}

/* ------------------------------ handlers ------------------------------ */

function handle(method: string, params: unknown): unknown {
  switch (method) {
    case 'setMainFile': {
      const { content } = params as { content: string }
      if (content === mainContent) return undefined
      mainContent = content
      mainVersion++
      return undefined
    }

    case 'addExtraLib': {
      const { uri, content } = params as { uri: string; content: string }
      extraLibs.set(uri, content)
      return undefined
    }

    case 'removeExtraLib': {
      const { uri } = params as { uri: string }
      extraLibs.delete(uri)
      return undefined
    }

    case 'clearExtraLibs': {
      extraLibs.clear()
      return undefined
    }

    case 'getModuleImports': {
      const { fileName, content } = params as {
        fileName: string
        content: string
      }
      const sourceFile = ts.createSourceFile(
        fileName,
        content,
        ts.ScriptTarget.ESNext,
        true,
        ts.ScriptKind.TS,
      )
      const imports: Array<{ module: string; start: number; end: number }> = []
      const visit = (node: ts.Node): void => {
        if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
          const moduleSpecifier = node.moduleSpecifier
          if (moduleSpecifier && ts.isStringLiteral(moduleSpecifier)) {
            imports.push({
              module: moduleSpecifier.text,
              start: node.getStart(sourceFile),
              end: node.getEnd(),
            })
          }
        }
        ts.forEachChild(node, visit)
      }
      visit(sourceFile)
      return imports
    }

    case 'getCompletionsAtPosition': {
      const { position } = params as { position: number }
      const info = getLanguageService().getCompletionsAtPosition(
        MAIN_FILE,
        position,
        { includeCompletionsForModuleExports: true },
      )
      if (!info) return undefined
      return {
        entries: info.entries.map((entry) => ({
          name: entry.name,
          kind: entry.kind,
          kindModifiers: entry.kindModifiers,
          sortText: entry.sortText,
          insertText: entry.insertText,
          replacementSpan: entry.replacementSpan
            ? textSpan(entry.replacementSpan)
            : undefined,
          data: entry.data,
          source: entry.source,
        })),
      }
    }

    case 'getCompletionEntryDetails': {
      const { position, entryName, source, data } = params as {
        position: number
        entryName: string
        source?: string
        data?: ts.CompletionEntryData
      }
      try {
        const details = getLanguageService().getCompletionEntryDetails(
          MAIN_FILE,
          position,
          entryName,
          formatOptions,
          source,
          {},
          data,
        )
        if (!details) return undefined
        return {
          name: details.name,
          kind: details.kind,
          kindModifiers: details.kindModifiers,
          displayParts: quickInfoDisplay(details.displayParts),
          documentation: symbolDisplay(details.documentation),
          source: details.source,
          codeActions: details.codeActions?.map((action) => ({
            description: action.description,
            changes: action.changes.map((change) => ({
              fileName: change.fileName,
              textChanges: change.textChanges.map((textChange) => ({
                span: textSpan(textChange.span),
                newText: textChange.newText,
              })),
            })),
          })),
        }
      } catch {
        return undefined
      }
    }

    case 'getQuickInfoAtPosition': {
      const { position } = params as { position: number }
      const info = getLanguageService().getQuickInfoAtPosition(
        MAIN_FILE,
        position,
      )
      if (!info) return undefined
      return {
        kind: info.kind,
        kindModifiers: info.kindModifiers,
        displayParts: quickInfoDisplay(info.displayParts),
        documentation: symbolDisplay(info.documentation),
        start: info.textSpan.start,
        length: info.textSpan.length,
      }
    }

    case 'getArgumentOptions': {
      const { position } = params as { position: number }
      return argumentOptions(position)
    }

    case 'getDefinitionAtPosition': {
      const { position } = params as { position: number }
      const definitions = getLanguageService().getDefinitionAtPosition(
        MAIN_FILE,
        position,
      )
      return definitions?.map((definition) => ({
        fileName: definition.fileName,
        start: definition.textSpan.start,
        end: definition.textSpan.start + definition.textSpan.length,
      }))
    }

    case 'getReferencesAtPosition': {
      const { position } = params as { position: number }
      const symbols = getLanguageService().findReferences(MAIN_FILE, position)
      return symbols?.flatMap((symbol) =>
        symbol.references.map((reference) => ({
          fileName: reference.fileName,
          start: reference.textSpan.start,
          end: reference.textSpan.start + reference.textSpan.length,
          isDefinition: reference.isDefinition,
        })),
      )
    }

    case 'getRenameInfo': {
      const { position } = params as { position: number }
      const info = getLanguageService().getRenameInfo(MAIN_FILE, position, {})
      if (!info.canRename) {
        return {
          canRename: false,
          localizedErrorMessage: info.localizedErrorMessage,
        }
      }
      return {
        canRename: true,
        displayName: info.displayName,
        fullDisplayName: info.fullDisplayName,
        kind: info.kind,
        kindModifiers: info.kindModifiers,
        triggerSpan: textSpan(info.triggerSpan),
      }
    }

    case 'findRenameLocations': {
      const { position } = params as { position: number }
      const locations = getLanguageService().findRenameLocations(
        MAIN_FILE,
        position,
        false,
        false,
        true,
      )
      return locations?.map((location) => ({
        fileName: location.fileName,
        start: location.textSpan.start,
        end: location.textSpan.start + location.textSpan.length,
      }))
    }

    case 'getFormattingEditsForDocument': {
      const edits = getLanguageService().getFormattingEditsForDocument(
        MAIN_FILE,
        formatOptions,
      )
      return (edits ?? []).map(
        (edit): TextChangeResult => ({
          span: textSpan(edit.span),
          newText: edit.newText,
        }),
      )
    }

    case 'getDiagnostics': {
      const ls = getLanguageService()
      const diagnostics = [
        ...ls.getSyntacticDiagnostics(MAIN_FILE),
        ...ls.getSemanticDiagnostics(MAIN_FILE),
      ]
      const result: Array<{
        code: number
        message: string
        severity: 'error' | 'warning' | 'info'
        start: number
        length: number
      }> = []
      for (const diagnostic of diagnostics) {
        if (DIAGNOSTIC_CODES_TO_IGNORE.includes(diagnostic.code)) continue
        if (diagnostic.start === undefined) continue
        const category = diagnostic.category
        const severity =
          category === ts.DiagnosticCategory.Error
            ? 'error'
            : category === ts.DiagnosticCategory.Warning
              ? 'warning'
              : 'info'
        result.push({
          code: diagnostic.code,
          message: ts.flattenDiagnosticMessageText(
            diagnostic.messageText,
            '\n',
          ),
          severity,
          start: diagnostic.start,
          length: diagnostic.length ?? 0,
        })
      }
      return result
    }

    default:
      throw new Error(`Unknown method: ${method}`)
  }
}

self.onmessage = (event: MessageEvent<RequestMessage>) => {
  const { id, method, params } = event.data
  try {
    const result = handle(method, params)
    const response: ResponseMessage = { id, result }
    self.postMessage(response)
  } catch (error) {
    const response: ResponseMessage = {
      id,
      error: error instanceof Error ? error.message : String(error),
    }
    self.postMessage(response)
  }
}
