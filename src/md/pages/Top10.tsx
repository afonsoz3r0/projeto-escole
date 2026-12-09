import { useState } from 'react'
import { Link } from 'react-router-dom'
import { findExercise, top10 } from '../lib/content'
import { updateTopic, useProgress } from '../lib/progress'
import { ExerciseCard } from '../components/Learn'
import { Inline } from '../components/Rich'
import { Eyebrow, Page } from '../components/Ui'

export default function Top10() {
  const prog = useProgress()
  const [open, setOpen] = useState<number | null>(1)
  return (
    <Page>
      <Eyebrow>Prioridade máxima</Eyebrow>
      <h1 className="font-display text-[2.4rem] sm:text-[2.9rem] font-semibold tracking-tight leading-tight mt-2">Os 10 exercícios que mais saem</h1>
      <p className="text-ink-2 mt-3 text-[1.05rem]">Escolhidos a partir das fichas de exercícios dos slides (1.x a 5.x) e do que o formulário oficial cobre. Se dominares estes 10 tipos, tens a maior parte do exame.</p>

      <div className="mt-8 space-y-3">
        {top10.map((it) => {
          const f = findExercise(it.exercise)
          const isOpen = open === it.rank
          return (
            <div key={it.rank} className="card overflow-hidden">
              <button onClick={() => setOpen(isOpen ? null : it.rank)} className="w-full text-left flex items-start gap-4 p-5">
                <span className="font-display text-3xl font-semibold text-accent w-10 shrink-0 leading-none tabular-nums">{it.rank}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-[1.05rem]">{it.title}</div>
                  <div className="text-sm text-ink-3 mt-1"><Inline text={it.why} /></div>
                </div>
                <span className={`text-ink-3 transition ${isOpen ? 'rotate-90' : ''}`}>›</span>
              </button>
              {isOpen && (
                <div className="px-5 pb-5 rise">
                  <div className="rounded-xl bg-sunk p-4 text-[15px] mb-4"><span className="font-semibold text-accent">Receita: </span><Inline text={it.pattern} /></div>
                  {f ? (
                    <>
                      <ExerciseCard ex={f.exercise} index={f.topic.exercises.indexOf(f.exercise)} topicTitle={f.topic.short} done={!!prog.topics[f.topic.id]?.exercises?.[f.exercise.id]}
                        onToggle={() => updateTopic(f.topic.id, (x) => ({ ...x, exercises: { ...(x.exercises ?? {}), [f.exercise.id]: !x.exercises?.[f.exercise.id] } }))} />
                      <Link to={`/md/tema/${f.topic.id}`} className="inline-block mt-3 text-sm text-accent">Estudar o tema “{f.topic.title}” →</Link>
                    </>
                  ) : <p className="text-bad text-sm">Exercício {it.exercise} não encontrado.</p>}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </Page>
  )
}
