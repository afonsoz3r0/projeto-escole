import { parse } from 'yaml'
import type { Card, Deck, Foco, Frequencias, FormulaSection, PlanStep, Receita, SymbolGroup, SymbolItem, Topic, Top10Item, Exercise } from './types'

// Todos os temas: basta criar um novo ficheiro .yaml em content/temas/ e aparece no site.
const topicFiles = import.meta.glob('../../../content/md/temas/*.yaml', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

/** Erros de YAML (ex.: depois de editares um ficheiro). O site mostra-os num aviso em vez de ficar em branco. */
export const contentErrors: string[] = []

/**
 * Temas escondidos do site (não saem na próxima frequência). Os ficheiros continuam em content/temas/.
 * Para voltarem a aparecer (ex.: 2.º teste), basta tirar o id desta lista.
 */
export const TEMAS_ESCONDIDOS: string[] = ['formas-normais']
const visivel = (id?: string) => !id || !TEMAS_ESCONDIDOS.includes(id)

/** Texto original de cada tema (para detetar que símbolos aparecem nele). */
export const topicRaw: Record<string, string> = {}

export const topics: Topic[] = Object.entries(topicFiles)
  .flatMap(([file, raw]) => {
    try {
      const t = parse(raw) as Topic
      topicRaw[t.id] = raw
      return visivel(t.id) ? [t] : []
    } catch (e) {
      contentErrors.push(`${file.split('/').pop()}: ${(e as Error).message.split('\n')[0]}`)
      return []
    }
  })
  .sort((a, b) => a.order - b.order)

export const topicById = (id: string) => topics.find((t) => t.id === id)

import formularioRaw from '../../../content/md/formulario.yaml?raw'
import top10Raw from '../../../content/md/top10.yaml?raw'
import planoRaw from '../../../content/md/plano.yaml?raw'
import simbolosRaw from '../../../content/md/simbolos.yaml?raw'
import decorarRaw from '../../../content/md/decorar.yaml?raw'
import frequenciasRaw from '../../../content/md/frequencias.yaml?raw'

function safe<T>(name: string, raw: string, fallback: T): T {
  try { return parse(raw) as T } catch (e) { contentErrors.push(`${name}: ${(e as Error).message.split('\n')[0]}`); return fallback }
}
export const formulario = safe<FormulaSection[]>('formulario.yaml', formularioRaw, [])
export const top10 = safe<Top10Item[]>('top10.yaml', top10Raw, [])
export const plano = safe('plano.yaml', planoRaw, { intro: '', steps: [] as PlanStep[], tips: [] as string[] })

export function findExercise(id: string): { topic: Topic; exercise: Exercise } | undefined {
  for (const t of topics) {
    const e = t.exercises.find((x) => x.id === id)
    if (e) return { topic: t, exercise: e }
  }
}

export const levelName = { 1: 'Fácil', 2: 'Médio', 3: 'Tipo exame' } as const

/* ---------- Dicionário de símbolos ---------- */
export const simbolos = safe<SymbolGroup[]>('simbolos.yaml', simbolosRaw, [])

/** Símbolos (com tex) que aparecem no texto de um tema. */
export function symbolsInTopic(id: string): SymbolItem[] {
  const raw = topicRaw[id] ?? ''
  const out: { it: SymbolItem; n: number }[] = []
  for (const g of simbolos) for (const it of g.itens) {
    if (!it.tex || !it.re) continue
    try {
      const n = (raw.match(new RegExp(it.re, 'g')) ?? []).length
      if (n) out.push({ it, n })
    } catch { /* regex inválida: ignorar */ }
  }
  // os símbolos mais usados no tema aparecem primeiro
  return out.sort((a, b) => b.n - a.n).map((x) => x.it)
}

/* ---------- Cartões para decorar ---------- */
export interface DeckCard extends Card { id: string; deck: string }
const decks = safe<Deck[]>('decorar.yaml', decorarRaw, [])

/** Todos os baralhos: um por tema + "simbolos" (gerado automaticamente a partir do dicionário). */
export const allDecks: { id: string; title: string; cards: DeckCard[] }[] = [
  ...topics.map((t) => ({
    id: t.id,
    title: t.short,
    cards: (decks.find((d) => d.tema === t.id)?.cartoes ?? []).map((c, i) => ({ ...c, id: `${t.id}:${i}`, deck: t.id })),
  })),
  {
    id: 'simbolos',
    title: 'Símbolos',
    cards: simbolos.flatMap((g) => g.itens.map((it) => ({
      id: `sim:${it.nome}`,
      deck: 'simbolos',
      frente: it.tex ? 'O que quer dizer $' + it.tex + '$?' : `O que é **${it.nome}**?`,
      verso: (it.tex ? `**${it.nome}**: ` : '') + it.significado,
      truque: it.exemplo ? `Exemplo: ${it.exemplo}` : undefined,
    }))),
  },
].filter((d) => d.cards.length > 0)

/* ---------- Zona Frequência ---------- */
const frequenciasTodas = safe<Frequencias>('frequencias.yaml', frequenciasRaw, { exame: { titulo: '', data: '', duracao: '', regras: [] }, analise: [], provas: [] })
/** As alíneas de temas escondidos saem das provas (a nota continua a ser convertida para /20). */
export const frequencias: Frequencias = {
  ...frequenciasTodas,
  analise: frequenciasTodas.analise.map((a) => ({ ...a, temas: a.temas.filter(visivel) })),
  provas: frequenciasTodas.provas.map((p) => {
    let tiradas = 0
    const questoes = p.questoes
      .map((q) => ({ ...q, alineas: q.alineas.filter((a) => (visivel(a.tema) ? true : (tiradas++, false))) }))
      .filter((q) => q.alineas.length > 0)
    if (!tiradas) return p
    const nota = `Tirámos ${tiradas} ${tiradas === 1 ? 'alínea' : 'alíneas'} de FNC/FND, árvores semânticas e conectivos completos, porque essa matéria não sai nesta frequência. A nota continua a ser dada em 20 valores.`
    return { ...p, questoes, aviso: p.aviso ? `${p.aviso} ${nota}` : nota }
  }),
}
export const provaById = (id: string) => frequencias.provas.find((p) => p.id === id)
export const provaTotal = (id: string) => (provaById(id)?.questoes ?? []).reduce((s, q) => s + q.alineas.reduce((t, a) => t + a.cot, 0), 0)

/* ---------- Foco e receitas de cálculo ---------- */
import focoRaw from '../../../content/md/foco.yaml?raw'
import receitasRaw from '../../../content/md/receitas.yaml?raw'
const focoTodo = safe<Foco>('foco.yaml', focoRaw, { intro: '', niveis: [], temas: [], hoje: [] })
export const receitas = safe<Receita[]>('receitas.yaml', receitasRaw, []).filter((r) => visivel(r.tema))
const receitaVisivel = (id: string) => receitas.some((r) => r.id === id)
export const foco: Foco = {
  ...focoTodo,
  temas: focoTodo.temas.filter((t) => visivel(t.id)).map((t) => ({ ...t, precisa: (t.precisa ?? []).filter((p) => visivel(p.id)) })),
  // um bloco do plano de hoje que era sobre um tema escondido sai inteiro
  hoje: focoTodo.hoje.filter((b) => (b.temas ?? []).every(visivel) && (b.receitas ?? []).every(receitaVisivel)),
}
export const receitaById = (id: string) => receitas.find((r) => r.id === id)
export const focoById = (id: string) => foco.temas.find((t) => t.id === id)
export const receitasDoTema = (id: string) => receitas.filter((r) => r.tema === id)

/** Média de valores que cada tema teve nas frequências oficiais (calculado a partir de frequencias.yaml). */
export const valoresPorTema: Record<string, number> = (() => {
  const oficiais = frequencias.provas.filter((p) => p.oficial)
  const soma: Record<string, number> = {}
  for (const p of oficiais) for (const q of p.questoes) for (const a of q.alineas) if (a.tema) soma[a.tema] = (soma[a.tema] ?? 0) + a.cot
  const out: Record<string, number> = {}
  for (const [k, v] of Object.entries(soma)) out[k] = Math.round((v / Math.max(1, oficiais.length)) * 100) / 100
  return out
})()

/** Todos os pré-requisitos de um tema (incluindo os dos pré-requisitos), por ordem de estudo. */
export function cadeiaDe(id: string): string[] {
  const out: string[] = []
  const visit = (x: string) => {
    for (const p of focoById(x)?.precisa ?? []) { visit(p.id); if (!out.includes(p.id)) out.push(p.id) }
  }
  visit(id)
  return out
}
