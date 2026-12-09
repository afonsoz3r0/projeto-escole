import { parse } from 'yaml'
import type { Topic } from '../lib/types'
import type { Fonte } from '../pages/TopicPage'

// Temas de Álgebra Linear e Geometria Analítica: basta criar um .yaml em content/alga/temas/.
// Os ids dos temas começam por "alga-" para não se repetirem com os das outras disciplinas.
const files = import.meta.glob('../../content/alga/temas/*.yaml', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

export const contentErrors: string[] = []
export const topics: Topic[] = Object.entries(files)
  .flatMap(([file, raw]) => {
    try { return [parse(raw) as Topic] } catch (e) {
      contentErrors.push(`alga/${file.split('/').pop()}: ${(e as Error).message.split('\n')[0]}`)
      return []
    }
  })
  .sort((a, b) => a.order - b.order)

/** Os capítulos da sebenta. "pronto" = já tem temas no site. */
export const chapters = [
  { n: 1, title: 'Sistemas de equações lineares. Matrizes', short: 'Cap. 1 · Sistemas e matrizes' },
  { n: 2, title: 'Determinantes e suas aplicações', short: 'Cap. 2 · Determinantes' },
  { n: 3, title: 'Espaços e subespaços vetoriais', short: 'Cap. 3 · Espaços vetoriais' },
  { n: 4, title: 'Aplicações lineares', short: 'Cap. 4 · Aplicações lineares' },
  { n: 5, title: 'Geometria analítica', short: 'Cap. 5 · Geometria analítica' },
].map((c) => ({ ...c, pronto: topics.some((t) => t.chapter === c.n) }))

export const ALGA: Fonte = { topics, chapters, base: '/alga', lembrar: false }
