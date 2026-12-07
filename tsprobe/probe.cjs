// Prototype the worker-side "argument options" algorithm (temp file)
const ts = require('typescript')

const FILE = 'probe.ts'
const SCRIPT = `declare function useParam(
  type: 'boolean' | 'integer' | 'float' | 'range-slider' | 'seed',
  defaults?: { seed?: number },
): number
declare function ov(
  type: 'aaa' | 'bbb',
  o?: { x?: number },
): number
declare function ov(type: boolean, o?: { y?: number }): number
declare function ov(type: 'ccc', o: { z?: number }): number
declare function drawStroke(weight: number, color: 'red' | 'green' | 'blue'): void
declare function setFlag(on: boolean): void
declare function setMode(m: Mode): void
declare enum Mode { Plain, Bold }
declare function takesObj(o: { seed?: number }): void

useParam()
useParam('rangemid')
useParam('')
useParam('x', { seed: 1 })
ov()
ov('bb')
ov(tr)
nov(x, )
drawStroke(4, )
drawStroke(4, 'remid')
drawStroke(4, )withJunk
setFlag()
setFlag(tru)
setMode()
takesObj({ seed: })
takesObj({ })
useParam('outer', inner())
`

/* ---------------- minimal host + program ---------------- */
const options = {
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  allowNonTsExtensions: true,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  noEmit: true,
}
const host = ts.createCompilerHost(options)
const origGs = host.getSourceFile.bind(host)
host.getSourceFile = (f, lv, onError, create) =>
  f === FILE ? ts.createSourceFile(f, SCRIPT, lv, true) : origGs(f, lv, onError, create)
host.fileExists = (f) => f === FILE || ts.sys.fileExists(f)
host.readFile = (f) => (f === FILE ? SCRIPT : ts.sys.readFile(f))
host.getScriptFileNames = () => [FILE]
const program = ts.createProgram([FILE], options, host)
const checker = program.getTypeChecker()
const sf = program.getSourceFile(FILE)

/* ---------------- algorithm under test ---------------- */
function findCall(node, pos) {
  // innermost CallExpression whose argument region contains pos
  let best = null
  function visit(n) {
    if (!n) return
    if (ts.isCallExpression(n)) {
      const regionEnd = n.end
      const regionStart = n.expression.end
      if (pos >= regionStart && pos < regionEnd) {
        best = n // keep descending; later (deeper) calls overwrite
      }
    }
    ts.forEachChild(n, visit)
  }
  visit(node)
  return best
}

function argIndexAt(call, pos) {
  const args = call.arguments
  let index = 0
  for (const arg of args) {
    if (pos < arg.getStart(sf)) return index
    if (pos <= arg.end) return index
    index++
  }
  return args.length
}

function slotStart(call, index, pos) {
  const args = call.arguments
  let start
  if (args.length === 0) {
    // empty arg list: start right after the open paren
    start = call.expression.end + 1
  } else if (index >= args.length) {
    start = args[args.length - 1].end
  } else {
    start = index === 0 ? call.expression.end + 1 : args[index - 1].end
  }
  // skip whitespace
  while (start < pos && /\s/.test(SCRIPT[start])) start++
  return start
}

function collectLiterals(t, out) {
  if (!t) return
  if (t.isUnion()) {
    for (const m of t.types) collectLiterals(m, out)
    return
  }
  const f = t.flags
  if (f & ts.TypeFlags.StringLiteral) out.push({ kind: 'string', value: t.value })
  else if (f & ts.TypeFlags.NumberLiteral) out.push({ kind: 'number', value: String(t.value) })
  else if (f & ts.TypeFlags.BooleanLiteral) out.push({ kind: 'boolean', value: t.intrinsicName === 'false' ? 'false' : 'true' })
  else if (f & ts.TypeFlags.Boolean) { out.push({ kind: 'boolean', value: 'true' }, { kind: 'boolean', value: 'false' }) }
  else if (f & (ts.TypeFlags.EnumLiteral | ts.TypeFlags.Enum)) out.push({ kind: 'enum', value: t.value ?? t.symbol?.name })
}

