import type { ReactNode } from 'react'

export function Ring({ value, size = 44, stroke, label }: { value: number; size?: number; stroke?: number; label?: string }) {
  const sw = stroke ?? Math.max(2.2, size / 11)
  const r = (size - sw) / 2, c = 2 * Math.PI * r
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={sw} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={value >= 100 ? 'var(--good)' : 'var(--accent)'} strokeWidth={sw} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(100, value) / 100)} style={{ transition: 'stroke-dashoffset .5s' }} />
      </svg>
      {label !== undefined && <span className="absolute font-semibold tabular-nums" style={{ fontSize: Math.max(9, size * 0.36) }}>{label}</span>}
    </span>
  )
}

export function Bar({ value }: { value: number }) {
  return (
    <div className="h-1.5 rounded-full bg-sunk overflow-hidden">
      <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${Math.min(100, value)}%` }} />
    </div>
  )
}

export function Page({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return <div className={`mx-auto px-4 sm:px-8 pt-6 sm:pt-12 pb-24 ${wide ? 'max-w-6xl' : 'max-w-[760px]'}`}>{children}</div>
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <div className="text-[12px] font-semibold uppercase tracking-[0.14em] text-accent">{children}</div>
}

export function SectionTitle({ n, title, id, sub }: { n?: number | string; title: string; id?: string; sub?: string }) {
  return (
    <div id={id} className="scroll-mt-20 flex items-baseline gap-3 mb-4">
      {n !== undefined && <span className="font-mono text-xs text-ink-3 tabular-nums">{String(n).padStart(2, '0')}</span>}
      <div>
        <h2 className="font-display text-[1.6rem] sm:text-[1.8rem] font-semibold tracking-tight leading-tight">{title}</h2>
        {sub && <p className="text-ink-3 text-sm mt-1">{sub}</p>}
      </div>
    </div>
  )
}

export function Callout({ tone = 'accent', icon, title, children }: { tone?: 'accent' | 'warn' | 'good' | 'bad'; icon?: ReactNode; title?: string; children: ReactNode }) {
  const c = { accent: 'var(--accent)', warn: 'var(--warn)', good: 'var(--good)', bad: 'var(--bad)' }[tone]
  return (
    <div className="rounded-2xl p-4 sm:p-5 border" style={{ borderColor: `color-mix(in oklab, ${c} 35%, transparent)`, background: `color-mix(in oklab, ${c} 7%, transparent)` }}>
      {title && <div className="flex items-center gap-2 font-semibold mb-2" style={{ color: c }}>{icon}{title}</div>}
      {children}
    </div>
  )
}

export function LevelChip({ level }: { level: 1 | 2 | 3 }) {
  const map = { 1: ['Fácil', 'var(--good)'], 2: ['Médio', 'var(--warn)'], 3: ['Tipo exame', 'var(--bad)'] } as const
  const [l, c] = map[level]
  return <span className="chip" style={{ color: c, background: `color-mix(in oklab, ${c} 12%, transparent)` }}>{'●'.repeat(level)} {l}</span>
}
