import { Link } from 'react-router-dom'
import { topics } from '../lib/content'
import { mastery, resetProgress, useProgress } from '../lib/progress'
import { Inline } from '../components/Rich'
import { IBook, IBulb, IArrowR, ICalc, ISheet, IStar, ITarget, ITimer } from '../components/Icons'
import { Bar, Ring } from '../components/Ui'

const GROUPS: { name: string; desc: string; ids: (t: { order: number }) => boolean }[] = [
  { name: 'Conjuntos', desc: 'A linguagem base de tudo o resto.', ids: (t) => t.order <= 2 },
  { name: 'Relações binárias', desc: 'Ligar elementos: propriedades, fechos, equivalências e ordens.', ids: (t) => t.order >= 3 && t.order <= 6 },
  { name: 'Lógica', desc: 'Proposições, equivalências, semântica e inferência.', ids: (t) => t.order >= 7 && t.order <= 10 },
  { name: 'Demonstrações', desc: 'Provar coisas: directa, contraposição, absurdo e indução.', ids: (t) => t.order >= 11 && t.order <= 13 },
  { name: 'Lógica de predicados', desc: 'Parte II · quantificadores, variáveis livres e interpretações.', ids: (t) => t.order >= 14 && t.order <= 15 },
  { name: 'Algoritmos e complexidade', desc: 'Parte II · greedy, notação Big-O e classes de complexidade.', ids: (t) => t.order === 16 },
  { name: 'Grafos', desc: 'Parte II · graus, representações, isomorfismo, Euler, Hamilton, planaridade, cores e Dijkstra.', ids: (t) => t.order >= 17 && t.order <= 21 },
  { name: 'Árvores', desc: 'Parte II · travessias, Huffman, árvores geradoras (DFS, BFS, Prim, Kruskal).', ids: (t) => t.order >= 22 },
]

export default function Home() {
  const prog = useProgress()
  const all = topics.map((t) => mastery(t, prog.topics[t.id]))
  const avg = Math.round(all.reduce((a, b) => a + b, 0) / Math.max(1, all.length))
  const nextT = topics.find((t) => mastery(t, prog.topics[t.id]) < 60) ?? topics[0]
  const totalEx = topics.reduce((s, t) => s + t.exercises.length, 0)
  const doneEx = topics.reduce((s, t) => s + Object.values(prog.topics[t.id]?.exercises ?? {}).filter(Boolean).length, 0)
  const lastExam = prog.exams[0]

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 pt-6 sm:pt-12 pb-24">
      {/* Hero */}
      <section className="rise grid lg:grid-cols-[1.4fr_1fr] gap-5">
        <div className="card p-6 sm:p-9 relative overflow-hidden">
          <svg className="absolute -right-10 -top-10 w-64 h-64 opacity-[0.08] text-accent" viewBox="0 0 200 200" aria-hidden><circle cx="80" cy="100" r="70" fill="none" stroke="currentColor" strokeWidth="6" /><circle cx="120" cy="100" r="70" fill="none" stroke="currentColor" strokeWidth="6" /></svg>
          <div className="text-[12px] font-semibold uppercase tracking-[0.14em] text-accent">Matemática Discreta · Eng.ª Informática · ESTG-IPVC</div>
          <h1 className="font-display text-[2.3rem] sm:text-[3.2rem] leading-[1.02] font-semibold tracking-tight mt-3">Passar a Discreta,<br /><span className="text-accent">um passo de cada vez.</span></h1>
          <p className="mt-4 text-ink-2 text-[1.05rem] max-w-xl leading-relaxed">Toda a matéria dos slides do professor, explicada do zero: intuição, regra, exemplo passo a passo e muitos exercícios com dicas.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to={`/md/tema/${nextT.id}`} className="btn btn-primary">Continuar: {nextT.short} <IArrowR className="w-4 h-4" /></Link>
            <Link to="/md/foco" className="btn btn-ghost"><ITarget className="w-4 h-4" /> Onde focar</Link>
          </div>
        </div>
        <div className="card p-6 sm:p-7 flex flex-col">
          <div className="flex items-center gap-5">
            <Ring value={avg} size={92} stroke={8} label={`${avg}%`} />
            <div>
              <div className="font-display text-xl font-semibold">O teu progresso</div>
              <div className="text-sm text-ink-3 mt-1">{doneEx} de {totalEx} exercícios feitos</div>
              {lastExam && <div className="text-sm text-ink-3">Último exame: <b className="text-ink">{Math.round((100 * lastExam.score) / lastExam.total)}%</b></div>}
            </div>
          </div>
          <div className="mt-auto pt-6 grid grid-cols-3 gap-2">
            {[{ to: '/md/exame', l: 'Modo exame', i: ITimer }, { to: '/md/top10', l: 'Top 10', i: IStar }, { to: '/md/formulario', l: 'Formulário', i: ISheet }, { to: '/md/simbolos', l: 'Símbolos', i: IBook }, { to: '/md/decorar', l: 'Decorar', i: IBulb }, { to: '/md/receitas', l: 'Receitas', i: ICalc }].map((x) => (
              <Link key={x.to} to={x.to} className="rounded-2xl border border-line p-3 hover:border-accent hover:text-accent transition text-center">
                <x.i className="w-5 h-5 mx-auto" /><div className="text-[12.5px] font-semibold mt-1.5">{x.l}</div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Mapa da matéria */}
      <section className="mt-14">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-[1.9rem] font-semibold tracking-tight">Mapa da matéria</h2>
            <p className="text-ink-3 text-sm mt-1">{topics.length} temas · Partes I e II dos apontamentos (T. A. Mesquita) + formulário oficial.</p>
          </div>
          <button onClick={() => { if (confirm('Apagar o teu progresso de Matemática Discreta? (Fica apagado na tua conta.)')) resetProgress() }} className="text-xs text-ink-3 hover:text-bad shrink-0">Repor progresso</button>
        </div>
        <div className="space-y-10">
          {GROUPS.map((g) => (
            <div key={g.name}>
              <div className="flex items-baseline gap-3 mb-3">
                <h3 className="font-display text-lg font-semibold">{g.name}</h3>
                <span className="text-sm text-ink-3">{g.desc}</span>
              </div>
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {topics.filter(g.ids).map((t) => {
                  const m = mastery(t, prog.topics[t.id])
                  return (
                    <Link key={t.id} to={`/md/tema/${t.id}`} className="group card p-5 hover:border-accent hover:-translate-y-0.5 hover:shadow-lg hover:shadow-accent/5 transition">
                      <div className="flex items-start gap-3">
                        <span className="font-mono text-xs text-ink-3 pt-1">{String(t.order).padStart(2, '0')}</span>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-[1.02rem] group-hover:text-accent transition">{t.title}</div>
                          <div className="text-[13.5px] text-ink-3 mt-1 line-clamp-2"><Inline text={t.oneLiner} /></div>
                        </div>
                      </div>
                      <div className="mt-4 flex items-center gap-3">
                        <div className="flex-1"><Bar value={m} /></div>
                        <span className="text-xs tabular-nums text-ink-3 w-9 text-right">{m}%</span>
                      </div>
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
