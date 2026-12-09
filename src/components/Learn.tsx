import { useState } from 'react'
import type { Diagram as DiagramT, Exercise, Question, Step } from '../lib/types'
import { Diagram } from './Diagram'
import { Inline, Rich } from './Rich'
import { IArrowR, IBulb, ICheck, IX } from './Icons'
import { LevelChip } from './Ui'

/* ---------- Exemplo resolvido, passo a passo ---------- */
export function StepReveal({ steps, answer, onDone, finalDiagram }: { steps: Step[]; answer: string; onDone?: () => void; finalDiagram?: DiagramT }) {
  const [n, setN] = useState(1)
  const done = n > steps.length
  return (
    <div>
      <ol className="relative space-y-4">
        {steps.slice(0, n).map((s, i) => (
          <li key={i} className="rise relative pl-11">
            <span className={`absolute left-0 top-0.5 w-7 h-7 rounded-full flex items-center justify-center text-[13px] font-bold ${i === n - 1 && !done ? 'bg-accent text-accent-ink' : 'bg-accent/15 text-accent'}`}>{i + 1}</span>
            {i < n - 1 && <span className="absolute left-[13px] top-9 bottom-[-14px] w-px bg-line" />}
            <div className="card p-4 sm:p-5">
              {s.title && <div className="font-semibold mb-1.5 text-ink">{s.title}</div>}
              <Rich text={s.body} />
              {s.diagram && <Diagram d={s.diagram} />}
              <div className="mt-3 flex gap-2 rounded-xl bg-sunk px-3.5 py-2.5 text-[14.5px] text-ink-2">
                <span className="font-semibold text-accent shrink-0">Porquê?</span>
                <span><Inline text={s.why} /></span>
              </div>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {!done ? (
          <>
            <button className="btn btn-primary" onClick={() => { setN(n + 1); if (n === steps.length) onDone?.() }}>
              {n === steps.length ? 'Ver resposta final' : 'Próximo passo'} <IArrowR className="w-4 h-4" />
            </button>
            <span className="text-sm text-ink-3 tabular-nums">Passo {n} de {steps.length}</span>
            {n < steps.length && <button className="text-sm text-ink-3 hover:text-accent ml-auto" onClick={() => { setN(steps.length + 1); onDone?.() }}>Mostrar tudo</button>}
          </>
        ) : (
          <div className="rise w-full rounded-2xl border-2 border-good/40 bg-good/5 p-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-good mb-1">Resposta final</div>
            <Rich text={answer} />
            {finalDiagram && <Diagram d={finalDiagram} />}
            <button className="mt-3 text-sm text-ink-3 hover:text-accent" onClick={() => setN(1)}>↺ Recomeçar</button>
          </div>
        )}
      </div>
    </div>
  )
}

/* ---------- Pergunta de escolha múltipla / resposta curta ---------- */
export function normalize(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[\s{}()\\]/g, '').replace(/,/g, ',')
}
export function isCorrect(q: Question, given: number | string | undefined): boolean {
  if (given === undefined) return false
  if (q.type === 'input') return q.answer.some((a) => normalize(a) === normalize(String(given)))
  return given === q.correct
}

export function QuestionView({ q, index, value, onChange, reveal }: { q: Question; index?: number; value: number | string | undefined; onChange: (v: number | string) => void; reveal: boolean }) {
  const ok = isCorrect(q, value)
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex gap-3">
        {index !== undefined && <span className="font-mono text-xs text-ink-3 pt-1.5">{String(index + 1).padStart(2, '0')}</span>}
        <div className="flex-1 min-w-0">
          <Rich text={q.q} className="!text-ink" />
          {q.type === 'input' ? (
            <input value={String(value ?? '')} disabled={reveal} onChange={(e) => onChange(e.target.value)} placeholder={q.placeholder ?? 'Escreve a resposta'} inputMode="text" autoCapitalize="off" autoCorrect="off"
              className={`mt-3 w-full max-w-xs rounded-xl border bg-paper px-3.5 py-2.5 font-mono outline-none focus:border-accent ${reveal ? (ok ? 'border-good' : 'border-bad') : 'border-line'}`} />
          ) : (
            <div className="mt-3 grid gap-2">
              {q.options.map((o, i) => {
                const chosen = value === i
                const state = reveal ? (i === q.correct ? 'good' : chosen ? 'bad' : 'idle') : chosen ? 'chosen' : 'idle'
                const cls = { good: 'border-good bg-good/10', bad: 'border-bad bg-bad/10', chosen: 'border-accent bg-accent/10', idle: 'border-line hover:border-accent/60 bg-paper' }[state]
                return (
                  <button key={i} disabled={reveal} onClick={() => onChange(i)} className={`text-left flex items-start gap-3 rounded-xl border px-3.5 py-2.5 transition ${cls}`}>
                    <span className={`mt-0.5 w-5 h-5 shrink-0 rounded-full border flex items-center justify-center text-[11px] font-bold ${reveal && i === q.correct ? 'border-transparent bg-good' : reveal && chosen ? 'border-transparent bg-bad' : chosen ? 'border-transparent bg-accent' : 'border-ink-3'}`}>
                      {reveal && i === q.correct ? <ICheck className="w-3.5 h-3.5 text-white" /> : reveal && chosen ? <IX className="w-3.5 h-3.5 text-white" /> : null}
                    </span>
                    <span className="text-[15px] text-ink"><Inline text={o} /></span>
                  </button>
                )
              })}
            </div>
          )}
          {reveal && (
            <div className={`rise mt-3 rounded-xl px-3.5 py-2.5 text-[14.5px] ${ok ? 'bg-good/10' : 'bg-bad/10'}`}>
              <span className={`font-semibold ${ok ? 'text-good' : 'text-bad'}`}>{ok ? 'Certo! ' : 'Ainda não. '}</span>
              {q.type === 'input' && !ok && <span>Resposta: <Inline text={q.answer[0]} />. </span>}
              <Inline text={q.explain} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/** Mini-quiz com correção imediata (cada pergunta corrige-se ao responder). */
export function MiniQuiz({ questions, onScore }: { questions: Question[]; onScore: (s: number) => void }) {
  const [ans, setAns] = useState<Record<number, number | string>>({})
  const [shown, setShown] = useState<Record<number, boolean>>({})
  const answered = Object.keys(shown).length
  const right = questions.filter((q, i) => shown[i] && isCorrect(q, ans[i])).length
  return (
    <div className="space-y-3">
      {questions.map((q, i) => (
        <div key={i}>
          <QuestionView q={q} index={i} value={ans[i]} reveal={!!shown[i]}
            onChange={(v) => {
              setAns({ ...ans, [i]: v })
              if (q.type !== 'input') {
                const s = { ...shown, [i]: true }
                setShown(s)
                const r = questions.filter((qq, k) => s[k] && isCorrect(qq, k === i ? v : ans[k])).length
                if (Object.keys(s).length === questions.length) onScore(r / questions.length)
              }
            }} />
          {q.type === 'input' && !shown[i] && (
            <button className="btn btn-ghost mt-2 text-sm" disabled={ans[i] === undefined || ans[i] === ''} onClick={() => {
              const s = { ...shown, [i]: true }
              setShown(s)
              const r = questions.filter((qq, k) => s[k] && isCorrect(qq, ans[k])).length
              if (Object.keys(s).length === questions.length) onScore(r / questions.length)
            }}>Corrigir</button>
          )}
        </div>
      ))}
      <div className="flex items-center gap-3 pt-1">
        <span className="text-sm text-ink-3">{answered}/{questions.length} respondidas · <b className="text-ink">{right}</b> certas</span>
        {answered > 0 && <button className="text-sm text-ink-3 hover:text-accent ml-auto" onClick={() => { setAns({}); setShown({}) }}>↺ Repetir</button>}
      </div>
    </div>
  )
}

/* ---------- Exercício com dicas e resolução ---------- */
export function ExerciseCard({ ex, index, done, onToggle, topicTitle, title }: { ex: Exercise; index: number; done: boolean; onToggle: () => void; topicTitle?: string; title?: string }) {
  const [hint, setHint] = useState(0)
  const [sol, setSol] = useState(0)
  return (
    <div id={`ex-${ex.id}`} className={`card p-4 sm:p-6 scroll-mt-20 transition ${done ? 'border-good/50' : ''}`}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span className="font-display text-lg font-semibold">{title ?? `Exercício ${index + 1}`}</span>
        <LevelChip level={ex.level} />
        {ex.source && <span className="chip bg-sunk text-ink-3">{ex.source}</span>}
        {topicTitle && <span className="chip bg-accent/10 text-accent">{topicTitle}</span>}
        <button onClick={onToggle} className={`ml-auto chip border transition ${done ? 'border-good bg-good/10 text-good' : 'border-line text-ink-3 hover:border-accent hover:text-accent'}`}>
          <ICheck className="w-3.5 h-3.5" /> {done ? 'Feito' : 'Marcar como feito'}
        </button>
      </div>
      <Rich text={ex.statement} className="!text-ink" />
      {ex.diagram && <Diagram d={ex.diagram} />}

      <div className="mt-4 flex flex-wrap gap-2">
        <button className="btn btn-ghost text-sm" disabled={hint >= 2} onClick={() => setHint(hint + 1)}>
          <IBulb className="w-4 h-4" /> {hint === 0 ? 'Dica 1' : hint === 1 ? 'Dica 2' : 'Dicas mostradas'}
        </button>
        <button className="btn btn-ghost text-sm" disabled={sol > ex.solution.length} onClick={() => setSol(sol === 0 ? 1 : sol + 1)}>
          {sol === 0 ? 'Ver resolução' : sol <= ex.solution.length - 1 ? 'Próximo passo' : sol === ex.solution.length && ex.answer ? 'Ver resposta' : 'Resolução completa'}
        </button>
        {sol > 0 && sol <= ex.solution.length && <button className="text-sm text-ink-3 hover:text-accent" onClick={() => setSol(ex.solution.length + 1)}>Mostrar tudo</button>}
      </div>

      {hint > 0 && (
        <div className="mt-3 space-y-2">
          {[ex.hint1, ex.hint2].slice(0, hint).map((h, i) => (
            <div key={i} className="rise flex gap-2.5 rounded-xl bg-warn/10 px-3.5 py-2.5 text-[15px]">
              <span className="font-semibold text-warn shrink-0">Dica {i + 1}</span><span className="text-ink-2"><Inline text={h} /></span>
            </div>
          ))}
        </div>
      )}

      {sol > 0 && (
        <ol className="mt-4 space-y-3">
          {ex.solution.slice(0, sol).map((s, i) => (
            <li key={i} className="rise flex gap-3">
              <span className="w-6 h-6 shrink-0 mt-0.5 rounded-full bg-accent/15 text-accent text-xs font-bold flex items-center justify-center">{i + 1}</span>
              <Rich text={s} className="flex-1 min-w-0" />
            </li>
          ))}
          {sol > ex.solution.length && ex.answer && (
            <li className="rise rounded-xl border-2 border-good/40 bg-good/5 px-4 py-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-good">Resposta</span>
              <Rich text={ex.answer} />
            </li>
          )}
          {sol > ex.solution.length && ex.solutionDiagram && <li className="rise"><Diagram d={ex.solutionDiagram} /></li>}
        </ol>
      )}
    </div>
  )
}
