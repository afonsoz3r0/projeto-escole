import { useMemo, type ReactNode } from 'react'
import type { Diagram as D, PlotPoint } from '../lib/types'
import { compile, compileCond } from '../lib/expr'
import { Inline, M } from './Rich'

const COLORS = { accent: 'var(--accent)', accent2: 'var(--accent-2)', ink: 'var(--ink-2)', good: 'var(--good)', bad: 'var(--bad)', warn: 'var(--warn)' } as const
const W = 560, H = 380, PAD = 34

function Figure({ children, caption, wide = false }: { children: ReactNode; caption?: string; wide?: boolean }) {
  return (
    <figure className={`my-4 ${wide ? '' : 'max-w-[600px]'}`}>
      <div className="rounded-2xl border border-line bg-paper p-2 sm:p-3 overflow-x-auto">{children}</div>
      {caption && <figcaption className="mt-2 text-[13.5px] text-ink-3 text-center"><Inline text={caption} /></figcaption>}
    </figure>
  )
}

/* ---------- sistema de eixos ---------- */
function useFrame(x: [number, number], y: [number, number]) {
  return useMemo(() => {
    const sx = (v: number) => PAD + ((v - x[0]) / (x[1] - x[0])) * (W - 2 * PAD)
    const sy = (v: number) => H - PAD - ((v - y[0]) / (y[1] - y[0])) * (H - 2 * PAD)
    return { sx, sy }
  }, [x, y])
}
function niceStep(span: number) {
  const raw = span / 8, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p
}
const fmtTick = (v: number) => (Math.abs(v) < 1e-9 ? '0' : String(Math.round(v * 100) / 100).replace('.', ',').replace('-', '−'))

function Axes({ x, y, ticks, xl = 'x', yl = 'y' }: { x: [number, number]; y: [number, number]; ticks?: { x?: [number, string][]; y?: [number, string][] }; xl?: string; yl?: string }) {
  const { sx, sy } = useFrame(x, y)
  const ox = Math.min(Math.max(0, x[0]), x[1]), oy = Math.min(Math.max(0, y[0]), y[1])
  const auto = (a: [number, number]) => { const s = niceStep(a[1] - a[0]); const out: [number, string][] = []; for (let v = Math.ceil(a[0] / s) * s; v <= a[1] + 1e-9; v += s) if (Math.abs(v) > 1e-9) out.push([v, fmtTick(v)]); return out }
  const tx = ticks?.x ?? auto(x), ty = ticks?.y ?? auto(y)
  return (
    <g fontSize="12" fill="var(--ink-3)">
      {tx.map(([v]) => <line key={'gx' + v} x1={sx(v)} x2={sx(v)} y1={PAD - 6} y2={H - PAD + 6} stroke="var(--line)" strokeWidth="1" />)}
      {ty.map(([v]) => <line key={'gy' + v} y1={sy(v)} y2={sy(v)} x1={PAD - 6} x2={W - PAD + 6} stroke="var(--line)" strokeWidth="1" />)}
      <line x1={PAD - 10} x2={W - PAD + 14} y1={sy(oy)} y2={sy(oy)} stroke="var(--ink-3)" strokeWidth="1.3" markerEnd="url(#ax)" />
      <line y1={H - PAD + 10} y2={PAD - 14} x1={sx(ox)} x2={sx(ox)} stroke="var(--ink-3)" strokeWidth="1.3" markerEnd="url(#ax)" />
      <text x={W - PAD + 12} y={sy(oy) - 8} fontStyle="italic" fontSize="14" fill="var(--ink-2)">{xl}</text>
      <text x={sx(ox) + 8} y={PAD - 6} fontStyle="italic" fontSize="14" fill="var(--ink-2)">{yl}</text>
      {tx.map(([v, l]) => <text key={'tx' + v} x={sx(v)} y={sy(oy) + 16} textAnchor="middle">{l}</text>)}
      {ty.map(([v, l]) => <text key={'ty' + v} x={sx(ox) - 7} y={sy(v) + 4} textAnchor="end">{l}</text>)}
    </g>
  )
}
const Defs = () => (
  <defs>
    <marker id="ax" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--ink-3)" /></marker>
    <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--accent-2)" /></marker>
    <clipPath id="plotclip"><rect x={PAD} y={PAD} width={W - 2 * PAD} height={H - 2 * PAD} /></clipPath>
  </defs>
)

function Points({ pts, sx, sy }: { pts?: PlotPoint[]; sx: (v: number) => number; sy: (v: number) => number }) {
  return <>{(pts ?? []).map((p, i) => (
    <g key={i}>
      <circle cx={sx(p.x)} cy={sy(p.y)} r="4.6" fill={p.open ? 'var(--paper)' : 'var(--accent-2)'} stroke="var(--accent-2)" strokeWidth="2" />
      {p.label && <text x={sx(p.x) + 8} y={sy(p.y) - 8} fontSize="13" fontWeight="600" fill="var(--ink)">{p.label}</text>}
    </g>
  ))}</>
}

