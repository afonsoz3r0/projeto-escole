import { useEffect, useMemo, useState } from 'react'
import { decorar } from '../lib/content'
import { marcarCartao, useProgress } from '../lib/account'
import type { Cartao } from '../lib/types'
import { Inline, M, Rich } from '../components/Rich'
import { Ring } from '../components/Ui'
import { IArrowR, IBulb, ICheck, IX } from '../components/Icons'

type Item = Cartao & { secao: string; emoji: string }
const TODOS: Item[] = decorar.flatMap((s) => s.cartoes.map((c) => ({ ...c, secao: s.titulo, emoji: s.emoji })))

/** Nos cartões, as frações ficam em tamanho grande. */
const big = (t: string) => t.replace(/\\frac/g, '\\dfrac')

function baralhar<T>(a: T[]): T[] {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] }
  return r
}

/* ---------- treino com cartões ---------- */
function Treino({ baralho, sair }: { baralho: Item[]; sair: () => void }) {
  const [fila, setFila] = useState(() => baralhar(baralho))
  const [virado, setVirado] = useState(false)
  const [sabidos, setSabidos] = useState(0)
  const [falhas, setFalhas] = useState(0)
  const total = baralho.length
  const c = fila[0]

  function responder(sabe: boolean) {
    if (!c) return
    if (sabe) { marcarCartao(c.id, true); setSabidos((n) => n + 1); setFila((f) => f.slice(1)) }
    else {
      marcarCartao(c.id, false); setFalhas((n) => n + 1)
      // volta a aparecer daqui a uns cartões
      setFila((f) => { const r = f.slice(1); r.splice(Math.min(3, r.length), 0, f[0]); return r })
    }
    setVirado(false)
  }

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') sair()
      else if (!c) return
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setVirado(true) }
      else if (virado && (e.key === '1' || e.key === 'ArrowLeft')) responder(false)
      else if (virado && (e.key === '2' || e.key === 'ArrowRight')) responder(true)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })
  useEffect(() => { document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = '' } }, [])

  return (
    <div className="fixed inset-0 z-50 bg-bg flex flex-col" role="dialog" aria-label="Treino de cartões">
      <div className="mx-auto w-full max-w-2xl px-4 pt-4 sm:pt-8 flex items-center gap-3">
        <div className="flex-1">
          <div className="h-2 rounded-full bg-sunk overflow-hidden"><div className="h-full bg-accent rounded-full transition-all" style={{ width: `${(100 * sabidos) / total}%` }} /></div>
          <div className="text-xs text-ink-3 mt-1.5 tabular-nums">{sabidos} de {total} sabidos{falhas > 0 && ` · ${falhas} para rever`}</div>
        </div>
        <button onClick={sair} className="btn btn-ghost !px-3" aria-label="Sair do treino"><IX className="w-4 h-4" /> Sair</button>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 py-6 overflow-y-auto">
        {c ? (
          <div className="w-full max-w-2xl">
            <button onClick={() => setVirado(true)} className={`rise w-full card text-left p-6 sm:p-10 min-h-[260px] flex flex-col transition ${virado ? '' : 'hover:border-accent cursor-pointer'}`} key={c.id + String(virado)}>
              <div className="text-xs text-ink-3">{c.emoji} <Inline text={c.secao} /></div>
              <div className="flex-1 flex flex-col items-center justify-center text-center py-6 gap-5">
                <Rich text={big(c.frente)} className="!text-[1.35rem] sm:!text-[1.65rem] !text-ink" />
                {virado ? (
                  <div className="w-full border-t border-dashed border-line pt-5"><Rich text={big(c.verso)} className="!text-[1.3rem] sm:!text-[1.55rem] !text-accent font-medium" /></div>
                ) : <div className="text-sm text-ink-3">Pensa na resposta e toca para ver <span className="hidden sm:inline">(ou carrega em espaço)</span></div>}
              </div>
            </button>
            {virado && (
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button onClick={() => responder(false)} className="btn justify-center !py-3 border border-bad/40 bg-bad/10 text-bad hover:bg-bad/20"><IX className="w-4 h-4" /> Ainda não sei</button>
                <button onClick={() => responder(true)} className="btn btn-primary justify-center !py-3"><ICheck className="w-4 h-4" /> Já sei</button>
              </div>
            )}
          </div>
        ) : (
          <div className="rise card p-8 sm:p-10 text-center max-w-md">
            <div className="text-5xl">🎉</div>
            <h2 className="font-display text-2xl font-semibold mt-3">Acabaste o treino!</h2>
            <p className="text-ink-2 mt-2">Sabias os {total} cartões{falhas > 0 ? `, depois de ${falhas} ${falhas === 1 ? 'repetição' : 'repetições'}` : ' à primeira'}. Volta amanhã para fixar: decora-se muito melhor com repetições espaçadas.</p>
            <button onClick={sair} className="btn btn-primary mt-6">Voltar <IArrowR className="w-4 h-4" /></button>
          </div>
        )}
      </div>
    </div>
  )
}

