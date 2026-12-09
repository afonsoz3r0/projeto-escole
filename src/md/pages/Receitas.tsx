import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { cadeiaDe, findExercise, focoById, receitaById, receitas, topicById, valoresPorTema } from '../lib/content'
import { updateTopic, useProgress } from '../lib/progress'
import type { Receita } from '../lib/types'
import { Diagram } from '../components/Diagram'
import { ExerciseCard, MiniQuiz, StepReveal } from '../components/Learn'
import { Inline, Rich } from '../components/Rich'
import { IAlert, IArrowL, IArrowR, IBulb, ICalc, ICheck, IPen } from '../components/Icons'
import { Callout, Eyebrow, Page, SectionTitle } from '../components/Ui'
import { NIVEL_COR, fmtVal, nivelNome } from './Foco'

/** Receitas por ordem de importância: nível do tema, depois quanto vale. */
const ordenadas = [...receitas].sort((a, b) =>
  (focoById(a.tema)?.nivel ?? 9) - (focoById(b.tema)?.nivel ?? 9) || (valoresPorTema[b.tema] ?? 0) - (valoresPorTema[a.tema] ?? 0))

/* ================= Lista ================= */
export default function Receitas() {
  return (
    <Page wide>
      <div className="rise max-w-3xl">
        <Eyebrow>Receitas de cálculo</Eyebrow>
        <h1 className="font-display text-[2.2rem] sm:text-[3rem] leading-[1.03] font-semibold tracking-tight mt-2">Cada conta do teste,<br /><span className="text-accent">passo a passo.</span></h1>
        <p className="mt-4 text-ink-2 text-[1.05rem] leading-relaxed">Uma receita é uma lista de passos que funciona <b>sempre</b> para aquele tipo de pergunta. Não precisas de ter uma ideia genial: só de seguir os passos pela ordem. Cada receita tem o que decorar, os passos com o <i>porquê</i>, um exemplo feito contigo, uma checklist e treino.</p>
      </div>
      <Callout tone="accent" icon={<IBulb className="w-4 h-4" />} title="Como usar">
        <p className="text-[15px] text-ink-2">Lê a receita uma vez. Faz o exemplo carregando em “Próximo passo” e tentando adivinhar antes. Depois fecha a página e faz um exercício <b>no caderno</b> só com a checklist ao lado.</p>
      </Callout>
      <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {ordenadas.map((r) => {
          const f = focoById(r.tema)
          const c = NIVEL_COR[f?.nivel ?? 3]
          return (
            <Link key={r.id} to={`/md/receitas/${r.id}`} className="card p-5 flex flex-col hover:border-accent transition group border-t-4" style={{ borderTopColor: c }}>
              <div className="flex items-center gap-2 text-xs">
                <span className="chip" style={{ color: c, background: `color-mix(in oklab, ${c} 12%, transparent)` }}>{nivelNome(f?.nivel ?? 3)}</span>
                <span className="text-ink-3 truncate">{topicById(r.tema)?.short}</span>
              </div>
              <div className="font-display text-[1.15rem] font-semibold mt-3 leading-snug group-hover:text-accent"><Inline text={r.titulo} /></div>
              <p className="text-[14.5px] text-ink-2 mt-2"><Inline text={r.frase} /></p>
              <span className="mt-auto pt-4 text-sm text-accent flex items-center gap-1">Abrir receita <IArrowR className="w-4 h-4" /></span>
            </Link>
          )
        })}
      </div>
    </Page>
  )
}

/* ================= Uma receita ================= */
export function ReceitaPage() {
  const { id = '' } = useParams()
  const r = receitaById(id)
  if (!r) return <Page><p>Receita não encontrada. <Link className="text-accent" to="/md/receitas">Ver todas</Link></p></Page>
  return <ReceitaInner key={r.id} r={r} />
}

