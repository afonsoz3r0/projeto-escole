import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { allDecks, cadeiaDe, focoById, receitasDoTema, symbolsInTopic, topicById, topics, valoresPorTema } from '../lib/content'
import { mastery, updateTopic, useProgress } from '../lib/progress'
import { Diagram } from '../components/Diagram'
import { ExerciseCard, MiniQuiz, StepReveal } from '../components/Learn'
import { Inline, M, Rich } from '../components/Rich'
import { IAlert, IArrowL, IArrowR, IBulb, ICalc, IPen, ITarget } from '../components/Icons'
import { NIVEL_COR, fmtVal, nivelNome } from './Foco'
import { Callout, Eyebrow, Page, Ring, SectionTitle } from '../components/Ui'

const SECTIONS = [
  ['s-frase', 'Em 1 frase'], ['s-simbolos', 'Símbolos'], ['s-intuicao', 'Intuição'], ['s-regra', 'A regra'], ['s-exemplo', 'Exemplo'],
  ['s-erros', 'Erros comuns'], ['s-caderno', 'Caderno'], ['s-quiz', 'Mini-quiz'], ['s-exercicios', 'Exercícios'],
] as const

const KIND = {
  def: { label: 'Definição', color: 'var(--accent)' },
  theorem: { label: 'Teorema', color: '#2f84d6' },
  note: { label: 'Nota', color: 'var(--ink-3)' },
  extra: { label: 'Extra (não está nos slides)', color: 'var(--warn)' },
  example: { label: 'Exemplo', color: 'var(--good)' },
}

