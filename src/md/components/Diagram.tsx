import { useId } from 'react'
import type { Diagram as D } from '../lib/types'
import { evaluate, parse, rows } from '../lib/logic'
import { Inline, M } from './Rich'

// Diagramas simples, a traço fino, pensados para copiar à mão para o caderno.

export function Diagram({ d }: { d: D }) {
  return (
    <figure className="my-5">
      <div className="rounded-2xl border border-line bg-paper p-4 sm:p-6 flex justify-center overflow-x-auto">
        <Inner d={d} />
      </div>
      {d.caption && <figcaption className="mt-2 text-sm text-ink-3 text-center"><Inline text={d.caption} /></figcaption>}
    </figure>
  )
}

function Inner({ d }: { d: D }) {
  switch (d.type) {
    case 'venn2': return <Venn n={2} shade={d.shade} labels={d.labels ?? ['A', 'B']} universe={d.universe ?? 'U'} />
    case 'venn3': return <Venn n={3} shade={d.shade} labels={d.labels ?? ['A', 'B', 'C']} universe={d.universe ?? 'U'} />
    case 'digraph': return <Digraph nodes={d.nodes.map(String)} edges={d.edges.map(([a, b]) => [String(a), String(b)])} />
    case 'bipartite': return <Bipartite {...d} left={d.left.map(String)} right={d.right.map(String)} edges={d.edges.map(([a, b]) => [String(a), String(b)])} />
    case 'matrix': return <Matrix {...d} />
    case 'hasse': return <Hasse nodes={d.nodes} edges={d.edges.map(([a, b]) => [String(a), String(b)])} />
    case 'partition': return <Partition parts={d.parts} universe={d.universe} />
    case 'modclasses': return <ModClasses m={d.m} from={d.from ?? -6} to={d.to ?? 9} />
    case 'truthtable': return <TruthTable vars={d.vars} cols={d.cols} highlight={d.highlight} />
    case 'table': return <Table head={d.head} rows={d.rows} />
    case 'flow': return <Flow nodes={d.nodes} />
    case 'dominoes': return <Dominoes />
    case 'boxes': return <Boxes items={d.items} />
    case 'graph': return <Graph nodes={d.nodes} edges={d.edges} directed={d.directed} highlight={d.highlight} />
    case 'semtree': return <SemTree vars={d.vars} expr={d.expr} label={d.label} />
  }
}

/* ---------------- Venn ---------------- */
function Venn({ n, shade, labels, universe }: { n: 2 | 3; shade: string[]; labels: string[]; universe: string }) {
  const id = useId().replace(/:/g, '')
  const W = 340, H = n === 2 ? 210 : 250
  const circles = n === 2
    ? [{ cx: 135, cy: 105, r: 72 }, { cx: 205, cy: 105, r: 72 }]
    : [{ cx: 140, cy: 100, r: 66 }, { cx: 200, cy: 100, r: 66 }, { cx: 170, cy: 152, r: 66 }]
  const letters = n === 2 ? ['a', 'b'] : ['a', 'b', 'c']
  const regions = shade.map((s) => s.toLowerCase())
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[380px] h-auto" role="img">
      <defs>
        {circles.map((c, i) => (
          <clipPath key={i} id={`${id}c${i}`}><circle {...c} /></clipPath>
        ))}
        {regions.map((r, k) => {
          const excl = r === 'out' ? letters : letters.filter((l) => !r.includes(l))
          return (
            <mask key={k} id={`${id}m${k}`}>
              <rect x="0" y="0" width={W} height={H} fill="white" />
              {excl.map((l) => <circle key={l} {...circles[letters.indexOf(l)]} fill="black" />)}
            </mask>
          )
        })}
      </defs>
      <rect x="6" y="6" width={W - 12} height={H - 12} rx="10" fill="none" stroke="var(--ink-3)" strokeWidth="1.5" />
      <text x="18" y="28" className="fill-ink-3" fontSize="15" fontStyle="italic" fontFamily="serif">{universe}</text>
      {regions.map((r, k) => {
        const incl = r === 'out' ? [] : letters.filter((l) => r.includes(l))
        let el = <rect x="7" y="7" width={W - 14} height={H - 14} rx="9" fill="var(--accent)" fillOpacity="0.32" mask={`url(#${id}m${k})`} />
        for (const l of incl) el = <g clipPath={`url(#${id}c${letters.indexOf(l)})`}>{el}</g>
        return <g key={k}>{el}</g>
      })}
      {circles.map((c, i) => <circle key={i} {...c} fill="none" stroke="var(--ink)" strokeWidth="2" />)}
      {n === 2 ? (
        <>
          <text x="80" y="45" fontSize="17" fontStyle="italic" fontFamily="serif" className="fill-ink">{labels[0]}</text>
          <text x="250" y="45" fontSize="17" fontStyle="italic" fontFamily="serif" className="fill-ink">{labels[1]}</text>
        </>
      ) : (
        <>
          <text x="70" y="50" fontSize="17" fontStyle="italic" fontFamily="serif" className="fill-ink">{labels[0]}</text>
          <text x="260" y="50" fontSize="17" fontStyle="italic" fontFamily="serif" className="fill-ink">{labels[1]}</text>
          <text x="164" y="242" fontSize="17" fontStyle="italic" fontFamily="serif" className="fill-ink">{labels[2]}</text>
        </>
      )}
    </svg>
  )
}

