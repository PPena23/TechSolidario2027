/**
 * Regras puras do leitor de aulas v2 (sem React e sem Supabase), para testar no Node.
 * O conteúdo chega do servidor já sem o gabarito, as notas do professor e o cronograma.
 */

export type Experiencia = 'telao' | 'presencial' | 'celular'

export type ConteudoEtapa = { titulo?: string; texto?: string; texto_falado?: string; dica?: string; recurso?: string }

export type Interacao = {
  modo: 'escolha' | 'verdadeiro_falso' | 'ordenar' | 'associar' | 'tocar_na_imagem'
  enunciado: string
  itens?: string[]
  pares?: [string, string][]
  resposta?: unknown
  feedback_certo?: string
  feedback_errado?: string
}

export type EtapaV2 = {
  id: string
  tipo: string
  titulo: string
  experiencias: Experiencia[]
  rotulo?: string
  texto?: string
  texto_falado?: string
  dica?: string
  recurso?: string
  opcional?: boolean
  habilidades?: string[]
  variantes?: Partial<Record<Experiencia, ConteudoEtapa>>
  video?: { youtube: string; inicio?: number; fim?: number; legendado?: boolean; transcricao?: string }
  interacao?: Interacao
  codigo?: { linguagem: string; exemplo: string; resultado_esperado?: string; executavel?: boolean }
  votacao?: { pergunta: string; opcoes: string[]; revelacao?: string }
  simulador?: { recurso: string; cena: string; meta?: string; feedback_meta?: string }
  atividade?: string
  questionario?: string
  alternativa_celular?: ConteudoEtapa
  reposicao_no_laboratorio?: boolean
}

export type QuestaoPublica = { enunciado: string; alternativas: string[]; habilidade?: string; recurso?: string }
export type QuestionarioPublico = {
  id: string; proposito: 'revisao' | 'diagnostico' | 'avaliacao'; conta_nota?: boolean; atividade?: string
  experiencias?: Experiencia[]; tentativas?: number; mostrar_explicacao?: 'depois_de_cada' | 'no_fim' | 'nunca'
  questoes: QuestaoPublica[]
}
export type RecursoPublico = { id: string; tipo: string; arquivo: string; alt?: string; descricao_longa?: string; decorativa?: boolean; credito?: string }

export type AulaPublica = {
  chave: string; curso: string; numero: number; titulo: string; subtitulo?: string
  objetivos?: string[]; etapas: EtapaV2[]; questionarios?: QuestionarioPublico[]
  recursos?: RecursoPublico[]; dicionario?: { termo: string; definicao: string }[]
}

/** A etapa como aparece numa experiência: os campos da variante substituem os da etapa; o que a variante não traz continua valendo. */
export function vista(etapa: EtapaV2, exp: Experiencia): EtapaV2 {
  const v = etapa.variantes?.[exp]
  if (!v) return etapa
  const limpo = Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined && x !== null && x !== ''))
  return { ...etapa, ...limpo }
}

/** Etapas daquela experiência, na ordem do arquivo, já com a variante aplicada. */
export function etapasDa(aula: Pick<AulaPublica, 'etapas'>, exp: Experiencia): EtapaV2[] {
  return (aula.etapas ?? []).filter((e) => e.experiencias?.includes(exp)).map((e) => vista(e, exp))
}

/** Etapa como o aluno a vê. `soLaboratorio`: feita na sala; quem está no celular faz depois no laboratório. */
export type EtapaAluno = EtapaV2 & { alternativa?: boolean; soLaboratorio?: boolean }

/**
 * Etapas para o aluno. No celular, uma etapa só de laboratório aparece pela `alternativa_celular`
 * ou, sem ela, como aviso de reposição no laboratório (regra R3: ninguém fica sem a etapa).
 */
export function etapasDoAluno(aula: Pick<AulaPublica, 'etapas'>, exp: 'presencial' | 'celular'): EtapaAluno[] {
  const out: EtapaAluno[] = []
  for (const e of aula.etapas ?? []) {
    if (e.experiencias?.includes(exp)) { out.push(vista(e, exp)); continue }
    if (exp !== 'celular' || !e.experiencias?.includes('presencial')) continue
    if (e.alternativa_celular) {
      const alt = Object.fromEntries(Object.entries(e.alternativa_celular).filter(([, x]) => x))
      out.push({ ...e, ...alt, alternativa: true })
    } else if (e.reposicao_no_laboratorio) out.push({ ...e, soLaboratorio: true })
  }
  return out
}

/** Onde o aluno recomeça: a última etapa vista, se ela existe nesta experiência; senão, a primeira. */
export function indiceInicial(etapas: EtapaV2[], ultima?: string | null): number {
  if (!ultima) return 0
  const i = etapas.findIndex((e) => e.id === ultima)
  return i < 0 ? 0 : i
}

export type ProgressoEtapa = { etapa: string; vista_em?: string | null; concluida_em?: string | null }

/** Conta só o que o servidor confirmou como concluído. Etapas opcionais não entram no total. */
export function contagem(etapas: EtapaV2[], progresso: ProgressoEtapa[]) {
  const feitas = new Set(progresso.filter((p) => p.concluida_em).map((p) => p.etapa))
  const vistas = new Set(progresso.map((p) => p.etapa))
  const exigidas = etapas.filter((e) => !e.opcional)
  const concluidas = exigidas.filter((e) => feitas.has(e.id)).length
  return {
    concluidas,
    total: exigidas.length,
    vistas: etapas.filter((e) => vistas.has(e.id)).length,
    porcentagem: exigidas.length ? Math.round((concluidas / exigidas.length) * 100) : 0,
    tudo: exigidas.length > 0 && concluidas === exigidas.length,
    situacao: (id: string): 'concluida' | 'vista' | 'nova' => (feitas.has(id) ? 'concluida' : vistas.has(id) ? 'vista' : 'nova'),
  }
}

