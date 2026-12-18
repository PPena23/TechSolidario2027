import { createContext, useContext } from 'react'
import { courses } from '@/data/courses'
import { contact } from '@/data/site'
import { supabase } from '@/lib/conta'

/**
 * Inscrições de verdade para a coordenação. Lê direto do Supabase: as regras do banco
 * só devolvem estes dados para quem está na equipe com o papel de coordenação.
 */

export type Situacao = 'reservada' | 'matriculada' | 'espera' | 'cancelada' | 'concluida'
export type Turma = { id: string; curso_id: string; ciclo: string; inicio: string; horario: string; vagas: number }
export type Pessoa = {
  id: string; nome: string; telefone: string | null; idade: number; responsavel: string | null
  bairro: string | null; cidade: string | null; gmail: string | null; experiencia: string | null; foto_caminho: string | null
}
export type Inscricao = {
  id: string; situacao: Situacao; alfabetizado: boolean; criado_em: string; chamada_em: string | null
  turma: Turma; estudante: Pessoa
  /** Endereço temporário da foto, que é guardada num espaço privado. */
  foto?: string
  /** Lugar na fila, só para quem está na lista de espera. */
  posicao?: number
}

export const ESPERA_ENTRE_BUSCAS = 60_000
export const CHAVE_AVISOS = 'painel.avisos'
export const CHAVE_VISTO = 'painel.visto'

/* ---------- Leitura ---------- */

export async function buscar(): Promise<{ turmas: Turma[]; inscricoes: Omit<Inscricao, 'foto'>[] }> {
  const t = await supabase!.from('turmas').select('id, curso_id, ciclo, inicio, horario, vagas').order('inicio')
  if (t.error) throw t.error
  const todas = (t.data ?? []) as Turma[]
  // O ciclo mais recente é o que está com inscrições.
  const ciclo = todas.map((x) => x.ciclo).sort().at(-1)
  const turmas = todas.filter((x) => x.ciclo === ciclo)
  if (!turmas.length) return { turmas, inscricoes: [] }
  const i = await supabase!
    .from('inscricoes')
    .select('id, situacao, alfabetizado, criado_em, chamada_em, turma_id, estudante:estudantes(id, nome, telefone, idade, responsavel, bairro, cidade, gmail, experiencia, foto_caminho)')
    .in('turma_id', turmas.map((x) => x.id))
    .order('criado_em')
  if (i.error) throw i.error
  const porId = new Map(turmas.map((x) => [x.id, x]))
  const fila = new Map<string, number>()
  const inscricoes = ((i.data ?? []) as unknown as (Omit<Inscricao, 'turma' | 'estudante'> & { turma_id: string; estudante: Pessoa | Pessoa[] })[])
    .filter((r) => r.estudante)
    .map(({ turma_id, estudante, ...r }) => {
      const posicao = r.situacao === 'espera' ? (fila.get(turma_id) ?? 0) + 1 : undefined
      if (posicao) fila.set(turma_id, posicao)
      return { ...r, turma: porId.get(turma_id)!, estudante: Array.isArray(estudante) ? estudante[0] : estudante, posicao }
    })
  return { turmas, inscricoes }
}

/** Fotos privadas: o banco entrega um endereço que vale por uma hora. Guardamos para não piscar. */
export type Assinada = { url: string; ate: number }
export async function assinar(caminhos: string[], guardadas: Map<string, Assinada>) {
  const agora = Date.now()
  const faltam = caminhos.filter((c) => (guardadas.get(c)?.ate ?? 0) < agora + 5 * 60_000)
  if (!faltam.length) return
  const { data } = await supabase!.storage.from('fotos').createSignedUrls(faltam, 3600)
  for (const f of data ?? []) if (f.path && f.signedUrl) guardadas.set(f.path, { url: f.signedUrl, ate: agora + 3600_000 })
}

/* ---------- Alterações ---------- */

function traduzir(e: { message?: string; code?: string } | null): string {
  const m = e?.message ?? ''
  if (m.includes('turma_cheia')) return 'A turma já está com todas as vagas ocupadas. Marque uma desistência antes.'
  if (m.includes('falta_gmail')) return 'Falta o Gmail. Informe o Gmail antes de confirmar a matrícula.'
  if (e?.code === '23505') return 'Este Gmail já está no cadastro de outra pessoa.'
  if (e?.code === '23514') return 'Use um endereço que termine em @gmail.com.'
  return 'Não conseguimos salvar. Confira a internet e tente de novo.'
}

export async function mudarSituacao(id: string, situacao: Situacao) {
  const { data, error } = await supabase!.from('inscricoes').update({ situacao }).eq('id', id).select('id')
  if (error) throw new Error(traduzir(error))
  if (!data?.length) throw new Error('Sua conta não tem permissão para alterar inscrições.')
}

