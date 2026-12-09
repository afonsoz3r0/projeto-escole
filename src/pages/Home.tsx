import { Link } from 'react-router-dom'
import { chapters, daysUntil, fmt1, plano, provaById, provas, topicById, topics } from '../lib/content'
import { dataPT, mastery, useAccount } from '../lib/account'
import { Inline } from '../components/Rich'
import { IArrowR, IRoute, ISheet, ITimer, ICheck } from '../components/Icons'
import { Bar, Ring } from '../components/Ui'

function saudacao() {
  const h = new Date().getHours()
  return h < 6 ? 'Boa noite' : h < 13 ? 'Bom dia' : h < 20 ? 'Boa tarde' : 'Boa noite'
}

export default function Home() {
  const { user, progress, attempts } = useAccount()
  const dias = daysUntil(provas.teste.data)
  const media = Math.round(topics.reduce((s, t) => s + mastery(t, progress.topics[t.id]), 0) / Math.max(1, topics.length))
  const exFeitos = topics.reduce((s, t) => s + Object.values(progress.topics[t.id]?.exercises ?? {}).filter(Boolean).length, 0)
  const exTotal = topics.reduce((s, t) => s + t.exercises.length, 0)
  const ultimo = progress.ultimo ? topicById(progress.ultimo) : undefined
  const proxima = plano.sessoes.find((s) => !progress.plano[s.id])
  const feitas = plano.sessoes.filter((s) => progress.plano[s.id]).length

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 pt-6 sm:pt-12 pb-24">
      {/* topo */}
      <section className="rise grid lg:grid-cols-[1.55fr_1fr] gap-5">
        <div className="relative overflow-hidden rounded-[2rem] p-7 sm:p-10 text-white" style={{ background: 'radial-gradient(130% 120% at 0% 0%, #12a08c 0%, #0b5e54 50%, #062f2a 100%)' }}>
          <svg className="absolute right-0 bottom-0 w-[70%] h-[70%] opacity-25" viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden>
            <path d="M0 180 C 70 180, 100 30, 170 30 S 260 130, 300 80" fill="none" stroke="white" strokeWidth="3" />
            <line x1="110" y1="2" x2="240" y2="58" stroke="#ffb27a" strokeWidth="3" strokeLinecap="round" /><circle cx="170" cy="30" r="5" fill="#ffb27a" />
          </svg>
          <div className="relative">
            <div className="text-[12px] font-semibold uppercase tracking-[0.16em] opacity-80">{saudacao()}, {user?.nome}</div>
            <h1 className="font-display text-[2.3rem] sm:text-[3.2rem] leading-[1.02] font-semibold tracking-tight mt-3">Vamos preparar<br />o <span className="text-[#ffcfa8]">Teste A</span>.</h1>
            <p className="mt-4 max-w-lg text-[16.5px] opacity-90">Capítulo 1 (funções de uma variável) e capítulo 5 (cálculo diferencial em ℝⁿ). Segue o programa de estudo, um bloco de cada vez.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to={proxima ? '/am/plano' : '/am/testes'} className="btn bg-white text-[#0b5e54] hover:bg-white/90">{proxima ? <>Continuar o programa <IArrowR className="w-4 h-4" /></> : <>Fazer uma simulação <IArrowR className="w-4 h-4" /></>}</Link>
              {ultimo && <Link to={`/am/tema/${ultimo.id}`} className="btn border border-white/40 text-white hover:bg-white/10">Voltar a: {ultimo.short}</Link>}
            </div>
          </div>
        </div>
        <div className="grid grid-rows-[auto_1fr] gap-5">
          <div className="card p-6 flex items-center gap-5">
            <div className="flex-1">
              <div className="text-sm text-ink-3">{Number.isFinite(dias) ? (dias <= 0 ? 'O teste é hoje' : dias === 1 ? 'O teste é amanhã' : 'Faltam') : 'Data do teste'}</div>
              <div className={`font-display leading-none font-semibold tabular-nums mt-1 ${Number.isFinite(dias) ? 'text-[2.6rem]' : 'text-[1.9rem]'}`}>{Number.isFinite(dias) ? (dias > 1 ? `${dias} dias` : dias === 1 ? 'Amanhã' : 'Hoje') : 'A confirmar'}</div>
              <div className="text-sm text-ink-3 mt-1">{provas.teste.duracao} · com formulário · sem calculadora</div>
            </div>
            <ITimer className="w-10 h-10 text-accent-2" />
          </div>
          <div className="card p-6 flex items-center gap-5">
            <Ring value={media} size={92} stroke={9} label={`${media}%`} />
            <div className="flex-1 space-y-2 text-sm">
              <div className="font-semibold text-ink text-base">O teu progresso</div>
              <div className="flex justify-between text-ink-2"><span>Exercícios feitos</span><b className="text-ink tabular-nums">{exFeitos}/{exTotal}</b></div>
              <div className="flex justify-between text-ink-2"><span>Programa</span><b className="text-ink tabular-nums">{feitas}/{plano.sessoes.length} blocos</b></div>
              <div className="flex justify-between text-ink-2"><span>Testes feitos</span><b className="text-ink tabular-nums">{attempts.length}</b></div>
            </div>
          </div>
        </div>
      </section>

      {/* próximo passo */}
      {proxima && (
        <section className="mt-8">
          <Link to="/am/plano" className="card p-5 sm:p-6 flex flex-wrap items-center gap-4 hover:border-accent transition">
            <span className="w-12 h-12 rounded-2xl bg-accent/12 text-accent flex items-center justify-center"><IRoute className="w-6 h-6" /></span>
            <div className="flex-1 min-w-[220px]">
              <div className="text-xs font-semibold uppercase tracking-wider text-accent">Próximo bloco do programa · {proxima.tempo}</div>
              <div className="font-display text-xl font-semibold mt-0.5">{proxima.titulo}</div>
              <div className="text-sm text-ink-2 mt-0.5"><Inline text={proxima.objetivo} /></div>
            </div>
            <IArrowR className="w-5 h-5 text-accent" />
          </Link>
        </section>
      )}

      {/* matéria */}
      {chapters.map((c) => (
        <section key={c.n} className="mt-12">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-[1.7rem] sm:text-[1.9rem] font-semibold tracking-tight">Capítulo {c.n} · {c.title}</h2>
          </div>
          <div className="mt-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {topics.filter((t) => t.chapter === c.n).map((t) => {
              const m = mastery(t, progress.topics[t.id])
              return (
                <Link key={t.id} to={`/am/tema/${t.id}`} className="card p-5 hover:border-accent transition flex flex-col group">
                  <div className="flex items-start gap-3">
                    <span className="font-mono text-xs text-ink-3 pt-1">{t.section}</span>
                    <div className="flex-1 font-display text-[1.2rem] font-semibold leading-tight group-hover:text-accent">{t.short}</div>
                    {m >= 100 ? <span className="w-7 h-7 rounded-full bg-good/15 text-good flex items-center justify-center"><ICheck className="w-4 h-4" /></span> : null}
                  </div>
                  <div className="mt-2 text-[14px] text-ink-3 line-clamp-2"><Inline text={t.oneLiner.split('. ')[0] + '.'} /></div>
                  <div className="mt-auto pt-4">
                    <Bar value={m} />
                    <div className="mt-2 flex justify-between text-xs text-ink-3"><span>{m}% dominado</span><span>{t.peso ?? `~${t.minutes} min`}</span></div>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      ))}

      {/* atalhos + últimas notas */}
      <section className="mt-12 grid lg:grid-cols-[1fr_1.2fr] gap-5">
        <div className="grid gap-4">
          <Link to="/am/testes" className="card p-5 flex items-center gap-4 hover:border-accent transition"><ITimer className="w-7 h-7 text-accent" /><div><div className="font-semibold">Testes e simulações</div><div className="text-sm text-ink-3">{provas.provas.length} testes com resolução e cronómetro</div></div></Link>
          <Link to="/am/formulario" className="card p-5 flex items-center gap-4 hover:border-accent transition"><ISheet className="w-7 h-7 text-accent" /><div><div className="font-semibold">Formulário</div><div className="text-sm text-ink-3">Derivadas, trigonometria e as fórmulas dos capítulos 1 e 5</div></div></Link>
        </div>
        <div className="card p-5 sm:p-6">
          <div className="flex items-center justify-between"><div className="font-semibold">Últimos testes</div><Link to="/perfil" className="text-sm text-accent">Ver tudo</Link></div>
          {attempts.length === 0 ? <p className="text-sm text-ink-3 mt-3">Ainda não fizeste nenhum teste. Quando acabares um, a nota aparece aqui.</p> : (
            <ul className="mt-3 divide-y divide-line">
              {attempts.slice(0, 4).map((a) => (
                <li key={a.id} className="py-2.5 flex items-center gap-3 text-sm">
                  <Ring value={5 * a.nota} size={34} label={fmt1(a.nota)} />
                  <span className="flex-1 truncate">{provaById(a.provaId)?.titulo ?? a.provaId}</span>
                  <span className="text-ink-3">{dataPT(a.data)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  )
}