/* ---------- y = f(x) ---------- */
function Plot({ d }: { d: Extract<D, { type: 'plot' }> }) {
  const { sx, sy } = useFrame(d.x, d.y)
  const paths = useMemo(() => d.fns.map((fn) => {
    const f = compile(fn.expr)
    const a = Math.max(d.x[0], fn.from ?? -Infinity), b = Math.min(d.x[1], fn.to ?? Infinity)
    const N = 700, span = d.y[1] - d.y[0]
    let path = '', prev: number | null = null
    for (let i = 0; i <= N; i++) {
      const xv = a + ((b - a) * i) / N, yv = f({ x: xv })
      if (!Number.isFinite(yv) || Math.abs(yv - (d.y[0] + d.y[1]) / 2) > span * 4) { prev = null; continue }
      const jump = prev !== null && Math.abs(yv - prev) > span * 0.9
      path += `${prev === null || jump ? 'M' : 'L'}${sx(xv).toFixed(1)} ${sy(yv).toFixed(1)}`
      prev = yv
    }
    return path
  }), [d, sx, sy])
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto min-w-[260px]" role="img">
      <Defs />
      <Axes x={d.x} y={d.y} ticks={d.ticks} />
      {(d.vlines ?? []).map((v, i) => <g key={'v' + i}><line x1={sx(v.x)} x2={sx(v.x)} y1={PAD} y2={H - PAD} stroke="var(--bad)" strokeDasharray="5 5" strokeWidth="1.4" />{v.label && <text x={sx(v.x) + 5} y={PAD + 12} fontSize="12" fill="var(--bad)">{v.label}</text>}</g>)}
      {(d.hlines ?? []).map((h, i) => <g key={'h' + i}><line y1={sy(h.y)} y2={sy(h.y)} x1={PAD} x2={W - PAD} stroke="var(--bad)" strokeDasharray="5 5" strokeWidth="1.4" />{h.label && <text x={W - PAD - 4} y={sy(h.y) - 6} textAnchor="end" fontSize="12" fill="var(--bad)">{h.label}</text>}</g>)}
      <g clipPath="url(#plotclip)">
        {paths.map((p, i) => <path key={i} d={p} fill="none" stroke={COLORS[d.fns[i].color ?? (i === 0 ? 'accent' : 'accent2')]} strokeWidth="2.6" strokeLinejoin="round" strokeDasharray={d.fns[i].dashed ? '7 6' : undefined} />)}
      </g>
      {d.fns.some((f) => f.label) && (
        <g fontSize="13">{d.fns.filter((f) => f.label).map((f, i) => (
          <g key={i} transform={`translate(${PAD + 8}, ${PAD + 6 + i * 20})`}>
            <rect x="0" y="-9" width="16" height="4" rx="2" fill={COLORS[f.color ?? (i === 0 ? 'accent' : 'accent2')]} />
            <text x="22" y="-2" fill="var(--ink)">{f.label}</text>
          </g>
        ))}</g>
      )}
      <Points pts={d.points} sx={sx} sy={sy} />
    </svg>
  )
}

/* ---------- marching squares: curvas F(x,y) = c ---------- */
function contourSegments(F: (e: Record<string, number>) => number, x: [number, number], y: [number, number], level: number, nx = 150, ny = 104): [number, number, number, number][] {
  const dx = (x[1] - x[0]) / nx, dy = (y[1] - y[0]) / ny
  const v: number[][] = []
  for (let j = 0; j <= ny; j++) { const row: number[] = []; for (let i = 0; i <= nx; i++) row.push(F({ x: x[0] + i * dx, y: y[0] + j * dy }) - level); v.push(row) }
  const segs: [number, number, number, number][] = []
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const c = [v[j][i], v[j][i + 1], v[j + 1][i + 1], v[j + 1][i]]
    if (c.some((q) => !Number.isFinite(q))) continue
    const P = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]
    const pts: [number, number][] = []
    for (let k = 0; k < 4; k++) {
      const a = c[k], b = c[(k + 1) % 4]
      if ((a < 0) !== (b < 0)) {
        if (Math.abs(a - b) > 1e3 * (Math.abs(a) + Math.abs(b) + 1e-12) / 2) continue
        const t = a / (a - b), [x1, y1] = P[k], [x2, y2] = P[(k + 1) % 4]
        pts.push([x[0] + (x1 + t * (x2 - x1)) * dx, y[0] + (y1 + t * (y2 - y1)) * dy])
      }
    }
    // descontinuidades (ex.: 1/x) dão saltos enormes: ignorar
    if (pts.length >= 2 && Math.max(...c.map(Math.abs)) < 1e6) segs.push([pts[0][0], pts[0][1], pts[1][0], pts[1][1]])
    if (pts.length === 4) segs.push([pts[2][0], pts[2][1], pts[3][0], pts[3][1]])
  }
  return segs
}

