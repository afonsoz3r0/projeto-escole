// Avaliador de fórmulas proposicionais para as tabelas de verdade.
// Sintaxe ASCII: ~ (não), & (e), | (ou), -> (implica), <-> (equivale), ^ (xor), parênteses.
// Precedência (slides 67): ~ , & , | , -> , <->   (^ ao nível de |).

type Node =
  | { t: 'var'; name: string }
  | { t: 'const'; v: boolean }
  | { t: 'not'; a: Node }
  | { t: 'bin'; op: '&' | '|' | '^' | '->' | '<->'; a: Node; b: Node }

function tokenize(s: string): string[] {
  const out: string[] = []
  let i = 0
  while (i < s.length) {
    const c = s[i]
    if (/\s/.test(c)) { i++; continue }
    if (s.startsWith('<->', i)) { out.push('<->'); i += 3; continue }
    if (s.startsWith('->', i)) { out.push('->'); i += 2; continue }
    if ('~&|^()'.includes(c)) { out.push(c); i++; continue }
    const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(s.slice(i))
    if (m) { out.push(m[0]); i += m[0].length; continue }
    throw new Error(`Símbolo inesperado '${c}' em "${s}"`)
  }
  return out
}

export function parse(src: string): Node {
  const toks = tokenize(src)
  let p = 0
  const peek = () => toks[p]
  const eat = (x?: string) => {
    const t = toks[p++]
    if (x && t !== x) throw new Error(`Esperava '${x}' em "${src}"`)
    return t
  }
  const levels: string[][] = [['<->'], ['->'], ['|', '^'], ['&']]
  function parseLevel(l: number): Node {
    if (l === levels.length) return parseUnary()
    let left = parseLevel(l + 1)
    if (levels[l][0] === '->') {
      // associativa à direita
      if (peek() === '->') { eat(); const right = parseLevel(l); return { t: 'bin', op: '->', a: left, b: right } }
      return left
    }
    while (levels[l].includes(peek())) {
      const op = eat() as '&' | '|' | '^' | '<->'
      const right = parseLevel(l + 1)
      left = { t: 'bin', op, a: left, b: right }
    }
    return left
  }
  function parseUnary(): Node {
    const t = peek()
    if (t === '~') { eat(); return { t: 'not', a: parseUnary() } }
    if (t === '(') { eat(); const e = parseLevel(0); eat(')'); return e }
    if (t === 'V' || t === 'T') { eat(); return { t: 'const', v: true } }
    if (t === 'F') { eat(); return { t: 'const', v: false } }
    if (t && /^[A-Za-z_]/.test(t)) { eat(); return { t: 'var', name: t } }
    throw new Error(`Fórmula inválida: "${src}"`)
  }
  const e = parseLevel(0)
  if (p !== toks.length) throw new Error(`Sobrou texto em "${src}"`)
  return e
}

export function evaluate(n: Node, env: Record<string, boolean>): boolean {
  switch (n.t) {
    case 'var':
      if (!(n.name in env)) throw new Error(`Variável desconhecida ${n.name}`)
      return env[n.name]
    case 'const': return n.v
    case 'not': return !evaluate(n.a, env)
    case 'bin': {
      const a = evaluate(n.a, env), b = evaluate(n.b, env)
      switch (n.op) {
        case '&': return a && b
        case '|': return a || b
        case '^': return a !== b
        case '->': return !a || b
        case '<->': return a === b
      }
    }
  }
}

/** Linhas pela ordem dos slides: V V, V F, F V, F F. */
export function rows(vars: string[]): Record<string, boolean>[] {
  const n = vars.length
  const out: Record<string, boolean>[] = []
  for (let i = 0; i < 2 ** n; i++) {
    const env: Record<string, boolean> = {}
    vars.forEach((v, k) => { env[v] = ((i >> (n - 1 - k)) & 1) === 0 })
    out.push(env)
  }
  return out
}
