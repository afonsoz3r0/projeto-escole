// As disciplinas do site. Cada uma vive em /<id>/… e tem a sua cor (ver .disc-<id> em index.css).
export type DiscId = 'am' | 'md' | 'alga'
export interface Disciplina {
  id: DiscId
  sigla: string
  nome: string
  /** frase curta para o cartão da página inicial */
  resumo: string
  /** gradiente do cartão */
  fundo: string
  emoji: string
  pronta: boolean
}

export const DISCIPLINAS: Disciplina[] = [
  { id: 'am', sigla: 'AM', nome: 'Análise Matemática', resumo: 'Funções de uma variável (cap. 1) e cálculo diferencial em ℝⁿ (cap. 5). Teste A.', fundo: 'radial-gradient(130% 120% at 0% 0%, #12a08c 0%, #0b5e54 55%, #062f2a 100%)', emoji: '∫', pronta: true },
  { id: 'md', sigla: 'MD', nome: 'Matemática Discreta', resumo: 'Conjuntos, relações, lógica, demonstrações e indução. Frequência e exames resolvidos.', fundo: 'radial-gradient(130% 120% at 0% 0%, #8b7cff 0%, #4b3bc4 55%, #221a63 100%)', emoji: '∩', pronta: true },
  { id: 'alga', sigla: 'ALGA', nome: 'Álgebra Linear e Geometria Analítica', resumo: 'Matrizes, sistemas, determinantes, espaços vetoriais, aplicações lineares e geometria analítica.', fundo: 'radial-gradient(130% 120% at 0% 0%, #4ea3ff 0%, #1f5fbf 55%, #0d2a5c 100%)', emoji: '⊞', pronta: false },
]

export const discById = (id: string | undefined) => DISCIPLINAS.find((d) => d.id === id)
/** A disciplina do endereço atual ("/md/tema/x" → md). */
export function discFromPath(pathname: string): Disciplina | undefined {
  return discById(pathname.split('/')[1])
}
