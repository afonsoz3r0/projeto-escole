import { Link } from 'react-router-dom'
import { IArrowR, IBook } from '../components/Icons'

// Álgebra Linear e Geometria Analítica: ainda sem conteúdo. Mostra o que vai ter (índice da sebenta).
const CAPITULOS = [
  { n: 1, t: 'Sistemas de equações lineares. Matrizes', s: 'Método de Gauss e Gauss-Jordan, discussão de sistemas, operações com matrizes, inversa' },
  { n: 2, t: 'Determinantes e suas aplicações', s: 'Cálculo de determinantes, inversa pela adjunta, regra de Cramer, teorema de Rouché' },
  { n: 3, t: 'Espaços e subespaços vetoriais', s: 'Combinação linear, dependência linear, geradores, base e dimensão' },
  { n: 4, t: 'Aplicações lineares', s: 'Núcleo, imagem, matriz de uma aplicação linear' },
  { n: 5, t: 'Geometria analítica', s: 'Retas e planos, produto interno, vetorial e misto, distâncias e ângulos' },
]

export default function Alga() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-8 pt-6 sm:pt-12 pb-24">
      <section className="rise relative overflow-hidden rounded-[2rem] p-7 sm:p-10 text-white" style={{ background: 'radial-gradient(130% 120% at 0% 0%, #4ea3ff 0%, #1f5fbf 55%, #0d2a5c 100%)' }}>
        <div className="absolute right-6 top-2 text-[7rem] leading-none opacity-15 select-none font-display" aria-hidden>⊞</div>
        <div className="text-[12px] font-semibold uppercase tracking-[0.16em] opacity-80">Em preparação</div>
        <h1 className="font-display text-[2.1rem] sm:text-[2.8rem] leading-[1.04] font-semibold tracking-tight mt-2">Álgebra Linear e<br />Geometria Analítica</h1>
        <p className="mt-3 max-w-xl text-[15.5px] opacity-90">Esta disciplina ainda não tem temas no site. Vai ter o mesmo formato das outras: teoria simples, exemplos resolvidos passo a passo, exercícios com dicas e o progresso guardado na tua conta.</p>
      </section>

      <h2 className="font-display text-2xl font-semibold mt-10 mb-4">O que vai ter</h2>
      <div className="space-y-3">
        {CAPITULOS.map((c) => (
          <div key={c.n} className="card p-4 sm:p-5 flex gap-4 items-start">
            <span className="w-9 h-9 shrink-0 rounded-xl bg-accent/12 text-accent font-display font-semibold flex items-center justify-center">{c.n}</span>
            <div>
              <div className="font-semibold">{c.t}</div>
              <div className="text-ink-3 text-[14.5px] mt-0.5">{c.s}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 card p-5 flex flex-wrap items-center gap-3">
        <IBook className="w-5 h-5 text-accent" />
        <span className="text-ink-2">Enquanto isso, continua com as outras disciplinas.</span>
        <div className="ml-auto flex gap-2">
          <Link to="/am" className="btn btn-ghost text-sm">Análise Matemática <IArrowR className="w-4 h-4" /></Link>
          <Link to="/md" className="btn btn-ghost text-sm">Matemática Discreta <IArrowR className="w-4 h-4" /></Link>
        </div>
      </div>
    </div>
  )
}
