import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { chapters, fmt1, provaById, topics } from '../lib/content'
import { topics as mdTopics } from '../md/lib/content'
import { topics as algaTopics } from '../alga/content'
import { mastery as mdMastery } from '../md/lib/progress'
import { changePassword, dataPT, deleteAccount, logout, mastery, resetProgress, useAccount, type Attempt } from '../lib/account'
import { ILock, ILogout, IUser } from '../components/Icons'
import { Bar, Eyebrow, Page, Ring } from '../components/Ui'

function NotasChart({ attempts }: { attempts: Attempt[] }) {
  const pts = [...attempts].reverse()
  if (pts.length < 2) return <p className="text-sm text-ink-3">Faz pelo menos 2 testes para veres aqui a tua evolução.</p>
  const W = 560, H = 200, P = 30
  const x = (i: number) => P + (i * (W - 2 * P)) / (pts.length - 1)
  const y = (n: number) => H - P - (n / 20) * (H - 2 * P)
  const d = pts.map((a, i) => `${i ? 'L' : 'M'}${x(i)} ${y(a.nota)}`).join('')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
      {[0, 5, 9.5, 15, 20].map((v) => <g key={v}><line x1={P} x2={W - P} y1={y(v)} y2={y(v)} stroke={v === 9.5 ? 'var(--warn)' : 'var(--line)'} strokeDasharray={v === 9.5 ? '5 4' : undefined} /><text x={P - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--ink-3)">{fmt1(v)}</text></g>)}
      <path d={`${d}L${x(pts.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} fill="var(--accent)" opacity=".1" />
      <path d={d} fill="none" stroke="var(--accent)" strokeWidth="2.6" strokeLinejoin="round" />
      {pts.map((a, i) => <circle key={a.id} cx={x(i)} cy={y(a.nota)} r="4.5" fill={a.nota >= 9.5 ? 'var(--good)' : 'var(--bad)'} stroke="var(--paper)" strokeWidth="2"><title>{`${provaById(a.provaId)?.titulo ?? a.provaId}: ${fmt1(a.nota)}`}</title></circle>)}
    </svg>
  )
}

export default function Perfil() {
  const { user, progress, attempts } = useAccount()
  const [confirmDel, setConfirmDel] = useState(false)
  const [pw, setPw] = useState('')
  const [erro, setErro] = useState('')
  if (!user) return null
  const media = Math.round(topics.reduce((s, t) => s + mastery(t, progress.topics[t.id]), 0) / Math.max(1, topics.length))
  const melhor = attempts.length ? Math.max(...attempts.map((a) => a.nota)) : null
  return (
    <Page>
      <Eyebrow>O meu progresso</Eyebrow>
      <div className="mt-3 card p-5 sm:p-6 flex flex-wrap items-center gap-4">
        <span className="w-14 h-14 rounded-full bg-accent text-accent-ink flex items-center justify-center font-display text-2xl font-semibold">{user.nome.slice(0, 1).toUpperCase()}</span>
        <div className="flex-1 min-w-[160px]">
          <div className="font-display text-2xl font-semibold">{user.nome}</div>
          <div className="text-sm text-ink-3 flex items-center gap-1.5"><IUser className="w-4 h-4" /> @{user.username}{user.desde ? ` · conta criada a ${dataPT(user.desde)}` : ''}</div>
        </div>
        <button onClick={() => logout()} className="btn btn-ghost"><ILogout className="w-4 h-4" /> Terminar sessão</button>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3">
        {[[`${media}%`, 'matéria dominada'], [String(attempts.length), 'testes feitos'], [melhor === null ? '—' : fmt1(melhor), 'melhor nota']].map(([v, l]) => (
          <div key={l} className="card p-4 text-center"><div className="font-display text-3xl font-semibold tabular-nums">{v}</div><div className="text-xs text-ink-3 mt-1">{l}</div></div>
        ))}
      </div>

      <section className="mt-10">
        <h2 className="font-display text-2xl font-semibold">Evolução das notas</h2>
        <div className="card p-4 sm:p-5 mt-3"><NotasChart attempts={attempts} /></div>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl font-semibold">Por tema</h2>
        {chapters.map((c) => (
          <div key={c.n} className="mt-4 card p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-ink-3 mb-3">Análise Matemática · {c.short}</div>
            <div className="space-y-3">
              {topics.filter((t) => t.chapter === c.n).map((t) => {
                const m = mastery(t, progress.topics[t.id])
                const ex = Object.values(progress.topics[t.id]?.exercises ?? {}).filter(Boolean).length
                return (
                  <Link key={t.id} to={`/am/tema/${t.id}`} className="grid grid-cols-[1fr_auto] sm:grid-cols-[13rem_1fr_6rem] items-center gap-x-4 gap-y-1 group">
                    <span className="text-[14.5px] group-hover:text-accent truncate">{t.section} {t.short}</span>
                    <span className="text-xs text-ink-3 tabular-nums text-right sm:order-3">{ex}/{t.exercises.length} ex. · {m}%</span>
                    <span className="col-span-2 sm:col-span-1 sm:order-2"><Bar value={m} /></span>
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
        {algaTopics.length > 0 && (
          <div className="mt-4 card p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-ink-3 mb-3">Álgebra Linear e Geometria Analítica</div>
            <div className="space-y-3">
              {algaTopics.map((t) => {
                const m = mastery(t, progress.topics[t.id])
                const ex = Object.values(progress.topics[t.id]?.exercises ?? {}).filter(Boolean).length
                return (
                  <Link key={t.id} to={`/alga/tema/${t.id}`} className="grid grid-cols-[1fr_auto] sm:grid-cols-[13rem_1fr_6rem] items-center gap-x-4 gap-y-1 group">
                    <span className="text-[14.5px] group-hover:text-accent truncate">{t.section} {t.short}</span>
                    <span className="text-xs text-ink-3 tabular-nums text-right sm:order-3">{ex}/{t.exercises.length} ex. · {m}%</span>
                    <span className="col-span-2 sm:col-span-1 sm:order-2"><Bar value={m} /></span>
                  </Link>
                )
              })}
            </div>
          </div>
        )}
        <div className="mt-4 card p-5">
          <div className="text-xs font-semibold uppercase tracking-wider text-ink-3 mb-3">Matemática Discreta</div>
          <div className="space-y-3">
            {mdTopics.map((t) => {
              const m = mdMastery(t, progress.topics[t.id])
              const ex = Object.values(progress.topics[t.id]?.exercises ?? {}).filter(Boolean).length
              return (
                <Link key={t.id} to={`/md/tema/${t.id}`} className="grid grid-cols-[1fr_auto] sm:grid-cols-[13rem_1fr_6rem] items-center gap-x-4 gap-y-1 group">
                  <span className="text-[14.5px] group-hover:text-accent truncate">{t.order}. {t.short}</span>
                  <span className="text-xs text-ink-3 tabular-nums text-right sm:order-3">{ex}/{t.exercises.length} ex. · {m}%</span>
                  <span className="col-span-2 sm:col-span-1 sm:order-2"><Bar value={m} /></span>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl font-semibold">Histórico de testes</h2>
        {attempts.length === 0 ? <p className="text-ink-3 mt-2">Ainda não fizeste nenhum teste. <Link to="/am/testes" className="text-accent">Começa aqui.</Link></p> : (
          <div className="card mt-3 divide-y divide-line">
            {attempts.map((a) => (
              <Link key={a.id} to={`/am/testes/${a.provaId}`} className="flex items-center gap-3 p-4 hover:bg-sunk/50">
                <Ring value={5 * a.nota} size={40} label={fmt1(a.nota)} />
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{provaById(a.provaId)?.titulo ?? a.provaId}</div>
                  <div className="text-xs text-ink-3">{dataPT(a.data, true)}{a.duracao ? ` · ${Math.round(a.duracao / 60)} min` : ''}</div>
                </div>
                <span className={`chip ${a.nota >= 9.5 ? 'bg-good/10 text-good' : 'bg-bad/10 text-bad'}`}>{a.nota >= 9.5 ? 'Positiva' : 'Negativa'}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <MudarPass />

      <section className="mt-12 card p-5 sm:p-6 border-bad/30">
        <h2 className="font-semibold">Zona de perigo</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          <button className="btn btn-ghost" onClick={() => { if (confirm('Apagar o progresso de TODAS as disciplinas (temas, programa e cartões)? As notas dos testes ficam.')) resetProgress() }}>Recomeçar o progresso</button>
          <button className="btn btn-ghost !text-bad hover:!border-bad" onClick={() => setConfirmDel(!confirmDel)}>Apagar a conta</button>
        </div>
        {confirmDel && (
          <form className="rise mt-4 flex flex-wrap items-center gap-3" onSubmit={async (e) => { e.preventDefault(); setErro(''); try { await deleteAccount(pw) } catch (err) { setErro((err as Error).message) } }}>
            <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Palavra-passe para confirmar" className="rounded-xl border border-line bg-paper px-3.5 py-2.5 outline-none focus:border-bad" required />
            <button className="btn bg-bad text-white">Apagar tudo para sempre</button>
            {erro && <span className="text-sm text-bad">{erro}</span>}
          </form>
        )}
      </section>
    </Page>
  )
}

function MudarPass() {
  const [atual, setAtual] = useState('')
  const [nova, setNova] = useState('')
  const [nova2, setNova2] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (nova !== nova2) { setMsg({ ok: false, t: 'As duas palavras-passe novas não são iguais.' }); return }
    try { await changePassword(atual, nova); setMsg({ ok: true, t: 'Palavra-passe alterada.' }); setAtual(''); setNova(''); setNova2('') }
    catch (err) { setMsg({ ok: false, t: (err as Error).message }) }
  }
  const input = 'rounded-xl border border-line bg-paper px-3.5 py-2.5 outline-none focus:border-accent w-full'
  return (
    <section className="mt-12 card p-5 sm:p-6">
      <h2 className="font-semibold flex items-center gap-2"><ILock className="w-4 h-4 text-accent" /> Mudar a palavra-passe</h2>
      <form onSubmit={submit} className="mt-3 grid sm:grid-cols-[1fr_1fr_1fr_auto] gap-3">
        <input className={input} type="password" placeholder="Atual" value={atual} onChange={(e) => setAtual(e.target.value)} autoComplete="current-password" required />
        <input className={input} type="password" placeholder="Nova (mín. 6)" value={nova} onChange={(e) => setNova(e.target.value)} autoComplete="new-password" required minLength={6} />
        <input className={input} type="password" placeholder="Repete a nova" value={nova2} onChange={(e) => setNova2(e.target.value)} autoComplete="new-password" required minLength={6} />
        <button className="btn btn-primary justify-center">Guardar</button>
      </form>
      {msg && <p className={`mt-3 text-sm ${msg.ok ? 'text-good' : 'text-bad'}`}>{msg.t}</p>}
    </section>
  )
}
