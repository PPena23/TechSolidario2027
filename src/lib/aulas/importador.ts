/**
 * Importador de aulas v2: lê o arquivo, valida (formato + regras R1 a R10), confere os recursos,
 * pede a prévia ao servidor, mostra as diferenças e grava como rascunho.
 * Quem garante o gabarito separado, a chave sem conflito e a idempotência é o servidor
 * (supabase/migrations/20261222130000_versoes_e_importacao.sql); aqui é a primeira barreira e a prévia.
 */
import esquemaTexto from './esquema-aula-v2.json?raw'
import { aulasDoArquivo, conferirRegras } from './regras'
import { compararAulas, type Anterior, type Diferenca, type Obj } from './comparar'
import { supabase } from '@/lib/conta'

export type { Diferenca, Obj } from './comparar'
export type Recurso = { id: string; arquivo: string; tipo: string; sha256: string; bytes: number }
export type SituacaoRecurso = { recurso: Recurso; estado: 'conferido' | 'ja_enviado' | 'falta' | 'diferente'; detalhe?: string; arquivo?: File }

export type Previa =
  | { situacao: 'invalida'; erros: string[] }
  | { situacao: 'nova' | 'vincular' | 'conflito' | 'sem_mudanca' | 'nova_versao'; hash: string; motivo?: string; aula_id?: string; versao?: number
      existente?: { aula_id: string; titulo?: string; chave?: string; curso?: string; numero?: number; publicada?: boolean }
      anterior?: Anterior | null }

export type AulaLida = { aula: Obj; chave: string; titulo: string; erros: string[]; recursos: SituacaoRecurso[]; previa?: Previa; diferencas?: Diferenca[] }
export type ArquivoLido = { nome: string; erro?: string; aulas: AulaLida[] }

export async function sha256(dados: ArrayBuffer): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', dados)
  return Array.from(new Uint8Array(h), (b) => b.toString(16).padStart(2, '0')).join('')
}

type Validador = ((d: unknown) => boolean) & { errors?: { instancePath: string; message?: string }[] | null }
let validador: Validador | null = null
/** O validador de formato só é baixado quando alguém abre o importador. */
async function validarFormato(dados: unknown): Promise<string[]> {
  if (!validador) {
    const { default: Ajv2020 } = await import('ajv/dist/2020')
    validador = new Ajv2020({ allErrors: true, strict: false }).compile(JSON.parse(esquemaTexto)) as Validador
  }
  return validador(dados) ? [] : (validador.errors ?? []).map((e) => `formato: ${e.instancePath || '(raiz)'} ${e.message ?? ''}`)
}

/** Confere cada recurso: arquivo escolhido junto com o JSON (tamanho e SHA-256) ou já guardado no servidor. */
async function conferirRecursos(aula: Obj, arquivos: File[]): Promise<SituacaoRecurso[]> {
  const saida: SituacaoRecurso[] = []
  for (const r of ((aula.recursos as Recurso[] | undefined) ?? [])) {
    const f = arquivos.find((x) => x.name === r.arquivo)
    if (f) {
      const hash = await sha256(await f.arrayBuffer())
      if (f.size !== r.bytes || hash !== r.sha256) saida.push({ recurso: r, estado: 'diferente', detalhe: `O arquivo escolhido tem ${f.size} bytes e outro SHA-256: não é o mesmo que o JSON descreve.`, arquivo: f })
      else saida.push({ recurso: r, estado: 'conferido', arquivo: f })
      continue
    }
    const ext = r.arquivo.split('.').pop()
    const { data } = await supabase!.storage.from('aulas').list('', { search: `${r.sha256}.${ext}` })
    saida.push(data?.length ? { recurso: r, estado: 'ja_enviado' } : { recurso: r, estado: 'falta', detalhe: `Escolha também o arquivo ${r.arquivo}.` })
  }
  return saida
}

/** Lê os arquivos escolhidos (JSONs e recursos juntos), valida e pede a prévia de cada aula. */
export async function lerArquivos(arquivos: File[]): Promise<ArquivoLido[]> {
  const jsons = arquivos.filter((f) => f.name.toLowerCase().endsWith('.json'))
  const resultado: ArquivoLido[] = []
  for (const f of jsons) {
    let dados: unknown
    try { dados = JSON.parse(await f.text()) } catch { resultado.push({ nome: f.name, erro: 'Não é um JSON válido.', aulas: [] }); continue }
    const formato = await validarFormato(dados)
    const aulas: AulaLida[] = []
    for (const aula of aulasDoArquivo(dados)) {
      const erros = [...formato, ...conferirRegras(aula)]
      const recursos = erros.length ? [] : await conferirRecursos(aula, arquivos)
      for (const r of recursos) if (r.estado === 'falta' || r.estado === 'diferente') erros.push(`R6: ${r.detalhe}`)
      const lida: AulaLida = { aula, chave: String(aula.chave ?? '?'), titulo: String(aula.titulo ?? 'Sem título'), erros, recursos }
      if (!erros.length) {
        const { data, error } = await supabase!.rpc('previa_importacao', { p_aula: aula })
        if (error) lida.erros.push(error.message.includes('sem_acesso') ? 'Você não cuida deste curso.' : `O servidor não respondeu à prévia: ${error.message}`)
        else {
          lida.previa = data as Previa
          if (lida.previa.situacao === 'invalida') lida.erros.push(...lida.previa.erros)
          else if (lida.previa.situacao === 'nova_versao' && lida.previa.anterior) lida.diferencas = compararAulas(aula, lida.previa.anterior)
        }
      }
      aulas.push(lida)
    }
    resultado.push({ nome: f.name, aulas })
  }
  return resultado
}

const TIPOS: Record<string, string> = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', pdf: 'application/pdf', zip: 'application/zip', mp3: 'audio/mpeg' }

export type Importada = { resultado: 'criada' | 'vinculada' | 'nova_versao' | 'sem_mudanca' | 'reativada' | 'conflito'; versao?: number; versao_id?: string; motivo?: string }

/** Envia os recursos conferidos e grava a aula como rascunho (nunca publica). */
export async function importar(lida: AulaLida, nomeArquivo: string): Promise<Importada> {
  for (const r of lida.recursos) {
    if (r.estado !== 'conferido' || !r.arquivo) continue
    const ext = r.recurso.arquivo.split('.').pop() ?? ''
    const { error } = await supabase!.storage.from('aulas').upload(`${r.recurso.sha256}.${ext}`, r.arquivo, { contentType: TIPOS[ext], upsert: false })
    if (error && !/exists|duplicate/i.test(error.message)) throw new Error(`O recurso ${r.recurso.arquivo} não foi enviado: ${error.message}`)
  }
  const { data, error } = await supabase!.rpc('importar_aula', { p_aula: lida.aula, p_arquivo: nomeArquivo })
  if (error) throw new Error(error.message)
  return data as Importada
}

export const ROTULO_PREVIA: Record<string, string> = {
  nova: 'Aula nova: será criada como rascunho.',
  vincular: 'A aula já existe no planejamento (sem chave): o arquivo será ligado a ela, como rascunho.',
  nova_versao: 'Já existe: será criada uma nova versão, como rascunho. A versão publicada não muda.',
  sem_mudanca: 'Igual a uma versão já guardada: nada será criado.',
  conflito: 'Conflito: a importação vai parar.',
}
