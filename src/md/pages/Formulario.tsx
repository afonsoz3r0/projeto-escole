import { Link } from 'react-router-dom'
import { formulario, topicById } from '../lib/content'
import { Inline, M } from '../components/Rich'
import { IPrint } from '../components/Icons'
import { Eyebrow } from '../components/Ui'

/** Secções que não saem na 1.ª frequência: não vão para a versão impressa. */
const PRINT_SKIP: string[] = []

/** Texto com ★ (marca do formulário oficial): a estrela aparece no ecrã mas não na impressão. */
function Star({ text }: { text: string }) {
  const star = text.includes('★')
  return <><Inline text={text.replace(/\s*★\s*/g, ' ').trim()} />{star && <span className="print-hide"> ★</span>}</>
}

export default function Formulario() {
  return (
    <div className="print-page mx-auto max-w-6xl px-4 sm:px-8 pt-6 sm:pt-12 pb-24">
      <div className="print-head flex flex-wrap items-end gap-4 justify-between">
        <div>
          <div className="no-print"><Eyebrow>Cheat sheet</Eyebrow></div>
          <h1 className="font-display text-[2.4rem] sm:text-[2.9rem] font-semibold tracking-tight leading-tight mt-1 print:text-2xl">Formulário de Matemática Discreta</h1>
          <p className="print-hide text-ink-3 mt-2 text-sm">Tudo o que está no formulário oficial (marcado ★) + as regras dos slides que precisas de saber de cor.</p>
        </div>
        <button onClick={() => window.print()} className="no-print btn btn-primary"><IPrint className="w-4 h-4" /> Imprimir / PDF</button>
      </div>

      <div className="mt-8 columns-1 md:columns-2 2xl:columns-3 gap-5 print-cols">
        {formulario.map((s, i) => {
          const t = s.topic ? topicById(s.topic) : undefined
          return (
            <section key={i} className={`print-avoid print-card break-inside-avoid mb-5 card p-5 ${PRINT_SKIP.includes(s.topic ?? '') ? 'print-hide' : ''}`}>
              <div className="flex items-baseline justify-between gap-2 mb-3">
                <h2 className="font-display text-[1.15rem] font-semibold"><Star text={s.title} /></h2>
                {t && <Link to={`/md/tema/${t.id}`} className="no-print text-xs text-accent shrink-0">tema {t.order} →</Link>}
              </div>
              <div className="space-y-2.5">
                {s.items.map((it, j) => (
                  <div key={j} className="print-item text-[14.5px]">
                    {it.label && <div className="print-label text-xs text-ink-3 mb-0.5"><Star text={it.label} /></div>}
                    <div className="overflow-x-auto"><M>{it.tex}</M></div>
                  </div>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
