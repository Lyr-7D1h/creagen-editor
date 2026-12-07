// Validate accessing the program through the language service (like TsCMWorker will)
const ts = require('typescript')

const FILE = 'probe.ts'
const SCRIPT = `declare function useParam(type: 'boolean' | 'integer' | 'seed'): number
declare function setMode(m: Mode): void
declare enum Mode { Plain, Bold }
useParam('ra)
useParam()
setMode()
`

const options = {
  target: ts.ScriptTarget.ESNext,
  allowNonTsExtensions: true,
  noEmit: true,
}

const host = {
  getCompilationSettings: () => options,
  getScriptFileNames: () => [FILE],
  getScriptVersion: (f) => (f === FILE ? '2' : '1'),
  getScriptSnapshot: (f) =>
    f === FILE ? ts.ScriptSnapshot.fromString(SCRIPT) : undefined,
  getCurrentDirectory: () => '/',
  getDefaultLibFileName: () => 'lib.d.ts',
  fileExists: (f) => f === FILE,
  readFile: (f) => (f === FILE ? SCRIPT : undefined),
  readDirectory: () => [],
  getDirectories: () => [],
  directoryExists: () => false,
  getNewLine: () => '\n',
  useCaseSensitiveFileNames: () => true,
}

const ls = ts.createLanguageService(host)

// fresh content bump
const NEW_SCRIPT = SCRIPT.replace("useParam('ra)", "useParam('see)")
host.getScriptSnapshot = (f) =>
  f === FILE ? ts.ScriptSnapshot.fromString(NEW_SCRIPT) : undefined
host.readFile = (f) => (f === FILE ? NEW_SCRIPT : undefined)
host.getScriptVersion = (f) => (f === FILE ? '3' : '1')

const program = ls.getProgram()
console.log('program ok:', !!program)
const sf = program.getSourceFile(FILE)
console.log('sourceFile text:', JSON.stringify(sf.text.slice(0, 40)))
const checker = program.getTypeChecker()

// find useParam call
let call = null
const visit = (n) => {
  if (ts.isCallExpression(n) && n.expression.getText(sf) === 'useParam') call = n
  ts.forEachChild(n, visit)
}
visit(sf)
console.log('call found:', !!call)
if (call) {
  const index = 0
  const sigs = checker.getTypeAtLocation(call.expression).getCallSignatures()
  console.log('signatures:', sigs.length)
  const param = sigs[0].getParameters()[index]
  const t = checker.getTypeOfSymbolAtLocation(param, call)
  console.log('param type:', checker.typeToString(t), 'isUnion:', t.isUnion())
  console.log('members:', t.isUnion() ? t.types.map((m) => ({ v: m.value, s: m.symbol && m.symbol.name, f: m.flags })) : 'n/a')
}