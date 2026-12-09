import { useEffect, useMemo, useRef, useState } from 'react'
import { patchMd, useMd } from '../lib/progress'
import { Link, useParams } from 'react-router-dom'
import { frequencias, provaById, provaTotal, topicById } from '../lib/content'
import type { FreqAlinea, Prova } from '../lib/types'
import { Diagram } from '../components/Diagram'
import { Inline, Rich } from '../components/Rich'
import { IArrowR, IBulb, IPrint, ITimer } from '../components/Icons'
import { Eyebrow, Page, Ring } from '../components/Ui'

/* ---------- resultados guardados (na conta da pessoa: progress.md.freq) ---------- */
type Res = Record<string, { notas: Record<string, number>; total: number; data: string }[]>
function saveRes(id: string, notas: Record<string, number>, total: number, replace: boolean) {
  patchMd((m) => {
    const prev = ((m.freq ?? {})[id] ?? []) as Res[string]
    return { ...m, freq: { ...(m.freq ?? {}), [id]: [{ notas, total, data: new Date().toISOString() }, ...(replace ? prev.slice(1) : prev)].slice(0, 10) } }
  })
}
const useRes = (): Res => (useMd().freq ?? {}) as Res

const fmt1 = (n: number) => (Math.round(n * 100) / 100).toString().replace('.', ',')
const key = (q: string, a: string) => `${q}${a ? '.' + a : ''}`

function daysUntil(iso: string) {
  // diferença em dias de calendário (amanhã = 1, mesmo que faltem mais de 24 h)
  const [y, m, d] = iso.split('-').map(Number)
  const now = new Date()
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000)
}

