import { useState } from 'react'
import { Link } from 'react-router-dom'
import { cadeiaDe, foco, focoById, frequencias, receitaById, receitasDoTema, topicById, valoresPorTema } from '../lib/content'
import { mastery, useProgress } from '../lib/progress'
import { Inline, Rich } from '../components/Rich'
import { IArrowR, ICalc, ICheck, ITarget } from '../components/Icons'
import { Eyebrow, Ring, SectionTitle } from '../components/Ui'

/** Cor de cada nível de prioridade (usada também na página de cada tema). */
export const NIVEL_COR: Record<number, string> = { 1: 'var(--accent)', 2: 'var(--warn)', 3: '#2f84d6', 4: 'var(--ink-3)' }
export const nivelNome = (n: number) => foco.niveis.find((x) => x.nivel === n)?.nome ?? ''
export const fmtVal = (n: number) => (Math.round(n * 10) / 10).toString().replace('.', ',')

/* posição de cada tema no mapa (viewBox 940×560): base à esquerda → o que sai no teste à direita */
const POS: Record<string, [number, number]> = {
  conjuntos: [12, 110], logica: [12, 320],
  cardinalidade: [334, 20], relacoes: [334, 120], tautologias: [334, 270], semantica: [334, 380],
  composicao: [656, 20], ordens: [656, 105], equivalencia: [656, 190], inferencia: [656, 290], 'formas-normais': [656, 390],
  demonstracoes: [334, 490], inducao: [656, 490],
}
const BW = 272, BH = 58

/** Ligações do mapa sem as "transitivas" (como num Hasse): se A→B→C, não se desenha A→C. */
function arestas(): [string, string][] {
  const out: [string, string][] = []
  for (const t of foco.temas) {
    if (!POS[t.id]) continue
    for (const p of t.precisa) {
      const implied = t.precisa.some((q) => q.id !== p.id && cadeiaDe(q.id).includes(p.id))
      if (!implied && POS[p.id]) out.push([p.id, t.id])
    }
  }
  return out
}

function daysUntil(iso: string) {
  // diferença em dias de calendário (amanhã = 1, mesmo que faltem mais de 24 h)
  const [y, m, d] = iso.split('-').map(Number)
  const now = new Date()
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000)
}

