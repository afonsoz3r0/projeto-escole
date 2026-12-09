import { Link } from 'react-router-dom'
import { plano, provaById, topicById } from '../lib/content'
import { mastery, togglePlano, useAccount } from '../lib/account'
import { Inline, Rich } from '../components/Rich'
import { ICheck, ITimer } from '../components/Icons'
import { Bar, Eyebrow, Page, Ring } from '../components/Ui'

export default function Plano() {
  const { progress } = useAccount()
  const feitas = plano.sessoes.filter((s) => progress.plano[s.id]).length
  const pct = Math.round((100 * feitas) / Math.max(1, plano.sessoes.length))
  const proxima = plano.sessoes.findIndex((s) => !progress.plano[s.id])
  return (
    <Page>
      <Eyebrow>Programa de estudo</Eyebrow>
      <h1 className="font-display text-[2.3rem] sm:text-[2.9rem] font-semibold tracking-tight leading-tight mt-2">Do zero ao Teste A, por blocos.</h1>
      <div className="mt-4"><Rich text={plano.intro} /></div>
      <div className="card p-5 mt-6 flex items-center gap-4">
        <Ring value={pct} size={54} label={`${pct}%`} />
        <div className="flex-1"><div className="font-semibold">{feitas} de {plano.sessoes.length} blocos feitos</div><div className="mt-2"><Bar value={pct} /></div></div>
      </div>

      <ol className="mt-8 relative">
        {plano.sessoes.map((s, i) => {
          const done = !!progress.plano[s.id]
          const isNext = i === proxima
          return (
            <li key={s.id} className="relative pl-12 pb-6">
              {i < plano.sessoes.length - 1 && <span className={`absolute left-[17px] top-10 bottom-0 w-0.5 ${done ? 'bg-good/50' : 'bg-line'}`} />}
              <button onClick={() => togglePlano(s.id)} aria-label={done ? 'Marcar como por fazer' : 'Marcar como feito'}
                className={`absolute left-0 top-1 w-9 h-9 rounded-full border-2 flex items-center justify-center font-bold text-sm transition ${done ? 'bg-good border-good text-white' : isNext ? 'border-accent text-accent bg-accent/10' : 'border-line text-ink-3 bg-surface hover:border-accent'}`}>
                {done ? <ICheck className="w-5 h-5" /> : i + 1}
              </button>
              <div className={`card p-5 sm:p-6 transition ${isNext ? 'border-accent shadow-[0_0_0_4px_color-mix(in_oklab,var(--accent)_12%,transparent)]' : ''} ${done ? 'opacity-75' : ''}`}>
                <div className="flex flex-wrap items-center gap-2">
                  {isNext && <span className="chip bg-accent text-accent-ink">Agora</span>}
                  <span className="chip bg-sunk text-ink-2"><ITimer className="w-3.5 h-3.5" /> {s.tempo}</span>
                </div>
                <h2 className="font-display text-[1.35rem] font-semibold mt-2 leading-tight">{s.titulo}</h2>
                <div className="mt-1 text-[15px] text-ink-2"><Inline text={s.objetivo} /></div>
                {s.temas.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {s.temas.map((id) => { const t = topicById(id); if (!t) return null; const m = mastery(t, progress.topics[id]); return (
                      <Link key={id} to={`/am/tema/${id}`} className="chip border border-line !py-1.5 !px-3 hover:border-accent hover:text-accent"><Ring value={m} size={16} /> {t.short}</Link>
                    ) })}
                    {s.prova && provaById(s.prova) && <Link to={`/am/testes/${s.prova}`} className="chip border border-accent-2/50 text-accent-2 !py-1.5 !px-3 hover:bg-accent-2/10"><ITimer className="w-3.5 h-3.5" /> {provaById(s.prova)!.titulo}</Link>}
                  </div>
                )}
                <ul className="mt-4 space-y-1.5 text-[15px] text-ink-2">
                  {s.tarefas.map((x, k) => <li key={k} className="flex gap-2"><span className="text-accent mt-0.5">›</span><span><Inline text={x} /></span></li>)}
                </ul>
                <button onClick={() => togglePlano(s.id)} className={`mt-4 btn !py-2 text-sm ${done ? 'btn-ghost' : 'btn-primary'}`}>{done ? 'Desmarcar' : <><ICheck className="w-4 h-4" /> Bloco feito</>}</button>
              </div>
            </li>
          )
        })}
      </ol>

      <section className="card p-6 mt-4">
        <h2 className="font-display text-xl font-semibold">Dicas para o dia do teste</h2>
        <ul className="mt-3 space-y-2 text-[15px] text-ink-2">{plano.dicas.map((d, i) => <li key={i} className="flex gap-2"><span className="text-accent">•</span><span><Inline text={d} /></span></li>)}</ul>
      </section>
    </Page>
  )
}