/* ================= Página principal da zona ================= */
export default function Frequencia() {
  const r = useRes()
  const { exame, analise, provas } = frequencias
  const dias = daysUntil(exame.data)
  const maxMedia = Math.max(...analise.map((a) => a.media))
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 pt-6 sm:pt-12 pb-24">
      {/* Hero */}
      <section className="rise relative overflow-hidden rounded-[2rem] p-7 sm:p-10 text-white" style={{ background: 'linear-gradient(135deg, #2a1f7a 0%, #5b4bdb 55%, #8a6cf0 100%)' }}>
        <svg className="absolute -right-16 -bottom-20 w-80 h-80 opacity-15" viewBox="0 0 200 200" aria-hidden>
          <circle cx="80" cy="100" r="70" fill="none" stroke="white" strokeWidth="5" /><circle cx="120" cy="100" r="70" fill="none" stroke="white" strokeWidth="5" />
        </svg>
        <div className="text-[12px] font-semibold uppercase tracking-[0.16em] opacity-80">Zona Frequência</div>
        <h1 className="font-display text-[2.3rem] sm:text-[3.2rem] leading-[1.02] font-semibold tracking-tight mt-3 max-w-3xl">{exame.titulo}</h1>
        <div className="mt-6 flex flex-wrap items-end gap-6">
          <div>
            <div className="font-display text-6xl sm:text-7xl font-semibold leading-none tabular-nums">{Math.max(0, dias)}</div>
            <div className="text-sm opacity-85 mt-1">{dias === 1 ? 'dia' : 'dias'} até {new Date(exame.data).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' })}</div>
          </div>
          <div className="text-sm opacity-90 space-y-1 max-w-md">
            <div>⏱ {exame.duracao}</div>
            {exame.regras.map((x, i) => <div key={i} className="[&_strong]:!text-white"><Inline text={x} /></div>)}
          </div>
        </div>
      </section>

      {/* O que sai */}
      <section className="mt-14">
        <h2 className="font-display text-[1.9rem] font-semibold tracking-tight">O que sai (e quanto vale)</h2>
        <p className="text-ink-3 text-sm mt-1">Média de cotação em 20 valores, nas três 1.as frequências de 2022/23, 2023/24 e 2024/25. Todos os tipos saíram nas três, menos demonstrações e indução, que entram este ano.</p>
        <div className="mt-6 grid md:grid-cols-2 gap-4">
          {analise.map((a, i) => (
            <div key={a.tipo} className="card p-5 sm:p-6">
              <div className="flex items-baseline justify-between gap-3">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-xs text-ink-3">{String(i + 1).padStart(2, '0')}</span>
                  <span className="font-display text-xl font-semibold">{a.tipo}</span>
                </div>
                <span className="chip bg-good/12 text-good">saiu {a.saiu}</span>
              </div>
              <div className="mt-3 flex items-center gap-3">
                <div className="flex-1 h-2.5 rounded-full bg-sunk overflow-hidden"><div className="h-full rounded-full bg-accent" style={{ width: `${(100 * a.media) / maxMedia}%` }} /></div>
                <span className="text-sm font-semibold tabular-nums w-20 text-right">~{fmt1(a.media)} val.</span>
              </div>
              <div className="mt-3 text-[15px] text-ink-2 leading-relaxed"><Inline text={a.detalhe} /></div>
              <div className="mt-3 rounded-xl bg-sunk px-3.5 py-2.5 text-[14.5px]"><span className="font-semibold text-accent">Como atacar: </span><Inline text={a.receita} /></div>
              <div className="mt-3 flex flex-wrap gap-2">
                {a.temas.map((id) => { const t = topicById(id); return t && <Link key={id} to={`/md/tema/${id}`} className="chip border border-line text-ink-2 hover:border-accent hover:text-accent">{t.short} →</Link> })}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 rounded-2xl border-2 border-dashed border-warn/50 bg-warn/5 p-4 text-[15px]">
          <b className="text-warn">Atenção:</b> {topicById('formas-normais')
            ? <>a lógica e as relações valem juntas cerca de <b>14 dos 20 valores</b>. As árvores semânticas, as formas normais e os conectivos completos não vinham nos slides da Parte I, mas saem sempre: estão explicados no tema <Link to="/md/tema/formas-normais" className="text-accent font-semibold">FNC, FND e árvores</Link>.</>
            : <>nesta frequência <b>não saem</b> as árvores semânticas, as formas normais (FNC/FND) nem os conectivos completos (nand). Tirámos essas alíneas das provas de treino. Na lógica concentra-te nas <b>regras de inferência</b> e nas <b>equivalências</b>.</>}
        </div>
      </section>

      {/* Provas */}
      <section className="mt-14">
        <h2 className="font-display text-[1.9rem] font-semibold tracking-tight">Provas para treinar</h2>
        <p className="text-ink-3 text-sm mt-1">Resolve no papel com o cronómetro, entrega, vê a resolução de cada alínea e dá-te a nota. Ou abre em modo estudo para ver tudo resolvido.</p>
        <div className="mt-6 grid sm:grid-cols-2 gap-4">
          {provas.map((p) => {
            const last = r[p.id]?.[0]
            const tot = provaTotal(p.id)
            return (
              <Link key={p.id} to={`/md/frequencia/${p.id}`} className="group card p-6 hover:border-accent hover:-translate-y-0.5 hover:shadow-lg hover:shadow-accent/5 transition flex flex-col">
                <div className="flex items-center gap-2">
                  <span className={`chip ${p.oficial ? 'bg-accent/10 text-accent' : 'bg-warn/12 text-warn'}`}>{p.oficial ? 'Prova real' : 'Simulação nova'}</span>
                  <span className="text-xs text-ink-3">{p.data} · {p.duracao}</span>
                </div>
                <div className="font-display text-2xl font-semibold mt-3 group-hover:text-accent transition">{p.titulo}</div>
                <div className="text-sm text-ink-3 mt-1">{p.questoes.length} perguntas · {p.questoes.reduce((s, q) => s + q.alineas.length, 0)} alíneas · {fmt1(tot)} valores</div>
                <div className="mt-auto pt-5 flex items-center justify-between">
                  {last ? <span className="flex items-center gap-2 text-sm"><Ring value={(100 * last.total) / 20} size={30} /> Última nota: <b>{fmt1(last.total)}</b>/20</span> : <span className="text-sm text-ink-3">Ainda não fizeste</span>}
                  <span className="text-accent text-sm font-semibold flex items-center gap-1">Abrir <IArrowR className="w-4 h-4" /></span>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Plano até à frequência */}
      <section className="mt-14 card p-6 sm:p-7">
        <h2 className="font-display text-xl font-semibold">Como usar esta zona até ao dia da frequência</h2>
        <ol className="mt-3 space-y-2 text-[15px] text-ink-2 list-decimal pl-5 marker:text-accent marker:font-semibold">
          <li>Faz primeiro a <b className="text-ink">prova de 2024/25</b> em modo estudo: é a mais parecida com a que vais ter.</li>
          <li>Faz a de <b className="text-ink">2023/24</b> com cronómetro (1h15) e dá-te nota com honestidade.</li>
          <li>Revê os temas onde perdeste mais pontos (os botões de tema em cada alínea levam-te lá).</li>
          <li>Na véspera, faz a <b className="text-ink">Simulação 2026</b> com cronómetro de 1h, como se fosse a sério.</li>
        </ol>
      </section>
    </div>
  )
}

/* ================= Página de uma prova ================= */
function AlineaView({ qn, a, mode, delivered, nota, setNota }: { qn: string; a: FreqAlinea; mode: 'estudo' | 'prova'; delivered: boolean; nota?: number; setNota: (v: number) => void }) {
  const [hint, setHint] = useState(false)
  const [steps, setSteps] = useState(0)
  const show = mode === 'estudo' || delivered
  const t = a.tema ? topicById(a.tema) : undefined
  const label = a.n ? (a.n.includes('.') ? a.n : `${qn}${a.n})`) : `${qn}.`
  const all = steps > a.resolucao.length
  return (
    <div className="print-avoid border-t border-line first:border-0 pt-5 first:pt-0">
      <div className="flex items-start gap-3">
        <span className="font-display font-semibold text-accent shrink-0 min-w-8">{label}</span>
        <div className="flex-1 min-w-0">
          <Rich text={a.enunciado} className="!text-ink" />
          {a.diagram && <Diagram d={a.diagram} />}
          <div className="no-print mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-3">
            <span className="chip bg-sunk">{fmt1(a.cot)} val.</span>
            {t && <Link to={`/md/tema/${t.id}`} className="chip border border-line hover:border-accent hover:text-accent">tema: {t.short}</Link>}
          </div>

          {show && (
            <div className="no-print mt-3">
              <div className="flex flex-wrap gap-2">
                {a.dica && <button className="btn btn-ghost !py-1.5 text-sm" onClick={() => setHint(!hint)}><IBulb className="w-4 h-4" /> {hint ? 'Esconder dica' : 'Dica'}</button>}
                {!all && <button className="btn btn-ghost !py-1.5 text-sm" onClick={() => setSteps(steps + 1)}>{steps === 0 ? 'Ver resolução' : steps < a.resolucao.length ? 'Próximo passo' : 'Ver resposta'}</button>}
                {steps > 0 && !all && <button className="text-sm text-ink-3 hover:text-accent" onClick={() => setSteps(a.resolucao.length + 1)}>Mostrar tudo</button>}
              </div>
              {hint && a.dica && <div className="rise mt-2 flex gap-2.5 rounded-xl bg-warn/10 px-3.5 py-2.5 text-[15px]"><span className="font-semibold text-warn shrink-0">Dica</span><span className="text-ink-2"><Inline text={a.dica} /></span></div>}
              {steps > 0 && (
                <ol className="mt-3 space-y-2.5">
                  {a.resolucao.slice(0, steps).map((s, i) => (
                    <li key={i} className="rise flex gap-3">
                      <span className="w-6 h-6 shrink-0 mt-0.5 rounded-full bg-accent/15 text-accent text-xs font-bold flex items-center justify-center">{i + 1}</span>
                      <Rich text={s} className="flex-1 min-w-0" />
                    </li>
                  ))}
                  {all && a.solutionDiagram && <li className="rise"><Diagram d={a.solutionDiagram} /></li>}
                  {all && a.resposta && (
                    <li className="rise rounded-xl border-2 border-good/40 bg-good/5 px-4 py-3">
                      <span className="text-xs font-semibold uppercase tracking-wider text-good">Resposta</span>
                      <Rich text={a.resposta} />
                    </li>
                  )}
                </ol>
              )}
              {mode === 'prova' && delivered && (
                <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-sunk px-3.5 py-2.5">
                  <span className="text-sm font-semibold mr-1">A tua nota nesta alínea:</span>
                  {[0, a.cot / 2, a.cot].map((v, i) => (
                    <button key={i} onClick={() => setNota(v)}
                      className={`chip !text-[13px] !py-1.5 !px-3 border transition ${nota === v ? (i === 0 ? 'border-bad bg-bad/10 text-bad' : i === 1 ? 'border-warn bg-warn/10 text-warn' : 'border-good bg-good/10 text-good') : 'border-line text-ink-2 hover:border-accent'}`}>
                      {['Errei', 'Meio certo', 'Certo'][i]} · {fmt1(v)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {mode === 'prova' && !delivered && <div className="mt-3 h-10 rounded-lg border border-dashed border-line text-xs text-ink-3 flex items-center px-3 no-print">Resolve no papel.</div>}
        </div>
      </div>
    </div>
  )
}

/** Remonta a página quando se muda de prova (para não herdar o modo/cronómetro). */
export function ProvaPage() {
  const { id = '' } = useParams()
  return <ProvaInner key={id} id={id} />
}

function ProvaInner({ id }: { id: string }) {
  const p = provaById(id)
  const r = useRes()
  const [mode, setMode] = useState<'escolher' | 'estudo' | 'prova'>('escolher')
  const [left, setLeft] = useState(0)
  const [delivered, setDelivered] = useState(false)
  const [notas, setNotas] = useState<Record<string, number>>({})
  const total = p ? provaTotal(p.id) : 0
  const mins = useMemo(() => { const m = /(\d+)h(\d*)/.exec(p?.duracao ?? ''); return m ? +m[1] * 60 + (+m[2] || 0) : 60 }, [p])
  const nAlineas = p ? p.questoes.reduce((s, q) => s + q.alineas.length, 0) : 0
  const score = Object.values(notas).reduce((a, b) => a + b, 0)
  const graded = Object.keys(notas).length

  useEffect(() => {
    if (mode !== 'prova' || delivered) return
    const t = setInterval(() => setLeft((l) => { if (l <= 1) { clearInterval(t); setDelivered(true); return 0 } return l - 1 }), 1000)
    return () => clearInterval(t)
  }, [mode, delivered])

  // guarda a nota quando todas as alíneas estão corrigidas (e atualiza-a se mudares alguma)
  const saved = useRef(false)
  useEffect(() => {
    if (p && delivered && graded === nAlineas && nAlineas > 0) { saveRes(p.id, notas, (score * 20) / total, saved.current); saved.current = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notas])

  if (!p) return <Page><p>Prova não encontrada. <Link to="/md/frequencia" className="text-accent">Voltar</Link></p></Page>
  const hist = r[p.id] ?? []

  return (
    <Page>
      <Link to="/md/frequencia" className="no-print text-sm text-ink-3 hover:text-accent">← Zona Frequência</Link>
      <div className="mt-3">
        <Eyebrow>{p.oficial ? 'Prova real' : 'Simulação nova'} · {p.data}</Eyebrow>
        <h1 className="font-display text-[2.2rem] sm:text-[2.7rem] font-semibold tracking-tight leading-tight mt-1">{p.titulo}</h1>
        <p className="text-ink-3 text-sm mt-1">Duração {p.duracao} · {fmt1(total)} valores · com formulário · sem calculadora</p>
        {p.aviso && <p className="no-print text-xs text-warn mt-1">{p.aviso}</p>}
        {p.oficial && <p className="no-print text-xs text-ink-3 mt-1">As resoluções são nossas (o professor não publicou soluções desta prova); as contas foram verificadas por computador.</p>}
      </div>

      {mode === 'escolher' && (
        <div className="no-print mt-8 grid sm:grid-cols-2 gap-4">
          <button onClick={() => { setMode('prova'); setLeft(mins * 60); setDelivered(false); setNotas({}); saved.current = false; window.scrollTo({ top: 0 }) }} className="card p-6 text-left hover:border-accent transition">
            <ITimer className="w-7 h-7 text-accent" />
            <div className="font-display text-xl font-semibold mt-3">Fazer como se fosse a sério</div>
            <p className="text-sm text-ink-2 mt-1">Cronómetro de {p.duracao}, só os enunciados. Resolves no papel, entregas e depois dás nota a cada alínea vendo a resolução.</p>
          </button>
          <button onClick={() => setMode('estudo')} className="card p-6 text-left hover:border-accent transition">
            <IBulb className="w-7 h-7 text-accent" />
            <div className="font-display text-xl font-semibold mt-3">Estudar com as resoluções</div>
            <p className="text-sm text-ink-2 mt-1">Cada alínea com dica e resolução passo a passo. Ideal para a primeira vez.</p>
          </button>
          {hist.length > 0 && (
            <div className="sm:col-span-2 card p-5">
              <div className="font-semibold mb-2">As tuas notas nesta prova</div>
              <div className="flex flex-wrap gap-2">{hist.map((h, i) => <span key={i} className="chip bg-sunk text-ink-2">{new Date(h.data).toLocaleDateString('pt-PT')} · <b className="text-ink">{fmt1(h.total)}</b>/20</span>)}</div>
            </div>
          )}
        </div>
      )}

      {mode !== 'escolher' && (
        <>
          <div className="no-print sticky top-[52px] lg:top-0 z-20 -mx-4 sm:-mx-8 mt-6 px-4 sm:px-8 py-3 bg-bg/90 backdrop-blur border-b border-line flex flex-wrap items-center gap-3">
            {mode === 'prova' && !delivered && <span className={`font-mono text-lg font-semibold tabular-nums ${left < 300 ? 'text-bad' : ''}`}>⏱ {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>}
            {mode === 'prova' && delivered && <span className="text-sm"><b className="text-lg">{fmt1((score * 20) / total)}</b> / 20 valores · {graded}/{nAlineas} alíneas corrigidas</span>}
            {mode === 'estudo' && <span className="text-sm text-ink-3">Modo estudo: abre a resolução de cada alínea.</span>}
            <div className="ml-auto flex gap-2">
              <button onClick={() => window.print()} className="btn btn-ghost !py-2 text-sm"><IPrint className="w-4 h-4" /> Imprimir</button>
              {mode === 'prova' && !delivered && <button className="btn btn-primary !py-2" onClick={() => { if (confirm('Entregar a prova? Depois vês as resoluções e dás nota a cada alínea.')) { setDelivered(true); window.scrollTo({ top: 0 }) } }}>Entregar</button>}
              {(mode === 'estudo' || delivered) && <button className="btn btn-ghost !py-2 text-sm" onClick={() => setMode('escolher')}>Sair</button>}
            </div>
          </div>

          {mode === 'prova' && delivered && graded === nAlineas && (
            <div className="rise card p-6 mt-6 flex items-center gap-5">
              <Ring value={(100 * score) / total} size={84} stroke={8} label={fmt1((score * 20) / total)} />
              <div>
                <div className="font-display text-2xl font-semibold">{(score * 20) / total >= 9.5 ? 'Passavas!' : 'Ainda não chega, mas estás a treinar no sítio certo.'}</div>
                <p className="text-sm text-ink-2 mt-1">Nota guardada. Revê as alíneas marcadas "Errei" através do botão do tema.</p>
              </div>
            </div>
          )}

          <div className="mt-6 space-y-5">
            {p.questoes.map((q) => (
              <section key={q.n} className="card p-5 sm:p-7 print-avoid">
                <div className="flex items-baseline gap-3 mb-3">
                  <span className="font-display text-2xl font-semibold">{q.n}.</span>
                  <span className="text-xs text-ink-3">{fmt1(q.alineas.reduce((s, a) => s + a.cot, 0))} valores</span>
                </div>
                {q.contexto && <Rich text={q.contexto} className="!text-ink mb-4" />}
                {q.diagram && <Diagram d={q.diagram} />}
                <div className="space-y-5">
                  {q.alineas.map((a) => (
                    <AlineaView key={key(q.n, a.n)} qn={q.n} a={a} mode={mode as 'estudo' | 'prova'} delivered={delivered}
                      nota={notas[key(q.n, a.n)]} setNota={(v) => setNotas((x) => ({ ...x, [key(q.n, a.n)]: v }))} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </Page>
  )
}

export type { Prova }
