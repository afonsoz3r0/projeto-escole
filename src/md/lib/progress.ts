import type { Topic } from './types'
import { patchProgress, useAccount, type MdProgress, type TopicProgress } from '../../lib/account'
import { topics } from './content'

// Progresso de Matemática Discreta: fica na conta da pessoa (servidor), como em Análise Matemática.
// Os temas vão para progress.topics (assim contam para o ranking); o resto vai para progress.md.
export type { TopicProgress }
export interface ExamRecord { date: string; score: number; total: number; byTopic: Record<string, [number, number]> }

export function updateTopic(id: string, fn: (p: TopicProgress) => TopicProgress) {
  patchProgress((p) => ({ ...p, topics: { ...p.topics, [id]: fn({ ...(p.topics[id] ?? {}) }) } }))
}
export function patchMd(fn: (m: MdProgress) => MdProgress) {
  patchProgress((p) => ({ ...p, md: fn({ ...(p.md ?? {}) }) }))
}
export function addExam(r: ExamRecord) {
  patchMd((m) => ({ ...m, exames: [r, ...(m.exames ?? [])].slice(0, 20) }))
}
/** Apaga só o progresso de Matemática Discreta. */
export function resetProgress() {
  const ids = new Set(topics.map((t) => t.id))
  patchProgress((p) => ({ ...p, md: {}, topics: Object.fromEntries(Object.entries(p.topics).filter(([k]) => !ids.has(k))) }))
}

export function useProgress(): { topics: Record<string, TopicProgress>; exams: ExamRecord[] } {
  const { progress } = useAccount()
  return { topics: progress.topics, exams: (progress.md?.exames ?? []) as ExamRecord[] }
}
export const useMd = (): MdProgress => useAccount().progress.md ?? {}

/** Percentagem de domínio de um tema (0–100). */
export function mastery(t: Topic, p: TopicProgress | undefined): number {
  if (!p) return 0
  const ex = t.exercises.length ? Object.values(p.exercises ?? {}).filter(Boolean).length / t.exercises.length : 0
  return Math.round(100 * ((p.visited ? 0.1 : 0) + (p.exampleDone ? 0.15 : 0) + 0.25 * (p.quizBest ?? 0) + 0.5 * ex))
}
