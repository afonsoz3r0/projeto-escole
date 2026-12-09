// Verifica todo o conteúdo: YAML válido, campos obrigatórios, fórmulas KaTeX sem erros,
// expressões dos gráficos válidas e referências entre ficheiros (temas, testes, programa).
// Uso: npm run check   (ou: tsx scripts/check-content.ts alga)
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import katex from 'katex'
import { parseDocument } from 'yaml'
import { MACROS } from '../src/lib/macros.ts'
import { checkExpr } from '../src/lib/expr.ts'

const disc = process.argv[2] ?? 'am'
const root = join(import.meta.dirname, '..', 'content', disc)
console.log(`— ${disc.toUpperCase()} —`)
let errors = 0, formulas = 0, warnings = 0
const err = (where: string, msg: string) => { errors++; console.error(`✗ ${where}: ${msg}`) }
const warn = (where: string, msg: string) => { warnings++; console.warn(`! ${where}: ${msg}`) }

function tex(f: string, where: string) {
  formulas++
  try { katex.renderToString(f, { throwOnError: true, strict: 'ignore', macros: { ...MACROS } }) }
  catch (e) { err(where, `KaTeX: ${(e as Error).message.split('\n')[0]}  ⟵  ${f}`) }
}
function checkMath(text: string, where: string) {
  const display = [...text.matchAll(/\$\$([\s\S]+?)\$\$/g)].map((m) => m[1])
  const rest = text.replace(/\$\$[\s\S]+?\$\$/g, '')
  if ((rest.match(/\$/g) ?? []).length % 2) err(where, `número ímpar de $ em: ${rest.slice(0, 80)}`)
  for (const f of [...display, ...[...rest.matchAll(/\$([^$]+)\$/g)].map((m) => m[1])]) tex(f, where)
}

function checkDiagram(d: any, where: string) {
  const exprs: string[] = []
  if (d.type === 'plot') exprs.push(...d.fns.map((f: any) => f.expr))
  if (d.type === 'region') { exprs.push(...d.conds); exprs.push(...(d.curves ?? []).map((c: any) => c.expr)) }
  if (d.type === 'contour') exprs.push(d.expr)
  if (d.type === 'signs') for (const r of d.rows) if (r.cells.length !== 2 * d.xs.length - 1) err(where, `quadro de sinais: a linha "${r.label}" tem ${r.cells.length} células, devia ter ${2 * d.xs.length - 1}`)
  for (const e of exprs) { const m = checkExpr(e); if (m) err(where, `expressão do gráfico: ${m}`) }
}