/* ---------------- Digrafo (diagrama de setas) ---------------- */
function Arrow({ id }: { id: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" fill="var(--ink)" />
    </marker>
  )
}

function Digraph({ nodes, edges }: { nodes: string[]; edges: [string, string][] }) {
  const id = useId().replace(/:/g, '')
  const W = 320, H = 260, cx = W / 2, cy = H / 2, R = nodes.length <= 2 ? 70 : 92, r = 18
  const pos: Record<string, { x: number; y: number; ang: number }> = {}
  nodes.forEach((n, i) => {
    const ang = -Math.PI / 2 + (2 * Math.PI * i) / nodes.length
    pos[n] = { x: cx + R * Math.cos(ang), y: cy + R * Math.sin(ang), ang }
  })
  const has = (a: string, b: string) => edges.some(([x, y]) => x === a && y === b)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[340px] h-auto">
      <defs><Arrow id={`${id}a`} /></defs>
      {edges.map(([a, b], k) => {
        const p = pos[a], q = pos[b]
        if (!p || !q) return null
        if (a === b) {
          const lx = p.x + Math.cos(p.ang) * (r + 12), ly = p.y + Math.sin(p.ang) * (r + 12)
          return <circle key={k} cx={lx} cy={ly} r={12} fill="none" stroke="var(--ink)" strokeWidth="1.6" />
        }
        const dx = q.x - p.x, dy = q.y - p.y, L = Math.hypot(dx, dy)
        const ux = dx / L, uy = dy / L
        const sx = p.x + ux * r, sy = p.y + uy * r, ex = q.x - ux * (r + 2), ey = q.y - uy * (r + 2)
        const bend = has(b, a) ? 18 : 0
        const mx = (sx + ex) / 2 - uy * bend, my = (sy + ey) / 2 + ux * bend
        return <path key={k} d={`M${sx},${sy} Q${mx},${my} ${ex},${ey}`} fill="none" stroke="var(--ink)" strokeWidth="1.6" markerEnd={`url(#${id}a)`} />
      })}
      {nodes.map((n) => (
        <g key={n}>
          <circle cx={pos[n].x} cy={pos[n].y} r={r} fill="var(--paper)" stroke="var(--accent)" strokeWidth="2" />
          <text x={pos[n].x} y={pos[n].y + 5} textAnchor="middle" fontSize="15" className="fill-ink" fontFamily="serif">{n}</text>
        </g>
      ))}
    </svg>
  )
}

