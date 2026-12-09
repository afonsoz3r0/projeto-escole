import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { chapters, topics } from '../lib/content'
import { mastery, setUltimo, updateTopic, useProgress } from '../lib/account'
import type { Block, Topic } from '../lib/types'
import { Diagram } from '../components/Diagram'
import { Inline, Rich } from '../components/Rich'
import { ExerciseCard, MiniQuiz, StepReveal } from '../components/Learn'
import { IAlert, IArrowL, IArrowR, IBulb, ICheck, IPen, ITimer } from '../components/Icons'
import { Eyebrow, Page, Ring, SectionTitle } from '../components/Ui'

const KIND: Record<Block['kind'], { label: string; tone: string }> = {
  def: { label: 'Definição', tone: 'var(--accent)' },
  theorem: { label: 'Teorema / regra', tone: 'var(--accent-2)' },
  note: { label: 'Atenção', tone: 'var(--warn)' },
  extra: { label: 'Para ir mais longe', tone: 'var(--ink-3)' },
  example: { label: 'Exemplo rápido', tone: 'var(--good)' },
}

/** De onde vêm os temas: AM por omissão; ALGA usa a mesma página com os seus temas. */
export interface Fonte {
  topics: Topic[]
  chapters: { n: number; short: string }[]
  /** endereço base da disciplina, ex.: '/am' */
  base: string
  /** guardar como "último tema aberto" (só AM) */
  lembrar: boolean
}
const AM: Fonte = { topics, chapters, base: '/am', lembrar: true }

export default function TopicPage({ fonte = AM }: { fonte?: Fonte }) {
  const { id = '' } = useParams()
  return <TopicInner key={id} id={id} fonte={fonte} />
}

