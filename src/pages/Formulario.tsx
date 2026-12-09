import { Link } from 'react-router-dom'
import { formulario } from '../lib/content'
import { Inline, M } from '../components/Rich'
import { IPrint } from '../components/Icons'
import { Eyebrow } from '../components/Ui'

export default function Formulario() {
  return (
    <div className="print-page mx-auto max-w-6xl px-4 sm:px-8 pt-6 sm:pt-12 pb-24">
      <div className="print-head flex flex-wrap items-end gap-4">
        <div className="flex-1">
          <Eyebrow>Formulário</Eyebrow>
          <h1 className="font-display text-[2.2rem] sm:text-[2.8rem] font-semibold tracking-tight leading-tight mt-1">Formulário de Análise Matemática</h1>
          <p className="print-hide text-ink-3 mt-1">No teste dão-te o formulário de derivadas e trigonometria. As secções marcadas com ★ <b>não</b> vêm no formulário oficial: tens de as saber de cor.</p>
        </div>
        <button onClick={() => window.print()} className="no-print btn btn-ghost"><IPrint className="w-4 h-4" /> Imprimir / PDF</button>
      </div>
      <div className="print-cols mt-8 columns-1 md:columns-2 gap-5">
        {formulario.map((s) => (
          <section key={s.title} className="print-card card p-5 sm:p-6 mb-5 break-inside-avoid">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-[1.25rem] font-semibold text-accent"><Inline text={s.title} /></h2>
              {s.topic && <Link to={`/am/tema/${s.topic}`} className="no-print text-xs text-ink-3 hover:text-accent">ver tema →</Link>}
            </div>
            <div className="mt-3">
              {s.items.map((it, i) => (
                <div key={i} className="print-item py-2 border-t border-dashed border-line first:border-0 first:pt-0">
                  {it.label && <div className="print-label text-[11.5px] uppercase tracking-wider text-ink-3 mb-0.5"><Inline text={it.label} /></div>}
                  <div className="overflow-x-auto"><M>{it.tex}</M></div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
