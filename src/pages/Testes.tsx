import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { daysUntil, fmt1, provaById, provas, provaTotal, topicById } from '../lib/content'
import { dataPT, saveAttempt, useAccount } from '../lib/account'
import type { ProvaAlinea } from '../lib/types'
import { Diagram } from '../components/Diagram'
import { Inline, Rich } from '../components/Rich'
import { IArrowR, IBulb, IPrint, ITimer } from '../components/Icons'
import { Eyebrow, Page, Ring } from '../components/Ui'

const key = (q: string, a: string) => `${q}${a ? '.' + a : ''}`
const minutesOf = (d: string) => { const m = /(\d+)h(\d*)/.exec(d); return m ? +m[1] * 60 + (+m[2] || 0) : (/(\d+)\s*min/.exec(d) ? +/(\d+)\s*min/.exec(d)![1] : 60) }

/* ================= Lista de testes ================= */
export default function Testes() {
  const { attempts } = useAccount()
  const { teste } = provas
  const dias = daysUntil(teste.data)
  const sims = provas.provas.filter((p) => p.tipo === 'simulacao')
  const antigas = provas.provas.filter((p) => p.tipo === 'antiga')
  const best = (id: string) => Math.max(...attempts.filter((a) => a.provaId === id).map((a) => a.nota), -1)
  const Card = ({ id }: { id: string }) => {
    const p = provaById(id)!
    const n = attempts.filter((a) => a.provaId === id).length, b = best(id)
    return (
      <Link to={`/am/testes/${id}`} className="card p-5 sm:p-6 hover:border-accent transition flex flex-col">
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <div className="text-xs text-ink-3">{p.origem ?? p.data}</div>
            <div className="font-display text-xl font-semibold mt-1 leading-tight">{p.titulo}</div>
          </div>
          {b >= 0 && <Ring value={(100 * b) / 20} size={46} label={fmt1(b)} />}
        </div>
        <div className="mt-3 text-sm text-ink-2">{p.questoes.length} perguntas · {p.duracao} · {fmt1(provaTotal(id))} valores</div>
        <div className="mt-auto pt-4 flex items-center justify-between text-sm">
          <span className="text-ink-3">{n ? `Feito ${n}× · melhor ${fmt1(b)}/20` : 'Ainda não fizeste'}</span>
          <span className="text-accent font-semibold flex items-center gap-1">Abrir <IArrowR className="w-4 h-4" /></span>
        </div>
      </Link>
    )
  }
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 pt-6 sm:pt-12 pb-24">
      <section className="rise relative overflow-hidden rounded-[2rem] p-7 sm:p-10 text-white" style={{ background: 'radial-gradient(120% 120% at 0% 0%, #12a08c 0%, #0b5e54 50%, #062f2a 100%)' }}>
        <svg className="absolute -right-10 -bottom-10 w-96 h-64 opacity-25" viewBox="0 0 300 200" aria-hidden><path d="M0 170 C 60 170, 90 30, 160 30 S 250 120, 300 70" fill="none" stroke="white" strokeWidth="4" /></svg>
        <div className="text-[12px] font-semibold uppercase tracking-[0.16em] opacity-80">Testes e simulações</div>
        <h1 className="font-display text-[2.3rem] sm:text-[3.1rem] leading-[1.02] font-semibold tracking-tight mt-3 max-w-3xl">{teste.titulo}</h1>
        <div className="mt-6 flex flex-wrap items-end gap-8">
          <div>
            {Number.isFinite(dias) ? (<>
              <div className="font-display text-6xl font-semibold leading-none tabular-nums">{Math.max(0, dias)}</div>
              <div className="text-sm opacity-85 mt-1">{dias === 1 ? 'dia' : 'dias'} até {new Date(teste.data).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' })}</div>
            </>) : <div className="font-display text-2xl font-semibold">Data a confirmar</div>}
          </div>
          <div className="text-sm opacity-90 space-y-1 max-w-lg">
            <div>⏱ {teste.duracao} · <Inline text={teste.materia} /></div>
            {teste.regras.map((x, i) => <div key={i} className="[&_strong]:!text-white"><Inline text={x} /></div>)}
          </div>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-display text-[1.9rem] font-semibold tracking-tight">Simulações do Teste A</h2>
        <p className="text-ink-3 text-sm mt-1">Testes novos, só com a matéria deste ano (capítulos 1 e 5). Faz uma com cronómetro como se fosse a sério.</p>
        <div className="mt-5 grid md:grid-cols-2 gap-4">{sims.map((p) => <Card key={p.id} id={p.id} />)}</div>
      </section>

      <section className="mt-12">
        <h2 className="font-display text-[1.9rem] font-semibold tracking-tight">Perguntas de testes antigos (2025/26)</h2>
        <p className="text-ink-3 text-sm mt-1">Só as perguntas dos capítulos 1 e 5. As resoluções são nossas e as contas foram verificadas por computador.</p>
        <div className="mt-5 grid md:grid-cols-2 gap-4">{antigas.map((p) => <Card key={p.id} id={p.id} />)}</div>
      </section>

      <section className="mt-12 card p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold">Como tirar o máximo dos testes</h2>
        <ol className="mt-4 space-y-2.5 text-[15.5px] text-ink-2 list-decimal pl-5">
          <li>Primeiro, faz um teste em <b className="text-ink">modo estudo</b> para veres o tipo de perguntas.</li>
          <li>Depois faz uma <b className="text-ink">simulação com cronómetro</b>, no papel, sem ver nada além do formulário.</li>
          <li>No fim, dá nota a cada alínea olhando para a resolução. A nota fica guardada na tua conta.</li>
          <li>Volta aos temas das alíneas onde erraste (há um botão em cada uma) e repete a simulação daqui a 2 dias.</li>
        </ol>
      </section>
    </div>
  )
}