/* ---------- página ---------- */
export default function Decorar() {
  const progress = useProgress()
  const sabe = progress.decorar ?? {}
  const [treino, setTreino] = useState<Item[] | null>(null)
  const nSabe = TODOS.filter((c) => sabe[c.id]).length
  const porSaber = useMemo(() => TODOS.filter((c) => !sabe[c.id]), [sabe])

  const ir = (id: string) => document.getElementById(`dec-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-8 pt-6 sm:pt-12 pb-24">
      {treino && <Treino baralho={treino} sair={() => setTreino(null)} />}

      <section className="rise relative overflow-hidden rounded-[2rem] p-7 sm:p-10 text-white" style={{ background: 'radial-gradient(120% 120% at 0% 0%, #7a5cff 0%, #4b2fb8 50%, #221257 100%)' }}>
        <div className="absolute right-6 top-4 text-[7rem] leading-none opacity-15 select-none" aria-hidden>🧠</div>
        <div className="text-[12px] font-semibold uppercase tracking-[0.16em] opacity-80">Zona de memorização</div>
        <h1 className="font-display text-[2.3rem] sm:text-[3rem] leading-[1.02] font-semibold tracking-tight mt-2">Decorar</h1>
        <p className="mt-3 max-w-xl text-[15.5px] opacity-90">Tudo o que tens de saber <b>de cor</b> para o Teste A, com truques para não esquecer. No fim de cada secção há cartões para treinar, e o site lembra-se dos que já sabes.</p>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-2.5">
            <Ring value={TODOS.length ? (100 * nSabe) / TODOS.length : 0} size={40} />
            <div className="text-sm leading-tight"><b className="tabular-nums">{nSabe}</b> de {TODOS.length}<br /><span className="opacity-80">cartões sabidos</span></div>
          </div>
          <button onClick={() => setTreino(porSaber.length ? porSaber : TODOS)} className="btn bg-white text-[#2b1a73] hover:bg-white/90 font-semibold">
            {porSaber.length ? `Treinar os que faltam (${porSaber.length})` : 'Treinar tudo outra vez'} <IArrowR className="w-4 h-4" />
          </button>
          {porSaber.length > 0 && nSabe > 0 && <button onClick={() => setTreino(TODOS)} className="text-sm opacity-85 hover:opacity-100 underline underline-offset-4">Treinar todos ({TODOS.length})</button>}
        </div>
      </section>

      {/* índice */}
      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Secções">
        {decorar.map((s) => {
          const feitos = s.cartoes.filter((c) => sabe[c.id]).length
          return (
            <button key={s.id} onClick={() => ir(s.id)} className={`chip !py-1.5 !px-3 text-[13px] border transition ${feitos === s.cartoes.length ? 'border-good/40 bg-good/10 text-good' : 'border-line bg-surface text-ink-2 hover:border-accent'}`}>
              <span>{s.emoji}</span> <Inline text={s.titulo.split(':')[0]} />
            </button>
          )
        })}
      </nav>

      {decorar.map((s, si) => {
        const feitos = s.cartoes.filter((c) => sabe[c.id]).length
        return (
          <section key={s.id} id={`dec-${s.id}`} className="mt-8 card p-5 sm:p-7 scroll-mt-6">
            <div className="flex flex-wrap items-start gap-3">
              <div className="text-3xl leading-none mt-0.5" aria-hidden>{s.emoji}</div>
              <div className="flex-1 min-w-0">
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-3">Secção {si + 1}</div>
                <h2 className="font-display text-[1.45rem] sm:text-[1.65rem] font-semibold tracking-tight leading-tight"><Inline text={s.titulo} /></h2>
              </div>
              <div className="text-right text-xs text-ink-3 tabular-nums">
                {feitos}/{s.cartoes.length} sabidos
                <div className="mt-1 w-24 h-1.5 rounded-full bg-sunk overflow-hidden ml-auto"><div className="h-full bg-good rounded-full" style={{ width: `${(100 * feitos) / s.cartoes.length}%` }} /></div>
              </div>
            </div>

            <p className="mt-3 text-[14.5px] text-ink-2"><b className="text-ink">Porque importa:</b> <Inline text={s.porque} /></p>

            {s.tabela && (
              <div className="mt-5 overflow-x-auto rounded-xl border border-line">
                <table className="w-full text-center border-collapse text-[15px]">
                  <thead>
                    <tr className="bg-sunk/70">{s.tabela.cab.map((h, i) => <th key={i} className="px-3 py-2.5 font-semibold border-b border-line whitespace-nowrap"><Inline text={h.replace(/\\frac/g, '\\dfrac')} /></th>)}</tr>
                  </thead>
                  <tbody>
                    {s.tabela.linhas.map((l, i) => (
                      <tr key={i} className="border-b border-line last:border-0">
                        {l.map((c, j) => <td key={j} className={`px-3 py-2 whitespace-nowrap ${j === 0 ? 'font-semibold bg-sunk/40 text-left' : ''}`}><Inline text={c.replace(/\\frac/g, '\\dfrac')} /></td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {s.formulas && (
              <div className="mt-5 grid gap-2">
                {s.formulas.map((f, i) => (
                  <div key={i} className="rounded-xl bg-sunk/50 px-4 py-2.5">
                    {f.label && <div className="text-[11px] uppercase tracking-wider text-ink-3"><Inline text={f.label} /></div>}
                    <div className="overflow-x-auto"><M>{f.tex}</M></div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6">
              <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-accent"><IBulb className="w-4 h-4" /> Como decorar</div>
              <div className="mt-3 grid md:grid-cols-2 gap-3">
                {s.truques.map((t, i) => (
                  <div key={i} className="rounded-2xl border border-accent/25 bg-accent/[0.05] p-4">
                    <div className="font-semibold text-ink"><Inline text={t.titulo} /></div>
                    <Rich text={t.texto} className="mt-1.5 !text-[0.97rem]" />
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
              <button onClick={() => setTreino(s.cartoes.map((c) => ({ ...c, secao: s.titulo, emoji: s.emoji })))} className="btn btn-primary">
                Treinar esta secção ({s.cartoes.length} cartões) <IArrowR className="w-4 h-4" />
              </button>
              {feitos === s.cartoes.length && <span className="chip bg-good/15 text-good"><ICheck className="w-3.5 h-3.5" /> Já sabes tudo desta secção</span>}
            </div>
          </section>
        )
      })}
    </div>
  )
}