function Region({ d }: { d: Extract<D, { type: 'region' }> }) {
  const { sx, sy } = useFrame(d.x, d.y)
  const rects = useMemo(() => {
    const conds = d.conds.map(compileCond)
    const nx = 220, ny = Math.round(220 * (H - 2 * PAD) / (W - 2 * PAD))
    const dx = (d.x[1] - d.x[0]) / nx, dy = (d.y[1] - d.y[0]) / ny
    const out: { x: number; y: number; w: number; h: number }[] = []
    for (let j = 0; j < ny; j++) {
      let start = -1
      const yv = d.y[0] + (j + 0.5) * dy
      for (let i = 0; i <= nx; i++) {
        const inside = i < nx && conds.every((c) => c({ x: d.x[0] + (i + 0.5) * dx, y: yv }))
        if (inside && start < 0) start = i
        if (!inside && start >= 0) {
          out.push({ x: sx(d.x[0] + start * dx), y: sy(d.y[0] + (j + 1) * dy), w: sx(d.x[0] + i * dx) - sx(d.x[0] + start * dx) + 0.4, h: sy(d.y[0] + j * dy) - sy(d.y[0] + (j + 1) * dy) + 0.4 })
          start = -1
        }
      }
    }
    return out
  }, [d, sx, sy])
  const curves = useMemo(() => (d.curves ?? []).map((c) => contourSegments(compile(c.expr), d.x, d.y, 0)), [d])
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto min-w-[260px]" role="img">
      <Defs />
      <g clipPath="url(#plotclip)">{rects.map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill="var(--accent)" opacity="0.28" />)}</g>
      <Axes x={d.x} y={d.y} />
      <g clipPath="url(#plotclip)">
        {curves.map((segs, k) => (
          <path key={k} d={segs.map(([a, b, c, e]) => `M${sx(a).toFixed(1)} ${sy(b).toFixed(1)}L${sx(c).toFixed(1)} ${sy(e).toFixed(1)}`).join('')}
            stroke={d.curves![k].dashed ? 'var(--bad)' : 'var(--accent)'} strokeWidth="2.4" strokeDasharray={d.curves![k].dashed ? '6 5' : undefined} fill="none" strokeLinecap="round" />
        ))}
      </g>
      {(d.curves ?? []).map((c, k) => c.label && c.at ? <text key={k} x={sx(c.at[0])} y={sy(c.at[1])} fontSize="13" fontWeight="600" fill={c.dashed ? 'var(--bad)' : 'var(--accent)'} stroke="var(--paper)" strokeWidth="3" paintOrder="stroke">{c.label}</text> : null)}
      <Points pts={d.points} sx={sx} sy={sy} />
      <g fontSize="12" transform={`translate(${W - PAD - 190}, ${H - 10})`}>
        <rect x="0" y="-10" width="14" height="10" fill="var(--accent)" opacity=".3" /><text x="19" y="-1" fill="var(--ink-3)">domínio</text>
        <line x1="78" x2="98" y1="-5" y2="-5" stroke="var(--accent)" strokeWidth="2.4" /><text x="102" y="-1" fill="var(--ink-3)">incluída</text>
        <line x1="148" x2="168" y1="-5" y2="-5" stroke="var(--bad)" strokeWidth="2.4" strokeDasharray="4 3" /><text x="172" y="-1" fill="var(--ink-3)">fora</text>
      </g>
    </svg>
  )
}

function Contour({ d }: { d: Extract<D, { type: 'contour' }> }) {
  const { sx, sy } = useFrame(d.x, d.y)
  const lines = useMemo(() => { const F = compile(d.expr); return d.levels.map((c) => contourSegments(F, d.x, d.y, c)) }, [d])
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto min-w-[260px]" role="img">
      <Defs />
      <Axes x={d.x} y={d.y} />
      <g clipPath="url(#plotclip)">
        {lines.map((segs, k) => (
          <path key={k} d={segs.map(([a, b, c, e]) => `M${sx(a).toFixed(1)} ${sy(b).toFixed(1)}L${sx(c).toFixed(1)} ${sy(e).toFixed(1)}`).join('')}
            stroke="var(--accent)" strokeOpacity={0.35 + 0.65 * (k + 1) / lines.length} strokeWidth="2" fill="none" />
        ))}
      </g>
      {(d.arrows ?? []).map((a, i) => (
        <g key={i}>
          <line x1={sx(a.x)} y1={sy(a.y)} x2={sx(a.x + a.dx)} y2={sy(a.y + a.dy)} stroke="var(--accent-2)" strokeWidth="3" markerEnd="url(#arr)" />
          {a.label && <text x={sx(a.x + a.dx) + 6} y={sy(a.y + a.dy) - 6} fontSize="13" fontWeight="700" fill="var(--accent-2)" stroke="var(--paper)" strokeWidth="3" paintOrder="stroke">{a.label}</text>}
        </g>
      ))}
      <Points pts={d.points} sx={sx} sy={sy} />
    </svg>
  )
}