export default function Foco() {
  const prog = useProgress()
  const [sel, setSel] = useState('composicao')
  const dias = daysUntil(frequencias.exame.data)
  const chain = [...cadeiaDe(sel), sel]
  const edges = arestas()
  const ranking = foco.temas.filter((t) => t.nivel < 4).map((t) => ({ t, v: valoresPorTema[t.id] ?? 0 })).sort((a, b) => b.v - a.v || a.t.nivel - b.t.nivel)
  const maxV = Math.max(...ranking.map((r) => r.v), 1)
  const topo3 = ranking.filter((r) => r.t.nivel === 1).reduce((s, r) => s + r.v, 0)

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 pt-6 sm:pt-12 pb-24">
      {/* Cabeçalho */}
      <section className="rise grid lg:grid-cols-[1.5fr_1fr] gap-5">
        <div className="card p-6 sm:p-9">
          <Eyebrow>Onde focar</Eyebrow>
          <h1 className="font-display text-[2.2rem] sm:text-[3rem] leading-[1.03] font-semibold tracking-tight mt-2">O que estudar primeiro<br /><span className="text-accent">(e o que precisas antes).</span></h1>
          <div className="mt-4 max-w-2xl"><Rich text={foco.intro} /></div>
        </div>
        <div className="card p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div>
            <div className="text-sm text-ink-3">{dias <= 0 ? 'A frequência é hoje' : dias === 1 ? 'A frequência é amanhã' : `Faltam ${dias} dias para a frequência`}</div>
            <div className="font-display text-[3rem] leading-none font-semibold tabular-nums mt-1">{fmtVal(topo3)}<span className="text-xl text-ink-3"> / 20</span></div>
            <div className="text-sm text-ink-2 mt-2">é o que valeram, em média, os <b>{ranking.filter((r) => r.t.nivel === 1).length} temas de prioridade máxima</b> nas últimas frequências.</div>
          </div>
          <a href="#hoje" onClick={(e) => { e.preventDefault(); document.getElementById('hoje')?.scrollIntoView({ behavior: 'smooth' }) }} className="btn btn-primary self-start">Ver o plano por ordem <IArrowR className="w-4 h-4" /></a>
        </div>
      </section>

      {/* Quanto vale cada tema */}
      <section className="mt-14">
        <SectionTitle n={1} title="Quanto vale cada tema" sub="Média de valores (em 20) nas 3 frequências oficiais. Os temas a azul quase não têm pergunta própria, mas são a base dos outros." />
        <div className="card p-4 sm:p-6 space-y-2.5">
          {ranking.map(({ t, v }) => {
            const tp = topicById(t.id)!
            return (
              <Link key={t.id} to={`/md/tema/${t.id}`} className="grid grid-cols-[minmax(0,9.5rem)_1fr_3.2rem] sm:grid-cols-[13rem_1fr_4rem] items-center gap-3 group">
                <span className="text-[14.5px] font-medium truncate group-hover:text-accent">{tp.short}</span>
                <span className="h-6 rounded-lg bg-sunk overflow-hidden">
                  <span className="block h-full rounded-lg transition-all" style={{ width: `${Math.max(3, (100 * v) / maxV)}%`, background: NIVEL_COR[t.nivel] }} />
                </span>
                <span className="text-right text-sm tabular-nums font-semibold">{v ? fmtVal(v) : t.nivel === 3 ? 'base' : 'novo'}</span>
              </Link>
            )
          })}
          <div className="flex flex-wrap gap-x-5 gap-y-1 pt-3 text-xs text-ink-3">
            {foco.niveis.filter((n) => n.nivel < 4).map((n) => <span key={n.nivel} className="flex items-center gap-1.5"><span className="w-3 h-3 rounded" style={{ background: NIVEL_COR[n.nivel] }} />{n.nome}</span>)}
          </div>
        </div>
      </section>

      {/* Mapa de pré-requisitos */}
      <section className="mt-14">
        <SectionTitle n={2} title="Mapa: o que precisas antes de quê" sub="As setas vão do que tens de saber primeiro para o que vem depois. Toca num tema para ver o caminho até ele." />
        <div className="card p-3 sm:p-5">
          <div className="overflow-x-auto -mx-1 px-1">
            <svg viewBox="0 0 940 560" className="w-full min-w-[640px] h-auto select-none" role="img" aria-label="Mapa de pré-requisitos entre temas">
              <defs>
                <marker id="seta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--ink-3)" /></marker>
                <marker id="seta-on" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--accent)" /></marker>
              </defs>
              {edges.map(([a, b]) => {
                const [x1, y1] = POS[a], [x2, y2] = POS[b]
                const on = chain.includes(a) && chain.includes(b)
                const sx = x1 + BW, sy = y1 + BH / 2, ex = x2 - 4, ey = y2 + BH / 2, mx = (sx + ex) / 2
                return <path key={a + b} d={`M${sx} ${sy} C${mx} ${sy}, ${mx} ${ey}, ${ex} ${ey}`} fill="none" stroke={on ? 'var(--accent)' : 'var(--ink-3)'} strokeWidth={on ? 2.6 : 1.4} opacity={on ? 1 : 0.35} markerEnd={`url(#${on ? 'seta-on' : 'seta'})`} />
              })}
              {Object.entries(POS).filter(([id]) => focoById(id) && topicById(id)).map(([id, [x, y]]) => {
                const t = focoById(id)!, tp = topicById(id)!
                const on = chain.includes(id), isSel = id === sel
                const c = NIVEL_COR[t.nivel]
                const v = valoresPorTema[id]
                return (
                  <g key={id} onClick={() => setSel(id)} style={{ cursor: 'pointer' }} opacity={on ? 1 : 0.55}>
                    <rect x={x} y={y} width={BW} height={BH} rx={14} fill={isSel ? c : 'var(--surface)'} stroke={c} strokeWidth={isSel ? 0 : on ? 2.4 : 1.4} />
                    <rect x={x + 10} y={y + 14} width={6} height={BH - 28} rx={3} fill={isSel ? 'white' : c} opacity={isSel ? 0.7 : 1} />
                    <text x={x + 26} y={y + 25} fontSize="16.5" fontWeight="650" fill={isSel ? 'white' : 'var(--ink)'}>{tp.short}</text>
                    <text x={x + 26} y={y + 44} fontSize="12.5" fill={isSel ? 'white' : 'var(--ink-3)'} opacity={isSel ? 0.9 : 1}>{v ? `≈ ${fmtVal(v)} valores` : t.nivel === 3 ? 'base: não tem pergunta própria' : 'novo: sai este ano'}</text>
                    {chain.includes(id) && !isSel && <text x={x + BW - 14} y={y + 34} textAnchor="end" fontSize="14" fontWeight="700" fill="var(--accent)">{chain.indexOf(id) + 1}</text>}
                  </g>
                )
              })}
            </svg>
          </div>

          {/* caminho até ao tema escolhido */}
          <div className="mt-4 rounded-2xl bg-sunk/60 p-4 sm:p-5">
            <div className="text-sm text-ink-3">Para aprenderes <b className="text-ink">{topicById(sel)!.title}</b>, estuda por esta ordem:</div>
            <ol className="mt-3 flex flex-wrap items-center gap-2">
              {chain.map((id, i) => (
                <li key={id} className="flex items-center gap-2">
                  <Link to={`/md/tema/${id}`} className={`chip border transition ${id === sel ? 'border-accent bg-accent text-accent-ink' : 'border-line bg-surface hover:border-accent hover:text-accent'}`}>
                    <span className="font-mono text-[11px] opacity-70">{i + 1}</span> {topicById(id)!.short}
                  </Link>
                  {i < chain.length - 1 && <IArrowR className="w-3.5 h-3.5 text-ink-3" />}
                </li>
              ))}
            </ol>
            {focoById(sel)!.precisa.length > 0 && (
              <ul className="mt-4 space-y-2">
                {focoById(sel)!.precisa.map((p) => (
                  <li key={p.id} className="flex gap-2 text-[14.5px]">
                    <span className="font-semibold text-accent shrink-0">{topicById(p.id)!.short}:</span>
                    <span className="text-ink-2"><Inline text={p.porque} /></span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Por prioridade */}
      <section className="mt-14">
        <SectionTitle n={3} title="Tema a tema, por prioridade" sub="Para cada tema: porque é importante, o mínimo que tens de saber fazer, e o que precisas antes." />
        <div className="space-y-10">
          {foco.niveis.map((n) => {
            const temas = foco.temas.filter((t) => t.nivel === n.nivel)
            if (!temas.length) return null
            return (
              <div key={n.nivel}>
                <div className="flex items-center gap-3 mb-1">
                  <span className="w-3.5 h-3.5 rounded" style={{ background: NIVEL_COR[n.nivel] }} />
                  <h3 className="font-display text-[1.35rem] font-semibold">{n.nome}</h3>
                </div>
                <p className="text-ink-3 text-sm mb-4 max-w-2xl"><Inline text={n.desc} /></p>
                <div className={`grid gap-4 ${n.nivel === 4 ? 'sm:grid-cols-2' : 'lg:grid-cols-2'}`}>
                  {temas.map((t) => <FocoCard key={t.id} id={t.id} m={mastery(topicById(t.id)!, prog.topics[t.id])} />)}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Plano por ordem */}
      <section className="mt-16">
        <SectionTitle n={4} id="hoje" title={dias <= 1 ? 'Plano para hoje (véspera)' : 'Ordem recomendada'} sub="Já está por ordem de pré-requisitos: cada bloco só usa coisas dos blocos anteriores. Total ≈ 6h30, com pausas." />
        <ol className="relative space-y-3">
          {foco.hoje.map((h, i) => (
            <li key={i} className="relative pl-12">
              <span className="absolute left-0 top-3 w-8 h-8 rounded-full bg-accent text-accent-ink text-sm font-bold flex items-center justify-center">{i + 1}</span>
              {i < foco.hoje.length - 1 && <span className="absolute left-[15px] top-12 bottom-[-12px] w-px bg-line" />}
              <div className="card p-4 sm:p-5">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-semibold text-[1.05rem]">{h.titulo}</span>
                  <span className="chip bg-sunk text-ink-3">⏱ {h.tempo}</span>
                </div>
                <p className="text-ink-2 text-[15px] mt-1.5"><Inline text={h.faz} /></p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(h.receitas ?? []).map((r) => (
                    <Link key={r} to={`/md/receitas/${r}`} className="chip border border-accent/40 bg-accent/10 text-accent hover:bg-accent hover:text-accent-ink transition"><ICalc className="w-3.5 h-3.5" /> <Inline text={receitaById(r)?.titulo ?? r} /></Link>
                  ))}
                  {h.temas.map((id) => (
                    <Link key={id} to={`/md/tema/${id}`} className="chip border border-line hover:border-accent hover:text-accent transition">{topicById(id)?.short}</Link>
                  ))}
                  {!h.temas.length && !h.receitas?.length && <Link to="/md/frequencia" className="chip border border-accent/40 bg-accent/10 text-accent">Zona Frequência →</Link>}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}

function FocoCard({ id, m }: { id: string; m: number }) {
  const t = focoById(id)!, tp = topicById(id)!
  const v = valoresPorTema[id]
  const c = NIVEL_COR[t.nivel]
  const recs = receitasDoTema(id).map((r) => r.id)
  return (
    <div className="card p-5 sm:p-6 border-t-4 flex flex-col" style={{ borderTopColor: c }}>
      <div className="flex items-start gap-3">
        <Ring value={m} size={40} label={String(tp.order)} />
        <div className="min-w-0 flex-1">
          <Link to={`/md/tema/${id}`} className="font-display text-[1.2rem] font-semibold hover:text-accent leading-tight">{tp.title}</Link>
          <div className="text-sm text-ink-3 mt-0.5">{v ? <>≈ <b className="text-ink">{fmtVal(v)}</b> valores em média</> : t.nivel === 3 ? 'Base: não costuma ter pergunta própria' : 'Novo: não saiu antes, mas sai este ano'} · {m}% dominado</div>
        </div>
      </div>
      <p className="mt-3 text-[15px] text-ink-2"><Inline text={t.porque} /></p>
      {t.minimo.length > 0 && (
        <div className="mt-4">
          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-3 mb-2">O mínimo para garantir pontos</div>
          <ul className="space-y-1.5">
            {t.minimo.map((x, i) => <li key={i} className="flex gap-2 text-[14.5px]"><ICheck className="w-4 h-4 mt-0.5 shrink-0 text-good" /><span><Inline text={x} /></span></li>)}
          </ul>
        </div>
      )}
      {t.precisa.length > 0 && (
        <div className="mt-4">
          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-3 mb-2">Antes, precisas de</div>
          <ul className="space-y-1.5">
            {t.precisa.map((p) => (
              <li key={p.id} className="text-[14px] text-ink-2"><Link to={`/md/tema/${p.id}`} className="font-semibold text-accent hover:underline">{topicById(p.id)!.short}</Link>: <Inline text={p.porque} /></li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-auto pt-4 flex flex-wrap gap-2">
        <Link to={`/md/tema/${id}`} className="btn btn-ghost text-sm"><ITarget className="w-4 h-4" /> Abrir tema</Link>
        {recs.map((r) => <Link key={r} to={`/md/receitas/${r}`} className="btn btn-ghost text-sm"><ICalc className="w-4 h-4" /> <Inline text={receitaById(r)!.titulo} /></Link>)}
      </div>
    </div>
  )
}
