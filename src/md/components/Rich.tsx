import katex from 'katex'
import { Fragment, type ReactNode } from 'react'
import { MACROS } from '../lib/macros'
export { MACROS }

// Renderizador de "texto rico" usado em todo o conteúdo:
// parágrafos (linha em branco), listas "- " ou "1. ", **negrito**, *itálico*,
// $inline$, $$display$$ e > citações (caixas de destaque).

const cache = new Map<string, string>()
export function tex(src: string, display = false): string {
  const k = (display ? 'D' : 'I') + src
  let html = cache.get(k)
  if (!html) {
    html = katex.renderToString(src, { displayMode: display, throwOnError: false, strict: 'ignore', output: 'html', macros: MACROS })
    cache.set(k, html)
  }
  return html
}


export function M({ children, display = false }: { children: string; display?: boolean }) {
  // fórmulas inline compridas: deslizam na horizontal em ecrãs estreitos em vez de partirem o layout
  const long = !display && children.length > 38
  return <span className={display ? 'block my-3 overflow-x-auto overflow-y-hidden' : long ? 'math-long' : ''} dangerouslySetInnerHTML={{ __html: tex(children, display) }} />
}

/** Divide uma linha em pedaços inline: $math$, **bold**, *italic*. */
export function Inline({ text }: { text: string }) {
  const out: ReactNode[] = []
  const re = /\$\$([^$]+)\$\$|\$([^$]+)\$|\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*|`([^`]+)`/g
  let last = 0
  let m: RegExpExecArray | null
  let i = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(<Fragment key={i++}>{text.slice(last, m.index)}</Fragment>)
    if (m[1] !== undefined) out.push(<M key={i++} display>{m[1]}</M>)
    else if (m[2] !== undefined) out.push(<M key={i++}>{m[2]}</M>)
    else if (m[3] !== undefined) out.push(<strong key={i++} className="font-semibold"><Inline text={m[3]} /></strong>)
    else if (m[4] !== undefined) out.push(<em key={i++}><Inline text={m[4]} /></em>)
    else if (m[5] !== undefined) out.push(<code key={i++} className="font-mono text-[0.9em] px-1 py-0.5 rounded bg-sunk">{m[5]}</code>)
    last = re.lastIndex
  }
  if (last < text.length) out.push(<Fragment key={i++}>{text.slice(last)}</Fragment>)
  return <>{out}</>
}

type Blk = { k: 'p'; t: string } | { k: 'ul' | 'ol'; items: string[] } | { k: 'math'; t: string } | { k: 'quote'; t: string }

function blocks(src: string): Blk[] {
  const lines = String(src ?? '').replace(/\r/g, '').split('\n')
  const out: Blk[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) { i++; continue }
    if (line.trim().startsWith('$$')) {
      // bloco de matemática: pode ocupar várias linhas
      let body = line.trim().slice(2)
      if (body.endsWith('$$')) { out.push({ k: 'math', t: body.slice(0, -2) }); i++; continue }
      i++
      while (i < lines.length && !lines[i].trim().endsWith('$$')) { body += '\n' + lines[i]; i++ }
      if (i < lines.length) { body += '\n' + lines[i].trim().slice(0, -2); i++ }
      out.push({ k: 'math', t: body })
      continue
    }
    if (/^\s*[-•]\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && (/^\s*[-•]\s+/.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) {
        if (/^\s*[-•]\s+/.test(lines[i])) items.push(lines[i].replace(/^\s*[-•]\s+/, ''))
        else items[items.length - 1] += ' ' + lines[i].trim()
        i++
      }
      out.push({ k: 'ul', items }); continue
    }
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && (/^\s*\d+[.)]\s+/.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) {
        if (/^\s*\d+[.)]\s+/.test(lines[i])) items.push(lines[i].replace(/^\s*\d+[.)]\s+/, ''))
        else items[items.length - 1] += ' ' + lines[i].trim()
        i++
      }
      out.push({ k: 'ol', items }); continue
    }
    if (line.startsWith('> ')) {
      let t = line.slice(2); i++
      while (i < lines.length && lines[i].startsWith('> ')) { t += ' ' + lines[i].slice(2); i++ }
      out.push({ k: 'quote', t }); continue
    }
    let t = line; i++
    while (i < lines.length && lines[i].trim() && !/^\s*([-•]|\d+[.)])\s+/.test(lines[i]) && !lines[i].trim().startsWith('$$') && !lines[i].startsWith('> ')) { t += ' ' + lines[i].trim(); i++ }
    out.push({ k: 'p', t })
  }
  return out
}

export function Rich({ text, className = '' }: { text: string; className?: string }) {
  return (
    <div className={`rich ${className}`}>
      {blocks(text).map((b, i) => {
        switch (b.k) {
          case 'p': return <p key={i}><Inline text={b.t} /></p>
          case 'math': return <M key={i} display>{b.t}</M>
          case 'quote': return <div key={i} className="border-l-2 border-accent pl-4 text-ink-2 italic"><Inline text={b.t} /></div>
          case 'ul': return <ul key={i}>{b.items.map((it, j) => <li key={j}><Inline text={it} /></li>)}</ul>
          case 'ol': return <ol key={i}>{b.items.map((it, j) => <li key={j}><Inline text={it} /></li>)}</ol>
        }
      })}
    </div>
  )
}

/** Texto simples sem marcação (para pesquisa). */
export function plain(s: string): string {
  return String(s ?? '').replace(/\$\$?([^$]*)\$\$?/g, ' $1 ').replace(/\\[a-zA-Z]+/g, ' ').replace(/[{}*_^`]/g, ' ').replace(/\s+/g, ' ').trim()
}