/* ---------- quadro de sinais / variação ---------- */
function cellView(c: string) {
  const t = c.trim()
  const map: Record<string, ReactNode> = {
    '+': <span className="text-good font-bold">+</span>, '-': <span className="text-bad font-bold">−</span>, '0': <span className="font-semibold">0</span>,
    '↗': <span className="text-good text-lg">↗</span>, '↘': <span className="text-bad text-lg">↘</span>, '∪': <span className="text-accent text-lg">∪</span>, '∩': <span className="text-accent-2 text-lg">∩</span>,
    'nd': <span className="text-ink-3 text-xs">n.d.</span>, '': null,
  }
  return t in map ? map[t] : <Inline text={t} />
}
function Signs({ d }: { d: Extract<D, { type: 'signs' }> }) {
  return (
    <table className="w-full border-collapse text-center text-[14.5px]">
      <thead><tr className="border-b border-line">
        <th className="py-2 pr-3 text-left font-semibold"><M>x</M></th>
        {d.xs.flatMap((x, i) => [<th key={'p' + i} className="px-2 py-2 font-semibold"><Inline text={x.startsWith('$') ? x : `$${x}$`} /></th>, i < d.xs.length - 1 ? <th key={'i' + i} className="px-2" /> : null])}
      </tr></thead>
      <tbody>{d.rows.map((r, k) => (
        <tr key={k} className="border-b border-line last:border-0">
          <td className="py-2 pr-3 text-left whitespace-nowrap"><Inline text={r.label.startsWith('$') ? r.label : `$${r.label}$`} /></td>
          {r.cells.map((c, i) => <td key={i} className={`px-2 py-2 ${i % 2 ? '' : 'bg-sunk/40'}`}>{cellView(c)}</td>)}
        </tr>
      ))}</tbody>
    </table>
  )
}

export function Diagram({ d }: { d: D }) {
  switch (d.type) {
    case 'plot': return <Figure caption={d.caption}><Plot d={d} /></Figure>
    case 'region': return <Figure caption={d.caption}><Region d={d} /></Figure>
    case 'contour': return <Figure caption={d.caption}><Contour d={d} /></Figure>
    case 'signs': return <Figure caption={d.caption} wide><Signs d={d} /></Figure>
    case 'table': return (
      <Figure caption={d.caption} wide>
        <table className="w-full border-collapse text-[14.5px]">
          <thead><tr className="border-b border-line">{d.head.map((h, i) => <th key={i} className="px-3 py-2 text-left font-semibold"><Inline text={h} /></th>)}</tr></thead>
          <tbody>{d.rows.map((r, i) => <tr key={i} className="border-b border-line last:border-0">{r.map((c, j) => <td key={j} className="px-3 py-2 align-top"><Inline text={c} /></td>)}</tr>)}</tbody>
        </table>
      </Figure>
    )
    case 'boxes': return (
      <figure className="my-4">
        <div className="grid sm:grid-cols-2 gap-3">{d.items.map((it, i) => (
          <div key={i} className="rounded-2xl border border-line bg-paper p-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-accent mb-1.5"><Inline text={it.label} /></div>
            <div className="text-[15px] text-ink-2"><Inline text={it.body} /></div>
          </div>
        ))}</div>
        {d.caption && <figcaption className="mt-2 text-[13.5px] text-ink-3 text-center"><Inline text={d.caption} /></figcaption>}
      </figure>
    )
    case 'flow': return (
      <figure className="my-4">
        <div className="flex flex-wrap items-center gap-2">{d.nodes.map((n, i) => (
          <span key={i} className="flex items-center gap-2">
            <span className="rounded-xl border border-accent/40 bg-accent/8 px-3 py-2 text-[14.5px]"><Inline text={n} /></span>
            {i < d.nodes.length - 1 && <span className="text-accent font-bold">→</span>}
          </span>
        ))}</div>
        {d.caption && <figcaption className="mt-2 text-[13.5px] text-ink-3"><Inline text={d.caption} /></figcaption>}
      </figure>
    )
  }
}