function argOptions(pos) {
  const call = findCall(sf, pos)
  const dbg = (m) => process.env.DEBUG && console.log('  debug:', m)
  if (!call) { dbg('no call'); return null }
  const index = argIndexAt(call, pos)
  const args = call.arguments
  const arg = args[index]
  dbg('call', JSON.stringify(SCRIPT.slice(call.getStart(sf), call.end)), 'index', index, 'arg?', arg ? JSON.stringify(SCRIPT.slice(arg.getStart(sf), arg.end)) : 'hole')
  // Only offer literal options when editing a string slot (typed or unterminated)
  // or an empty slot; anything else falls back to normal completion.
  const inString = arg != null && ts.isStringLiteral(arg) && pos >= arg.getStart(sf) && pos <= arg.end + 1
  const inGap = arg == null || pos <= arg.getStart(sf) || pos > arg.end
  if (!inString && !inGap) { dbg('not a string/gap slot'); return null }
  const sigs = checker.getTypeAtLocation(call.expression).getCallSignatures()
  const dbgSigs = (m) => process.env.DEBUG && console.log('  debug:', m)
  if (sigs.length === 0) { dbgSigs('no call signatures'); return null }
  const out = []
  for (const sig of sigs) {
    const params = sig.getParameters()
    if (params.length === 0) continue
    const param = params[Math.min(index, params.length - 1)]
    const t = checker.getTypeOfSymbolAtLocation(param, call)
    if (process.env.DEBUG) {
      console.log('  debug: sig', sig.getDeclaration() ? sig.getDeclaration().kind : '?', 'index', index, 'params', params.map((p) => p.name))
      console.log('  debug: type flags', t.flags.toString(2), 'isUnion', t.isUnion(), checker.typeToString(t))
    }
    collectLiterals(t, out)
  }
  const seen = new Set()
  const options = out.filter((o) => {
    const k = o.kind + '\u0000' + o.value
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
  if (options.length === 0) return null
  const from = inString && arg != null ? arg.getStart(sf) : slotStart(call, index, pos)
  return { argIndex: index, from, options }
}

/* ---------------- run probes ---------------- */
function find(needle, atLeast = 0) {
  const p = SCRIPT.indexOf(needle, atLeast)
  if (p < 0) throw new Error('not found: ' + needle)
  return p
}

const probes = [
  ['useParam() gap', find('useParam()') + 9],
  ["useParam('rangemid') mid-string", find('useParam(\'rangemid\')') + 12],
  ["useParam('') after quote", find('useParam(\'\')') + 10],
  ["useParam('') at quote", find('useParam(\'\')') + 9],
  ["useParam('x', {|}) inside obj arg", find('useParam(\'x\', { seed: 1 })') + 15],
  ['ov() gap (overloads)', find('ov()') + 3],
  ["ov('bb') mid-string", find('ov(\'bb\')') + 5],
  ['ov(tru) partial ident', find('ov(tr)') + 4],
  ['nov(x, ) unresolved callee', find('nov(x, )') + 7],
  ['drawStroke(4, ) gap2', find('drawStroke(4, )') + 13],
  ["drawStroke(4, 'remid') mid-string", find("drawStroke(4, 'remid')") + 15],
  ['setFlag() gap', find('setFlag()') + 8],
  ['setFlag(tru) partial ident', find('setFlag(tru)') + 10],
  ['setMode() gap', find('setMode()') + 8],
  ['takesObj({ seed: }) inside obj', find('takesObj({ seed: })') + 19],
]
probes.pop()
for (const [label, posRaw] of probes) {
  const pos = posRaw
  console.log('='.repeat(70))
  console.log('PROBE:', label, 'offset', pos, '|', JSON.stringify(SCRIPT.slice(Math.max(0, pos - 14), pos + 10)))
  const r = argOptions(pos)
  console.log('  result:', r ? JSON.stringify(r) : '(null → fallback)')
}