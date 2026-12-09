import { useEffect, useState, type ComponentType } from 'react'
import { Navigate, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { chapters, contentErrors as amErrors, topics as amTopics } from './lib/content'
import { contentErrors as mdErrors, topics as mdTopics } from './md/lib/content'
import { ALGA, chapters as algaChapters, contentErrors as algaErrors, topics as algaTopics } from './alga/content'
import { boot, mastery, useAccount } from './lib/account'
import { DISCIPLINAS, discFromPath, type Disciplina } from './lib/disciplinas'
import { IStar, ITarget, IChart, IHome, IMenu, IMoon, IRoute, ISearch, ISheet, ISun, ITimer, IX, ICloud, IAlert, ILock, IBrain, IBook, IBulb, ICalc } from './components/Icons'
import { Ring } from './components/Ui'
import Search from './components/Search'
import MdSearch from './md/components/Search'
import { Logo } from './components/Logo'
import Auth from './pages/Auth'
import Disciplinas from './pages/Disciplinas'
import Alga from './pages/Alga'
import Perfil from './pages/Perfil'
import Admin from './pages/Admin'
import Ranking from './pages/Ranking'
// Análise Matemática
import Home from './pages/Home'
import TopicPage from './pages/TopicPage'
import Plano from './pages/Plano'
import Testes, { ProvaPage } from './pages/Testes'
import Formulario from './pages/Formulario'
import Decorar from './pages/Decorar'
import Professores from './pages/Professores'
// Matemática Discreta
import MdHome from './md/pages/Home'
import MdTopicPage from './md/pages/TopicPage'
import MdExam from './md/pages/Exam'
import MdFormulario from './md/pages/Formulario'
import MdTop10 from './md/pages/Top10'
import MdPlano from './md/pages/Plano'
import MdSimbolos from './md/pages/Simbolos'
import MdDecorar from './md/pages/Decorar'
import MdFrequencia, { ProvaPage as MdProvaPage } from './md/pages/Frequencia'
import MdFoco from './md/pages/Foco'
import MdReceitas, { ReceitaPage as MdReceitaPage } from './md/pages/Receitas'
import { mastery as mdMastery } from './md/lib/progress'

function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#0c1110' : '#f8faf8')
    try { localStorage.setItem('am-theme', dark ? 'dark' : 'light') } catch { /* */ }
  }, [dark])
  return [dark, setDark] as const
}

type NavItem = { to: string; label: string; icon: ComponentType<{ className?: string }>; end?: boolean }

/** O menu de cada disciplina. */
const NAV: Record<Disciplina['id'], NavItem[]> = {
  am: [
    { to: '/am', label: 'Início de AM', icon: IHome, end: true },
    { to: '/am/plano', label: 'Programa de estudo', icon: IRoute },
    { to: '/am/testes', label: 'Testes e simulações', icon: ITimer },
    { to: '/am/professores', label: 'Exercícios dos professores', icon: ITarget },
    { to: '/am/decorar', label: 'Decorar', icon: IBrain },
    { to: '/am/formulario', label: 'Formulário', icon: ISheet },
  ],
  md: [
    { to: '/md', label: 'Início de MD', icon: IHome, end: true },
    { to: '/md/foco', label: 'Onde focar', icon: ITarget },
    { to: '/md/receitas', label: 'Receitas de cálculo', icon: ICalc },
    { to: '/md/frequencia', label: 'Zona Frequência', icon: IStar },
    { to: '/md/plano', label: 'Plano de estudo', icon: IRoute },
    { to: '/md/exame', label: 'Modo exame', icon: ITimer },
    { to: '/md/top10', label: 'Os 10 que mais saem', icon: IStar },
    { to: '/md/formulario', label: 'Formulário', icon: ISheet },
    { to: '/md/simbolos', label: 'Símbolos (dicionário)', icon: IBook },
    { to: '/md/decorar', label: 'Decorar (cartões)', icon: IBulb },
  ],
  alga: [{ to: '/alga', label: 'Início de ALGA', icon: IHome, end: true }],
}

const linkCls = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-xl px-3 py-2 text-[14.5px] transition ${isActive ? 'bg-accent/10 text-accent font-semibold' : 'text-ink-2 hover:bg-sunk'}`
const topicCls = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-xl px-3 py-2 text-[14px] transition ${isActive ? 'bg-accent/10 text-accent font-semibold' : 'text-ink-2 hover:bg-sunk'}`
const groupTitle = 'mt-6 mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-3'

