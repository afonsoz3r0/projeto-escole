import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { topics } from '../lib/content'
import { addExam, useProgress } from '../lib/progress'
import type { Question, Topic } from '../lib/types'
import { isCorrect, QuestionView } from '../components/Learn'
import { ITimer } from '../components/Icons'
import { Eyebrow, Page, Ring } from '../components/Ui'

type Item = { q: Question; topic: Topic }

function shuffle<T>(a: T[]): T[] {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}

function generate(sel: string[], n: number): Item[] {
  const chosen = topics.filter((t) => sel.includes(t.id))
  // distribuir as perguntas pelos temas de forma equilibrada
  const pools = chosen.map((t) => shuffle([...t.quiz, ...(t.bank ?? [])].map((q) => ({ q, topic: t }))))
  const out: Item[] = []
  let k = 0
  while (out.length < n && pools.some((p) => p.length)) {
    const p = pools[k % pools.length]
    if (p.length) out.push(p.pop()!)
    k++
  }
  return shuffle(out)
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export default function Exam() {
  const prog = useProgress()
  const [sel, setSel] = useState<string[]>(topics.map((t) => t.id))
  const [n, setN] = useState(15)
  const [mins, setMins] = useState(25)
  const [items, setItems] = useState<Item[] | null>(null)
  const [ans, setAns] = useState<Record<number, number | string>>({})
  const [left, setLeft] = useState(0)
  const [finished, setFinished] = useState(false)

  useEffect(() => {
    if (!items || finished) return
    const t = setInterval(() => setLeft((l) => {
      if (l <= 1) { clearInterval(t); setFinished(true); return 0 }
      return l - 1
    }), 1000)
    return () => clearInterval(t)
  }, [items, finished])

  const result = useMemo(() => {
    if (!items || !finished) return null
    const byTopic: Record<string, [number, number]> = {}
    let score = 0
    items.forEach((it, i) => {
      const ok = isCorrect(it.q, ans[i])
      if (ok) score++
      const r = byTopic[it.topic.id] ?? [0, 0]
      byTopic[it.topic.id] = [r[0] + (ok ? 1 : 0), r[1] + 1]
    })
    return { score, total: items.length, byTopic }
  }, [finished, items, ans])

  useEffect(() => {
    if (result) addExam({ date: new Date().toISOString(), ...result })
  }, [result])

  const maxQ = topics.filter((t) => sel.includes(t.id)).reduce((s, t) => s + t.quiz.length + (t.bank?.length ?? 0), 0)

  if (!items) {
    return (
      <Page>
        <Eyebrow>Simulação</Eyebrow>
        <h1 className="font-display text-[2.4rem] sm:text-[2.9rem] font-semibold tracking-tight mt-2 leading-tight">Modo exame</h1>
        <p className="text-ink-2 mt-3 text-[1.05rem]">Um teste com perguntas de vários temas, cronómetro e correção só no fim. No final vês em que temas falhaste e para onde ir estudar.</p>

        <div className="card p-5 sm:p-6 mt-8 space-y-6">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="font-semibold">Temas incluídos</span>
              <span className="flex gap-3 text-sm"><button className="text-accent" onClick={() => setSel(topics.map((t) => t.id))}>Todos</button><button className="text-ink-3" onClick={() => setSel([])}>Nenhum</button></span>
            </div>
            <div className="flex flex-wrap gap-2">
              {topics.map((t) => {
                const on = sel.includes(t.id)
                return <button key={t.id} onClick={() => setSel(on ? sel.filter((x) => x !== t.id) : [...sel, t.id])} className={`chip !text-[13px] !py-1.5 !px-3 border transition ${on ? 'border-accent bg-accent/10 text-accent' : 'border-line text-ink-3'}`}>{t.order}. {t.short}</button>
              })}
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-5">
            <label className="block"><span className="font-semibold">Perguntas: {Math.min(n, maxQ)}</span>
              <input type="range" min={5} max={30} value={n} onChange={(e) => setN(+e.target.value)} className="w-full accent-[var(--accent)] mt-2" /></label>
            <label className="block"><span className="font-semibold">Tempo: {mins} min</span>
              <input type="range" min={5} max={90} step={5} value={mins} onChange={(e) => setMins(+e.target.value)} className="w-full accent-[var(--accent)] mt-2" /></label>
          </div>
          <button className="btn btn-primary" disabled={!sel.length} onClick={() => { setItems(generate(sel, n)); setAns({}); setFinished(false); setLeft(mins * 60); window.scrollTo({ top: 0 }) }}>
            <ITimer className="w-4 h-4" /> Começar exame
          </button>
        </div>

        {prog.exams.length > 0 && (
          <div className="mt-10">
            <h2 className="font-display text-xl font-semibold mb-3">Exames anteriores</h2>
            <div className="card divide-y divide-line">
              {prog.exams.slice(0, 8).map((e, i) => (
                <div key={i} className="flex items-center justify-between px-5 py-3 text-sm">
                  <span className="text-ink-3">{new Date(e.date).toLocaleString('pt-PT', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                  <span className="font-semibold tabular-nums">{e.score}/{e.total} · {Math.round((100 * e.score) / e.total)}%</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Page>
    )
  }

  const answered = Object.keys(ans).filter((k) => ans[+k] !== '').length
  return (
    <Page>
      <div className="no-print sticky top-[52px] lg:top-0 z-20 -mx-4 sm:-mx-8 px-4 sm:px-8 py-3 bg-bg/90 backdrop-blur border-b border-line flex items-center gap-4">
        <span className={`font-mono text-lg font-semibold tabular-nums ${left < 60 && !finished ? 'text-bad' : ''}`}>⏱ {fmt(left)}</span>
        <span className="text-sm text-ink-3">{answered}/{items.length} respondidas</span>
        {!finished
          ? <button className="btn btn-primary ml-auto !py-2" onClick={() => { if (answered === items.length || confirm('Ainda tens perguntas por responder. Entregar mesmo assim?')) setFinished(true) }}>Entregar</button>
          : <button className="btn btn-ghost ml-auto !py-2" onClick={() => setItems(null)}>Novo exame</button>}
      </div>

      {result && (
        <div className="rise card p-6 mt-6">
          <div className="flex items-center gap-5">
            <Ring value={(100 * result.score) / result.total} size={84} stroke={8} label={`${Math.round((100 * result.score) / result.total)}%`} />
            <div>
              <div className="font-display text-2xl font-semibold">{result.score} em {result.total} certas</div>
              <div className="text-ink-3 text-sm mt-1">Nota aproximada: <b className="text-ink">{((20 * result.score) / result.total).toFixed(1)} valores</b></div>
            </div>
          </div>
          <div className="mt-6 space-y-2">
            <div className="text-sm font-semibold mb-1">Por tema</div>
            {Object.entries(result.byTopic).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).map(([id, [ok, tot]]) => {
              const t = topics.find((x) => x.id === id)!
              const pct = ok / tot
              return (
                <Link key={id} to={`/md/tema/${id}`} className="flex items-center gap-3 rounded-xl px-3 py-2 hover:bg-sunk">
                  <span className={`w-2 h-2 rounded-full ${pct === 1 ? 'bg-good' : pct >= 0.5 ? 'bg-warn' : 'bg-bad'}`} />
                  <span className="flex-1 text-[15px]">{t.title}</span>
                  <span className="text-sm tabular-nums text-ink-3">{ok}/{tot}</span>
                  {pct < 1 && <span className="text-xs text-accent">rever →</span>}
                </Link>
              )
            })}
          </div>
        </div>
      )}

      <div className="mt-6 space-y-4">
        {items.map((it, i) => (
          <div key={i}>
            <div className="text-xs text-ink-3 mb-1.5 ml-1">{it.topic.short}</div>
            <QuestionView q={it.q} index={i} value={ans[i]} reveal={finished} onChange={(v) => setAns((a) => ({ ...a, [i]: v }))} />
          </div>
        ))}
      </div>
    </Page>
  )
}