function TopicInner({ id, fonte }: { id: string; fonte: Fonte }) {
  const { topics, chapters, base, lembrar } = fonte
  const t = topics.find((x) => x.id === id)
  const prog = useProgress()
  const [level, setLevel] = useState<0 | 1 | 2 | 3>(0)
  useEffect(() => {
    if (!t) return
    if (!prog.topics[t.id]?.visited) updateTopic(t.id, (p) => ({ ...p, visited: true }), lembrar)
    else if (lembrar) setUltimo(t.id)
  }, [t, prog.topics, lembrar])
  if (!t) return <Page><p>Tema não encontrado. <Link className="text-accent" to={base}>Voltar ao início</Link></p></Page>

  const p = prog.topics[t.id] ?? {}
  const m = mastery(t, p)
  const idx = topics.findIndex((x) => x.id === t.id)
  const prev = topics[idx - 1], next = topics[idx + 1]
  const ch = chapters.find((c) => c.n === t.chapter)!
  const exs = t.exercises.filter((e) => !level || e.level === level)
  const doneN = t.exercises.filter((e) => p.exercises?.[e.id]).length

  const SECTIONS = [
    ['s-ideia', 'Ideia'], ['s-teoria', 'Teoria'], ...(t.method ? [['s-metodo', 'Método']] : []), ['s-exemplo', 'Exemplo'], ['s-erros', 'Erros'], ['s-quiz', 'Quiz'], ['s-exercicios', 'Exercícios'],
  ]

  return (
    <Page>
      {/* cabeçalho */}
      <div className="rise">
        <Eyebrow>{ch.short} · {t.section}</Eyebrow>
        <div className="mt-2 flex items-start gap-4">
          <h1 className="flex-1 font-display text-[2.1rem] sm:text-[2.7rem] font-semibold tracking-tight leading-[1.08]">{t.title}</h1>
          <Ring value={m} size={58} stroke={6} label={`${m}%`} />
        </div>
        <div className="mt-4 text-[17px] text-ink-2 leading-relaxed"><Inline text={t.oneLiner} /></div>
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          <span className="chip bg-sunk text-ink-2"><ITimer className="w-3.5 h-3.5" /> ~{t.minutes} min</span>
          {t.peso && <span className="chip bg-accent-2/12 text-accent-2">No teste: {t.peso}</span>}
          <span className="chip bg-sunk text-ink-2"><IPen className="w-3.5 h-3.5" /> {doneN}/{t.exercises.length} exercícios feitos</span>
        </div>
      </div>

      <nav className="no-print sticky top-[52px] lg:top-0 z-20 -mx-4 sm:-mx-8 mt-6 px-4 sm:px-8 py-2.5 bg-bg/90 backdrop-blur border-b border-line flex gap-1.5 overflow-x-auto">
        {SECTIONS.map(([sid, label]) => (
          <a key={sid} href={`#${sid}`} onClick={(e) => { e.preventDefault(); document.getElementById(sid)?.scrollIntoView({ behavior: 'smooth' }) }}
            className="chip border border-line text-ink-2 hover:border-accent hover:text-accent whitespace-nowrap !py-1">{label}</a>
        ))}
      </nav>

      {/* 1. ideia */}
      <section className="mt-10">
        <SectionTitle id="s-ideia" n={1} title="A ideia, sem fórmulas" />
        <div className="card p-5 sm:p-6 border-l-4 !border-l-accent">
          <div className="flex items-center gap-2 text-accent font-semibold mb-2"><IBulb className="w-5 h-5" /> Pensa assim</div>
          <Rich text={t.intuition.analogy} />
          {t.intuition.diagram && <Diagram d={t.intuition.diagram} />}
        </div>
      </section>

      {/* 2. teoria */}
      <section className="mt-12">
        <SectionTitle id="s-teoria" n={2} title="O que tens de saber" sub="A teoria dos slides, explicada por palavras simples." />
        <div className="space-y-4">
          {t.theory.map((b, i) => (
            <div key={i} className="card p-5 sm:p-6">
              <div className="flex flex-wrap items-baseline gap-2 mb-2">
                <span className="chip" style={{ color: KIND[b.kind].tone, background: `color-mix(in oklab, ${KIND[b.kind].tone} 12%, transparent)` }}>{KIND[b.kind].label}</span>
                {b.title && <h3 className="font-display text-[1.2rem] font-semibold"><Inline text={b.title} /></h3>}
              </div>
              <Rich text={b.body} />
              {b.diagram && <Diagram d={b.diagram} />}
            </div>
          ))}
        </div>
      </section>

      {/* 3. método */}
      {t.method && (
        <section className="mt-12">
          <SectionTitle id="s-metodo" n={3} title="O método, passo a passo" sub="Segue sempre esta ordem no teste." />
          <div className="rounded-2xl bg-accent/8 border border-accent/25 px-4 py-3 text-[15px] mb-4"><span className="font-semibold text-accent">Quando usar: </span><Inline text={t.method.quando} /></div>
          <ol className="space-y-3">
            {t.method.passos.map((s, i) => (
              <li key={i} className="card p-4 sm:p-5 flex gap-4">
                <span className="w-8 h-8 shrink-0 rounded-full bg-accent text-accent-ink flex items-center justify-center font-bold">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-ink"><Inline text={s.titulo} /></div>
                  <Rich text={s.faz} className="mt-1" />
                  {s.porque && <div className="mt-2 text-[14.5px] text-ink-3"><span className="font-semibold text-accent">Porquê: </span><Inline text={s.porque} /></div>}
                  {s.armadilha && <div className="mt-2 flex gap-2 rounded-xl bg-warn/10 px-3 py-2 text-[14.5px]"><IAlert className="w-4 h-4 mt-0.5 shrink-0 text-warn" /><span><span className="font-semibold text-warn">Cuidado: </span><Inline text={s.armadilha} /></span></div>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* 4. exemplo */}
      <section className="mt-12">
        <SectionTitle id="s-exemplo" n={t.method ? 4 : 3} title="Exemplo resolvido" sub="Tenta primeiro no caderno. Depois revela um passo de cada vez." />
        <div className="card p-5 sm:p-6 mb-4 bg-sunk/40">
          <div className="text-xs font-semibold uppercase tracking-wider text-ink-3 mb-1.5">Enunciado</div>
          <Rich text={t.example.statement} className="!text-ink" />
          {t.example.diagram && <Diagram d={t.example.diagram} />}
        </div>
        <StepReveal steps={t.example.steps} answer={t.example.answer} finalDiagram={t.example.finalDiagram} onDone={() => updateTopic(t.id, (x) => ({ ...x, exampleDone: true }), lembrar)} />
      </section>

      {/* 5. erros */}
      <section className="mt-12">
        <SectionTitle id="s-erros" n={t.method ? 5 : 4} title="Erros que tiram pontos" />
        <div className="space-y-3">
          {t.mistakes.map((mk, i) => (
            <div key={i} className="grid sm:grid-cols-2 gap-px rounded-2xl overflow-hidden border border-line bg-line">
              <div className="bg-surface p-4"><div className="text-xs font-semibold uppercase tracking-wider text-bad mb-1">✗ Errado</div><div className="text-[15px] text-ink-2"><Inline text={mk.wrong} /></div></div>
              <div className="bg-surface p-4"><div className="text-xs font-semibold uppercase tracking-wider text-good mb-1">✓ Certo</div><div className="text-[15px] text-ink-2"><Inline text={mk.right} /></div></div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. quiz */}
      <section className="mt-12">
        <SectionTitle id="s-quiz" n={t.method ? 6 : 5} title="Mini-quiz (2 minutos)" sub={p.quizBest !== undefined ? `Melhor resultado: ${Math.round(100 * p.quizBest)}%` : 'Verifica se percebeste antes dos exercícios.'} />
        <MiniQuiz questions={t.quiz} onScore={(s) => updateTopic(t.id, (x) => ({ ...x, quizBest: Math.max(x.quizBest ?? 0, s) }), lembrar)} />
      </section>

      {/* 7. exercícios */}
      <section className="mt-12">
        <SectionTitle id="s-exercicios" n={t.method ? 7 : 6} title="Exercícios" sub="Das fichas, dos testes antigos e alguns novos. Todos com resolução passo a passo." />
        <div className="flex flex-wrap gap-2 mb-4">
          {([0, 1, 2, 3] as const).map((l) => (
            <button key={l} onClick={() => setLevel(l)} className={`chip border !py-1.5 !px-3 transition ${level === l ? 'border-accent bg-accent/10 text-accent' : 'border-line text-ink-2 hover:border-accent'}`}>
              {['Todos', 'Fáceis', 'Médios', 'Tipo teste'][l]} <span className="opacity-60">{l ? t.exercises.filter((e) => e.level === l).length : t.exercises.length}</span>
            </button>
          ))}
        </div>
        <div className="space-y-4">
          {exs.map((e) => (
            <ExerciseCard key={e.id} ex={e} index={t.exercises.indexOf(e)} done={!!p.exercises?.[e.id]}
              onToggle={() => updateTopic(t.id, (x) => ({ ...x, exercises: { ...x.exercises, [e.id]: !x.exercises?.[e.id] } }), lembrar)} />
          ))}
        </div>
        {doneN === t.exercises.length && t.exercises.length > 0 && (
          <div className="rise mt-5 rounded-2xl border-2 border-good/40 bg-good/5 p-5 flex items-center gap-3"><ICheck className="w-6 h-6 text-good" /><span className="font-semibold">Fizeste todos os exercícios deste tema. Excelente!</span></div>
        )}
      </section>

      {/* navegação */}
      <div className="no-print mt-14 grid sm:grid-cols-2 gap-3">
        {prev ? <Link to={`${base}/tema/${prev.id}`} className="card p-4 hover:border-accent transition"><div className="text-xs text-ink-3 flex items-center gap-1"><IArrowL className="w-3.5 h-3.5" /> Anterior</div><div className="font-semibold mt-1">{prev.short}</div></Link> : <span />}
        {next && <Link to={`${base}/tema/${next.id}`} className="card p-4 hover:border-accent transition sm:text-right"><div className="text-xs text-ink-3 flex items-center gap-1 sm:justify-end">Seguinte <IArrowR className="w-3.5 h-3.5" /></div><div className="font-semibold mt-1">{next.short}</div></Link>}
      </div>
    </Page>
  )
}
