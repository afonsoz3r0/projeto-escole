// Pequeno interpretador de expressões matemáticas, para desenhar gráficos e domínios.
// Sintaxe: + - * / ^, parênteses, variáveis (x, y, …), constantes pi e e,
// funções sin cos tan cot asin acos atan acot sqrt cbrt ln log exp abs sign.
// Exemplos: "asin(4*x) - 5*pi/6", "x^2 + y^2 - 1", "sqrt(x - 1)".

type Node =
  | { k: 'n'; v: number }
  | { k: 'v'; name: string }
  | { k: 'u'; op: '-'; a: Node }
  | { k: 'b'; op: '+' | '-' | '*' | '/' | '^'; a: Node; b: Node }
  | { k: 'f'; name: string; a: Node }

const FN: Record<string, (x: number) => number> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, tg: Math.tan,
  cot: (x) => 1 / Math.tan(x), cotg: (x) => 1 / Math.tan(x),
  asin: Math.asin, arcsen: Math.asin, acos: Math.acos, arccos: Math.acos,
  atan: Math.atan, arctg: Math.atan, acot: (x) => Math.PI / 2 - Math.atan(x), arccotg: (x) => Math.PI / 2 - Math.atan(x),
  sqrt: Math.sqrt, cbrt: Math.cbrt, ln: Math.log, log: Math.log, exp: Math.exp, abs: Math.abs, sign: Math.sign,
}

function tokenize(s: string): string[] {
  const out: string[] = []
  const re = /\s*(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|[A-Za-z_]\w*|\*\*|[-+*/^(),<>=!]=?|.)/gy
  let m: RegExpExecArray | null
  while ((m = re.exec(s)) && m[0] !== '') if (m[1].trim()) out.push(m[1] === '**' ? '^' : m[1])
  return out
}

function parse(src: string): Node {
  const t = tokenize(src)
  let i = 0
  const peek = () => t[i]
  const eat = (x?: string) => { const v = t[i++]; if (x && v !== x) throw new Error(`Esperava "${x}" em "${src}"`); return v }
  function expr(): Node { let a = term(); while (peek() === '+' || peek() === '-') { const op = eat() as '+' | '-'; a = { k: 'b', op, a, b: term() } } return a }
  function term(): Node { let a = unary(); while (peek() === '*' || peek() === '/') { const op = eat() as '*' | '/'; a = { k: 'b', op, a, b: unary() } } return a }
  function unary(): Node { if (peek() === '-') { eat(); return { k: 'u', op: '-', a: unary() } } if (peek() === '+') { eat(); return unary() } return power() }
  function power(): Node { const a = atom(); if (peek() === '^') { eat(); return { k: 'b', op: '^', a, b: unary() } } return a }
  function atom(): Node {
    const x = eat()
    if (x === undefined) throw new Error(`Expressão incompleta: "${src}"`)
    if (x === '(') { const a = expr(); eat(')'); return a }
    if (/^[\d.]/.test(x)) return { k: 'n', v: parseFloat(x) }
    if (/^[A-Za-z_]/.test(x)) {
      if (peek() === '(' && FN[x]) { eat('('); const a = expr(); eat(')'); return { k: 'f', name: x, a } }
      if (x === 'pi') return { k: 'n', v: Math.PI }
      if (x === 'e') return { k: 'n', v: Math.E }
      return { k: 'v', name: x }
    }
    throw new Error(`Símbolo inesperado "${x}" em "${src}"`)
  }
  const n = expr()
  if (i < t.length) throw new Error(`Sobra "${t.slice(i).join('')}" em "${src}"`)
  return n
}

function ev(n: Node, env: Record<string, number>): number {
  switch (n.k) {
    case 'n': return n.v
    case 'v': return env[n.name] ?? NaN
    case 'u': return -ev(n.a, env)
    case 'f': return FN[n.name](ev(n.a, env))
    case 'b': {
      const a = ev(n.a, env), b = ev(n.b, env)
      switch (n.op) {
        case '+': return a + b
        case '-': return a - b
        case '*': return a * b
        case '/': return a / b
        case '^': {
          // potências de base negativa com expoente fracionário de denominador ímpar (ex.: x^(1/3))
          if (a < 0 && !Number.isInteger(b)) { const q = 1 / b; return Number.isInteger(Math.round(q)) && Math.abs(q - Math.round(q)) < 1e-9 && Math.round(q) % 2 ? -Math.pow(-a, b) : NaN }
          return Math.pow(a, b)
        }
      }
    }
  }
}

const cache = new Map<string, Node>()
/** Compila uma expressão e devolve uma função f(env). */
export function compile(src: string): (env: Record<string, number>) => number {
  let n = cache.get(src)
  if (!n) { n = parse(src); cache.set(src, n) }
  const node = n
  return (env) => ev(node, env)
}

/** Condição do tipo "A >= B", "A > B", "A <= B", "A < B", "A != B", "A = B". */
export function compileCond(src: string): (env: Record<string, number>) => boolean {
  const m = /^(.*?)(>=|<=|!=|>|<|==|=)(.*)$/.exec(src)
  if (!m) { const f = compile(src); return (e) => Number.isFinite(f(e)) }
  const a = compile(m[1]), b = compile(m[3]), op = m[2]
  return (e) => {
    const x = a(e), y = b(e)
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false
    const d = x - y, eps = 1e-9
    switch (op) {
      case '>=': return d >= -eps
      case '<=': return d <= eps
      case '>': return d > eps
      case '<': return d < -eps
      case '!=': return Math.abs(d) > 1e-6
      default: return Math.abs(d) <= 1e-6
    }
  }
}

/** Verifica se uma expressão é válida (usado no verificador de conteúdo). */
export function checkExpr(src: string): string | null {
  try { const m = /^(.*?)(>=|<=|!=|>|<|==|=)(.*)$/.exec(src); if (m) { parse(m[1]); parse(m[3]) } else parse(src); return null } catch (e) { return (e as Error).message }
}
