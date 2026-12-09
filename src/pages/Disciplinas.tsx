import { Link } from 'react-router-dom'
import { topics as amTopics } from '../lib/content'
import { topics as mdTopics } from '../md/lib/content'
import { topics as algaTopics } from '../alga/content'
import { mastery, useAccount, type TopicProgress } from '../lib/account'
import { mastery as mdMastery } from '../md/lib/progress'
import { DISCIPLINAS, type DiscId } from '../lib/disciplinas'
import { IArrowR, IChart, IStar } from '../components/Icons'

function saudacao() {
  const h = new Date().getHours()
  return h < 6 ? 'Boa noite' : h < 13 ? 'Bom dia' : h < 20 ? 'Boa tarde' : 'Boa noite'
}

/** Domínio médio (0–100) e exercícios feitos de uma disciplina. */
function resumo(id: DiscId, p: Record<string, TopicProgress>) {
  const lista: { id: string; exercises: unknown[]; m: number }[] =
    id === 'am' ? amTopics.map((t) => ({ id: t.id, exercises: t.exercises, m: mastery(t, p[t.id]) }))
      : id === 'md' ? mdTopics.map((t) => ({ id: t.id, exercises: t.exercises, m: mdMastery(t, p[t.id]) }))
        : algaTopics.map((t) => ({ id: t.id, exercises: t.exercises, m: mastery(t, p[t.id]) }))
  const media = lista.length ? Math.round(lista.reduce((s, t) => s + t.m, 0) / lista.length) : 0
  const feitos = lista.reduce((s, t) => s + Object.values(p[t.id]?.exercises ?? {}).filter(Boolean).length, 0)
  const total = lista.reduce((s, t) => s + t.exercises.length, 0)
  return { media, feitos, total, temas: lista.length }
}

export default function Disciplinas() {
  const { user, progress } = useAccount()

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 pt-6 sm:pt-12 pb-24">
      <div className="rise">
        <div className="text-[12px] font-semibold uppercase tracking-[0.16em] text-ink-3">{saudacao()}, {user?.nome}</div>
        <h1 className="font-display text-[2.3rem] sm:text-[3.2rem] leading-[1.02] font-semibold tracking-tight mt-2">O que vamos estudar?</h1>
        <p className="mt-3 max-w-2xl text-[16.5px] text-ink-2">Escolhe a disciplina. O teu progresso fica guardado na tua conta, em todas as disciplinas, e conta tudo para o ranking.</p>
      </div>

      <div className="mt-8 grid md:grid-cols-3 gap-5">
        {DISCIPLINAS.map((d, i) => {
          const r = resumo(d.id, progress.topics)
          return (
            <Link key={d.id} to={`/${d.id}`} className="rise group relative overflow-hidden rounded-[1.75rem] p-6 sm:p-7 text-white flex flex-col min-h-[300px] transition hover:-translate-y-0.5 hover:shadow-xl" style={{ background: d.fundo, animationDelay: `${i * 60}ms` }}>
              <div className="absolute -right-2 -top-4 text-[8rem] leading-none opacity-15 select-none font-display" aria-hidden>{d.emoji}</div>
              <div className="relative flex items-center gap-2">
                <span className="rounded-full bg-white/20 px-3 py-1 text-[12px] font-bold tracking-wide">{d.sigla}</span>
                {!d.pronta && <span className="rounded-full bg-black/20 px-3 py-1 text-[12px] font-semibold">Em preparação</span>}
              </div>
              <h2 className="relative font-display text-[1.7rem] leading-[1.08] font-semibold tracking-tight mt-4">{d.nome}</h2>
              <p className="relative mt-2 text-[14.5px] opacity-90">{d.resumo}</p>
              <div className="relative mt-auto pt-6">
                {d.pronta ? (
                  <>
                    <div className="flex items-baseline justify-between text-[13px] opacity-90 mb-1.5">
                      <span>{r.temas} temas · {r.feitos}/{r.total} exercícios</span>
                      <b className="text-[15px]">{r.media}%</b>
                    </div>
                    <div className="h-2 rounded-full bg-white/20 overflow-hidden"><div className="h-full rounded-full bg-white" style={{ width: `${r.media}%` }} /></div>
                  </>
                ) : <div className="text-[13px] opacity-80">Vê o que vai ter</div>}
                <div className="mt-4 inline-flex items-center gap-1.5 font-semibold text-[15px]">
                  {d.pronta ? (r.media > 0 ? 'Continuar' : 'Começar') : 'Abrir'} <IArrowR className="w-4 h-4 transition group-hover:translate-x-0.5" />
                </div>
              </div>
            </Link>
          )
        })}
      </div>

      <div className="mt-8 grid sm:grid-cols-2 gap-4">
        <Link to="/ranking" className="card p-5 flex items-center gap-4 hover:border-accent transition">
          <span className="w-11 h-11 rounded-2xl bg-accent/12 text-accent flex items-center justify-center"><IStar className="w-5 h-5" /></span>
          <span><b className="block">Ranking</b><span className="text-ink-3 text-sm">Pontos de todas as disciplinas juntas</span></span>
          <IArrowR className="ml-auto w-4 h-4 text-ink-3" />
        </Link>
        <Link to="/perfil" className="card p-5 flex items-center gap-4 hover:border-accent transition">
          <span className="w-11 h-11 rounded-2xl bg-accent/12 text-accent flex items-center justify-center"><IChart className="w-5 h-5" /></span>
          <span className="flex-1 min-w-0"><b className="block">O meu progresso</b><span className="text-ink-3 text-sm">Notas dos testes e evolução</span></span>
          <IArrowR className="ml-auto w-4 h-4 text-ink-3" />
        </Link>
      </div>
    </div>
  )
}
