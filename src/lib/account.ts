import { useSyncExternalStore } from 'react'
import type { Topic } from './types'

// Conta, progresso e testes de cada pessoa. Tudo fica guardado no servidor (base de dados),
// por isso a pessoa vê o mesmo progresso no telemóvel e no computador.

export interface User { id: number; username: string; nome: string; role: 'admin' | 'aluno'; desde?: string }
export interface TopicProgress {
  visited?: boolean
  exampleDone?: boolean
  quizBest?: number // 0..1
  exercises?: Record<string, boolean>
}
/** Progresso de Matemática Discreta que não é de temas (modo exame, cartões, frequências). */
export interface MdProgress { exames?: unknown[]; cartoes?: Record<string, number>; freq?: Record<string, unknown[]> }
export interface Progress {
  /** temas de TODAS as disciplinas (os ids não se repetem entre disciplinas) */
  topics: Record<string, TopicProgress>
  plano: Record<string, boolean>
  /** último tema de AM aberto */
  ultimo?: string
  /** cartões da zona Decorar (AM) que a pessoa já sabe */
  decorar?: Record<string, boolean>
  md?: MdProgress
}
export interface Attempt { id: number; provaId: string; nota: number; notas: Record<string, number>; duracao: number | null; data: string }

interface State {
  ready: boolean
  user: User | null
  progress: Progress
  attempts: Attempt[]
  sync: 'ok' | 'saving' | 'error'
}
const EMPTY: Progress = { topics: {}, plano: {} }
let state: State = { ready: false, user: null, progress: EMPTY, attempts: [], sync: 'ok' }
const subs = new Set<() => void>()
function set(p: Partial<State>) { state = { ...state, ...p }; subs.forEach((f) => f()) }

export function useAccount(): State {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => state)
}
export const useProgress = () => useAccount().progress

/* ---------------- pedidos ao servidor ---------------- */
export async function req<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const r = await fetch(`/api/${path}`, {
    method,
    credentials: 'same-origin',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const data = await r.json().catch(() => ({}))
  if (!r.ok) throw Object.assign(new Error(data.erro ?? `Erro ${r.status}`), { status: r.status })
  return data as T
}

async function loadUserData(user: User) {
  const [p, a] = await Promise.all([
    req<{ data: Progress | null }>('progress'),
    req<{ attempts: Attempt[] }>('attempts'),
  ])
  set({ ready: true, user, progress: { ...EMPTY, ...(p.data ?? {}) }, attempts: a.attempts, sync: 'ok' })
}

export async function boot() {
  try {
    const { user } = await req<{ user: User | null }>('me')
    if (user) await loadUserData(user)
    else set({ ready: true, user: null })
  } catch {
    set({ ready: true, user: null })
  }
}

export async function login(username: string, password: string) {
  const { user } = await req<{ user: User }>('login', 'POST', { username, password })
  await loadUserData(user)
}
/** Pedido de acesso: a conta fica pendente até o administrador a aprovar. */
export async function register(username: string, nome: string, password: string) {
  await req<{ pendente: true }>('register', 'POST', { username, nome, password })
}
export async function changePassword(atual: string, nova: string) {
  await req('password', 'PUT', { atual, nova })
}
export async function logout() {
  await flush()
  await req('logout', 'POST', {}).catch(() => {})
  set({ user: null, progress: EMPTY, attempts: [] })
}
export async function deleteAccount(password: string) {
  await req('account', 'DELETE', { password })
  set({ user: null, progress: EMPTY, attempts: [] })
}

/* ---------------- progresso (gravação automática) ---------------- */
let timer: ReturnType<typeof setTimeout> | undefined
let pending = false
async function push() {
  if (!state.user) return
  pending = false
  set({ sync: 'saving' })
  try {
    await req('progress', 'PUT', { data: state.progress })
    if (!pending) set({ sync: 'ok' })
  } catch (e) {
    set({ sync: 'error' })
    if ((e as { status?: number }).status === 401) set({ user: null })
  }
}
function schedule() {
  pending = true
  clearTimeout(timer)
  timer = setTimeout(push, 700)
}
export async function flush() {
  if (pending) { clearTimeout(timer); await push() }
}
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => {
    if (pending && state.user) fetch('/api/progress', { method: 'PUT', keepalive: true, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: state.progress }) }).catch(() => {})
  })
}

/** lembrar = guardar como "último tema de AM aberto" (só AM usa isto). */
export function updateTopic(id: string, fn: (p: TopicProgress) => TopicProgress, lembrar = true) {
  const progress = { ...state.progress, ...(lembrar ? { ultimo: id } : {}), topics: { ...state.progress.topics, [id]: fn({ ...(state.progress.topics[id] ?? {}) }) } }
  set({ progress })
  schedule()
}
/** Muda qualquer parte do progresso (usado pelas outras disciplinas). */
export function patchProgress(fn: (p: Progress) => Progress) {
  set({ progress: fn(state.progress) })
  schedule()
}
/** Lembra o último tema aberto (para o botão "Voltar a…" da página inicial). */
export function setUltimo(id: string) {
  if (state.progress.ultimo === id) return
  set({ progress: { ...state.progress, ultimo: id } })
  schedule()
}
export function togglePlano(id: string) {
  set({ progress: { ...state.progress, plano: { ...state.progress.plano, [id]: !state.progress.plano[id] } } })
  schedule()
}
/** Zona Decorar: marca um cartão como sabido (ou volta a pô-lo para treinar). */
export function marcarCartao(id: string, sabe: boolean) {
  const decorar = { ...(state.progress.decorar ?? {}) }
  if (sabe) decorar[id] = true
  else delete decorar[id]
  set({ progress: { ...state.progress, decorar } })
  schedule()
}
export function resetProgress() {
  set({ progress: EMPTY })
  schedule()
}

/* ---------------- testes ---------------- */
export async function saveAttempt(provaId: string, nota: number, notas: Record<string, number>, duracao: number | null, replaceId?: number): Promise<number> {
  const { id } = await req<{ id: number }>('attempts', 'POST', { provaId, nota, notas, duracao, replaceId })
  const a: Attempt = { id, provaId, nota, notas, duracao, data: new Date().toISOString().slice(0, 19).replace('T', ' ') }
  set({ attempts: [a, ...state.attempts.filter((x) => x.id !== id)] })
  return id
}

/* ---------------- domínio de um tema ---------------- */
/** Percentagem de domínio de um tema (0–100). */
export function mastery(t: Topic, p: TopicProgress | undefined): number {
  if (!p) return 0
  const ex = t.exercises.length ? Object.values(p.exercises ?? {}).filter(Boolean).length / t.exercises.length : 0
  return Math.round(100 * ((p.visited ? 0.1 : 0) + (p.exampleDone ? 0.15 : 0) + 0.25 * (p.quizBest ?? 0) + 0.5 * ex))
}

/** Datas da base de dados ("2026-11-21 16:01:39", UTC) para o formato português. */
export function dataPT(s: string, comHora = false) {
  const d = new Date(s.includes('T') ? s : s.replace(' ', 'T') + 'Z')
  return d.toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', ...(comHora ? { hour: '2-digit', minute: '2-digit' } : {}) })
}
