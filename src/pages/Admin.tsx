import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { fmt1, topics } from '../lib/content'
import { topics as mdTopics } from '../md/lib/content'
import { topics as algaTopics } from '../alga/content'
import { mastery as mdMastery } from '../md/lib/progress'
import { dataPT, mastery, req, useAccount, type Progress } from '../lib/account'
import { ICheck, IUser, IX, ILock } from '../components/Icons'
import { Eyebrow, Ring } from '../components/Ui'

interface AdminUser {
  id: number; username: string; nome: string; role: 'admin' | 'aluno'; status: 'ativo' | 'pendente' | 'bloqueado'
  criado: string; visto: string | null; progress: Progress | null; testes: number; melhor: number | null; ultima: number | null
}

const gerarPass = () => {
  const a = 'abcdefghjkmnpqrstuvwxyz23456789'
  const r = crypto.getRandomValues(new Uint8Array(10))
  return Array.from(r, (b) => a[b % a.length]).join('').replace(/(.{5})/, '$1-')
}
/** Resumo de todas as disciplinas juntas (AM + MD + ALGA). */
function resumo(p: Progress | null) {
  const pct = [...[...topics, ...algaTopics].map((t) => mastery(t, p?.topics?.[t.id])), ...mdTopics.map((t) => mdMastery(t, p?.topics?.[t.id]))]
  const m = Math.round(pct.reduce((s, x) => s + x, 0) / Math.max(1, pct.length))
  const ex = [...topics, ...mdTopics, ...algaTopics].reduce((s, t) => s + Object.values(p?.topics?.[t.id]?.exercises ?? {}).filter(Boolean).length, 0)
  return { m, ex, plano: Object.values(p?.plano ?? {}).filter(Boolean).length }
}
const STATUS = {
  ativo: ['Ativo', 'var(--good)'],
  pendente: ['À espera', 'var(--warn)'],
  bloqueado: ['Bloqueado', 'var(--bad)'],
} as const

