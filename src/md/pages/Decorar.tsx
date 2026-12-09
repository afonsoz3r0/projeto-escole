import { useMemo, useState } from 'react'
import { patchMd, useMd } from '../lib/progress'
import { Link, useSearchParams } from 'react-router-dom'
import { allDecks, type DeckCard } from '../lib/content'
import { Inline, Rich } from '../components/Rich'
import { IBulb, ICheck, IX } from '../components/Icons'
import { Eyebrow, Page } from '../components/Ui'

/* Repetição espaçada simples (caixas de Leitner):
   caixa 0 = nova · 1 = a aprender · 2 = quase · 3+ = já sabes.
   "Já sei" sobe uma caixa; "Ainda não" volta à caixa 1. Mostram-se primeiro as caixas mais baixas. */
type Boxes = Record<string, number>
// As caixas ficam na conta da pessoa (progress.md.cartoes).
function setBox(id: string, b: number) { patchMd((m) => ({ ...m, cartoes: { ...(m.cartoes ?? {}), [id]: b } })) }
function useBoxes(): Boxes { return useMd().cartoes ?? {} }
export const KNOWN = 3

export function deckStats(cards: DeckCard[], bx: Boxes) {
  const known = cards.filter((c) => (bx[c.id] ?? 0) >= KNOWN).length
  const seen = cards.filter((c) => (bx[c.id] ?? 0) > 0).length
  return { known, seen, total: cards.length }
}

function order(cards: DeckCard[], bx: Boxes): DeckCard[] {
  const shuffled = [...cards].sort(() => Math.random() - 0.5)
  return shuffled.sort((a, b) => Math.min(bx[a.id] ?? 0, KNOWN) - Math.min(bx[b.id] ?? 0, KNOWN))
}