function Bipartite({ left, right, edges, leftLabel = 'A', rightLabel = 'B' }: { left: string[]; right: string[]; edges: [string, string][]; leftLabel?: string; rightLabel?: string }) {
  const id = useId().replace(/:/g, '')
  const gap = 38, H = Math.max(left.length, right.length) * gap + 70, W = 320
  const ly = (i: number, n: number) => H / 2 + (i - (n - 1) / 2) * gap + 10
  const L = Object.fromEntries(left.map((n, i) => [n, { x: 80, y: ly(i, left.length) }]))
  const Rt = Object.fromEntries(right.map((n, i) => [n, { x: 240, y: ly(i, right.length) }]))
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[340px] h-auto">
      <defs><Arrow id={`${id}a`} /></defs>
      <ellipse cx="80" cy={H / 2 + 10} rx="42" ry={(H - 50) / 2} fill="none" stroke="var(--ink-3)" strokeWidth="1.5" />
      <ellipse cx="240" cy={H / 2 + 10} rx="42" ry={(H - 50) / 2} fill="none" stroke="var(--ink-3)" strokeWidth="1.5" />
      <text x="80" y="18" textAnchor="middle" fontSize="16" fontStyle="italic" fontFamily="serif" className="fill-ink">{leftLabel}</text>
      <text x="240" y="18" textAnchor="middle" fontSize="16" fontStyle="italic" fontFamily="serif" className="fill-ink">{rightLabel}</text>
      {edges.map(([a, b], k) => L[a] && Rt[b] && (
        <line key={k} x1={L[a].x + 12} y1={L[a].y - 4} x2={Rt[b].x - 14} y2={Rt[b].y - 4} stroke="var(--accent)" strokeWidth="1.6" markerEnd={`url(#${id}a)`} />
      ))}
      {left.map((n) => <text key={n} x={L[n].x} y={L[n].y} textAnchor="middle" fontSize="15" fontFamily="serif" className="fill-ink">{n}</text>)}
      {right.map((n) => <text key={n} x={Rt[n].x} y={Rt[n].y} textAnchor="middle" fontSize="15" fontFamily="serif" className="fill-ink">{n}</text>)}
    </svg>
  )
}