function SyncBadge() {
  const { sync } = useAccount()
  if (sync === 'ok') return <span className="flex items-center gap-1.5 text-[11px] text-ink-3"><ICloud className="w-3.5 h-3.5" /> Guardado</span>
  if (sync === 'saving') return <span className="flex items-center gap-1.5 text-[11px] text-ink-3"><ICloud className="w-3.5 h-3.5 animate-pulse" /> A guardar…</span>
  return <span className="flex items-center gap-1.5 text-[11px] text-bad"><IAlert className="w-3.5 h-3.5" /> Sem ligação: tenta outra vez</span>
}

/** Os 3 botões para mudar de disciplina. */
function DiscSwitcher({ atual, onNavigate }: { atual?: Disciplina; onNavigate?: () => void }) {
  return (
    <div className="mx-1 mb-3 grid grid-cols-3 gap-1 rounded-xl bg-sunk p-1">
      {DISCIPLINAS.map((d) => (
        <NavLink key={d.id} to={`/${d.id}`} onClick={onNavigate} title={d.nome}
          className={`rounded-lg py-1.5 text-center text-[12.5px] font-semibold transition ${atual?.id === d.id ? 'bg-surface text-accent shadow-sm' : 'text-ink-3 hover:text-ink'}`}>
          {d.sigla}
        </NavLink>
      ))}
    </div>
  )
}

