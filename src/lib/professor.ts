/** A12: chamadas da área do professor. Tudo passa por funções do servidor que conferem se a pessoa leciona na turma. */
import { supabase } from '@/lib/conta'
import type { Estado } from '@/lib/pedagogico'
import type { AulaPublica } from '@/lib/aulas/leitor'

export type EncontroResumo = { encontro_id: string; numero: number; data: string }
export type Turma = { turma_id: string; curso: string; ciclo: string | null; horario: string | null; inicio: string | null; fim: string | null; encontros: EncontroResumo[] }
export type PresencaSituacao = 'solicitada' | 'validada' | 'ausente' | 'justificada'
export type LinhaChamada = { user_id: string; nome: string; situacao: PresencaSituacao | null; solicitada_em: string | null; registrada_em: string | null; reposicao: boolean | null; observacao: string | null }
export type LinhaProgresso = { user_id: string; nome: string; aulas: { aula_id: string; numero: number; estado: Estado }[] }
export type AulaDoEncontro = { id: string; numero: number; titulo: string; versao_id: string | null; publicada: boolean }
export type AtividadePresencial = {
  id: string; aula_id: string; codigo: string; titulo: string; tipo: string; obrigatoria: boolean; avaliativa: boolean
  nota_maxima: number | null; permite_recuperacao: boolean; criterios: string | null
}
export type EntregaRegistrada = { atividade_id: string; user_id: string; situacao: string; nota: number | null; nota_recuperacao: number | null; observacao: string | null; apresentado: boolean | null }
export type SituacaoRegistro = 'realizada' | 'aguardando_correcao' | 'corrigida' | 'nao_realizada' | 'recuperada' | 'pendente'
export type AulaProfessor = {
  aula_id: string; curso: string; numero: number; publicada: boolean; formato: 'v2' | 'antigo'; versao?: number; situacao?: string
  conteudo?: AulaPublica
  professor?: Record<string, { minutos?: number; notas?: string; pergunta_para_turma?: string; sinal_de_dificuldade?: string }>
  cronograma?: { inicio?: string; minutos?: number; etapa?: string; atividade?: string }[]
  notas_da_revisao?: string | null
  recursos?: { recurso: string; tipo: string; caminho: string }[]
}

async function rpc<T>(nome: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase!.rpc(nome, args)
  if (error) throw error
  return data as T
}

export const minhasTurmas = () => rpc<Turma[]>('minhas_turmas')
export const chamada = (encontro: string) => rpc<LinhaChamada[]>('chamada', { p_encontro: encontro })
export const registrarPresenca = (encontro: string, user: string, situacao: 'validada' | 'ausente' | 'justificada', reposicao = false, observacao?: string) =>
  rpc<{ situacao: PresencaSituacao; solicitada_em: string | null; registrada_em: string | null }>('registrar_presenca', { p_encontro: encontro, p_user: user, p_situacao: situacao, p_reposicao: reposicao, p_observacao: observacao || null })
export const progressoTurma = (turma: string) => rpc<LinhaProgresso[]>('progresso_turma', { p_turma: turma })
export const aulaProfessor = (aula: string) => rpc<AulaProfessor>('aula_professor', { p_aula: aula })
export const registrarEntrega = (atividade: string, user: string, situacao: SituacaoRegistro, notaV: number | null, observacao?: string, apresentado?: boolean) =>
  rpc<{ situacao: string; nota: number | null; nota_recuperacao: number | null }>('registrar_entrega', {
    p_atividade: atividade, p_user: user, p_situacao: situacao, p_nota: notaV, p_observacao: observacao || null, p_apresentado: apresentado ?? null,
  })

export async function aulasDoEncontro(curso: string, numero: number) {
  const { data, error } = await supabase!.from('aulas').select('id, numero, titulo, versao_id, publicada').eq('curso_id', curso).eq('encontro', numero).order('numero')
  if (error) throw error
  return (data ?? []) as AulaDoEncontro[]
}
export async function atividadesPresenciais(aulas: string[]) {
  if (!aulas.length) return []
  const { data, error } = await supabase!.from('atividades').select('id, aula_id, codigo, titulo, tipo, obrigatoria, avaliativa, nota_maxima, permite_recuperacao, criterios').in('aula_id', aulas).eq('modalidade', 'presencial').order('ordem')
  if (error) throw error
  return (data ?? []) as AtividadePresencial[]
}
export async function entregasDe(atividades: string[]) {
  if (!atividades.length) return []
  const { data, error } = await supabase!.from('entregas').select('atividade_id, user_id, situacao, nota, nota_recuperacao, observacao, apresentado').in('atividade_id', atividades)
  if (error) throw error
  return (data ?? []) as EntregaRegistrada[]
}
export async function urlRecurso(caminho: string) {
  const { data, error } = await supabase!.storage.from('aulas').createSignedUrl(caminho, 3600)
  if (error || !data) throw error ?? new Error('recurso_indisponivel')
  return data.signedUrl
}

/** Situações que a equipe pode registrar, conforme a atividade vale nota ou não (regras de registrar_entrega). */
export function situacoesPara(a: Pick<AtividadePresencial, 'avaliativa' | 'permite_recuperacao'>): { v: SituacaoRegistro; t: string; nota: boolean }[] {
  if (!a.avaliativa) return [{ v: 'realizada', t: 'Realizada', nota: false }, { v: 'nao_realizada', t: 'Não realizada', nota: false }, { v: 'pendente', t: 'Pendente', nota: false }]
  return [
    { v: 'corrigida', t: 'Corrigida (com nota)', nota: true },
    { v: 'aguardando_correcao', t: 'Aguardando correção', nota: false },
    { v: 'nao_realizada', t: 'Não realizada', nota: false },
    ...(a.permite_recuperacao ? [{ v: 'recuperada' as const, t: 'Recuperação (com nota)', nota: true }] : []),
    { v: 'pendente', t: 'Pendente', nota: false },
  ]
}

export function erroDoProfessor(e: unknown): string {
  const m = String((e as { message?: string })?.message ?? e ?? '')
  if (/JWT|sem_login/i.test(m)) return 'Sua sessão terminou. Entre de novo.'
  if (m.includes('sem_acesso')) return 'Você não leciona nesta turma.'
  if (m.includes('aluno_fora_da_turma')) return 'Esta pessoa não está matriculada nesta turma.'
  if (m.includes('atividade_sem_nota')) return 'Esta atividade não vale nota.'
  if (m.includes('falta_nota')) return 'Informe a nota.'
  if (m.includes('atividade_sem_recuperacao')) return 'Esta atividade não tem recuperação.'
  if (/check|nota/.test(m) && /violat|viola/.test(m)) return 'A nota está fora do intervalo permitido.'
  if (/Failed to fetch|NetworkError/i.test(m)) return 'Sem conexão. Nada foi salvo; tente de novo.'
  return 'Não foi possível salvar. Nada foi alterado; tente de novo.'
}

/** Mensagens entre a janela de controle e a janela do telão. Só o que pode ser projetado. */
export type MensagemTelao =
  | { tipo: 'pronto' }
  | { tipo: 'slide'; curso: string; aula: string; indice: number; total: number; titulo: string; texto?: string; imagem?: { url: string; alt: string } }
  | { tipo: 'apagar' }
export { CANAL_TELAO, canalTelao } from '@/lib/aulas/leitor'
