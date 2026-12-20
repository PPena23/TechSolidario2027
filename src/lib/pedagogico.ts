/** Textos e formatos das regras pedagógicas (o cálculo é todo feito no banco). */

export type Estado = 'bloqueada' | 'disponivel' | 'em_andamento' | 'aguardando_avaliacao' | 'concluida' | 'recuperacao_pendente'

/** Uma linha de `meu_progresso`: o estado de uma aula publicada para o aluno. */
export type ProgressoAula = {
  aula_id: string; numero: number; titulo: string; encontro: number; data: string | null
  presenca: Presenca | null; solicitada_em: string | null; iniciada_em: string | null; concluida_em: string | null
  liberada_excecao: boolean; obrigatorias: number; entregues: number; aguardando: number; recuperar: number; estado: Estado
}
export type Presenca = 'solicitada' | 'validada' | 'ausente' | 'justificada'
export type SituacaoEntrega = 'pendente' | 'entregue' | 'corrigida' | 'recuperada' | 'nao_entregue'

export type Atividade = {
  id: string; codigo: string; ordem: number; titulo: string; instrucoes: string | null
  modalidade: 'presencial' | 'online'; tipo: string; obrigatoria: boolean; avaliativa: boolean
  nota_maxima: number | null; categoria: string | null; peso: number; criterios: string | null
  prazo_dias: number | null; tentativas: number; correcao: 'automatica' | 'manual'; permite_recuperacao: boolean
}
export type Entrega = { atividade_id: string; situacao: SituacaoEntrega; nota: number | null; nota_recuperacao: number | null; tentativas: number; entregue_em: string | null }

export const estadoTexto: Record<Estado, string> = {
  bloqueada: 'Bloqueada',
  disponivel: 'Disponível',
  em_andamento: 'Em andamento',
  aguardando_avaliacao: 'Aguardando avaliação',
  concluida: 'Concluída',
  recuperacao_pendente: 'Recuperação pendente',
}
export const estadoCor: Record<Estado, string> = {
  bloqueada: 'bg-muted text-muted-foreground',
  disponivel: 'bg-brand-tint text-brand-strong',
  em_andamento: 'bg-amber-100 text-amber-900',
  aguardando_avaliacao: 'bg-sky-100 text-sky-900',
  concluida: 'bg-emerald-100 text-emerald-900',
  recuperacao_pendente: 'bg-red-100 text-red-900',
}
export const presencaTexto: Record<Presenca, string> = {
  solicitada: 'Confirmada por você, aguardando o professor',
  validada: 'Presença validada',
  ausente: 'Falta',
  justificada: 'Ausência justificada',
}
export const entregaTexto: Record<SituacaoEntrega, string> = {
  pendente: 'Pendente',
  entregue: 'Entregue, aguardando correção',
  corrigida: 'Corrigida',
  recuperada: 'Recuperada',
  nao_entregue: 'Não entregue',
}
export const categoriaTexto: Record<string, string> = {
  presencial: 'Exercícios e avaliações presenciais',
  projeto: 'Projeto final',
  participacao: 'Participação e frequência',
  online: 'Atividades e avaliações online',
}
export const tipoTexto: Record<string, string> = {
  exercicio: 'Exercício', questionario: 'Questionário', prova: 'Prova', projeto: 'Projeto', desafio: 'Desafio',
  participacao: 'Participação', diagnostico: 'Diagnóstico', treino: 'Treino',
}

/** Hoje no fuso de Brasília, no formato do banco (AAAA-MM-DD). */
export const hojeSP = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
/** 2027-01-13 → 13/01/2027 */
export const dia = (s?: string | null) => (s ? s.slice(0, 10).split('-').reverse().join('/') : '')
/** Data e hora de Brasília: 13/01/2027 às 19:20 */
export const diaHora = (s?: string | null) => (s ? new Date(s).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', ' às') : '')
/** Soma dias a uma data AAAA-MM-DD. */
export const maisDias = (s: string, n: number) => { const d = new Date(`${s}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
/** Nota no padrão brasileiro: 7,5 */
export const nota = (v?: number | string | null) => (v === null || v === undefined || v === '' ? '' : Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 }))
export const pct = (v?: number | string | null) => (v === null || v === undefined ? '' : `${Math.round(Number(v) * 100)}%`)

/** Mensagens das recusas do banco. */
export function erroDoBanco(e: unknown) {
  const m = String((e as { message?: string })?.message ?? '')
  if (m.includes('fora_do_dia')) return 'A presença só pode ser confirmada no dia do encontro.'
  if (m.includes('aula_bloqueada')) return 'Esta aula ainda está bloqueada.'
  if (m.includes('sem_tentativas')) return 'Você já usou todas as tentativas desta atividade.'
  if (m.includes('resposta_vazia')) return 'Escreva sua resposta antes de entregar.'
  if (m.includes('sem_encontro')) return 'Esta aula não tem encontro marcado. Fale com a equipe.'
  return 'Não conseguimos registrar agora. Tente de novo em instantes.'
}