export default function Decorar() {
  const [params, setParams] = useSearchParams()
  const bx = useBoxes()
  const initial = params.get('tema')
  const [sel, setSel] = useState<string[]>(initial ? [initial] : allDecks.map((d) => d.id))
  const [mode, setMode] = useState<'treino' | 'lista'>('treino')
  const [session, setSession] = useState<DeckCard[] | null>(null)
  const [idx, setIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [res, setRes] = useState({ ok: 0, ko: 0 })

  const pool = useMemo(() => allDecks.filter((d) => sel.includes(d.id)).flatMap((d) => d.cards), [sel])
  const st = deckStats(pool, bx)

  const start = (onlyMissing: boolean) => {
    const base = onlyMissing ? pool.filter((c) => (bx[c.id] ?? 0) < KNOWN) : pool
    setSession(order(base, bx).slice(0, 20))
    setIdx(0); setFlipped(false); setRes({ ok: 0, ko: 0 })
  }

  const answer = (knew: boolean) => {
    const c = session![idx]
    setBox(c.id, knew ? (bx[c.id] ?? 0) + 1 : 1)
    setRes((r) => (knew ? { ...r, ok: r.ok + 1 } : { ...r, ko: r.ko + 1 }))
    setFlipped(false)
    setIdx(idx + 1)
  }

  /* ---------- sessão de treino ---------- */
  if (session) {
    const done = idx >= session.length
    const c = session[idx]
    const deckTitle = c ? allDecks.find((d) => d.id === c.deck)?.title : ''
    return (
      <Page>
        <div className="flex items-center gap-3 mb-5">
          <button onClick={() => setSession(null)} className="text-sm text-ink-3 hover:text-accent">← Sair</button>
          <div className="flex-1 h-1.5 rounded-full bg-sunk overflow-hidden"><div className="h-full bg-accent transition-all" style={{ width: `${(100 * Math.min(idx, session.length)) / Math.max(1, session.length)}%` }} /></div>
          <span className="text-sm tabular-nums text-ink-3">{Math.min(idx + 1, session.length)}/{session.length}</span>
        </div>

        {!done ? (
          <>
            <button onClick={() => setFlipped(!flipped)} className="w-full text-left card p-6 sm:p-9 min-h-[300px] flex flex-col shadow-sm hover:border-accent transition" aria-label="Virar cartão">
              <div className="flex items-center justify-between text-xs uppercase tracking-[0.14em] text-ink-3 font-semibold">
                <span>{deckTitle}</span>
                <span>{flipped ? 'Resposta' : 'Pergunta'}</span>
              </div>
              <div className="mt-5 font-display text-[1.45rem] sm:text-[1.7rem] leading-snug text-ink [&_.katex]:text-[1em]"><Inline text={c.frente} /></div>
              {flipped ? (
                <div className="rise mt-6 pt-5 border-t border-line">
                  <Rich text={c.verso} className="!text-ink !text-[1.1rem]" />
                  {c.truque && (
                    <div className="mt-4 flex gap-2 rounded-xl bg-warn/10 px-4 py-3 text-[15px]">
                      <IBulb className="w-4 h-4 text-warn shrink-0 mt-1" />
                      <span><span className="font-semibold text-warn">Truque: </span><Inline text={c.truque} /></span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-auto pt-8 text-center text-sm text-ink-3">Diz a resposta em voz alta (ou escreve-a) e depois toca para virar.</div>
              )}
            </button>
            {flipped && (
              <div className="rise mt-4 grid grid-cols-2 gap-3">
                <button onClick={() => answer(false)} className="btn justify-center !py-3.5 border-2 border-bad/40 bg-bad/10 text-bad"><IX className="w-5 h-5" /> Ainda não sei</button>
                <button onClick={() => answer(true)} className="btn justify-center !py-3.5 border-2 border-good/40 bg-good/10 text-good"><ICheck className="w-5 h-5" /> Já sei</button>
              </div>
            )}
          </>
        ) : (
          <div className="rise card p-8 text-center">
            <div className="font-display text-3xl font-semibold">Ronda terminada</div>
            <p className="mt-3 text-ink-2"><b className="text-good">{res.ok}</b> já sabias · <b className="text-bad">{res.ko}</b> para rever</p>
            <p className="mt-1 text-sm text-ink-3">Os que falhaste aparecem primeiro na próxima ronda. Um cartão conta como "sabido" depois de acertares 3 vezes seguidas.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button className="btn btn-primary" onClick={() => start(true)}>Outra ronda</button>
              <button className="btn btn-ghost" onClick={() => setSession(null)}>Voltar</button>
            </div>
          </div>
        )}
      </Page>
    )
  }

  /* ---------- escolher baralhos ---------- */
  return (
    <Page>
      <Eyebrow>Memorizar</Eyebrow>
      <h1 className="font-display text-[2.4rem] sm:text-[2.9rem] font-semibold tracking-tight leading-tight mt-2">Decorar com cartões</h1>
      <p className="text-ink-2 mt-3 text-[1.05rem]">Tudo o que tens de saber de cor (definições, fórmulas, regras e símbolos), em cartões com <b className="text-ink">truques para memorizar</b>. Vês a pergunta, tentas responder, viras e dizes se sabias. Os que falhas voltam mais vezes.</p>

      <div className="card p-5 sm:p-6 mt-8">
        <div className="flex items-center justify-between mb-3">
          <span className="font-semibold">Baralhos</span>
          <span className="flex gap-3 text-sm"><button className="text-accent" onClick={() => setSel(allDecks.map((d) => d.id))}>Todos</button><button className="text-ink-3" onClick={() => setSel([])}>Nenhum</button></span>
        </div>
        <div className="grid sm:grid-cols-2 gap-2">
          {allDecks.map((d) => {
            const on = sel.includes(d.id)
            const s = deckStats(d.cards, bx)
            return (
              <button key={d.id} onClick={() => { setSel(on ? sel.filter((x) => x !== d.id) : [...sel, d.id]); setParams({}) }}
                className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${on ? 'border-accent bg-accent/10' : 'border-line hover:border-accent/50'}`}>
                <span className={`w-4 h-4 rounded border flex items-center justify-center ${on ? 'bg-accent border-accent' : 'border-ink-3'}`}>{on && <ICheck className="w-3 h-3 text-accent-ink" />}</span>
                <span className="flex-1 font-medium text-[14.5px]">{d.title}</span>
                <span className="text-xs tabular-nums text-ink-3">{s.known}/{s.total}</span>
              </button>
            )
          })}
        </div>

        <div className="mt-5 flex items-center gap-4">
          <div className="flex-1 h-2 rounded-full bg-sunk overflow-hidden"><div className="h-full bg-good transition-all" style={{ width: `${(100 * st.known) / Math.max(1, st.total)}%` }} /></div>
          <span className="text-sm text-ink-3 tabular-nums">{st.known} de {st.total} já sabes</span>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button className="btn btn-primary" disabled={!pool.length || st.known === st.total} onClick={() => start(true)}>Treinar (até 20 cartões)</button>
          <button className="btn btn-ghost" disabled={!pool.length} onClick={() => start(false)}>Rever todos, mesmo os que já sei</button>
          <button className="btn btn-ghost" onClick={() => setMode(mode === 'lista' ? 'treino' : 'lista')}>{mode === 'lista' ? 'Esconder lista' : 'Ver tudo em lista'}</button>
        </div>
        {st.known === st.total && pool.length > 0 && <p className="mt-3 text-sm text-good font-semibold">Já sabes todos estes cartões. Revê-os na véspera do exame.</p>}
      </div>

      {mode === 'lista' && (
        <div className="mt-8 space-y-6">
          {allDecks.filter((d) => sel.includes(d.id)).map((d) => (
            <section key={d.id}>
              <h2 className="font-display text-xl font-semibold mb-2">{d.title}</h2>
              <div className="card divide-y divide-line">
                {d.cards.map((c) => (
                  <div key={c.id} className="p-4 sm:px-5">
                    <div className="font-semibold text-ink"><Inline text={c.frente} /></div>
                    <Rich text={c.verso} className="mt-1 !text-[15px]" />
                    {c.truque && <div className="mt-1.5 text-[14px] text-warn"><span className="font-semibold">Truque: </span><span className="text-ink-2"><Inline text={c.truque} /></span></div>}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <p className="mt-8 text-sm text-ink-3">Não sabes o que quer dizer um símbolo? Vê o <Link to="/md/simbolos" className="text-accent">dicionário de símbolos</Link>.</p>
    </Page>
  )
}
