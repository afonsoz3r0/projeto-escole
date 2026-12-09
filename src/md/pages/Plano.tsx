import { Link } from 'react-router-dom'
import { plano, topicById, topics } from '../lib/content'
import { mastery, useProgress } from '../lib/progress'
import { Inline, Rich } from '../components/Rich'
import { Eyebrow, Page, Ring } from '../components/Ui'

export default function Plano() {
  const prog = useProgress()
  const weak = topics
    .filter((t) => prog.topics[t.id]?.visited)
    .map((t) => ({ t, m: mastery(t, prog.topics[t.id]) }))
    .filter((x) => x.m < 70)
    .sort((a, b) => a.m - b.m)
    .slice(0, 4)
  // fraquezas detetadas no último exame
  const lastExam = prog.exams[0]
  const examWeak = lastExam ? Object.entries(lastExam.byTopic).filter(([, [ok, tot]]) => ok / tot < 0.6).map(([id]) => topicById(id)).filter(Boolean) : []

  return (
    <Page>
      <Eyebrow>Por onde começar</Eyebrow>
      <h1 className="font-display text-[2.4rem] sm:text-[2.9rem] font-semibold tracking-tight leading-tight mt-2">Plano de estudo</h1>
      <Rich text={plano.intro} className="mt-3" />

      {(weak.length > 0 || examWeak.length > 0) && (
        <div className="mt-8 rounded-3xl border-2 border-warn/40 bg-warn/5 p-5 sm:p-6">
          <div className="font-display text-lg font-semibold text-warn">Rever primeiro (com base no teu progresso)</div>
          <div className="mt-3 flex flex-wrap gap-2">
            {[...new Map([...examWeak.map((t) => [t!.id, t!] as const), ...weak.map((w) => [w.t.id, w.t] as const)]).values()].map((t) => (
              <Link key={t.id} to={`/md/tema/${t.id}`} className="chip !text-[13px] !py-1.5 !px-3 bg-surface border border-line hover:border-accent">{t.order}. {t.title}</Link>
            ))}
          </div>
        </div>
      )}

      <ol className="mt-10 relative">
        {plano.steps.map((s, i) => (
          <li key={i} className="relative pl-12 pb-8">
            <span className="absolute left-0 top-0 w-8 h-8 rounded-full bg-accent text-accent-ink flex items-center justify-center text-sm font-bold">{i + 1}</span>
            {i < plano.steps.length - 1 && <span className="absolute left-[15px] top-9 bottom-0 w-px bg-line" />}
            <div className="text-xs font-semibold uppercase tracking-wider text-ink-3">{s.week}</div>
            <div className="font-display text-xl font-semibold mt-0.5">{s.title}</div>
            <p className="text-ink-2 mt-1"><Inline text={s.goal} /></p>
            <div className="mt-3 grid gap-2">
              {s.topics.map((id) => {
                const t = topicById(id)
                if (!t) return null
                const m = mastery(t, prog.topics[id])
                return (
                  <Link key={id} to={`/md/tema/${id}`} className="card flex items-center gap-3 px-4 py-3 hover:border-accent transition">
                    <Ring value={m} size={30} label={String(t.order)} />
                    <span className="flex-1 font-medium">{t.title}</span>
                    <span className="text-xs text-ink-3">~{t.minutes} min</span>
                  </Link>
                )
              })}
            </div>
          </li>
        ))}
      </ol>

      <div className="card p-6">
        <div className="font-display text-lg font-semibold mb-3">Dicas para o dia do exame</div>
        <ul className="space-y-2">{plano.tips.map((t, i) => <li key={i} className="flex gap-2 text-ink-2"><span className="text-accent">→</span><span><Inline text={t} /></span></li>)}</ul>
      </div>
    </Page>
  )
}
