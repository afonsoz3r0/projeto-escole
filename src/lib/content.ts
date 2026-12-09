import { parse } from 'yaml'
import type { DecorarSecao, FormulaSection, Plano, Professores, Provas, Topic, Exercise } from './types'

// Todos os temas: basta criar um novo ficheiro .yaml em content/temas/ e aparece no site.
const topicFiles = import.meta.glob('../../content/am/temas/*.yaml', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

/** Erros de YAML (ex.: depois de editares um ficheiro). O site mostra-os num aviso em vez de ficar em branco. */
export const contentErrors: string[] = []

export const topics: Topic[] = Object.entries(topicFiles)
  .flatMap(([file, raw]) => {
    try { return [parse(raw) as Topic] } catch (e) {
      contentErrors.push(`${file.split('/').pop()}: ${(e as Error).message.split('\n')[0]}`)
      return []
    }
  })
  .sort((a, b) => a.order - b.order)

export const topicById = (id: string) => topics.find((t) => t.id === id)
export const chapters = [
  { n: 1 as const, title: 'Funções reais de uma variável real', short: 'Cap. 1 · Funções de uma variável' },
  { n: 5 as const, title: 'Cálculo diferencial em ℝⁿ', short: 'Cap. 5 · Várias variáveis' },
]

import formularioRaw from '../../content/am/formulario.yaml?raw'
import provasRaw from '../../content/am/provas.yaml?raw'
import planoRaw from '../../content/am/plano.yaml?raw'
import decorarRaw from '../../content/am/decorar.yaml?raw'
import professoresRaw from '../../content/am/professores.yaml?raw'

function safe<T>(name: string, raw: string, fallback: T): T {
  try { return parse(raw) as T } catch (e) { contentErrors.push(`${name}: ${(e as Error).message.split('\n')[0]}`); return fallback }
}
export const formulario = safe<FormulaSection[]>('formulario.yaml', formularioRaw, [])
export const provas = safe<Provas>('provas.yaml', provasRaw, { teste: { titulo: '', data: '', duracao: '', materia: '', regras: [] }, provas: [] })
export const decorar = safe<DecorarSecao[]>('decorar.yaml', decorarRaw, [])
export const professores = safe<Professores>('professores.yaml', professoresRaw, { intro: '', fichas: [] })
export const plano = safe<Plano>('plano.yaml', planoRaw, { intro: '', sessoes: [], dicas: [] })

export const provaById = (id: string) => provas.provas.find((p) => p.id === id)
export const provaTotal = (id: string) => (provaById(id)?.questoes ?? []).reduce((s, q) => s + q.alineas.reduce((t, a) => t + a.cot, 0), 0)

export function findExercise(id: string): { topic: Topic; exercise: Exercise } | undefined {
  for (const t of topics) {
    const e = t.exercises.find((x) => x.id === id)
    if (e) return { topic: t, exercise: e }
  }
}

/** Dias de calendário até uma data ISO (amanhã = 1). NaN se não houver data. */
export function daysUntil(iso: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso ?? '')) return NaN
  const [y, m, d] = iso.split('-').map(Number)
  const now = new Date()
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000)
}
export const fmt1 = (n: number) => (Math.round(n * 100) / 100).toString().replace('.', ',')