export default function Admin() {
  const { user } = useAccount()
  const [users, setUsers] = useState<AdminUser[]>([])
  const [abertos, setAbertos] = useState(true)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [filtro, setFiltro] = useState('')

  const load = useCallback(async () => {
    try {
      const r = await req<{ users: AdminUser[]; pedidosAbertos: boolean }>('admin/users')
      setUsers(r.users); setAbertos(r.pedidosAbertos); setErro('')
    } catch (e) { setErro((e as Error).message) }
  }, [])
  useEffect(() => { load() }, [load])

  async function act(fn: () => Promise<unknown>, ok?: string) {
    setErro(''); setAviso('')
    try { await fn(); if (ok) setAviso(ok); await load() } catch (e) { setErro((e as Error).message) }
  }
  const patch = (u: AdminUser, body: object, ok: string) => act(() => req(`admin/users/${u.id}`, 'PATCH', body), ok)

  if (user?.role !== 'admin') return <div className="p-10 text-ink-3">Só o administrador pode ver esta página.</div>

  const pend = users.filter((u) => u.status === 'pendente')
  const outros = users.filter((u) => u.status !== 'pendente' && (!filtro || `${u.nome} ${u.username}`.toLowerCase().includes(filtro.toLowerCase())))
  const n = (s: AdminUser['status']) => users.filter((u) => u.status === s).length

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 pt-6 sm:pt-12 pb-24">
      <Eyebrow>Administração</Eyebrow>
      <h1 className="font-display text-[2.3rem] sm:text-[2.8rem] font-semibold tracking-tight leading-tight mt-1">Quem tem acesso ao site</h1>
      <p className="text-ink-3 mt-1">Aprova pedidos, cria contas, bloqueia quem já não deve entrar e acompanha o progresso de cada pessoa.</p>

      <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[[users.length, 'contas'], [n('ativo'), 'com acesso'], [n('pendente'), 'pedidos à espera'], [n('bloqueado'), 'bloqueadas']].map(([v, l]) => (
          <div key={l} className="card p-4"><div className="font-display text-3xl font-semibold tabular-nums">{v}</div><div className="text-xs text-ink-3 mt-1">{l}</div></div>
        ))}
      </div>

      {(erro || aviso) && (
        <div className={`rise mt-5 rounded-xl px-4 py-3 text-sm border ${erro ? 'bg-bad/10 border-bad/30 text-bad' : 'bg-good/10 border-good/30 text-good'}`}>{erro || aviso}</div>
      )}

      {/* pedidos de acesso */}
      <section className="mt-8 card p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-xl font-semibold flex-1">Pedidos de acesso</h2>
          <label className="flex items-center gap-3 text-sm cursor-pointer select-none">
            <span className="text-ink-2">{abertos ? 'Qualquer pessoa pode pedir acesso' : 'Fechado: só entra quem tu criares'}</span>
            <button type="button" role="switch" aria-checked={abertos} onClick={() => act(() => req('admin/settings', 'PUT', { pedidosAbertos: !abertos }), !abertos ? 'Pedidos de acesso abertos.' : 'Pedidos de acesso fechados.')}
              className={`relative w-11 h-6 rounded-full transition ${abertos ? 'bg-accent' : 'bg-line'}`}>
              <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${abertos ? 'left-[22px]' : 'left-0.5'}`} />
            </button>
          </label>
        </div>
        {pend.length === 0 ? <p className="text-sm text-ink-3 mt-3">Não há pedidos à espera.</p> : (
          <ul className="mt-4 divide-y divide-line">
            {pend.map((u) => (
              <li key={u.id} className="py-3 flex flex-wrap items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-warn/15 text-warn flex items-center justify-center font-semibold">{u.nome.slice(0, 1).toUpperCase()}</span>
                <div className="flex-1 min-w-[160px]"><div className="font-semibold">{u.nome}</div><div className="text-xs text-ink-3">@{u.username} · pediu {dataPT(u.criado, true)}</div></div>
                <button className="btn btn-primary !py-2 text-sm" onClick={() => patch(u, { status: 'ativo' }, `${u.nome} já tem acesso.`)}><ICheck className="w-4 h-4" /> Aprovar</button>
                <button className="btn btn-ghost !py-2 text-sm" onClick={() => { if (confirm(`Recusar e apagar o pedido de ${u.nome}?`)) act(() => req(`admin/users/${u.id}`, 'DELETE'), 'Pedido recusado.') }}><IX className="w-4 h-4" /> Recusar</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <CriarConta onCreated={(msg) => { setErro(''); setAviso(msg) }} onError={(m) => { setAviso(''); setErro(m) }} reload={load} />

      {/* todas as contas */}
      <section className="mt-8">
        <div className="flex flex-wrap items-end gap-3">
          <h2 className="font-display text-2xl font-semibold flex-1">Contas</h2>
          <input value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="Procurar…" className="rounded-xl border border-line bg-paper px-3.5 py-2 text-sm outline-none focus:border-accent" />
        </div>
        <div className="mt-4 space-y-3">
          {outros.map((u) => {
            const r = resumo(u.progress)
            const [sl, sc] = STATUS[u.status]
            const me = u.id === user.id
            return (
              <div key={u.id} className={`card p-4 sm:p-5 ${u.status === 'bloqueado' ? 'opacity-70' : ''}`}>
                <div className="flex flex-wrap items-center gap-4">
                  <Ring value={r.m} size={48} label={`${r.m}%`} />
                  <div className="flex-1 min-w-[180px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[16px]">{u.nome}</span>
                      <span className="chip" style={{ color: sc, background: `color-mix(in oklab, ${sc} 12%, transparent)` }}>{sl}</span>
                      {u.role === 'admin' && <span className="chip bg-accent/12 text-accent"><ILock className="w-3 h-3" /> Admin</span>}
                      {me && <span className="chip bg-sunk text-ink-3">tu</span>}
                    </div>
                    <div className="text-xs text-ink-3 mt-1">@{u.username} · criada {dataPT(u.criado)}{u.visto ? ` · última vez ${dataPT(u.visto, true)}` : ' · nunca entrou'}</div>
                  </div>
                  <div className="grid grid-cols-3 gap-4 text-center text-sm">
                    <div><div className="font-semibold tabular-nums">{r.ex}</div><div className="text-[11px] text-ink-3">exercícios</div></div>
                    <div><div className="font-semibold tabular-nums">{u.testes}</div><div className="text-[11px] text-ink-3">testes</div></div>
                    <div><div className="font-semibold tabular-nums">{u.melhor === null ? '—' : fmt1(u.melhor)}</div><div className="text-[11px] text-ink-3">melhor nota</div></div>
                  </div>
                </div>
                {!me && (
                  <div className="mt-4 pt-3 border-t border-line flex flex-wrap gap-2 text-sm">
                    {u.status === 'ativo'
                      ? <button className="btn btn-ghost !py-1.5 text-sm" onClick={() => { if (confirm(`Bloquear ${u.nome}? Deixa de conseguir entrar (o progresso fica guardado).`)) patch(u, { status: 'bloqueado' }, `${u.nome} foi bloqueado.`) }}>Bloquear acesso</button>
                      : <button className="btn btn-ghost !py-1.5 text-sm" onClick={() => patch(u, { status: 'ativo' }, `${u.nome} voltou a ter acesso.`)}>Dar acesso</button>}
                    <button className="btn btn-ghost !py-1.5 text-sm" onClick={() => { if (confirm(u.role === 'admin' ? `Tirar o papel de administrador a ${u.nome}?` : `Tornar ${u.nome} administrador? Vai poder gerir todas as contas.`)) patch(u, { role: u.role === 'admin' ? 'aluno' : 'admin' }, 'Papel alterado.') }}>{u.role === 'admin' ? 'Tirar admin' : 'Tornar admin'}</button>
                    <button className="btn btn-ghost !py-1.5 text-sm" onClick={() => {
                      const p = prompt(`Nova palavra-passe para ${u.nome} (mínimo 6 caracteres):`, gerarPass())
                      if (p) act(() => req(`admin/users/${u.id}/password`, 'PUT', { password: p }), `Palavra-passe de ${u.nome} alterada. Diz-lhe a nova: ${p}`)
                    }}>Repor palavra-passe</button>
                    <button className="btn btn-ghost !py-1.5 text-sm !text-bad hover:!border-bad ml-auto" onClick={() => { if (confirm(`Apagar a conta de ${u.nome} e todo o progresso? Não dá para desfazer.`)) act(() => req(`admin/users/${u.id}`, 'DELETE'), 'Conta apagada.') }}>Apagar</button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}

function CriarConta({ onCreated, onError, reload }: { onCreated: (m: string) => void; onError: (m: string) => void; reload: () => Promise<void> }) {
  const [nome, setNome] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState(gerarPass)
  const [role, setRole] = useState<'aluno' | 'admin'>('aluno')
  const [busy, setBusy] = useState(false)
  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      await req('admin/users', 'POST', { nome: nome.trim(), username: username.trim(), password, role })
      onCreated(`Conta criada: ${username.trim()} · palavra-passe ${password}. Envia estes dados à pessoa (pode mudar a palavra-passe no Perfil).`)
      setNome(''); setUsername(''); setPassword(gerarPass()); setRole('aluno')
      await reload()
    } catch (err) { onError((err as Error).message) } finally { setBusy(false) }
  }
  const input = 'mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 outline-none focus:border-accent'
  return (
    <section className="mt-6 card p-5 sm:p-6">
      <h2 className="font-display text-xl font-semibold flex items-center gap-2"><IUser className="w-5 h-5 text-accent" /> Criar conta para alguém</h2>
      <form onSubmit={submit} className="mt-4 grid sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.4fr_auto_auto] gap-3 items-end">
        <label className="text-sm font-medium">Nome<input className={input} value={nome} onChange={(e) => setNome(e.target.value)} required maxLength={60} placeholder="Ex.: Maria" /></label>
        <label className="text-sm font-medium">Utilizador<input className={input} value={username} onChange={(e) => setUsername(e.target.value)} required minLength={3} maxLength={30} pattern="[A-Za-z0-9._\-]+" autoCapitalize="off" spellCheck={false} placeholder="ex.: maria.s" /></label>
        <label className="text-sm font-medium">Palavra-passe
          <div className="flex gap-2"><input className={`${input} font-mono`} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} /><button type="button" className="btn btn-ghost !px-3 mt-1" onClick={() => setPassword(gerarPass())} title="Gerar outra">↻</button></div>
        </label>
        <label className="text-sm font-medium">Papel
          <select className={input} value={role} onChange={(e) => setRole(e.target.value as 'aluno' | 'admin')}><option value="aluno">Aluno</option><option value="admin">Admin</option></select>
        </label>
        <button className="btn btn-primary justify-center !py-2.5" disabled={busy}>{busy ? '…' : 'Criar'}</button>
      </form>
    </section>
  )
}
