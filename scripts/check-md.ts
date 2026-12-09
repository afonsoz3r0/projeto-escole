// Verifica todo o conteúdo: YAML válido, campos obrigatórios, fórmulas KaTeX sem erros,
// tabelas de verdade com expressões válidas e referências do top 10 / plano.
// Uso: npm run check
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import katex from 'katex'
import { parse, parseDocument } from 'yaml'
import { parse as parseLogic } from '../src/md/lib/logic.ts'
import { MACROS } from '../src/md/lib/macros.ts'

const root = join(import.meta.dirname, '..', 'content', 'md')
let errors = 0, formulas = 0
const err = (where: string, msg: string) => { errors++; console.error(`✗ ${where}: ${msg}`) }

function checkMath(text: unknown, where: string) {
  if (typeof text !== 'string') return
  // $$...$$ primeiro, depois $...$
  const display = [...text.matchAll(/\$\$([\s\S]+?)\$\$/g)].map((m) => m[1])
  const rest = text.replace(/\$\$[\s\S]+?\$\$/g, '')
  const dollars = (rest.match(/\$/g) ?? []).length
  if (dollars % 2) err(where, `número ímpar de $ em: ${rest.slice(0, 80)}`)
  const inline = [...rest.matchAll(/\$([^$]+)\$/g)].map((m) => m[1])
  for (const f of [...display, ...inline]) {
    formulas++
    try { katex.renderToString(f, { throwOnError: true, strict: 'ignore', macros: { ...MACROS } }) }
    catch (e) { err(where, `KaTeX: ${(e as Error).message.split('\n')[0]}  ⟵  ${f}`) }
  }
}