export const gmailValido = (g: string) => /^[^@\s]+@gmail\.com$/i.test(g.trim())

export async function salvarGmail(estudante: string, gmail: string) {
  const { data, error } = await supabase!.from('estudantes').update({ gmail: gmail.trim().toLowerCase() }).eq('id', estudante).select('id')
  if (error) throw new Error(traduzir(error))
  if (!data?.length) throw new Error('Sua conta não tem permissão para alterar cadastros.')
}

/* ---------- Textos ---------- */

export const curso = (slug: string) => courses.find((c) => c.slug === slug)
const primeiro = (nome: string) => nome.trim().split(/\s+/)[0]
const dia = (iso: string) => new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`))
export const quando = (iso: string) => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }).format(new Date(iso)).replace(',', ' às')

export function telefone(t: string | null) {
  if (!t) return ''
  return t.length === 11 ? `(${t.slice(0, 2)}) ${t.slice(2, 7)}-${t.slice(7)}` : `(${t.slice(0, 2)}) ${t.slice(2, 6)}-${t.slice(6)}`
}

export function rotulo(i: Inscricao) {
  if (i.situacao === 'reservada') return i.chamada_em ? 'Chamada da espera' : 'Vaga reservada'
  if (i.situacao === 'matriculada') return 'Confirmada'
  if (i.situacao === 'espera') return 'Lista de espera'
  if (i.situacao === 'cancelada') return 'Desistiu'
  return 'Concluiu'
}

/** Menor de idade: a conversa é com quem é responsável. */
export function mensagem(i: Inscricao) {
  const e = i.estudante
  const menor = e.idade < 18 && e.responsavel
  const ola = `Olá, ${primeiro(menor ? e.responsavel! : e.nome)}! Aqui é a equipe do Tech Solidário.`
  const de = menor ? `a inscrição de ${primeiro(e.nome)}` : 'a sua inscrição'
  const c = curso(i.turma.curso_id)?.short ?? i.turma.curso_id
  const aula = `As aulas começam ${dia(i.turma.inicio)}, ${i.turma.horario.replace(/^[^,]+,\s*/, 'das ')}, na ${contact.place}.`
  const gmail = e.gmail ? '' : ' Se ainda não houver conta do Google, ajudamos a criar no primeiro dia.'
  if (i.situacao === 'reservada' && i.chamada_em) return `${ola} Abriu uma vaga no curso ${c} e ela é ${menor ? `de ${primeiro(e.nome)}` : 'sua'}. ${aula}${gmail} Pode confirmar a presença respondendo esta mensagem?`
  if (i.situacao === 'reservada') return `${ola} Recebemos ${de} no curso ${c} e a vaga está reservada. ${aula}${gmail} Pode confirmar a presença respondendo esta mensagem?`
  if (i.situacao === 'espera') return `${ola} Recebemos ${de} no curso ${c}. As vagas já foram preenchidas, então ${menor ? `${primeiro(e.nome)} está` : 'você está'} na lista de espera, em ${i.posicao}º lugar. Se abrir uma vaga, avisamos por aqui.`
  if (i.situacao === 'matriculada') return `${ola} A matrícula ${menor ? `de ${primeiro(e.nome)} ` : ''}no curso ${c} está confirmada. ${aula} Até lá!`
  return `${ola} `
}

export const linkWhatsApp = (i: Inscricao) => `https://wa.me/55${i.estudante.telefone}?text=${encodeURIComponent(mensagem(i))}`

/** Quem ainda precisa receber mensagem: muda quando a situação muda. */
export const chaveAviso = (i: Inscricao) => `${i.id}:${i.situacao}${i.chamada_em ? ':chamada' : ''}`
export const precisaAviso = (i: Inscricao) => i.situacao === 'reservada' || i.situacao === 'espera'

/* ---------- Dados compartilhados pelo painel ---------- */

export type Estado = { estado: 'carregando' | 'pronto' | 'erro'; turmas: Turma[]; inscricoes: Inscricao[]; em?: Date }
export type Painel = Estado & {
  recarregar: () => Promise<void>
  avisadoEm: (i: Inscricao) => string | undefined
  marcarAvisado: (i: Inscricao) => void
  pendentes: number
  /** Guarda a inscrição mais nova já vista na página de inscrições. */
  marcarVisto: () => void
}

export const Contexto = createContext<Painel | null>(null)
export const ultimaVista = () => { try { return localStorage.getItem(CHAVE_VISTO) } catch { return null } }
export const usePainel = () => useContext(Contexto)

export function lerAvisos(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(CHAVE_AVISOS) ?? '{}') as Record<string, string> } catch { return {} }
}

export const faltaAvisar = (p: Painel, i: Inscricao) => precisaAviso(i) && !p.avisadoEm(i)
