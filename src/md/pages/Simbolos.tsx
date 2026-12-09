import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { simbolos } from '../lib/content'
import type { SymbolItem } from '../lib/types'
import { Inline, M, plain } from '../components/Rich'
import { IPrint, ISearch } from '../components/Icons'
import { Eyebrow } from '../components/Ui'

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export function SymbolRow({ it }: { it: SymbolItem }) {
  return (
    <div className="print-avoid break-inside-avoid flex gap-4 py-3.5 border-b border-line last:border-0">
      <div className="w-24 sm:w-28 shrink-0 flex items-start justify-center pt-0.5 text-[1.15rem] text-accent">
        {it.tex ? <M>{it.tex}</M> : <span className="text-ink-3 text-sm">palavra</span>}
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-semibold text-ink">{it.tex ? <>Lê-se: <span className="italic">“<Inline text={it.nome} />”</span></> : <Inline text={it.nome} />}</div>
        <div className="text-[15px] text-ink-2 mt-0.5 leading-relaxed"><Inline text={it.significado} /></div>
        {it.exemplo && <div className="text-[14px] text-ink-3 mt-1"><span className="font-semibold">Ex.:</span> <Inline text={it.exemplo} /></div>}
      </div>
    </div>
  )
}

export default function Simbolos() {
  const [q, setQ] = useState('')
  const groups = useMemo(() => {
    const t = norm(q.trim())
    if (!t) return simbolos
    return simbolos
      .map((g) => ({ ...g, itens: g.itens.filter((it) => norm(`${it.nome} ${plain(it.significado)} ${it.tex ?? ''} ${plain(it.exemplo ?? '')}`).includes(t)) }))
      .filter((g) => g.itens.length)
  }, [q])
  const total = simbolos.reduce((s, g) => s + g.itens.length, 0)

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-8 pt-6 sm:pt-12 pb-24">
      <div className="flex flex-wrap items-end gap-4 justify-between">
        <div>
          <div className="no-print"><Eyebrow>Dicionário</Eyebrow></div>
          <h1 className="font-display text-[2.4rem] sm:text-[2.9rem] font-semibold tracking-tight leading-tight mt-1">Símbolos e palavras</h1>
          <p className="text-ink-2 mt-2 max-w-2xl">Todos os {total} símbolos e termos que aparecem na matéria: como se lêem em voz alta, o que querem dizer em português normal e um exemplo. Em cada tema há também uma caixa só com os símbolos desse tema.</p>
        </div>
        <div className="no-print flex gap-2">
          <Link to="/md/decorar?tema=simbolos" className="btn btn-primary">Treinar com cartões</Link>
          <button onClick={() => window.print()} className="btn btn-ghost"><IPrint className="w-4 h-4" /> Imprimir</button>
        </div>
      </div>

      <div className="no-print mt-6 flex items-center gap-2 rounded-xl border border-line bg-surface px-3.5 focus-within:border-accent">
        <ISearch className="w-4 h-4 text-ink-3" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Procurar (ex.: pertence, seta, divide, para todo…)" className="flex-1 bg-transparent py-3 outline-none" />
      </div>

      <div className="mt-6 space-y-6">
        {groups.map((g) => (
          <section key={g.grupo} className="card px-4 sm:px-6 py-2">
            <h2 className="font-display text-xl font-semibold pt-3 pb-1">{g.grupo}</h2>
            {g.itens.map((it) => <SymbolRow key={it.nome} it={it} />)}
          </section>
        ))}
        {groups.length === 0 && <p className="text-ink-3">Nada encontrado para “{q}”.</p>}
      </div>
    </div>
  )
}