/* ---------------- Matriz ---------------- */
function Matrix({ name, rows: rl, cols: cl, data, highlight = [] }: { name?: string; rows?: string[]; cols?: string[]; data: number[][]; highlight?: [number, number][] }) {
  const hl = new Set(highlight.map(([i, j]) => `${i},${j}`))
  return (
    <div className="flex items-center gap-3 font-serif">
      {name && <M>{`${name} =`}</M>}
      <table className="border-separate border-spacing-0 text-center">
        {cl && (
          <thead><tr><th />{cl.map((c, j) => <th key={j} className="px-2 pb-1 text-xs font-normal text-ink-3">{String(c)}</th>)}</tr></thead>
        )}
        <tbody>
          {data.map((r, i) => (
            <tr key={i}>
              {rl && <th className="pr-2 text-xs font-normal text-ink-3">{String(rl[i])}</th>}
              {r.map((v, j) => (
                <td key={j} className={`w-9 h-9 text-lg ${j === 0 ? 'border-l-2 border-ink' : ''} ${j === r.length - 1 ? 'border-r-2 border-ink' : ''} ${i === 0 ? (j === 0 ? 'rounded-tl-lg' : j === r.length - 1 ? 'rounded-tr-lg' : '') : ''} ${hl.has(`${i},${j}`) ? 'bg-accent/20 text-accent font-semibold rounded-md' : v ? 'text-ink' : 'text-ink-3'}`}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/* ---------------- Hasse ---------------- */
function Hasse({ nodes, edges }: { nodes: { id: string; x: number; y: number }[]; edges: [string, string][] }) {
  const longest = Math.max(...nodes.map((n) => String(n.id).length))
  const W = Math.max(300, 220 + longest * 16), H = 260 + Math.max(0, longest - 6) * 6
  const P = Object.fromEntries(nodes.map((n) => [String(n.id), { x: 30 + (n.x / 100) * (W - 60), y: H - 30 - (n.y / 100) * (H - 60) }]))
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" style={{ maxWidth: W + 20 }}>
      {edges.map(([a, b], k) => P[a] && P[b] && <line key={k} x1={P[a].x} y1={P[a].y} x2={P[b].x} y2={P[b].y} stroke="var(--ink)" strokeWidth="1.8" />)}
      {nodes.map((n) => {
        const label = String(n.id), w = Math.max(30, label.length * 8.5 + 14)
        return (
          <g key={label}>
            <rect x={P[label].x - w / 2} y={P[label].y - 15} width={w} height={30} rx={15} fill="var(--paper)" stroke="var(--accent)" strokeWidth="2" />
            <text x={P[label].x} y={P[label].y + 5} textAnchor="middle" fontSize="14" fontFamily="serif" className="fill-ink">{label}</text>
          </g>
        )
      })}
    </svg>
  )
}

/* ---------------- Grafo (posições à mão; arestas [a, b] ou [a, b, peso]) ---------------- */
const COLORS = ['#e4572e', '#2e86ab', '#3bb273', '#f2a541', '#8e6c8a']
function Graph({ nodes, edges, directed, highlight = [] }: { nodes: { id: string; x: number; y: number; color?: number }[]; edges: (string | number)[][]; directed?: boolean; highlight?: string[][] }) {
  const id = useId().replace(/:/g, '')
  const W = 340, H = 250, r = 15
  const P = Object.fromEntries(nodes.map((n) => [String(n.id), { x: 28 + (n.x / 100) * (W - 56), y: H - 24 - (n.y / 100) * (H - 48) }]))
  const hl = (a: string, b: string) => highlight.some(([x, y]) => (x === a && y === b) || (!directed && x === b && y === a))
  const count: Record<string, number> = {}
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[380px] h-auto">
      <defs><Arrow id={`${id}a`} /></defs>
      {edges.map(([a0, b0, w], k) => {
        const a = String(a0), b = String(b0), p = P[a], q = P[b]
        if (!p || !q) return null
        const on = hl(a, b), stroke = on ? 'var(--accent)' : 'var(--ink)', sw = on ? 3.2 : 1.5
        if (a === b) return <circle key={k} cx={p.x} cy={p.y - r - 9} r={10} fill="none" stroke={stroke} strokeWidth={sw} />
        const key = [a, b].sort().join('|'), n = (count[key] = (count[key] ?? 0) + 1) - 1
        const dx = q.x - p.x, dy = q.y - p.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L
        const bend = n === 0 ? 0 : (n % 2 ? 1 : -1) * 16 * Math.ceil(n / 2)
        const sx = p.x + ux * r, sy = p.y + uy * r, ex = q.x - ux * (r + (directed ? 2 : 0)), ey = q.y - uy * (r + (directed ? 2 : 0))
        const mx = (sx + ex) / 2 - uy * bend, my = (sy + ey) / 2 + ux * bend
        return (
          <g key={k}>
            <path d={`M${sx},${sy} Q${mx},${my} ${ex},${ey}`} fill="none" stroke={stroke} strokeWidth={sw} markerEnd={directed ? `url(#${id}a)` : undefined} />
            {w !== undefined && (
              <g>
                <rect x={mx - 10} y={my - 9} width={20} height={17} rx={4} fill="var(--paper)" />
                <text x={mx} y={my + 4} textAnchor="middle" fontSize="12.5" fontWeight="600" className="fill-ink">{String(w)}</text>
              </g>
            )}
          </g>
        )
      })}
      {nodes.map((n) => (
        <g key={String(n.id)}>
          <circle cx={P[String(n.id)].x} cy={P[String(n.id)].y} r={r} fill={n.color !== undefined ? COLORS[n.color % COLORS.length] : 'var(--paper)'} fillOpacity={n.color !== undefined ? 0.35 : 1} stroke="var(--accent)" strokeWidth="2" />
          <text x={P[String(n.id)].x} y={P[String(n.id)].y + 5} textAnchor="middle" fontSize="14" fontFamily="serif" className="fill-ink">{String(n.id)}</text>
        </g>
      ))}
    </svg>
  )
}

/* ---------------- Partição ---------------- */
function Partition({ parts, universe = 'U' }: { parts: string[]; universe?: string }) {
  return (
    <div className="w-full max-w-lg">
      <div className="text-sm text-ink-3 italic font-serif mb-1">{universe}</div>
      <div className="flex border-2 border-ink rounded-lg overflow-hidden">
        {parts.map((p, i) => (
          <div key={i} className={`flex-1 min-h-20 flex items-center justify-center p-2 text-center ${i ? 'border-l-2 border-ink' : ''}`} style={{ background: `color-mix(in oklab, var(--accent) ${8 + (i % 3) * 8}%, transparent)` }}>
            <Inline text={p} />
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------------- Classes mod m ---------------- */
const CLASS_COLORS = ['#5b4bdb', '#e0712c', '#1f9e7a', '#d13f6b', '#2f84d6', '#8a6d1d']
function ModClasses({ m, from, to }: { m: number; from: number; to: number }) {
  const nums = Array.from({ length: to - from + 1 }, (_, i) => from + i)
  const mod = (a: number) => ((a % m) + m) % m
  return (
    <div className="w-full">
      <div className="flex flex-wrap gap-1.5 justify-center">
        {nums.map((n) => (
          <span key={n} className="w-9 h-9 rounded-lg flex items-center justify-center text-sm font-mono font-semibold text-white" style={{ background: CLASS_COLORS[mod(n) % CLASS_COLORS.length] }}>{n}</span>
        ))}
      </div>
      <div className="mt-4 grid gap-1.5 text-sm">
        {Array.from({ length: m }, (_, r) => (
          <div key={r} className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full shrink-0" style={{ background: CLASS_COLORS[r % CLASS_COLORS.length] }} />
            <M>{`[${r}] = \\{\\dots, ${nums.filter((n) => mod(n) === r).slice(0, 5).join(', ')}, \\dots\\}`}</M>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------------- Tabela de verdade (calculada automaticamente) ---------------- */
function TruthTable({ vars, cols, highlight }: { vars: string[]; cols: { label: string; expr: string }[]; highlight?: number }) {
  const parsed = cols.map((c) => parse(c.expr))
  const rs = rows(vars)
  return (
    <table className="text-center text-[15px] border-collapse">
      <thead>
        <tr className="border-b-2 border-ink">
          {vars.map((v) => <th key={v} className="px-3 py-1.5 font-normal"><M>{v}</M></th>)}
          {cols.map((c, j) => <th key={j} className={`px-3 py-1.5 font-normal ${j === 0 ? 'border-l border-line' : ''} ${highlight === j ? 'bg-accent/10' : ''}`}><M>{c.label}</M></th>)}
        </tr>
      </thead>
      <tbody>
        {rs.map((env, i) => (
          <tr key={i} className="border-b border-line">
            {vars.map((v) => <td key={v} className="px-3 py-1 font-serif">{env[v] ? 'V' : 'F'}</td>)}
            {parsed.map((p, j) => {
              const val = evaluate(p, env)
              return <td key={j} className={`px-3 py-1 font-serif ${j === 0 ? 'border-l border-line' : ''} ${highlight === j ? 'bg-accent/10 font-semibold' : ''} ${val ? 'text-ink' : 'text-bad'}`}>{val ? 'V' : 'F'}</td>
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Table({ head, rows: rs }: { head: string[]; rows: string[][] }) {
  return (
    <table className="text-[15px] border-collapse">
      <thead><tr className="border-b-2 border-ink">{head.map((h, i) => <th key={i} className="px-3 py-1.5 text-left font-semibold"><Inline text={String(h)} /></th>)}</tr></thead>
      <tbody>{rs.map((r, i) => <tr key={i} className="border-b border-line">{r.map((c, j) => <td key={j} className="px-3 py-1.5 align-top"><Inline text={String(c)} /></td>)}</tr>)}</tbody>
    </table>
  )
}

function Flow({ nodes }: { nodes: string[] }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {nodes.map((n, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="rounded-xl border border-line bg-surface px-3 py-2 text-[15px] shadow-sm"><Inline text={n} /></div>
          {i < nodes.length - 1 && <span className="text-accent text-xl">→</span>}
        </div>
      ))}
    </div>
  )
}

function Boxes({ items }: { items: { label: string; body: string }[] }) {
  return (
    <div className="grid gap-3 w-full sm:grid-cols-2">
      {items.map((it, i) => (
        <div key={i} className="rounded-xl border border-line bg-surface p-3">
          <div className="text-xs uppercase tracking-wider text-accent font-semibold mb-1"><Inline text={it.label} /></div>
          <div className="text-[15px]"><Inline text={it.body} /></div>
        </div>
      ))}
    </div>
  )
}

function Dominoes() {
  const labels = ['P(1)', 'P(2)', 'P(3)', '…', 'P(n)', 'P(n+1)']
  return (
    <svg viewBox="0 0 360 140" className="w-full max-w-[420px] h-auto">
      <line x1="10" y1="118" x2="350" y2="118" stroke="var(--ink-3)" strokeWidth="1.5" />
      {labels.map((l, i) => {
        const x = 30 + i * 56, tilt = i === 0 ? 28 : i === 1 ? 14 : 0
        return (
          <g key={i} transform={`rotate(${tilt} ${x + 9} 118)`}>
            {l !== '…' && <rect x={x} y={48} width={18} height={70} rx={3} fill={i === 0 ? 'var(--accent)' : 'var(--paper)'} stroke="var(--ink)" strokeWidth="1.6" />}
            <text x={x + 9} y={l === '…' ? 90 : 38} textAnchor="middle" fontSize="12" fontFamily="serif" className="fill-ink">{l}</text>
          </g>
        )
      })}
      <text x="180" y="136" textAnchor="middle" fontSize="11" className="fill-ink-3">base: cai a 1.ª · passo: cada uma derruba a seguinte</text>
    </svg>
  )
}

/* ---------------- Árvore semântica (calculada automaticamente) ---------------- */
type TNode = { leaf: true; value: boolean } | { leaf: false; v: string; t: TNode; f: TNode }

function buildTree(expr: ReturnType<typeof parse>, vars: string[], env: Record<string, boolean>, i: number): TNode {
  // o valor já está decidido? (igual para todas as combinações das letras que faltam)
  const rest = vars.slice(i)
  const vals = new Set<boolean>()
  for (const r of rows(rest)) vals.add(evaluate(expr, { ...env, ...r }))
  if (vals.size === 1) return { leaf: true, value: [...vals][0] }
  const v = vars[i]
  return { leaf: false, v, t: buildTree(expr, vars, { ...env, [v]: true }, i + 1), f: buildTree(expr, vars, { ...env, [v]: false }, i + 1) }
}

function countLeaves(n: TNode): number { return n.leaf ? 1 : countLeaves(n.t) + countLeaves(n.f) }
function depth(n: TNode): number { return n.leaf ? 0 : 1 + Math.max(depth(n.t), depth(n.f)) }

export function semTreeClass(expr: string, vars: string[]): 'tautologia' | 'contradição' | 'satisfazível' {
  const p = parse(expr)
  const vs = new Set(rows(vars).map((r) => evaluate(p, r)))
  return vs.size === 2 ? 'satisfazível' : vs.has(true) ? 'tautologia' : 'contradição'
}

function SemTree({ vars, expr, label = 'H' }: { vars: string[]; expr: string; label?: string }) {
  const tree = buildTree(parse(expr), vars, {}, 0)
  const L = countLeaves(tree), D = depth(tree)
  const colW = 74, rowH = 74, W = Math.max(240, L * colW + 20), H = D * rowH + 90
  const items: React.ReactNode[] = []
  let leafIdx = 0
  // devolve o x do nó; desenha recursivamente
  function draw(n: TNode, d: number, key: string): number {
    const y = 34 + d * rowH
    if (n.leaf) {
      const x = 10 + colW / 2 + leafIdx++ * colW
      items.push(
        <g key={key}>
          <rect x={x - 17} y={y - 15} width={34} height={30} rx={8} fill={n.value ? 'color-mix(in oklab, var(--good) 18%, transparent)' : 'color-mix(in oklab, var(--bad) 16%, transparent)'} stroke={n.value ? 'var(--good)' : 'var(--bad)'} strokeWidth="1.8" />
          <text x={x} y={y + 6} textAnchor="middle" fontSize="16" fontWeight="700" fill={n.value ? 'var(--good)' : 'var(--bad)'}>{n.value ? 'V' : 'F'}</text>
        </g>,
      )
      return x
    }
    const xt = draw(n.t, d + 1, key + 't'), xf = draw(n.f, d + 1, key + 'f')
    const x = (xt + xf) / 2
    for (const [cx, val] of [[xt, true], [xf, false]] as const) {
      const cy = y + rowH
      items.push(<line key={key + val} x1={x} y1={y + 9} x2={cx} y2={cy - 16} stroke="var(--ink-3)" strokeWidth="1.6" />)
      items.push(
        <text key={key + val + 'l'} x={(x + cx) / 2 + (val ? -8 : 8)} y={(y + cy) / 2 + 2} textAnchor={val ? 'end' : 'start'} fontSize="12.5" fontFamily="serif" className="fill-ink-2">
          {`${n.v}=${val ? 'V' : 'F'}`}
        </text>,
      )
    }
    items.push(<circle key={key + 'c'} cx={x} cy={y} r={8} fill="var(--accent)" />)
    return x
  }
  draw(tree, 0, 'r')
  const cls = semTreeClass(expr, vars)
  return (
    <div className="w-full flex flex-col items-center">
      <svg viewBox={`0 0 ${W} ${H - 40}`} className="w-full h-auto" style={{ maxWidth: W + 40 }}>{items}</svg>
      <div className="mt-2 text-sm text-ink-2 text-center">
        <M>{`${label}`}</M> é <b className={cls === 'tautologia' ? 'text-good' : cls === 'contradição' ? 'text-bad' : 'text-accent'}>{cls === 'satisfazível' ? 'satisfazível (contingência)' : cls}</b>
        {cls === 'satisfazível' ? ': há folhas V e F.' : cls === 'tautologia' ? ': todas as folhas são V.' : ': todas as folhas são F.'}
      </div>
    </div>
  )
}
