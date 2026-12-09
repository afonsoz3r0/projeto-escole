// Tipos do conteúdo. Cada tema vive num ficheiro YAML em content/temas/.
// Texto "rico": parágrafos separados por linha em branco, listas com "- ",
// **negrito**, *itálico*, $matemática inline$ e $$matemática em destaque$$.

/** Uma curva y = f(x) num gráfico. */
export interface PlotFn { expr: string; label?: string; color?: 'accent' | 'accent2' | 'ink' | 'good' | 'bad' | 'warn'; dashed?: boolean; from?: number; to?: number }
export interface PlotPoint { x: number; y: number; label?: string; open?: boolean }

export type Diagram =
  /** Gráfico de funções de uma variável. */
  | { type: 'plot'; x: [number, number]; y: [number, number]; fns: PlotFn[]; points?: PlotPoint[]; vlines?: { x: number; label?: string }[]; hlines?: { y: number; label?: string }[]; ticks?: { x?: [number, string][]; y?: [number, string][] }; caption?: string }
  /** Domínio no plano: pinta os pontos que cumprem TODAS as condições. As curvas (F(x,y)=0) desenham a fronteira. */
  | { type: 'region'; x: [number, number]; y: [number, number]; conds: string[]; curves?: { expr: string; dashed?: boolean; label?: string; at?: [number, number] }[]; points?: PlotPoint[]; caption?: string }
  /** Linhas de nível de f(x,y) (e, opcionalmente, setas como o gradiente). */
  | { type: 'contour'; x: [number, number]; y: [number, number]; expr: string; levels: number[]; arrows?: { x: number; y: number; dx: number; dy: number; label?: string }[]; points?: PlotPoint[]; caption?: string }
  /** Quadro de sinais / variação. "xs" são os pontos; cada linha tem 2·xs−1 células (intervalo, ponto, intervalo, …). */
  | { type: 'signs'; xs: string[]; rows: { label: string; cells: string[] }[]; caption?: string }
  | { type: 'table'; head: string[]; rows: string[][]; caption?: string }
  | { type: 'boxes'; items: { label: string; body: string }[]; caption?: string }
  | { type: 'flow'; nodes: string[]; caption?: string }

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
  solutionDiagram?: Diagram
  /** Valor "máquina" verificado pelo scripts/verify.py (opcional). */
  value?: unknown
}

/** O método (receita) do tema, passo a passo. */
export interface MethodStep { titulo: string; faz: string; porque?: string; armadilha?: string }

export interface Topic {
  id: string
  order: number
  /** capítulo (AM: 1 ou 5; ALGA: 1 a 5) */
  chapter: number
  section: string
  title: string
  short: string
  minutes: number
  /** Quanto costuma valer nos testes (texto curto, ex.: "≈ 3 valores"). */
  peso?: string
  oneLiner: string
  intuition: { analogy: string; diagram?: Diagram }
  theory: Block[]
  method?: { quando: string; passos: MethodStep[] }
  example: { statement: string; diagram?: Diagram; steps: Step[]; answer: string; finalDiagram?: Diagram }
  mistakes: { wrong: string; right: string }[]
  quiz: Question[]
  exercises: Exercise[]
}

export interface FormulaSection { title: string; topic?: string; items: { label?: string; tex: string }[] }

/* ---------- Testes ---------- */
export interface ProvaAlinea {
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
export interface ProvaQuestao { n: string; contexto?: string; diagram?: Diagram; alineas: ProvaAlinea[] }
export interface Prova {
  id: string
  titulo: string
  tipo: 'simulacao' | 'antiga'
  origem?: string
  data: string
  duracao: string
  aviso?: string
  questoes: ProvaQuestao[]
}
export interface Provas {
  teste: { titulo: string; data: string; duracao: string; materia: string; regras: string[] }
  provas: Prova[]
}

/* ---------- Plano de estudo ---------- */
export interface PlanoSessao {
  id: string
  titulo: string
  tempo: string
  temas: string[]
  objetivo: string
  tarefas: string[]
  prova?: string
}
export interface Plano { intro: string; sessoes: PlanoSessao[]; dicas: string[] }

/* ---------- Zona "Decorar" ---------- */
export interface Cartao { id: string; frente: string; verso: string }
export interface DecorarSecao {
  id: string
  titulo: string
  emoji: string
  porque: string
  tabela?: { cab: string[]; linhas: string[][] }
  formulas?: { label?: string; tex: string }[]
  truques: { titulo: string; texto: string }[]
  cartoes: Cartao[]
}

/* ---------- Zona "Exercícios dos professores" ---------- */
export interface ProfExercicio { n: string; tema: string; ids: string[]; nota?: string }
export interface Professores { intro: string; fichas: { titulo: string; exercicios: ProfExercicio[] }[] }
