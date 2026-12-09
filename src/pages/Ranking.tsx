import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fmt1, topics } from '../lib/content'
import { flush, req } from '../lib/account'

interface Linha { pos: number; eu: boolean; nome: string; pontos: number; exercicios: number; blocos: number; testes: number; melhor: number | null; media: number | null }
interface Regras { exercicio: number; exemplo: number; quiz: number; bloco: number; teste: number }

const MEDALHA = ['🥇', '🥈', '🥉']
const COR = ['#e5b53a', '#a9b4bf', '#c98a55']
const ord = (n: number) => `${n}.º`

function Avatar({ nome, size = 36, cor }: { nome: string; size?: number; cor?: string }) {
  return (
    <span className="rounded-full flex items-center justify-center font-semibold shrink-0 text-white"
      style={{ width: size, height: size, fontSize: size * 0.42, background: cor ?? 'var(--accent)' }}>
      {nome.trim().slice(0, 1).toUpperCase()}
    </span>
  )
}

export default function Ranking() {
  const [linhas, setLinhas] = useState<Linha[] | null>(null)
  const [regras, setRegras] = useState<Regras | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    // grava primeiro o progresso que ainda não foi enviado, para a tua pontuação estar certa
    flush().finally(() => req<{ ranking: Linha[]; regras: Regras }>('ranking')
      .then((r) => { setLinhas(r.ranking); setRegras(r.regras) })
      .catch((e) => setErro((e as Error).message)))
  }, [])

  const eu = linhas?.find((l) => l.eu)
  const acima = eu ? linhas!.filter((l) => l.pontos > eu.pontos).at(-1) : undefined
  const maxP = Math.max(1, ...(linhas ?? []).map((l) => l.pontos))
  const exTotal = topics.reduce((s, t) => s + t.exercises.length, 0)
  const podio = (linhas ?? []).slice(0, 3)

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-8 pt-6 sm:pt-12 pb-24">
      <section className="rise relative overflow-hidden rounded-[2rem] p-7 sm:p-10 text-white" style={{ background: 'radial-gradient(120% 120% at 0% 0%, #12a08c 0%, #0b5e54 50%, #062f2a 100%)' }}>
        <div className="absolute right-6 top-4 text-[7rem] leading-none opacity-15 select-none" aria-hidden>🏆</div>
        <div className="text-[12px] font-semibold uppercase tracking-[0.16em] opacity-80">Competição</div>
        <h1 className="font-display text-[2.3rem] sm:text-[3rem] leading-[1.02] font-semibold tracking-tight mt-2">Ranking da turma</h1>
        {eu ? (
          <div className="mt-5 flex flex-wrap items-end gap-6">
            <div>
              <div className="font-display text-6xl font-semibold leading-none tabular-nums">{ord(eu.pos)}</div>
              <div className="text-sm opacity-85 mt-1">lugar, com <b>{eu.pontos}</b> pontos</div>
            </div>
            <div className="text-[15px] opacity-90 max-w-md">
              {eu.pos === 1 ? 'Estás em primeiro! Continua a fazer exercícios para não seres apanhado.' : acima ? <>Faltam-te <b>{acima.pontos - eu.pontos + 1}</b> pontos para passares {acima.nome.split(' ')[0]} ({ord(acima.pos)}). São cerca de <b>{Math.ceil((acima.pontos - eu.pontos + 1) / 10)}</b> exercícios.</> : null}
            </div>
          </div>
        ) : <p className="mt-4 opacity-90">Ganha pontos a fazer exercícios, quizzes, blocos do programa e testes.</p>}
      </section>

      {erro && <div className="mt-6 rounded-xl bg-bad/10 border border-bad/30 px-4 py-3 text-sm text-bad">{erro}</div>}
      {!linhas && !erro && <p className="mt-8 text-ink-3">A carregar o ranking…</p>}

      {/* pódio */}
      {podio.length > 0 && (
        <section className="mt-10 grid grid-cols-3 gap-3 sm:gap-5 items-end">
          {[1, 0, 2].map((i) => {
            const l = podio[i]
            if (!l) return <div key={i} />
            const h = ['h-36 sm:h-44', 'h-28 sm:h-36', 'h-24 sm:h-28'][l.pos - 1] ?? 'h-24'
            return (
              <div key={i} className="flex flex-col items-center text-center">
                <div className="text-3xl sm:text-4xl">{MEDALHA[l.pos - 1] ?? ''}</div>
                <Avatar nome={l.nome} size={52} cor={COR[l.pos - 1]} />
                <div className={`mt-2 font-semibold text-[14px] sm:text-[15px] truncate max-w-full ${l.eu ? 'text-accent' : ''}`}>{l.nome}{l.eu ? ' (tu)' : ''}</div>
                <div className="text-xs text-ink-3 tabular-nums">{l.pontos} pts</div>
                <div className={`mt-3 w-full ${h} rounded-t-2xl flex items-start justify-center pt-3 font-display text-3xl font-semibold text-white/90`} style={{ background: `linear-gradient(180deg, ${COR[l.pos - 1] ?? 'var(--accent)'}, color-mix(in oklab, ${COR[l.pos - 1] ?? 'var(--accent)'} 55%, var(--bg)))` }}>{l.pos}</div>
              </div>
            )
          })}
        </section>
      )}

      {/* tabela */}
      {linhas && linhas.length > 0 && (
        <section className="mt-8 card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-[14.5px] border-collapse min-w-[640px]">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-ink-3 border-b border-line">
                  <th className="py-3 pl-5 pr-2 w-14">#</th>
                  <th className="py-3 px-2">Nome</th>
                  <th className="py-3 px-2 w-[30%]">Pontos</th>
                  <th className="py-3 px-2 text-right" title="Exercícios marcados como feitos">Exercícios</th>
                  <th className="py-3 px-2 text-right" title="Blocos do programa de estudo">Blocos</th>
                  <th className="py-3 px-2 text-right">Testes</th>
                  <th className="py-3 px-2 pr-5 text-right whitespace-nowrap">Melhor nota</th>
                </tr>
              </thead>
              <tbody>
                {linhas.map((l, i) => (
                  <tr key={i} className={`border-b border-line last:border-0 ${l.eu ? 'bg-accent/8' : ''}`}>
                    <td className="py-3 pl-5 pr-2 font-display font-semibold text-lg tabular-nums">{l.pos <= 3 ? MEDALHA[l.pos - 1] : l.pos}</td>
                    <td className="py-3 px-2">
                      <div className="flex items-center gap-3">
                        <Avatar nome={l.nome} size={32} cor={l.pos <= 3 ? COR[l.pos - 1] : undefined} />
                        <span className={`font-medium whitespace-nowrap ${l.eu ? 'text-accent' : ''}`}>{l.nome}{l.eu && <span className="chip bg-accent/15 text-accent ml-2">tu</span>}</span>
                      </div>
                    </td>
                    <td className="py-3 px-2">
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-2 rounded-full bg-sunk overflow-hidden"><div className="h-full rounded-full bg-accent" style={{ width: `${(100 * l.pontos) / maxP}%` }} /></div>
                        <b className="tabular-nums w-12 text-right">{l.pontos}</b>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-right tabular-nums">{l.exercicios}<span className="text-ink-3">/{exTotal}</span></td>
                    <td className="py-3 px-2 text-right tabular-nums">{l.blocos}</td>
                    <td className="py-3 px-2 text-right tabular-nums">{l.testes}</td>
                    <td className="py-3 px-2 pr-5 text-right tabular-nums">{l.melhor === null ? <span className="text-ink-3">—</span> : <span className={l.melhor >= 9.5 ? 'text-good font-semibold' : 'text-bad font-semibold'}>{fmt1(l.melhor)}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* regras */}
      {regras && (
        <section className="mt-8 card p-5 sm:p-6">
          <h2 className="font-display text-xl font-semibold">Como se ganham pontos</h2>
          <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 text-sm">
            {[
              [`+${regras.exercicio}`, 'por cada exercício feito', '/'],
              [`+${regras.exemplo}`, 'por cada exemplo resolvido até ao fim', '/'],
              [`até +${regras.quiz}`, 'por mini-quiz (conta a tua melhor percentagem)', '/'],
              [`+${regras.bloco}`, 'por cada bloco do programa de estudo', '/am/plano'],
              [`até +${20 * regras.teste}`, `por teste: a tua melhor nota × ${regras.teste} (cada teste conta uma vez)`, '/am/testes'],
            ].map(([p, t, to]) => (
              <Link key={t} to={to} className="rounded-2xl bg-sunk/60 p-4 hover:bg-accent/10 transition">
                <div className="font-display text-2xl font-semibold text-accent">{p}</div>
                <div className="text-ink-2 mt-1">{t}</div>
              </Link>
            ))}
          </div>
          <p className="mt-4 text-xs text-ink-3">Os exercícios contam quando os marcas como feitos: o jogo é limpo se só marcares os que fizeste mesmo. 😉</p>
        </section>
      )}
    </div>
  )
}