function walk(v: unknown, where: string) {
  if (typeof v === 'string') checkMath(v, where)
  else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${where}[${i}]`))
  else if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>
    if (typeof o.type === 'string' && ['plot', 'region', 'contour', 'signs'].includes(o.type)) checkDiagram(o, where)
    for (const [k, x] of Object.entries(o)) if (!['tex', 'value', 'expr', 'conds', 'id', 'tema', 'topic'].includes(k)) walk(x, `${where}.${k}`)
    if (typeof o.tex === 'string') tex(o.tex, where)
  }
}

function load(file: string): any {
  if (!existsSync(file)) return null
  const doc = parseDocument(readFileSync(file, 'utf8'))
  if (doc.errors.length) { doc.errors.forEach((e) => err(file.split('/').pop()!, `YAML inválido: ${e.message.split('\n')[0]}`)); return null }
  return doc.toJS()
}

/* ---------- temas ---------- */
const exIds = new Set<string>(), topicIds = new Set<string>(), orders = new Set<number>()
for (const f of readdirSync(join(root, 'temas')).filter((f) => f.endsWith('.yaml')).sort()) {
  const t = load(join(root, 'temas', f))
  if (!t) continue
  if (topicIds.has(t.id)) err(f, `id de tema repetido ${t.id}`)
  topicIds.add(t.id)
  if (orders.has(t.order)) err(f, `order repetido ${t.order}`)
  orders.add(t.order)
  for (const k of ['id', 'order', 'chapter', 'section', 'title', 'short', 'minutes', 'oneLiner', 'intuition', 'theory', 'example', 'mistakes', 'quiz', 'exercises']) if (t[k] === undefined) err(f, `falta o campo ${k}`)
  if (disc === 'am' ? ![1, 5].includes(t.chapter) : !(t.chapter >= 1 && t.chapter <= 5)) err(f, disc === 'am' ? 'chapter tem de ser 1 ou 5' : 'chapter tem de ser de 1 a 5')
  if (disc !== 'am' && !String(t.id).startsWith(`${disc}-`)) err(f, `o id do tema tem de começar por "${disc}-" (para não repetir ids de outras disciplinas)`)
  if (t.quiz?.length < 3 || t.quiz?.length > 6) err(f, `mini-quiz deve ter 3 a 6 perguntas (tem ${t.quiz?.length})`)
  if (t.exercises?.length < 5) warn(f, `só tem ${t.exercises?.length} exercícios`)
  for (const q of t.quiz ?? []) if (q.type !== 'input' && (q.correct < 0 || q.correct >= q.options?.length)) err(f, `pergunta com 'correct' inválido: ${q.q}`)
  for (const s of t.example?.steps ?? []) if (!s.body || !s.why) err(f, 'passo do exemplo sem body/why')
  for (const e of t.exercises ?? []) {
    if (exIds.has(e.id)) err(f, `id de exercício repetido ${e.id}`)
    exIds.add(e.id)
    for (const k of ['statement', 'hint1', 'hint2', 'solution']) if (!e[k]) err(f, `exercício ${e.id} sem ${k}`)
    if (![1, 2, 3].includes(e.level)) err(f, `exercício ${e.id} com level inválido`)
  }
  walk(t, f)
  console.log(`✓ ${f}: ${t.exercises?.length} exercícios, ${t.quiz?.length} perguntas`)
}

/* ---------- formulário ---------- */
const form = load(join(root, 'formulario.yaml'))
if (form) {
  walk(form, 'formulario.yaml')
  for (const s of form) if (s.topic && !topicIds.has(s.topic)) err('formulario.yaml', `tema inexistente ${s.topic}`)
  console.log(`✓ formulario.yaml: ${form.length} secções`)
}

/* ---------- testes ---------- */
const provas = load(join(root, 'provas.yaml'))
const provaIds = new Set<string>()
if (provas) {
  walk(provas, 'provas.yaml')
  if (provas.teste.data && !/^\d{4}-\d{2}-\d{2}$/.test(provas.teste.data)) err('provas.yaml', 'teste.data tem de ser AAAA-MM-DD (ou vazio)')
  for (const p of provas.provas) {
    if (provaIds.has(p.id)) err('provas.yaml', `id repetido ${p.id}`)
    provaIds.add(p.id)
    if (!['simulacao', 'antiga'].includes(p.tipo)) err('provas.yaml', `${p.id}: tipo inválido`)
    let tot = 0
    for (const q of p.questoes) for (const a of q.alineas) {
      tot += a.cot
      if (a.tema && !topicIds.has(a.tema)) err('provas.yaml', `${p.id} ${q.n}${a.n}: tema inexistente ${a.tema}`)
      if (!a.resolucao?.length) err('provas.yaml', `${p.id} ${q.n}${a.n}: sem resolução`)
    }
    if (p.tipo === 'simulacao' && Math.abs(tot - 20) > 1e-9) err('provas.yaml', `${p.id}: as cotações somam ${tot}, não 20`)
    console.log(`✓ provas.yaml: ${p.id} (${p.questoes.length} perguntas, ${Math.round(tot * 100) / 100} valores)`)
  }
}

/* ---------- programa ---------- */
const plano = load(join(root, 'plano.yaml'))
if (plano) {
  walk(plano, 'plano.yaml')
  const sids = new Set<string>()
  for (const s of plano.sessoes) {
    if (sids.has(s.id)) err('plano.yaml', `id repetido ${s.id}`)
    sids.add(s.id)
    for (const t of s.temas) if (!topicIds.has(t)) err('plano.yaml', `${s.id}: tema inexistente ${t}`)
    if (s.prova && !provaIds.has(s.prova)) err('plano.yaml', `${s.id}: teste inexistente ${s.prova}`)
  }
  const covered = new Set(plano.sessoes.flatMap((s: any) => s.temas))
  for (const t of topicIds) if (!covered.has(t)) warn('plano.yaml', `o tema ${t} não aparece em nenhum bloco`)
  console.log(`✓ plano.yaml: ${plano.sessoes.length} blocos`)
}

/* ---------- zona Decorar ---------- */
const dec = load(join(root, 'decorar.yaml'))
if (dec) {
  walk(dec, 'decorar.yaml')
  const cids = new Set<string>(), sids2 = new Set<string>()
  for (const s of dec) {
    if (sids2.has(s.id)) err('decorar.yaml', `secção repetida ${s.id}`)
    sids2.add(s.id)
    for (const k of ['titulo', 'emoji', 'porque', 'truques', 'cartoes']) if (!s[k]) err('decorar.yaml', `${s.id} sem ${k}`)
    if (s.tabela) for (const l of s.tabela.linhas) if (l.length !== s.tabela.cab.length) err('decorar.yaml', `${s.id}: linha da tabela com ${l.length} células, o cabeçalho tem ${s.tabela.cab.length}`)
    for (const c of s.cartoes ?? []) {
      if (cids.has(c.id)) err('decorar.yaml', `cartão repetido ${c.id}`)
      cids.add(c.id)
      if (!c.frente || !c.verso) err('decorar.yaml', `cartão ${c.id} incompleto`)
    }
  }
  console.log(`✓ decorar.yaml: ${dec.length} secções, ${cids.size} cartões`)
}

console.log(`\n${topicIds.size} temas, ${exIds.size} exercícios, ${formulas} fórmulas verificadas.`)
if (warnings) console.log(`${warnings} aviso(s).`)
if (errors) { console.error(`\n${errors} erro(s).`); process.exit(1) }
console.log('Tudo OK ✓')
