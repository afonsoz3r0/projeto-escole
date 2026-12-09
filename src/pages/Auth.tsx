import { useEffect, useState, type FormEvent } from 'react'
import { login, register } from '../lib/account'
import { topics } from '../lib/content'
import { topics as mdTopics } from '../md/lib/content'
import { Logo } from '../components/Logo'
import { ICheck, IMoon, ISun, ILock } from '../components/Icons'

function Hero() {
  return (
    <section className="relative overflow-hidden text-white flex flex-col justify-between px-6 pt-6 pb-8 sm:p-12 lg:min-h-dvh" style={{ background: 'radial-gradient(120% 90% at 0% 0%, #12a08c 0%, #0b5e54 45%, #062f2a 100%)' }}>
      {/* curva com reta tangente, a deslizar */}
      <svg className="absolute inset-x-0 bottom-0 w-full h-[55%] opacity-40" viewBox="0 0 600 300" preserveAspectRatio="none" aria-hidden>
        <path d="M0 240 C 120 240, 160 60, 300 60 S 480 200, 600 120" fill="none" stroke="white" strokeWidth="3" />
        <g className="tangent">
          <line x1="-120" y1="0" x2="120" y2="0" stroke="#ffb27a" strokeWidth="3" strokeLinecap="round" />
          <circle r="7" fill="#ffb27a" />
          <animateMotion dur="9s" repeatCount="indefinite" rotate="auto" path="M0 240 C 120 240, 160 60, 300 60 S 480 200, 600 120" />
        </g>
      </svg>
      <div className="relative flex items-center gap-3">
        <Logo size={40} />
        <div>
          <div className="font-display text-2xl font-semibold leading-none">Limite</div>
          <div className="text-[12px] opacity-75 mt-1">Matemática · Eng.ª Informática · ESTG-IPVC</div>
        </div>
      </div>
      <div className="relative mt-8 lg:mt-0 max-w-lg">
        <h1 className="font-display text-[2.1rem] sm:text-[3.4rem] leading-[1.02] font-semibold tracking-tight">Matemática<br /><span className="text-[#ffcfa8]">sem medo.</span></h1>
        <p className="mt-3 text-[15.5px] sm:text-[17px] opacity-90 leading-relaxed"><b>Análise Matemática</b>, <b>Matemática Discreta</b> e <b>Álgebra</b> num só sítio: a matéria explicada passo a passo, com {topics.reduce((s, t) => s + t.exercises.length, 0) + mdTopics.reduce((s, t) => s + t.exercises.length, 0)} exercícios resolvidos, testes antigos e simulações com cronómetro.</p>
        <ul className="hidden lg:block mt-6 space-y-2.5 text-[15px]">
          {['Acesso por convite: só entra quem o administrador aprovar.', 'Cada tema: ideia simples → método → exemplo resolvido → exercícios.', 'Testes com nota: vês a evolução ao longo do tempo.'].map((t) => (
            <li key={t} className="flex gap-2.5"><span className="mt-0.5 w-5 h-5 rounded-full bg-white/20 flex items-center justify-center shrink-0"><ICheck className="w-3.5 h-3.5" /></span>{t}</li>
          ))}
        </ul>
      </div>
      <div className="hidden lg:block relative mt-10 text-xs opacity-60">Feito para estudar, não substitui as aulas nem os materiais das docentes.</div>
    </section>
  )
}