function walk(v: unknown, where: string) {
  if (typeof v === 'string') checkMath(v, where)
  else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${where}[${i}]`))
  else if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>
    if (o.type === 'truthtable') {
      for (const c of o.cols as { expr: string }[]) { try { parseLogic(c.expr) } catch (e) { err(where, (e as Error).message) } }
    }
    if (o.type === 'semtree') { try { parseLogic(o.expr as string) } catch (e) { err(where, (e as Error).message) } }
    for (const [k, x] of Object.entries(o)) if (k !== 'tex' && k !== 'value' && k !== 'expr' && k !== 're') walk(x, `${where}.${k}`)
    if (typeof o.tex === 'string') {
      formulas++
      try { katex.renderToString(o.tex, { throwOnError: true, strict: 'ignore', macros: { ...MACROS } }) } catch (e) { err(where, `KaTeX: ${(e as Error).message.split('\n')[0]}`) }
    }
  }
}

const ids = new Set<string>(), topicIds = new Set<string>()
let receitaIds = new Set<string>()
const files = readdirSync(join(root, 'temas')).filter((f) => f.endsWith('.yaml')).sort()
for (const f of files) {
  let t: any
  const doc = parseDocument(readFileSync(join(root, 'temas', f), 'utf8'))
  if (doc.errors.length) { doc.errors.forEach((e) => err(f, `YAML inválido: ${e.message.split('\n')[0]}`)); continue }
  t = doc.toJS()
  topicIds.add(t.id)
  for (const k of ['id', 'order', 'title', 'short', 'oneLiner', 'intuition', 'formal', 'example', 'mistakes', 'notebook', 'quiz', 'exercises']) if (t[k] === undefined) err(f, `falta o campo ${k}`)
  if (t.quiz?.length < 3 || t.quiz?.length > 5) err(f, `mini-quiz deve ter 3 a 5 perguntas (tem ${t.quiz?.length})`)
  if (t.exercises?.length < 8) err(f, `precisa de pelo menos 8 exercícios (tem ${t.exercises?.length})`)
  for (const q of [...(t.quiz ?? []), ...(t.bank ?? [])]) {
    if (q.type !== 'input' && (q.correct < 0 || q.correct >= q.options?.length)) err(f, `pergunta com 'correct' inválido: ${q.q}`)
  }
  for (const e of t.exercises ?? []) {
    if (ids.has(e.id)) err(f, `id repetido ${e.id}`)
    ids.add(e.id)
    for (const k of ['statement', 'hint1', 'hint2', 'solution']) if (!e[k]) err(f, `exercício ${e.id} sem ${k}`)
  }
  walk(t, f)
  console.log(`✓ ${f}: ${t.exercises?.length} exercícios, ${t.quiz?.length}+${t.bank?.length ?? 0} perguntas`)
}

for (const f of ['formulario.yaml', 'top10.yaml', 'plano.yaml', 'simbolos.yaml', 'decorar.yaml', 'frequencias.yaml', 'receitas.yaml', 'foco.yaml']) {
  try {
    const d = parse(readFileSync(join(root, f), 'utf8'))
    walk(d, f)
    if (f === 'top10.yaml') for (const it of d) if (!ids.has(it.exercise)) err(f, `exercício ${it.exercise} não existe`)
    if (f === 'simbolos.yaml') for (const g of d) for (const it of g.itens) { if (it.re) { try { new RegExp(it.re) } catch { err(f, `regex inválida em ${it.nome}`) } } }
    if (f === 'decorar.yaml') { for (const dk of d) if (!topicIds.has(dk.tema)) err(f, `tema ${dk.tema} não existe`); console.log(`✓ decorar.yaml: ${d.reduce((n: number, x: any) => n + x.cartoes.length, 0)} cartões`) }
    if (f === 'simbolos.yaml') console.log(`✓ simbolos.yaml: ${d.reduce((n: number, x: any) => n + x.itens.length, 0)} símbolos e palavras`)
    if (f === 'frequencias.yaml') {
      for (const a of d.analise) for (const id of a.temas) if (!topicIds.has(id)) err(f, `tema ${id} não existe`)
      for (const p of d.provas) {
        let tot = 0
        for (const q of p.questoes) for (const a of q.alineas) { tot += a.cot; if (a.tema && !topicIds.has(a.tema)) err(f, `${p.id}: tema ${a.tema} não existe`); if (!a.resolucao?.length) err(f, `${p.id} ${q.n}${a.n}: sem resolução`) }
        if (Math.abs(tot - (p.somaCot ?? 20)) > 1e-9) err(f, `${p.id}: cotações somam ${tot}, não 20`)
        console.log(`✓ frequencias.yaml: ${p.id} (${p.questoes.length} perguntas, ${tot} valores)`)
      }
    }
    if (f === 'receitas.yaml') {
      const rids = new Set<string>()
      for (const r of d) {
        if (rids.has(r.id)) err(f, `receita repetida ${r.id}`)
        rids.add(r.id)
        if (!topicIds.has(r.tema)) err(f, `${r.id}: tema ${r.tema} não existe`)
        for (const k of ['titulo', 'quando', 'frase', 'passos', 'exemplos', 'checklist']) if (!r[k]) err(f, `${r.id}: falta ${k}`)
        for (const e of r.exercicios ?? []) if (!ids.has(e)) err(f, `${r.id}: exercício ${e} não existe`)
        for (const q of r.treino ?? []) if (q.type !== 'input' && (q.correct < 0 || q.correct >= q.options?.length)) err(f, `${r.id}: treino com 'correct' inválido`)
      }
      receitaIds = rids
      console.log(`✓ receitas.yaml: ${d.length} receitas`)
    }
    if (f === 'foco.yaml') {
      const seen = new Set<string>()
      for (const t of d.temas) {
        seen.add(t.id)
        if (!topicIds.has(t.id)) err(f, `tema ${t.id} não existe`)
        for (const p of t.precisa) if (!topicIds.has(p.id)) err(f, `${t.id}: pré-requisito ${p.id} não existe`)
      }
      for (const id of topicIds) if (!seen.has(id)) err(f, `falta o tema ${id}`)
      for (const h of d.hoje) {
        for (const id of h.temas) if (!topicIds.has(id)) err(f, `hoje: tema ${id} não existe`)
        for (const id of h.receitas ?? []) if (!receitaIds.has(id)) err(f, `hoje: receita ${id} não existe`)
      }
      console.log(`✓ foco.yaml: ${d.temas.length} temas, ${d.hoje.length} blocos para hoje`)
    }
    if (f === 'plano.yaml') for (const s of d.steps) for (const id of s.topics) if (!topicIds.has(id)) err(f, `tema ${id} não existe`)
  } catch (e) { err(f, (e as Error).message) }
}

console.log(`\n${files.length} temas, ${ids.size} exercícios, ${formulas} fórmulas verificadas.`)
if (errors) { console.error(`\n${errors} erro(s).`); process.exit(1) } else console.log('Tudo OK ✓')