function Sidebar({ disc, onNavigate, openSearch }: { disc?: Disciplina; onNavigate?: () => void; openSearch: () => void }) {
  const { progress, user } = useAccount()
  const global: NavItem[] = [
    { to: '/', label: 'Disciplinas', icon: IHome, end: true },
    { to: '/ranking', label: 'Ranking', icon: IStar },
    { to: '/perfil', label: 'O meu progresso', icon: IChart },
    ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Administração', icon: ILock }] : []),
  ]
  return (
    <div className="flex flex-col h-full">
      <NavLink to="/" onClick={onNavigate} className="flex items-center gap-2.5 px-3 pt-1 pb-4">
        <Logo />
        <div className="min-w-0">
          <div className="font-display text-[19px] font-semibold leading-none tracking-tight">Limite</div>
          <div className="text-[11px] text-ink-3 mt-1 truncate">{disc ? disc.nome : 'Matemática · ESTG'}</div>
        </div>
      </NavLink>
      <DiscSwitcher atual={disc} onNavigate={onNavigate} />
      {disc && disc.id !== 'alga' && (
        <button onClick={openSearch} className="mx-1 mb-4 flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink-3 hover:border-accent transition">
          <ISearch className="w-4 h-4" /> Pesquisar em {disc.sigla}…
          <kbd className="ml-auto text-[10px] font-mono border border-line rounded px-1.5 py-0.5">⌘K</kbd>
        </button>
      )}
      <div className="overflow-y-auto flex-1 -mr-2 pr-2 pb-4">
        {disc && (
          <nav className="space-y-0.5">
            {NAV[disc.id].map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} onClick={onNavigate} className={linkCls}><n.icon className="w-[18px] h-[18px]" /> {n.label}</NavLink>
            ))}
          </nav>
        )}
        {disc?.id === 'am' && chapters.map((c) => (
          <div key={c.n}>
            <div className={groupTitle}>{c.short}</div>
            <nav className="space-y-0.5">
              {amTopics.filter((t) => t.chapter === c.n).map((t) => (
                <NavLink key={t.id} to={`/am/tema/${t.id}`} onClick={onNavigate} className={topicCls}>
                  <Ring value={mastery(t, progress.topics[t.id])} size={20} label={String(t.order)} />
                  <span className="truncate">{t.short}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        ))}
        {disc?.id === 'md' && (
          <>
            <div className={groupTitle}>Matéria</div>
            <nav className="space-y-0.5">
              {mdTopics.map((t) => (
                <NavLink key={t.id} to={`/md/tema/${t.id}`} onClick={onNavigate} className={topicCls}>
                  <Ring value={mdMastery(t, progress.topics[t.id])} size={20} label={String(t.order)} />
                  <span className="truncate">{t.short}</span>
                </NavLink>
              ))}
            </nav>
          </>
        )}
        {disc?.id === 'alga' && algaChapters.filter((c) => c.pronto).map((c) => (
          <div key={c.n}>
            <div className={groupTitle}>{c.short}</div>
            <nav className="space-y-0.5">
              {algaTopics.filter((t) => t.chapter === c.n).map((t) => (
                <NavLink key={t.id} to={`/alga/tema/${t.id}`} onClick={onNavigate} className={topicCls}>
                  <Ring value={mastery(t, progress.topics[t.id])} size={20} label={t.section} />
                  <span className="truncate">{t.short}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        ))}
        <div className={groupTitle}>Geral</div>
        <nav className="space-y-0.5">
          {global.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} onClick={onNavigate} className={linkCls}><n.icon className="w-[18px] h-[18px]" /> {n.label}</NavLink>
          ))}
        </nav>
      </div>
      {user && (
        <NavLink to="/perfil" onClick={onNavigate} className="mt-2 flex items-center gap-3 rounded-2xl border border-line bg-surface px-3 py-2.5 hover:border-accent transition">
          <span className="w-8 h-8 rounded-full bg-accent text-accent-ink flex items-center justify-center font-semibold text-sm shrink-0">{user.nome.slice(0, 1).toUpperCase()}</span>
          <span className="min-w-0">
            <span className="block text-[14px] font-semibold truncate">{user.nome}</span>
            <SyncBadge />
          </span>
        </NavLink>
      )}
    </div>
  )
}

function Splash() {
  return <div className="min-h-dvh flex items-center justify-center"><div className="rise flex flex-col items-center gap-3 text-ink-3"><Logo size={48} /><span className="text-sm">A carregar…</span></div></div>
}

/** Endereços antigos (antes das disciplinas): /tema/x → /am/tema/x, etc. */
function Antigo({ to }: { to: string }) {
  const { id } = useParams()
  const { hash } = useLocation()
  return <Navigate to={to.replace(':id', id ?? '') + hash} replace />
}

export default function App() {
  const [dark, setDark] = useTheme()
  const [menu, setMenu] = useState(false)
  const [search, setSearch] = useState(false)
  const { ready, user } = useAccount()
  const loc = useLocation()
  const disc = discFromPath(loc.pathname)
  const contentErrors = [...amErrors, ...mdErrors.map((e) => `md/${e}`), ...algaErrors]
  const temPesquisa = disc?.id === 'am' || disc?.id === 'md'

  useEffect(() => { boot() }, [])
  useEffect(() => { if (!loc.hash.includes('#s-')) window.scrollTo({ top: 0 }) }, [loc.pathname])
  useEffect(() => { setSearch(false) }, [disc?.id])
  // a cor da disciplina (ver .disc-* em index.css)
  useEffect(() => {
    const el = document.documentElement
    for (const d of DISCIPLINAS) el.classList.toggle(`disc-${d.id}`, d.id === disc?.id)
  }, [disc?.id])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch((s) => !s) }
      else if (e.key === '/' && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) { e.preventDefault(); setSearch(true) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!ready) return <Splash />
  if (!user) return <Auth dark={dark} setDark={setDark} />

  return (
    <div className="min-h-dvh">
      <aside className="no-print hidden lg:block fixed inset-y-0 left-0 w-[272px] border-r border-line bg-bg px-3 py-5">
        <Sidebar disc={disc} openSearch={() => setSearch(true)} />
      </aside>

      <header className="no-print lg:hidden sticky top-0 z-30 flex items-center gap-2 border-b border-line bg-bg/85 backdrop-blur px-4 py-2.5" style={{ paddingTop: 'max(0.625rem, env(safe-area-inset-top))' }}>
        <button onClick={() => setMenu(true)} className="p-2 -ml-2 rounded-lg hover:bg-sunk" aria-label="Menu"><IMenu /></button>
        <NavLink to="/" className="flex items-center gap-2"><Logo size={26} /><span className="font-display font-semibold text-[17px]">Limite</span></NavLink>
        {disc && <NavLink to={`/${disc.id}`} className="chip bg-accent/10 text-accent">{disc.sigla}</NavLink>}
        <div className="ml-auto flex items-center gap-1">
          {temPesquisa && <button onClick={() => setSearch(true)} className="p-2 rounded-lg hover:bg-sunk" aria-label="Pesquisar"><ISearch /></button>}
          <button onClick={() => setDark(!dark)} className="p-2 rounded-lg hover:bg-sunk" aria-label="Tema">{dark ? <ISun /> : <IMoon />}</button>
        </div>
      </header>

      {menu && (
        <div className="no-print lg:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-black/30" onClick={() => setMenu(false)} />
          <div className="absolute inset-y-0 left-0 w-[290px] max-w-[85vw] bg-bg border-r border-line px-3 py-5 rise">
            <button onClick={() => setMenu(false)} className="absolute right-3 top-4 p-2 rounded-lg hover:bg-sunk" aria-label="Fechar"><IX /></button>
            <Sidebar disc={disc} onNavigate={() => setMenu(false)} openSearch={() => { setMenu(false); setSearch(true) }} />
          </div>
        </div>
      )}

      <button onClick={() => setDark(!dark)} className="no-print hidden lg:flex fixed right-5 top-4 z-30 p-2.5 rounded-xl border border-line bg-surface text-ink-2 hover:text-accent hover:border-accent transition" aria-label="Alternar modo claro/escuro">
        {dark ? <ISun /> : <IMoon />}
      </button>

      <main className="lg:pl-[272px]">
        {contentErrors.length > 0 && (
          <div className="no-print m-4 rounded-2xl border border-bad/40 bg-bad/10 p-4 text-sm">
            <b className="text-bad">Erro num ficheiro de conteúdo</b> (corrige-o e grava; corre <code>npm run check</code> para mais detalhes):
            <ul className="mt-1 list-disc pl-5">{contentErrors.map((e, i) => <li key={i}>{e}</li>)}</ul>
          </div>
        )}
        <Routes>
          <Route path="/" element={<Disciplinas />} />
          <Route path="/ranking" element={<Ranking />} />
          <Route path="/perfil" element={<Perfil />} />
          <Route path="/admin" element={<Admin />} />

          {/* Análise Matemática */}
          <Route path="/am" element={<Home />} />
          <Route path="/am/tema/:id" element={<TopicPage />} />
          <Route path="/am/plano" element={<Plano />} />
          <Route path="/am/testes" element={<Testes />} />
          <Route path="/am/testes/:id" element={<ProvaPage />} />
          <Route path="/am/formulario" element={<Formulario />} />
          <Route path="/am/decorar" element={<Decorar />} />
          <Route path="/am/professores" element={<Professores />} />

          {/* Matemática Discreta */}
          <Route path="/md" element={<MdHome />} />
          <Route path="/md/tema/:id" element={<MdTopicPage />} />
          <Route path="/md/exame" element={<MdExam />} />
          <Route path="/md/formulario" element={<MdFormulario />} />
          <Route path="/md/top10" element={<MdTop10 />} />
          <Route path="/md/plano" element={<MdPlano />} />
          <Route path="/md/simbolos" element={<MdSimbolos />} />
          <Route path="/md/decorar" element={<MdDecorar />} />
          <Route path="/md/frequencia" element={<MdFrequencia />} />
          <Route path="/md/frequencia/:id" element={<MdProvaPage />} />
          <Route path="/md/foco" element={<MdFoco />} />
          <Route path="/md/receitas" element={<MdReceitas />} />
          <Route path="/md/receitas/:id" element={<MdReceitaPage />} />

          {/* Álgebra Linear e Geometria Analítica */}
          <Route path="/alga" element={<Alga />} />
          <Route path="/alga/tema/:id" element={<TopicPage fonte={ALGA} />} />

          {/* endereços antigos, de quando o site era só de AM */}
          <Route path="/tema/:id" element={<Antigo to="/am/tema/:id" />} />
          <Route path="/testes/:id" element={<Antigo to="/am/testes/:id" />} />
          {['plano', 'testes', 'formulario', 'decorar', 'professores'].map((p) => (
            <Route key={p} path={`/${p}`} element={<Antigo to={`/am/${p}`} />} />
          ))}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {search && temPesquisa && (disc?.id === 'md' ? <MdSearch onClose={() => setSearch(false)} /> : <Search onClose={() => setSearch(false)} />)}
    </div>
  )
}
