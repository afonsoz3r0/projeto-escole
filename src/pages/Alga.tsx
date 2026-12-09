import { Link } from 'react-router-dom'
import { chapters, topics } from '../alga/content'
import { mastery, useAccount } from '../lib/account'
import { Inline } from '../components/Rich'
import { IArrowR, ITimer } from '../components/Icons'
import { Bar, Ring } from '../components/Ui'

// Página inicial de Álgebra Linear e Geometria Analítica.
const RESUMO: Record<number, string> = {
  1: 'Método de Gauss e Gauss-Jordan, discussão de sistemas, operações com matrizes, inversa',
  2: 'Cálculo de determinantes, inversa pela adjunta, regra de Cramer, teorema de Rouché',
  3: 'Combinação linear, dependência linear, geradores, base e dimensão',
  4: 'Núcleo, imagem, matriz de uma aplicação linear, valores e vetores próprios',
  5: 'Retas e planos, produto interno, vetorial e misto, distâncias e ângulos',
}

export default function Alga() {
  const { progress } = useAccount()
  const pct = topics.map((t) => mastery(t, progress.topics[t.id]))
  const media = Math.round(pct.reduce((s, x) => s + x, 0) / Math.max(1, pct.length))
  const feitos = topics.reduce((s, t) => s + Object.values(progress.topics[t.id]?.exercises ?? {}).filter(Boolean).length, 0)
  const total = topics.reduce((s, t) => s + t.exercises.length, 0)
  const proximo = topics.find((t) => mastery(t, progress.topics[t.id]) < 60) ?? topics[0]

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-8 pt-6 sm:pt-12 pb-24">
      <section className="rise grid lg:grid-cols-[1.6fr_1fr] gap-5">
        <div className="relative overflow-hidden rounded-[2rem] p-7 sm:p-10 text-white" style={{ background: 'radial-gradient(130% 120% at 0% 0%, #4ea3ff 0%, #1f5fbf 55%, #0d2a5c 100%)' }}>
          <div className="absolute right-6 top-2 text-[7rem] leading-none opacity-15 select-none font-display" aria-hidden>⊞</div>
          <div className="relative">
            <div className="text-[12px] font-semibold uppercase tracking-[0.16em] opacity-80">ALGA · Eng.ª Informática · ESTG-IPVC</div>
            <h1 className="font-display text-[2.1rem] sm:text-[2.8rem] leading-[1.04] font-semibold tracking-tight mt-2">Álgebra Linear e<br />Geometria Analítica</h1>
            <p className="mt-3 max-w-xl text-[15.5px] opacity-90">Toda a matéria dos slides da professora explicada do zero, com exemplos passo a passo e os exercícios das fichas resolvidos.</p>
            {proximo && (
              <Link to={`/alga/tema/${proximo.id}`} className="mt-6 btn bg-white text-[#1f5fbf] hover:bg-white/90">
                {media > 0 ? 'Continuar' : 'Começar'}: {proximo.short} <IArrowR className="w-4 h-4" />
              </Link>
            )}
          </div>
        </div>
        <div className="card p-6 flex flex-col justify-center gap-4">
          <div className="flex items-center gap-4">
            <Ring value={media} size={64} stroke={6} label={`${media}%`} />
            <div>
              <div className="font-display text-xl font-semibold">O teu progresso</div>
              <div className="text-ink-3 text-sm">{total ? `${feitos} de ${total} exercícios feitos` : 'A matéria está a caminho'}</div>
            </div>
          </div>
          <Bar value={media} />
        </div>
      </section>

      <div className="mt-10 space-y-8">
        {chapters.map((c) => (
          <section key={c.n}>
            <div className="flex items-baseline gap-3 mb-3">
              <h2 className="font-display text-2xl font-semibold">{c.n}. {c.title}</h2>
              {!c.pronto && <span className="chip bg-sunk text-ink-3">em breve</span>}
            </div>
            {c.pronto ? (
              <div className="grid sm:grid-cols-2 gap-3">
                {topics.filter((t) => t.chapter === c.n).map((t) => {
                  const m = mastery(t, progress.topics[t.id])
                  return (
                    <Link key={t.id} to={`/alga/tema/${t.id}`} className="card p-5 hover:border-accent transition flex gap-4 items-start">
                      <Ring value={m} size={44} label={t.section} />
                      <div className="min-w-0">
                        <div className="font-semibold">{t.title}</div>
                        <div className="text-ink-3 text-[14px] mt-1 line-clamp-2"><Inline text={t.oneLiner.split('. ')[0]} /></div>
                        <div className="mt-2 flex gap-2 text-xs text-ink-3">
                          <span className="inline-flex items-center gap-1"><ITimer className="w-3.5 h-3.5" /> ~{t.minutes} min</span>
                          <span>· {t.exercises.length} exercícios</span>
                        </div>
                      </div>
                    </Link>
                  )
                })}
              </div>
            ) : <p className="text-ink-3 text-[15px]">{RESUMO[c.n]}</p>}
          </section>
        ))}
      </div>
    </div>
  )
}
