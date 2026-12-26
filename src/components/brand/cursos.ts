/** Cor de apoio de cada curso (doc 11, seção 3). A cor é só fundo; o texto perto dela continua em tinta. */
export type CursoArte = 'informatica-do-zero' | 'programacao-do-zero' | 'criacao-de-sites' | 'aplicativos-ia-e-automacao'

export const apoioCurso: Record<CursoArte, string> = {
  'informatica-do-zero': 'bg-curso-informatica',
  'programacao-do-zero': 'bg-curso-programacao',
  'criacao-de-sites': 'bg-curso-sites',
  'aplicativos-ia-e-automacao': 'bg-curso-aplicativos',
}

export const corDoCurso = (slug: string) => apoioCurso[slug as CursoArte] ?? 'bg-brand-tint'

/** A mesma cor como borda (escrita por extenso para o Tailwind encontrar a classe). */
const bordaCurso: Record<CursoArte, string> = {
  'informatica-do-zero': 'border-curso-informatica',
  'programacao-do-zero': 'border-curso-programacao',
  'criacao-de-sites': 'border-curso-sites',
  'aplicativos-ia-e-automacao': 'border-curso-aplicativos',
}
export const bordaDoCurso = (slug: string) => bordaCurso[slug as CursoArte] ?? 'border-brand-tint'