/** Confere uma interação de treino (sem nota) no próprio aparelho. Modos sem regra clara devolvem null: só mostra o feedback. */
export function conferirInteracao(i: Interacao, resposta: unknown): boolean | null {
  switch (i.modo) {
    case 'escolha': return typeof i.resposta === 'number' ? resposta === i.resposta : null
    case 'verdadeiro_falso': return typeof i.resposta === 'boolean' ? resposta === i.resposta : null
    case 'ordenar':
      return Array.isArray(i.resposta) && Array.isArray(resposta)
        ? i.resposta.length === resposta.length && i.resposta.every((x, k) => x === resposta[k]) : null
    case 'associar':
      // Cada item da esquerda escolhe um da direita; certo quando cada um aponta para o seu par original.
      return Array.isArray(resposta) && i.pares ? i.pares.every((_, k) => resposta[k] === k) : null
    default: return null
  }
}

export type AreaAlvo = { x: number; y: number; raio: number }

/**
 * tocar_na_imagem (contrato combinado em 22/12): x e y em % (0 a 100, origem no canto superior esquerdo);
 * raio em % da menor dimensão da imagem desenhada. Acerta quando a distância ao centro é menor ou igual ao raio.
 */
export function acertouArea(toqueX: number, toqueY: number, largura: number, altura: number, alvo: AreaAlvo): boolean {
  if (largura <= 0 || altura <= 0) return false
  if (toqueX < 0 || toqueX > largura || toqueY < 0 || toqueY > altura) return false
  const raio = (Math.min(largura, altura) * alvo.raio) / 100
  return Math.hypot(toqueX - (largura * alvo.x) / 100, toqueY - (altura * alvo.y) / 100) <= raio
}

export const ehArea = (r: unknown): r is AreaAlvo => {
  const a = r as AreaAlvo
  return !!a && typeof a === 'object' && [a.x, a.y, a.raio].every((n) => typeof n === 'number' && Number.isFinite(n))
    && a.x >= 0 && a.x <= 100 && a.y >= 0 && a.y <= 100 && a.raio > 0 && a.raio <= 100
}

/** Uma tela do telão: só o que pode ser projetado. Nada de notas do professor, gabarito ou nomes. */
export type SlideTelao = { id: string; titulo: string; texto?: string; texto_falado?: string; recurso?: string; tipo: string }

export function slidesTelao(aula: Pick<AulaPublica, 'etapas'>): SlideTelao[] {
  return etapasDa(aula, 'telao').map((e) => ({
    id: e.id, tipo: e.tipo, titulo: e.titulo,
    ...(e.texto ? { texto: e.texto } : {}),
    ...(e.texto_falado ? { texto_falado: e.texto_falado } : {}),
    ...(e.recurso ? { recurso: e.recurso } : {}),
  }))
}

/** Rótulo curto do tipo de etapa, para o índice. */
export const tipoEtapaTexto: Record<string, string> = {
  abertura: 'Abertura', explicacao: 'Explicação', imagem: 'Imagem', video: 'Vídeo', simulador: 'Simulador', exercicio: 'Exercício',
  codigo: 'Código', desafio: 'Desafio', votacao: 'Votação', revisao: 'Revisão', dicionario: 'Dicionário', atividade: 'Atividade',
  questionario: 'Questionário', encerramento: 'Encerramento',
}

/** Erros das funções do servidor em português claro. */
export function erroDoLeitor(e: unknown): string {
  const m = String((e as { message?: string })?.message ?? e ?? '')
  if (/JWT|sem_login|not authenticated/i.test(m)) return 'Sua sessão terminou. Entre de novo para continuar.'
  if (m.includes('aula_bloqueada')) return 'Esta aula ainda está bloqueada.'
  if (m.includes('sem_acesso')) return 'Esta aula não está disponível para você.'
  if (m.includes('sem_tentativas')) return 'Você já usou todas as tentativas deste questionário.'
  if (m.includes('etapa_inexistente')) return 'Esta etapa mudou. Recarregue a aula.'
  if (m.includes('fora_do_dia')) return 'A presença só pode ser confirmada no dia do encontro.'
  if (m.includes('sem_encontro')) return 'Esta aula não tem encontro marcado. Fale com a equipe.'
  if (/Failed to fetch|NetworkError|network/i.test(m)) return 'Sem conexão. Confira a internet e tente de novo.'
  return 'Não conseguimos salvar agora. Tente de novo em instantes.'
}

export const CANAL_TELAO = 'ts-telao'
/**
 * Um canal por encontro: duas turmas conduzidas no mesmo navegador não misturam os telões.
 * A sala é o id do encontro; qualquer outra coisa (endereço digitado à mão) cai num canal que ninguém usa.
 */
export const canalTelao = (sala: string | null | undefined) =>
  `${CANAL_TELAO}:${sala && /^[0-9a-f-]{36}$/i.test(sala) ? sala.toLowerCase() : 'sem-sala'}`
