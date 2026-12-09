import { useState } from 'react'
import { Link } from 'react-router-dom'
import { findExercise, professores } from '../lib/content'
import { updateTopic, useProgress } from '../lib/account'
import { ExerciseCard } from '../components/Learn'
import { Inline, Rich } from '../components/Rich'
import { Ring } from '../components/Ui'
import { IAlert } from '../components/Icons'

/** Todos os exercícios (já resolvidos nos temas) que a zona usa, por ficha. */
const FICHAS = professores.fichas.map((f) => ({
  ...f,
  exercicios: f.exercicios.map((e) => ({ ...e, itens: e.ids.flatMap((id) => { const r = findExercise(id); return r ? [r] : [] }) })),
}))
const TODOS = FICHAS.flatMap((f) => f.exercicios.flatMap((e) => e.itens))

export default function Professores() {
  const progress = useProgress()
  const [ficha, setFicha] = useState(0)
  const feito = (topic: string, id: string) => !!progress.topics[topic]?.exercises?.[id]
  const nFeitos = TODOS.filter((r) => feito(r.topic.id, r.exercise.id)).length
  const f = FICHAS[ficha]

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-8 pt-6 sm:pt-12 pb-24">
      <section className="rise relative overflow-hidden rounded-[2rem] p-7 sm:p-10 text-white" style={{ background: 'radial-gradient(120% 120% at 0% 0%, #ff8a4c 0%, #d9480f 50%, #7a2306 100%)' }}>
        <div className="absolute right-6 top-4 text-[7rem] leading-none opacity-15 select-none" aria-hidden>🎯</div>
        <div className="text-[12px] font-semibold uppercase tracking-[0.16em] opacity-80">Fichas da professora</div>
        <h1 className="font-display text-[2.1rem] sm:text-[2.8rem] leading-[1.04] font-semibold tracking-tight mt-2">Exercícios dos professores</h1>
        <div className="mt-3 max-w-xl text-[15.5px] opacity-90"><Inline text={professores.intro} /></div>
        <div className="mt-5 flex items-center gap-3">
          <div className="rounded-full bg-white/15 p-1"><Ring value={TODOS.length ? Math.round((100 * nFeitos) / TODOS.length) : 0} size={40} /></div>
          <span className="text-sm"><b>{nFeitos}</b> de {TODOS.length} feitos</span>
        </div>
      </section>

      <div className="no-print mt-6 flex flex-wrap gap-2">
        {FICHAS.map((x, i) => {
          const itens = x.exercicios.flatMap((e) => e.itens)
          const n = itens.filter((r) => feito(r.topic.id, r.exercise.id)).length
          return (
            <button key={i} onClick={() => setFicha(i)} className={`chip border !py-2 !px-4 transition ${ficha === i ? 'border-accent bg-accent/10 text-accent' : 'border-line text-ink-2 hover:border-accent'}`}>
              {x.titulo} <span className="opacity-60">{n}/{itens.length}</span>
            </button>
          )
        })}
      </div>

      <nav className="mt-4 flex flex-wrap gap-1.5">
        {f.exercicios.map((e) => {
          const ok = e.itens.length > 0 && e.itens.every((r) => feito(r.topic.id, r.exercise.id))
          return (
            <button key={e.n} onClick={() => document.getElementById(`p-${ficha}-${e.n}`)?.scrollIntoView({ behavior: 'smooth' })} className={`chip border transition ${ok ? 'border-good bg-good/10 text-good' : 'border-line text-ink-3 hover:border-accent hover:text-accent'}`}>Ex. {e.n}</button>
          )
        })}
      </nav>

      <div className="mt-8 space-y-10">
        {f.exercicios.map((e) => (
          <section key={e.n} id={`p-${ficha}-${e.n}`} className="scroll-mt-20">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-3">
              <h2 className="font-display text-2xl font-semibold">Exercício {e.n}</h2>
              <span className="text-ink-3 text-[15px]"><Inline text={e.tema} /></span>
            </div>
            {e.nota && (
              <div className="mb-3 flex gap-2 rounded-xl bg-warn/10 px-3.5 py-2.5 text-[14.5px] text-ink-2"><IAlert className="w-4 h-4 mt-0.5 text-warn shrink-0" /><Rich text={e.nota} /></div>
            )}
            <div className="space-y-4">
              {e.itens.map(({ topic, exercise }, i) => (
                <ExerciseCard key={exercise.id} ex={exercise} index={i}
                  title={e.itens.length > 1 ? `Parte ${i + 1}` : `Ex. ${e.n}`}
                  topicTitle={topic.short}
                  done={feito(topic.id, exercise.id)}
                  onToggle={() => updateTopic(topic.id, (x) => ({ ...x, exercises: { ...x.exercises, [exercise.id]: !x.exercises?.[exercise.id] } }))} />
              ))}
            </div>
            <div className="mt-2 text-right text-[13px] text-ink-3">
              Mais exercícios destes: {[...new Set(e.itens.map((r) => r.topic))].map((t, i) => (
                <span key={t.id}>{i > 0 && ' · '}<Link to={`/am/tema/${t.id}`} className="text-accent hover:underline">{t.short}</Link></span>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
