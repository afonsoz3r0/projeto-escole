// Tipos do conteúdo. Cada tema vive num ficheiro YAML em content/temas/.
// Texto "rico": parágrafos separados por linha em branco, listas com "- ",
// **negrito**, *itálico*, $matemática inline$ e $$matemática em destaque$$.

export type Diagram =
  | { type: 'venn2'; shade: string[]; labels?: [string, string]; universe?: string; caption?: string }
  | { type: 'venn3'; shade: string[]; labels?: [string, string, string]; universe?: string; caption?: string }
  | { type: 'digraph'; nodes: string[]; edges: [string, string][]; caption?: string }
  | { type: 'bipartite'; left: string[]; right: string[]; edges: [string, string][]; leftLabel?: string; rightLabel?: string; caption?: string }
  | { type: 'matrix'; name?: string; rows?: string[]; cols?: string[]; data: number[][]; highlight?: [number, number][]; caption?: string }
  | { type: 'hasse'; nodes: { id: string; x: number; y: number }[]; edges: [string, string][]; caption?: string }
  | { type: 'partition'; parts: string[]; universe?: string; caption?: string }
  | { type: 'modclasses'; m: number; from?: number; to?: number; caption?: string }
  | { type: 'truthtable'; vars: string[]; cols: { label: string; expr: string }[]; highlight?: number; caption?: string }
  | { type: 'table'; head: string[]; rows: string[][]; caption?: string }
  | { type: 'flow'; nodes: string[]; caption?: string }
  | { type: 'dominoes'; caption?: string }
  | { type: 'boxes'; items: { label: string; body: string }[]; caption?: string }
  | { type: 'graph'; nodes: { id: string; x: number; y: number; color?: number }[]; edges: (string | number)[][]; directed?: boolean; highlight?: string[][]; caption?: string }
  | { type: 'semtree'; vars: string[]; expr: string; label?: string; caption?: string }

export interface Block {
  kind: 'def' | 'theorem' | 'note' | 'extra' | 'example'
  title?: string
  body: string
  diagram?: Diagram
}

export interface Step {
  title?: string
  body: string
  why: string
  diagram?: Diagram
}

export type Question =
  | { type?: 'mc'; q: string; options: string[]; correct: number; explain: string }
  | { type: 'input'; q: string; answer: string[]; explain: string; placeholder?: string }

export interface Exercise {
  id: string
  level: 1 | 2 | 3
  source?: string
  statement: string
  diagram?: Diagram
  hint1: string
  hint2: string
  solution: string[]
  answer?: string
  /** Diagrama mostrado no fim da resolução (ex.: tabela de verdade completa). */
  solutionDiagram?: Diagram
  /** Valor "máquina" verificado pelo scripts/verify.py (opcional). */
  value?: unknown
}

export interface Topic {
  id: string
  order: number
  title: string
  short: string
  part: string
  slides: string
  minutes: number
  oneLiner: string
  intuition: { analogy: string; diagram?: Diagram; caption?: string }
  formal: Block[]
  example: { statement: string; diagram?: Diagram; steps: Step[]; answer: string }
  mistakes: { wrong: string; right: string }[]
  notebook: string[]
  quiz: Question[]
  /** Perguntas extra que só aparecem no modo exame. */
  bank?: Question[]
  exercises: Exercise[]
}

export interface FormulaSection {
  title: string
  topic?: string
  items: { label?: string; tex: string }[]
}

export interface Top10Item {
  rank: number
  title: string
  why: string
  topic: string
  exercise: string
  pattern: string
}

export interface PlanStep {
  week: string
  title: string
  topics: string[]
  goal: string
}

export interface SymbolItem {
  tex?: string
  nome: string
  significado: string
  exemplo?: string
  re?: string
}
export interface SymbolGroup { grupo: string; itens: SymbolItem[] }

export interface Card { frente: string; verso: string; truque?: string }
export interface Deck { tema: string; cartoes: Card[] }

/* ---------- Zona Frequência ---------- */
export interface FreqAlinea {
  n: string
  cot: number
  tema?: string
  enunciado: string
  diagram?: Diagram
  dica?: string
  resolucao: string[]
  resposta?: string
  solutionDiagram?: Diagram
  value?: unknown
}
export interface FreqQuestao { n: string; contexto?: string; diagram?: Diagram; alineas: FreqAlinea[] }
export interface Prova { id: string; titulo: string; data: string; duracao: string; oficial: boolean; somaCot?: number; aviso?: string; questoes: FreqQuestao[] }
export interface FreqAnalise { tipo: string; media: number; saiu: string; detalhe: string; temas: string[]; receita: string }
export interface Frequencias {
  exame: { titulo: string; data: string; duracao: string; regras: string[] }
  analise: FreqAnalise[]
  provas: Prova[]
}

/* ---------- Foco: o que estudar primeiro e o que precisas antes ---------- */
export interface FocoTema {
  id: string
  /** 1 = vale mais pontos · 2 = sai sempre, vale menos · 3 = base (precisas para os outros) · 4 = não sai nesta frequência */
  nivel: 1 | 2 | 3 | 4
  porque: string
  minimo: string[]
  precisa: { id: string; porque: string }[]
}
export interface Foco {
  intro: string
  niveis: { nivel: number; nome: string; desc: string }[]
  temas: FocoTema[]
  hoje: { titulo: string; tempo: string; temas: string[]; receitas?: string[]; faz: string }[]
}

/* ---------- Receitas de cálculo ---------- */
export interface ReceitaPasso { titulo: string; faz: string; porque: string; armadilha?: string }
export interface ReceitaExemplo { enunciado: string; diagram?: Diagram; passos: Step[]; resposta: string; solutionDiagram?: Diagram }
export interface Receita {
  id: string
  titulo: string
  tema: string
  quando: string
  frase: string
  cola?: string
  colaDiagram?: Diagram
  passos: ReceitaPasso[]
  exemplos: ReceitaExemplo[]
  checklist: string[]
  treino?: Question[]
  exercicios?: string[]
  value?: unknown
}
