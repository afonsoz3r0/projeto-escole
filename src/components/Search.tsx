import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { formulario, provas, topics } from '../lib/content'
import { Inline, plain } from './Rich'
import { ISearch } from './Icons'

interface Entry { title: string; sub: string; to: string; text: string; kind: string }

function buildIndex(): Entry[] {
  const out: Entry[] = []
  for (const t of topics) {
    out.push({ kind: 'Tema', title: t.title, sub: t.oneLiner, to: `/am/tema/${t.id}`, text: plain(`${t.title} ${t.short} ${t.oneLiner} ${t.intuition.analogy}`) })
    for (const b of t.theory) out.push({ kind: 'Teoria', title: b.title ?? t.title, sub: t.title, to: `/am/tema/${t.id}#s-teoria`, text: plain(`${b.title ?? ''} ${b.body}`) })
    if (t.method) out.push({ kind: 'Método', title: `Método: ${t.short}`, sub: snippet(t.method.quando), to: `/am/tema/${t.id}#s-metodo`, text: plain(`método receita ${t.method.quando} ${t.method.passos.map((p) => `${p.titulo} ${p.faz}`).join(' ')}`) })
    t.exercises.forEach((e, i) => out.push({ kind: 'Exercício', title: `${t.short} · Exercício ${i + 1}`, sub: snippet(e.statement), to: `/am/tema/${t.id}#ex-${e.id}`, text: plain(`${e.source ?? ''} ${e.statement}`) }))
    t.mistakes.forEach((m) => out.push({ kind: 'Erro comum', title: snippet(m.wrong, 70), sub: t.title, to: `/am/tema/${t.id}#s-erros`, text: plain(`${m.wrong} ${m.right}`) }))
  }
  for (const p of provas.provas) out.push({ kind: 'Teste', title: p.titulo, sub: p.origem ?? p.data, to: `/am/testes/${p.id}`, text: plain(`teste prova exame ${p.titulo} ${p.origem ?? ''} ${p.questoes.map((q) => q.alineas.map((a) => a.enunciado).join(' ')).join(' ')}`) })
  for (const s of formulario) out.push({ kind: 'Formulário', title: s.title, sub: s.items.map((i) => i.label).filter(Boolean).join(' · ').slice(0, 110), to: '/am/formulario', text: plain(`${s.title} ${s.items.map((i) => `${i.label ?? ''} ${i.tex}`).join(' ')}`) })
  return out
}

/** Corta texto rico sem partir fórmulas $...$ a meio. */
function snippet(src: string, n = 110): string {
  const t = String(src ?? '').replace(/\$\$/g, '$').replace(/\s+/g, ' ').replace(/\*\*/g, '')
  let inMath = false
  for (let i = 0; i < t.length; i++) {
    if (t[i] === '$') inMath = !inMath
    if (i >= n && !inMath && t[i] === ' ') return t.slice(0, i) + '…'
  }
  return t
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export default function Search({ onClose }: { onClose: () => void }) {
  const index = useMemo(buildIndex, [])
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const nav = useNavigate()
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { ref.current?.focus() }, [])

  const results = useMemo(() => {
    const terms = norm(q).split(/\s+/).filter(Boolean)
    if (!terms.length) return index.filter((e) => e.kind === 'Tema')
    return index
      .map((e) => {
        const hay = norm(`${e.title} ${e.text}`)
        if (!terms.every((t) => hay.includes(t))) return null
        const score = terms.reduce((s, t) => s + (norm(e.title).includes(t) ? 5 : 1), 0) + (e.kind === 'Tema' ? 3 : e.kind === 'Método' ? 2 : 0)
        return { e, score }
      })
      .filter(Boolean)
      .sort((a, b) => b!.score - a!.score)
      .slice(0, 30)
      .map((x) => x!.e)
  }, [q, index])

  const go = (e: Entry) => {
    onClose()
    nav(e.to)
    const hash = e.to.split('#')[1]
    if (hash) setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120)
  }

  return (
    <div className="no-print fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-6 sm:pt-[12vh]" onKeyDown={(e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(results.length - 1, s + 1)) }
      if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)) }
      if (e.key === 'Enter' && results[sel]) go(results[sel])
    }}>
      <div className="absolute inset-0 bg-black/35 backdrop-blur-[2px]" onClick={onClose} />
      <div className="rise relative w-full max-w-xl card shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <ISearch className="w-5 h-5 text-ink-3" />
          <input ref={ref} value={q} onChange={(e) => { setQ(e.target.value); setSel(0) }} placeholder="Pesquisar tema, definição, exercício…  (ex: arcsen, gradiente, Lagrange)"
            className="flex-1 bg-transparent py-4 text-[16px] outline-none placeholder:text-ink-3" />
          <button onClick={onClose} className="text-xs font-mono border border-line rounded px-1.5 py-0.5 text-ink-3">esc</button>
        </div>
        <ul className="max-h-[60vh] overflow-y-auto p-2">
          {results.length === 0 && <li className="p-6 text-center text-ink-3">Nada encontrado para “{q}”.</li>}
          {results.map((r, i) => (
            <li key={i}>
              <button onMouseEnter={() => setSel(i)} onClick={() => go(r)} className={`w-full text-left rounded-xl px-3 py-2.5 ${i === sel ? 'bg-accent/10' : ''}`}>
                <div className="flex items-center gap-2">
                  <span className="chip bg-sunk text-ink-3 !text-[10px] uppercase tracking-wider">{r.kind}</span>
                  <span className="font-medium truncate"><Inline text={r.title} /></span>
                </div>
                <div className="text-[13px] text-ink-3 mt-0.5 line-clamp-1"><Inline text={r.sub} /></div>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