function ReceitaInner({ r }: { r: Receita }) {
  const prog = useProgress()
  const [checks, setChecks] = useState<Record<number, boolean>>({})
  const tema = topicById(r.tema)!
  const f = focoById(r.tema)
  const antes = [...cadeiaDe(r.tema), r.tema]
  const idx = ordenadas.findIndex((x) => x.id === r.id)
  const prev = ordenadas[idx - 1], next = ordenadas[idx + 1]
  const exs = (r.exercicios ?? []).map((e) => findExercise(e)).filter((x) => !!x)
  const v = valoresPorTema[r.tema]

  return (
    <Page>
      <div className="rise">
        <Link to="/md/receitas" className="text-sm text-ink-3 hover:text-accent flex items-center gap-1"><IArrowL className="w-3.5 h-3.5" /> Todas as receitas</Link>
        <div className="mt-4"><Eyebrow>Receita de cálculo · {tema.short}</Eyebrow></div>
        <h1 className="font-display text-[2rem] sm:text-[2.6rem] leading-[1.08] font-semibold tracking-tight mt-2"><Inline text={r.titulo} /></h1>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          {f && <span className="chip" style={{ color: NIVEL_COR[f.nivel], background: `color-mix(in oklab, ${NIVEL_COR[f.nivel]} 12%, transparent)` }}>{nivelNome(f.nivel)}</span>}
          {v ? <span className="chip bg-sunk text-ink-3">o tema vale ≈ {fmtVal(v)} valores</span> : null}
        </div>
      </div>

      {/* Em 1 frase */}
      <div className="mt-8 rounded-3xl bg-accent text-accent-ink p-6 sm:p-7">
        <div className="text-[11px] font-semibold uppercase tracking-[0.16em] opacity-75 mb-2">Em 1 frase</div>
        <div className="font-display text-[1.25rem] sm:text-[1.45rem] leading-snug [&_.katex]:text-[1em]"><Inline text={r.frase} /></div>
      </div>

      {/* Como reconheces + antes */}
      <div className="mt-5 grid gap-4">
        <Callout tone="warn" icon={<IAlert className="w-4 h-4" />} title="Como reconheces esta pergunta">
          <div className="text-[15px] text-ink-2"><Inline text={r.quando} /></div>
        </Callout>
        {antes.length > 1 && (
          <div className="card p-4 sm:p-5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-3 mb-2">Antes desta receita, convém saberes</div>
            <div className="flex flex-wrap items-center gap-2">
              {antes.map((t, i) => (
                <span key={t} className="flex items-center gap-2">
                  <Link to={`/md/tema/${t}`} className="chip border border-line hover:border-accent hover:text-accent transition">{topicById(t)!.short}</Link>
                  {i < antes.length - 1 && <IArrowR className="w-3.5 h-3.5 text-ink-3" />}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Cola */}
      {(r.cola || r.colaDiagram) && (
        <section className="mt-12">
          <SectionTitle n={1} title="O que tens de saber de cor" sub="Se não souberes isto, a receita não funciona. Usa os cartões de “Decorar” para fixar." />
          <div className="card p-5 sm:p-6">
            {r.cola && <Rich text={r.cola} />}
            {r.colaDiagram && <Diagram d={r.colaDiagram} />}
          </div>
        </section>
      )}

      {/* Passos */}
      <section className="mt-12">
        <SectionTitle n={2} title="A receita" sub="Os mesmos passos, sempre pela mesma ordem." />
        <ol className="space-y-3">
          {r.passos.map((p, i) => (
            <li key={i} className="card p-4 sm:p-5 flex gap-4">
              <span className="w-8 h-8 shrink-0 rounded-full bg-accent text-accent-ink font-bold flex items-center justify-center">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-[1.05rem] text-ink"><Inline text={p.titulo} /></div>
                <div className="mt-1 text-[15.5px] text-ink-2"><Inline text={p.faz} /></div>
                <div className="mt-2.5 flex gap-2 rounded-xl bg-sunk px-3.5 py-2.5 text-[14.5px] text-ink-2">
                  <span className="font-semibold text-accent shrink-0">Porquê?</span><span><Inline text={p.porque} /></span>
                </div>
                {p.armadilha && (
                  <div className="mt-2 flex gap-2 rounded-xl bg-bad/10 px-3.5 py-2.5 text-[14.5px] text-ink-2">
                    <span className="font-semibold text-bad shrink-0">Cuidado!</span><span><Inline text={p.armadilha} /></span>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Exemplos */}
      <section className="mt-12">
        <SectionTitle n={3} title="Vamos fazer juntos" sub="Antes de carregares em “Próximo passo”, tenta adivinhar o que vem a seguir." />
        <div className="space-y-10">
          {r.exemplos.map((e, i) => (
            <div key={i}>
              {r.exemplos.length > 1 && <div className="text-sm font-semibold text-ink-3 mb-2">Exemplo {i + 1}</div>}
              <div className="card p-5 sm:p-6 mb-5 bg-sunk/50">
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-3 mb-2">Enunciado</div>
                <Rich text={e.enunciado} className="!text-ink" />
                {e.diagram && <Diagram d={e.diagram} />}
              </div>
              <StepReveal steps={e.passos} answer={e.resposta} finalDiagram={e.solutionDiagram} />
            </div>
          ))}
        </div>
      </section>

      {/* Checklist */}
      <section className="mt-12">
        <div className="relative rounded-3xl border-2 border-dashed border-accent/50 p-6 sm:p-7">
          <div className="flex items-center gap-2 font-display text-xl font-semibold text-accent mb-1"><IPen /> Antes de entregar, verifica</div>
          <p className="text-sm text-ink-3 mb-4">Copia esta lista para o caderno e vai riscando no teste.</p>
          <ul className="space-y-2">
            {r.checklist.map((c, i) => (
              <li key={i}>
                <button onClick={() => setChecks({ ...checks, [i]: !checks[i] })} className="w-full text-left flex items-start gap-3 rounded-xl px-2 py-1.5 hover:bg-sunk transition">
                  <span className={`w-5 h-5 mt-0.5 shrink-0 rounded-md border-2 flex items-center justify-center transition ${checks[i] ? 'bg-good border-good text-white' : 'border-line'}`}>{checks[i] && <ICheck className="w-3.5 h-3.5" />}</span>
                  <span className={`text-[15.5px] ${checks[i] ? 'text-ink-3 line-through' : 'text-ink'}`}><Inline text={c} /></span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Treino rápido */}
      {r.treino && r.treino.length > 0 && (
        <section className="mt-12">
          <SectionTitle n={4} title="Treino rápido" sub="Perguntas curtas para ver se percebeste a receita." />
          <MiniQuiz questions={r.treino} onScore={() => {}} />
        </section>
      )}

      {/* Exercícios */}
      {exs.length > 0 && (
        <section className="mt-12">
          <SectionTitle n={5} title="Agora sozinho" sub="Exercícios dos temas que usam esta receita. Faz no caderno, com a checklist ao lado." />
          <div className="space-y-4">
            {exs.map((x, i) => (
              <ExerciseCard key={x!.exercise.id} ex={x!.exercise} index={i} topicTitle={x!.topic.short}
                done={!!prog.topics[x!.topic.id]?.exercises?.[x!.exercise.id]}
                onToggle={() => updateTopic(x!.topic.id, (p) => ({ ...p, exercises: { ...(p.exercises ?? {}), [x!.exercise.id]: !p.exercises?.[x!.exercise.id] } }))} />
            ))}
          </div>
        </section>
      )}

      <nav className="mt-16 grid sm:grid-cols-2 gap-3">
        {prev ? <Link to={`/md/receitas/${prev.id}`} className="card p-4 hover:border-accent transition"><div className="text-xs text-ink-3 flex items-center gap-1"><IArrowL className="w-3.5 h-3.5" /> Receita anterior</div><div className="font-semibold mt-1"><Inline text={prev.titulo} /></div></Link> : <span />}
        {next && <Link to={`/md/receitas/${next.id}`} className="card p-4 hover:border-accent transition text-right"><div className="text-xs text-ink-3 flex items-center gap-1 justify-end">Receita seguinte <IArrowR className="w-3.5 h-3.5" /></div><div className="font-semibold mt-1"><Inline text={next.titulo} /></div></Link>}
      </nav>
      <div className="mt-6 text-center"><Link to={`/md/tema/${r.tema}`} className="text-sm text-accent inline-flex items-center gap-1"><ICalc className="w-4 h-4" /> Rever a teoria: {tema.title}</Link></div>
    </Page>
  )
}