export default function TopicPage() {
  const { id = '' } = useParams()
  const t = topicById(id)
  const prog = useProgress()
  const loc = useLocation()

  useEffect(() => { if (t) updateTopic(t.id, (p) => ({ ...p, visited: true })) }, [t?.id])
  useEffect(() => {
    if (loc.hash) setTimeout(() => document.getElementById(loc.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 80)
  }, [loc.hash, t?.id])

  if (!t) return <Page><p>Tema não encontrado. <Link className="text-accent" to="/md">Voltar ao início</Link></p></Page>
  const p = prog.topics[t.id] ?? {}
  const idx = topics.findIndex((x) => x.id === t.id)
  const prev = topics[idx - 1], next = topics[idx + 1]
  const doneCount = Object.values(p.exercises ?? {}).filter(Boolean).length

  return (
    <div className="xl:grid xl:grid-cols-[1fr_200px] xl:gap-4 max-w-[1040px] mx-auto">
      <Page>
        {/* Cabeçalho */}
        <div className="rise">
          <Eyebrow>Tema {t.order} · {t.part}</Eyebrow>
          <h1 className="font-display text-[2.2rem] sm:text-[2.9rem] leading-[1.05] font-semibold tracking-tight mt-2">{t.title}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-3">
            <span className="flex items-center gap-2"><Ring value={mastery(t, p)} size={22} /> {mastery(t, p)}% dominado</span>
            <span>⏱ ~{t.minutes} min</span>
            <span>{doneCount}/{t.exercises.length} exercícios feitos</span>
            <span>Slides {t.slides}</span>
          </div>
        </div>

        {/* Prioridade, pré-requisitos e receitas */}
        <FocoBox id={t.id} />

        {/* 1. Em 1 frase */}
        <section className="mt-10">
          <div id="s-frase" className="scroll-mt-20 rounded-3xl bg-accent text-accent-ink p-6 sm:p-8">
            <div className="text-[11px] font-semibold uppercase tracking-[0.16em] opacity-75 mb-2">Em 1 frase</div>
            <div className="font-display text-[1.35rem] sm:text-[1.6rem] leading-snug [&_.katex]:text-[1em]"><Inline text={t.oneLiner} /></div>
          </div>
        </section>

        {/* Símbolos deste tema */}
        <SymbolsBox id={t.id} />

        {/* 2. Intuição */}
        <section className="mt-14">
          <SectionTitle n={1} id="s-intuicao" title="Intuição" sub="Primeiro perceber, depois formalizar." />
          <Rich text={t.intuition.analogy} />
          {t.intuition.diagram && <Diagram d={{ ...t.intuition.diagram, caption: t.intuition.caption ?? t.intuition.diagram.caption }} />}
          <p className="text-xs text-ink-3 flex items-center gap-1.5"><IPen className="w-3.5 h-3.5" /> Desenho pensado para copiares à mão.</p>
        </section>

        {/* 3. Regra formal */}
        <section className="mt-14">
          <SectionTitle n={2} id="s-regra" title="A regra (como está nos slides)" />
          <div className="space-y-4">
            {t.formal.map((b, i) => (
              <div key={i} className="card p-5 sm:p-6 border-l-4" style={{ borderLeftColor: KIND[b.kind].color }}>
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] mb-1" style={{ color: KIND[b.kind].color }}>{KIND[b.kind].label}</div>
                {b.title && <div className="font-display text-lg font-semibold mb-2">{b.title}</div>}
                <Rich text={b.body} />
                {b.diagram && <Diagram d={b.diagram} />}
              </div>
            ))}
          </div>
        </section>

        {/* 4. Exemplo resolvido */}
        <section className="mt-14">
          <SectionTitle n={3} id="s-exemplo" title="Exemplo resolvido" sub="Carrega em “Próximo passo”. Antes de carregar, tenta adivinhar o que vem a seguir." />
          <div className="card p-5 sm:p-6 mb-5 bg-sunk/50">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-3 mb-2">Enunciado</div>
            <Rich text={t.example.statement} className="!text-ink" />
            {t.example.diagram && <Diagram d={t.example.diagram} />}
          </div>
          <StepReveal key={t.id} steps={t.example.steps} answer={t.example.answer} onDone={() => updateTopic(t.id, (x) => ({ ...x, exampleDone: true }))} />
        </section>

        {/* 5. Erros comuns */}
        <section className="mt-14">
          <SectionTitle n={4} id="s-erros" title="Erros comuns" />
          <div className="space-y-3">
            {t.mistakes.map((m, i) => (
              <div key={i} className="grid sm:grid-cols-2 gap-px rounded-2xl overflow-hidden border border-line bg-line">
                <div className="bg-surface p-4"><div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-bad mb-1.5"><IAlert className="w-3.5 h-3.5" /> O erro</div><Rich text={m.wrong} /></div>
                <div className="bg-surface p-4"><div className="text-xs font-semibold uppercase tracking-wider text-good mb-1.5">✓ Como evitar</div><Rich text={m.right} /></div>
              </div>
            ))}
          </div>
        </section>

        {/* 6. Aponta no caderno */}
        <section className="mt-14">
          <div id="s-caderno" className="scroll-mt-20 relative rounded-3xl border-2 border-dashed border-accent/50 p-6 sm:p-7"
            style={{ backgroundImage: 'repeating-linear-gradient(transparent 0 31px, color-mix(in oklab, var(--accent) 12%, transparent) 31px 32px)' }}>
            <div className="flex items-center gap-2 font-display text-xl font-semibold text-accent mb-3"><IPen /> Aponta no caderno</div>
            <ul className="space-y-2 text-[1.04rem] leading-[2]">
              {t.notebook.map((n, i) => <li key={i} className="flex gap-2"><span className="text-accent">✎</span><span><Inline text={n} /></span></li>)}
            </ul>
            {(allDecks.find((d) => d.id === t.id)?.cards.length ?? 0) > 0 && (
              <Link to={`/md/decorar?tema=${t.id}`} className="btn btn-primary mt-5">Decorar isto com cartões ({allDecks.find((d) => d.id === t.id)!.cards.length})</Link>
            )}
          </div>
        </section>

        {/* 7. Mini-quiz */}
        <section className="mt-14">
          <SectionTitle n={5} id="s-quiz" title="Mini-quiz" sub="Correção imediata. Conta para o teu progresso." />
          <MiniQuiz key={t.id} questions={t.quiz} onScore={(s) => updateTopic(t.id, (x) => ({ ...x, quizBest: Math.max(x.quizBest ?? 0, s) }))} />
          {p.quizBest !== undefined && <p className="mt-2 text-sm text-ink-3">Melhor resultado: <b className="text-ink">{Math.round(p.quizBest * 100)}%</b></p>}
        </section>

        {/* 8. Exercícios */}
        <section className="mt-14">
          <SectionTitle n={6} id="s-exercicios" title="Exercícios" sub="Do mais fácil ao tipo exame. Tenta sozinho, depois dica 1, depois dica 2, só no fim a resolução." />
          <Callout tone="accent" icon={<IBulb className="w-4 h-4" />} title="Como usar">
            <p className="text-[15px] text-ink-2">Pega no caderno, resolve, e só depois confirma. Marca “Feito” quando acertares sem ver a resolução: é isso que conta para o progresso.</p>
          </Callout>
          <div className="mt-5 space-y-4">
            {t.exercises.map((e, i) => (
              <ExerciseCard key={e.id} ex={e} index={i} done={!!p.exercises?.[e.id]}
                onToggle={() => updateTopic(t.id, (x) => ({ ...x, exercises: { ...(x.exercises ?? {}), [e.id]: !x.exercises?.[e.id] } }))} />
            ))}
          </div>
        </section>

        {/* navegação */}
        <nav className="mt-16 grid sm:grid-cols-2 gap-3">
          {prev ? <Link to={`/md/tema/${prev.id}`} className="card p-4 hover:border-accent transition"><div className="text-xs text-ink-3 flex items-center gap-1"><IArrowL className="w-3.5 h-3.5" /> Anterior</div><div className="font-semibold mt-1">{prev.title}</div></Link> : <span />}
          {next && <Link to={`/md/tema/${next.id}`} className="card p-4 hover:border-accent transition text-right"><div className="text-xs text-ink-3 flex items-center gap-1 justify-end">Seguinte <IArrowR className="w-3.5 h-3.5" /></div><div className="font-semibold mt-1">{next.title}</div></Link>}
        </nav>
      </Page>

      {/* índice lateral */}
      <aside className="no-print hidden xl:block">
        <div className="sticky top-20 pt-14">
          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-3 mb-3">Nesta página</div>
          <ul className="space-y-1.5 text-sm border-l border-line">
            {SECTIONS.map(([sid, label]) => (
              <li key={sid}><a href={`#/md/tema/${t.id}#${sid}`} onClick={(e) => { e.preventDefault(); document.getElementById(sid)?.scrollIntoView({ behavior: 'smooth' }) }} className="block pl-3 -ml-px border-l border-transparent text-ink-3 hover:text-accent hover:border-accent">{label}</a></li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  )
}

/** Caixa com os símbolos que aparecem neste tema (detetados automaticamente). */
function SymbolsBox({ id }: { id: string }) {
  const syms = symbolsInTopic(id)
  const [all, setAll] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  if (!syms.length) return null
  const shown = all ? syms : syms.slice(0, 8)
  return (
    <section className="mt-8">
      <div id="s-simbolos" className="scroll-mt-20 card p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="font-display text-lg font-semibold">Símbolos que vais ver neste tema</div>
          <Link to="/md/simbolos" className="text-sm text-accent">Dicionário completo →</Link>
        </div>
        <p className="text-sm text-ink-3 mt-1">Toca num símbolo para ver o que quer dizer.</p>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
          {shown.map((s) => {
            const isOpen = open === s.nome
            return (
              <button key={s.nome} onClick={() => setOpen(isOpen ? null : s.nome)}
                className={`text-left rounded-xl border px-3.5 py-2.5 transition ${isOpen ? 'border-accent bg-accent/5 sm:col-span-2' : 'border-line hover:border-accent/60'}`}>
                <div className="flex items-center gap-3">
                  <span className="min-w-12 shrink-0 whitespace-nowrap text-center text-accent text-[1.05rem]"><M>{s.tex!}</M></span>
                  <span className="text-[14.5px] font-medium text-ink"><Inline text={s.nome} /></span>
                </div>
                {isOpen && (
                  <div className="rise mt-2 pl-[3.75rem] text-[14.5px] text-ink-2">
                    <Inline text={s.significado} />
                    {s.exemplo && <div className="mt-1 text-ink-3"><b>Ex.:</b> <Inline text={s.exemplo} /></div>}
                  </div>
                )}
              </button>
            )
          })}
        </div>
        {syms.length > 8 && <button onClick={() => setAll(!all)} className="mt-3 text-sm text-accent">{all ? 'Mostrar menos' : `Ver todos (${syms.length})`}</button>}
      </div>
    </section>
  )
}

/** Caixa no topo do tema: quanto vale, o que precisas antes e as receitas de cálculo. */
function FocoBox({ id }: { id: string }) {
  const f = focoById(id)
  if (!f) return null
  const c = NIVEL_COR[f.nivel]
  const v = valoresPorTema[id]
  const recs = receitasDoTema(id)
  const chain = cadeiaDe(id)
  return (
    <section className="mt-8">
      <div className="card p-5 sm:p-6 border-l-4" style={{ borderLeftColor: c }}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip" style={{ color: c, background: `color-mix(in oklab, ${c} 12%, transparent)` }}><ITarget className="w-3.5 h-3.5" /> {nivelNome(f.nivel)}</span>
          {v ? <span className="text-sm text-ink-3">vale ≈ <b className="text-ink">{fmtVal(v)}</b> valores em média na frequência</span> : null}
          <Link to="/md/foco" className="ml-auto text-sm text-accent">Onde focar →</Link>
        </div>
        <p className="mt-3 text-[15px] text-ink-2"><Inline text={f.porque} /></p>
        {f.precisa.length > 0 && (
          <div className="mt-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-3 mb-2">Antes deste tema, precisas de saber</div>
            <ul className="space-y-1.5">
              {f.precisa.map((p) => (
                <li key={p.id} className="text-[14.5px] text-ink-2"><Link to={`/md/tema/${p.id}`} className="font-semibold text-accent hover:underline">{topicById(p.id)!.short}</Link>: <Inline text={p.porque} /></li>
              ))}
            </ul>
            {chain.length > f.precisa.length && (
              <p className="mt-2 text-[13.5px] text-ink-3">Ordem completa: {chain.map((x) => topicById(x)!.short).join(' → ')} → <b>{topicById(id)!.short}</b></p>
            )}
          </div>
        )}
        {recs.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {recs.map((r) => (
              <Link key={r.id} to={`/md/receitas/${r.id}`} className="chip border border-accent/40 bg-accent/10 text-accent hover:bg-accent hover:text-accent-ink transition"><ICalc className="w-3.5 h-3.5" /> Receita: <Inline text={r.titulo} /></Link>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