export default function Auth({ dark, setDark }: { dark: boolean; setDark: (v: boolean) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [username, setUsername] = useState('')
  const [nome, setNome] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [erro, setErro] = useState('')
  const [busy, setBusy] = useState(false)
  const [enviado, setEnviado] = useState(false)
  const [abertos, setAbertos] = useState(true)
  useEffect(() => { fetch('/api/config').then((r) => r.json()).then((c) => setAbertos(c.pedidosAbertos !== false)).catch(() => {}) }, [])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setErro('')
    if (mode === 'register' && password !== password2) { setErro('As duas palavras-passe não são iguais.'); return }
    setBusy(true)
    try {
      if (mode === 'login') await login(username.trim(), password)
      else { await register(username.trim(), nome.trim(), password); setEnviado(true); setPassword(''); setPassword2('') }
    } catch (err) {
      setErro((err as Error).message || 'Não foi possível ligar ao servidor.')
    } finally { setBusy(false) }
  }

  const input = 'mt-1.5 w-full rounded-xl border border-line bg-paper px-4 py-3 text-[16px] outline-none focus:border-accent focus:ring-4 focus:ring-accent/15 transition'
  return (
    <div className="min-h-dvh grid lg:grid-cols-[1.1fr_1fr]">
      <Hero />
      <section className="relative flex items-start lg:items-center justify-center px-6 pt-8 pb-12 sm:p-12">
        <button onClick={() => setDark(!dark)} className="absolute right-5 top-5 hidden lg:flex p-2.5 rounded-xl border border-line bg-surface text-ink-2 hover:text-accent hover:border-accent transition" aria-label="Alternar modo claro/escuro">{dark ? <ISun /> : <IMoon />}</button>
        <div className="rise w-full max-w-sm">
          <h2 className="font-display text-[2rem] font-semibold tracking-tight">{mode === 'login' ? 'Bem-vindo de volta' : 'Pedir acesso'}</h2>
          <p className="text-ink-3 mt-1">{mode === 'login' ? 'Entra para continuares onde ficaste.' : 'O acesso é aprovado pelo administrador. Não precisas de email.'}</p>

          {abertos ? (
            <div className="mt-6 grid grid-cols-2 rounded-xl bg-sunk p-1 text-sm font-semibold">
              {(['login', 'register'] as const).map((m) => (
                <button key={m} type="button" onClick={() => { setMode(m); setErro(''); setEnviado(false) }} className={`rounded-lg py-2 transition ${mode === m ? 'bg-surface shadow-sm text-ink' : 'text-ink-3'}`}>{m === 'login' ? 'Entrar' : 'Pedir acesso'}</button>
              ))}
            </div>
          ) : (
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-sunk px-3.5 py-2.5 text-sm text-ink-2"><ILock className="w-4 h-4 mt-0.5 shrink-0" /> O acesso é só por convite. Pede ao administrador para te criar uma conta.</p>
          )}

          {mode === 'register' && enviado ? (
            <div className="rise mt-6 rounded-2xl border-2 border-good/40 bg-good/5 p-5">
              <div className="flex items-center gap-2 font-semibold text-good"><ICheck className="w-5 h-5" /> Pedido enviado!</div>
              <p className="mt-2 text-[15px] text-ink-2">Quando o administrador aprovar o teu pedido, já podes entrar com o utilizador <b className="text-ink">{username}</b> e a palavra-passe que escolheste.</p>
              <button type="button" className="mt-4 btn btn-ghost" onClick={() => { setMode('login'); setEnviado(false) }}>Voltar a Entrar</button>
            </div>
          ) : (

          <form onSubmit={submit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <label className="block text-sm font-medium">O teu nome
                <input className={input} value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Afonso" autoComplete="given-name" required maxLength={60} />
              </label>
            )}
            <label className="block text-sm font-medium">Nome de utilizador
              <input className={input} value={username} onChange={(e) => setUsername(e.target.value)} placeholder="ex.: afonso.l" autoComplete="username" autoCapitalize="off" autoCorrect="off" spellCheck={false} required minLength={3} maxLength={30} pattern="[A-Za-z0-9._\-]+" title="Letras, números, ponto, hífen ou _" />
            </label>
            <label className="block text-sm font-medium">Palavra-passe
              <input className={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={mode === 'register' ? 6 : 1} />
            </label>
            {mode === 'register' && (
              <label className="block text-sm font-medium">Repete a palavra-passe
                <input className={input} type="password" value={password2} onChange={(e) => setPassword2(e.target.value)} autoComplete="new-password" required minLength={6} />
              </label>
            )}
            {erro && <div className="rise rounded-xl bg-bad/10 border border-bad/30 px-3.5 py-2.5 text-sm text-bad">{erro}</div>}
            <button className="btn btn-primary w-full justify-center !py-3 text-[16px]" disabled={busy}>{busy ? 'Um momento…' : mode === 'login' ? 'Entrar' : 'Enviar pedido de acesso'}</button>
          </form>
          )}
          <p className="mt-5 flex items-start gap-2 text-xs text-ink-3"><ILock className="w-4 h-4 shrink-0" /> A palavra-passe é guardada encriptada (nunca em texto). Só tu vês o teu progresso.</p>
        </div>
      </section>
    </div>
  )
}