/* ================= Página de um teste ================= */
function AlineaView({ qn, a, mode, delivered, nota, setNota }: { qn: string; a: ProvaAlinea; mode: 'estudo' | 'prova'; delivered: boolean; nota?: number; setNota: (v: number) => void }) {
  const [hint, setHint] = useState(false)
  const [steps, setSteps] = useState(0)
  const show = mode === 'estudo' || delivered
  const t = a.tema ? topicById(a.tema) : undefined
  const label = a.n ? `${qn}${a.n})` : `${qn}.`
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
            {t && <Link to={`/am/tema/${t.id}`} className="chip border border-line hover:border-accent hover:text-accent">tema: {t.short}</Link>}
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

export function ProvaPage() {
  const { id = '' } = useParams()
  return <ProvaInner key={id} id={id} />
}

function ProvaInner({ id }: { id: string }) {
  const p = provaById(id)
  const { attempts } = useAccount()
  const [mode, setMode] = useState<'escolher' | 'estudo' | 'prova'>('escolher')
  const [left, setLeft] = useState(0)
  const [delivered, setDelivered] = useState(false)
  const [notas, setNotas] = useState<Record<string, number>>({})
  const [saveErr, setSaveErr] = useState('')
  const started = useRef(0), usedS = useRef(0), savedId = useRef<number | undefined>(undefined)
  const total = p ? provaTotal(p.id) : 0
  const mins = useMemo(() => minutesOf(p?.duracao ?? ''), [p])
  const nAlineas = p ? p.questoes.reduce((s, q) => s + q.alineas.length, 0) : 0
  const score = Object.values(notas).reduce((a, b) => a + b, 0)
  const graded = Object.keys(notas).length
  const nota20 = total ? (score * 20) / total : 0

  useEffect(() => {
    if (mode !== 'prova' || delivered) return
    const t = setInterval(() => setLeft((l) => { if (l <= 1) { clearInterval(t); deliver(); return 0 } return l - 1 }), 1000)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, delivered])

  function deliver() { usedS.current = Math.round((Date.now() - started.current) / 1000); setDelivered(true); window.scrollTo({ top: 0 }) }

  // guarda a nota na conta quando todas as alíneas estão corrigidas (e atualiza-a se mudares alguma)
  useEffect(() => {
    if (!p || !delivered || graded !== nAlineas || !nAlineas) return
    saveAttempt(p.id, Math.round(nota20 * 100) / 100, notas, usedS.current, savedId.current)
      .then((i) => { savedId.current = i; setSaveErr('') })
      .catch((e) => setSaveErr((e as Error).message))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notas])

  if (!p) return <Page><p>Teste não encontrado. <Link to="/am/testes" className="text-accent">Voltar</Link></p></Page>
  const hist = attempts.filter((a) => a.provaId === p.id)

  return (
    <Page>
      <Link to="/am/testes" className="no-print text-sm text-ink-3 hover:text-accent">← Testes e simulações</Link>
      <div className="mt-3">
        <Eyebrow>{p.tipo === 'simulacao' ? 'Simulação nova' : 'Teste antigo'} · {p.origem ?? p.data}</Eyebrow>
        <h1 className="font-display text-[2.2rem] sm:text-[2.7rem] font-semibold tracking-tight leading-tight mt-1">{p.titulo}</h1>
        <p className="text-ink-3 text-sm mt-1">Duração {p.duracao} · {fmt1(total)} valores · com formulário · sem calculadora</p>
        {p.aviso && <p className="no-print text-sm text-warn mt-2"><Inline text={p.aviso} /></p>}
      </div>

      {mode === 'escolher' && (
        <div className="no-print mt-8 grid sm:grid-cols-2 gap-4">
          <button onClick={() => { setMode('prova'); setLeft(mins * 60); setDelivered(false); setNotas({}); savedId.current = undefined; started.current = Date.now(); window.scrollTo({ top: 0 }) }} className="card p-6 text-left hover:border-accent transition">
            <ITimer className="w-7 h-7 text-accent" />
            <div className="font-display text-xl font-semibold mt-3">Fazer como se fosse a sério</div>
            <p className="text-sm text-ink-2 mt-1">Cronómetro de {p.duracao}, só os enunciados. Resolves no papel, entregas e depois dás nota a cada alínea vendo a resolução. A nota fica na tua conta.</p>
          </button>
          <button onClick={() => setMode('estudo')} className="card p-6 text-left hover:border-accent transition">
            <IBulb className="w-7 h-7 text-accent" />
            <div className="font-display text-xl font-semibold mt-3">Estudar com as resoluções</div>
            <p className="text-sm text-ink-2 mt-1">Cada alínea com dica e resolução passo a passo. Ideal para a primeira vez.</p>
          </button>
          {hist.length > 0 && (
            <div className="sm:col-span-2 card p-5">
              <div className="font-semibold mb-2">As tuas notas neste teste</div>
              <div className="flex flex-wrap gap-2">{hist.map((h) => <span key={h.id} className="chip bg-sunk text-ink-2">{dataPT(h.data)} · <b className="text-ink">{fmt1(h.nota)}</b>/20{h.duracao ? ` · ${Math.round(h.duracao / 60)} min` : ''}</span>)}</div>
            </div>
          )}
        </div>
      )}

      {mode !== 'escolher' && (
        <>
          <div className="no-print sticky top-[52px] lg:top-0 z-20 -mx-4 sm:-mx-8 mt-6 px-4 sm:px-8 py-3 bg-bg/90 backdrop-blur border-b border-line flex flex-wrap items-center gap-3">
            {mode === 'prova' && !delivered && <span className={`font-mono text-lg font-semibold tabular-nums ${left < 300 ? 'text-bad' : ''}`}>⏱ {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>}
            {mode === 'prova' && delivered && <span className="text-sm"><b className="text-lg">{fmt1(nota20)}</b> / 20 valores · {graded}/{nAlineas} alíneas corrigidas</span>}
            {mode === 'estudo' && <span className="text-sm text-ink-3">Modo estudo: abre a resolução de cada alínea.</span>}
            <div className="ml-auto flex gap-2">
              <button onClick={() => window.print()} className="btn btn-ghost !py-2 text-sm"><IPrint className="w-4 h-4" /> Imprimir</button>
              {mode === 'prova' && !delivered && <button className="btn btn-primary !py-2" onClick={() => { if (confirm('Entregar o teste? Depois vês as resoluções e dás nota a cada alínea.')) deliver() }}>Entregar</button>}
              {(mode === 'estudo' || delivered) && <button className="btn btn-ghost !py-2 text-sm" onClick={() => setMode('escolher')}>Sair</button>}
            </div>
          </div>

          {mode === 'prova' && delivered && graded < nAlineas && (
            <div className="rise mt-6 rounded-2xl border border-accent/30 bg-accent/5 p-4 text-[15px]">Entregaste! Agora abre a resolução de cada alínea e carrega em <b>Errei</b>, <b>Meio certo</b> ou <b>Certo</b>. Quando corrigires todas, a nota fica guardada.</div>
          )}
          {mode === 'prova' && delivered && graded === nAlineas && (
            <div className="rise card p-6 mt-6 flex items-center gap-5">
              <Ring value={5 * nota20} size={84} stroke={8} label={fmt1(nota20)} />
              <div>
                <div className="font-display text-2xl font-semibold">{nota20 >= 9.5 ? 'Passavas!' : 'Ainda não chega, mas estás a treinar no sítio certo.'}</div>
                <p className="text-sm text-ink-2 mt-1">{saveErr ? <span className="text-bad">Não foi possível guardar: {saveErr}</span> : 'Nota guardada na tua conta. Revê as alíneas marcadas "Errei" através do botão do tema.'}</p>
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
