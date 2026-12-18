/**
 * Recebe a inscrição do site. Só usa recursos padrão da web, para os testes rodarem sem o Supabase.
 * Nunca registrar dados pessoais no log.
 */
export type Servicos = {
  /** Confere no Cloudflare Turnstile se quem enviou é uma pessoa. */
  humano: (token: string) => Promise<boolean>
  guardarFoto: (caminho: string, foto: Uint8Array) => Promise<void>
  apagarFoto: (caminho: string) => Promise<void>
  /** Chama public.inscrever. Em caso de recusa, `erro` traz a mensagem do banco. */
  inscrever: (dados: Record<string, unknown>) => Promise<{ resultado?: Resultado; erro?: string }>
}
type Resultado = { situacao: 'reservada' | 'espera'; cadastro_novo: boolean; posicao_na_espera: number | null }

const FOTO_MAX = 2 * 1024 * 1024
const NIVEIS = ['Nunca usei', 'Sei o básico', 'Uso bem e quero evoluir']
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

const recusa = (codigo: string, status = 400) => Response.json({ erro: codigo }, { status })

/** Traduz a recusa do banco para um código que o site sabe explicar. */
function motivo(erro: string): [string, number] {
  if (erro.includes('inscricoes_fechadas')) return ['inscricoes_fechadas', 409]
  if (erro.includes('ja_inscrito') || erro.includes('gmail_chave')) return ['ja_inscrito', 409]
  if (/violates (check|not-null)|menor_tem_responsavel|cadastro_completo|falta_consentimento/.test(erro)) return ['dados_invalidos', 400]
  return ['falha', 500]
}

export async function receber(req: Request, servicos: Servicos): Promise<Response> {
  if (req.method !== 'POST') return recusa('metodo', 405)
  if (Number(req.headers.get('content-length') ?? 0) > FOTO_MAX + 100_000) return recusa('foto_grande', 413)

  let form: FormData
  try { form = await req.formData() } catch { return recusa('dados_invalidos') }
  const texto = (nome: string, max: number) => {
    const v = form.get(nome)
    return typeof v === 'string' && v.trim() && v.trim().length <= max ? v.trim() : null
  }

  const idade = Number(texto('idade', 3) ?? NaN)
  const gmail = texto('gmail', 120)
  // Aceita o número com máscara e com o 55 do Brasil.
  const telefone = (texto('telefone', 30) ?? '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '')
  const dados = {
    turma_id: texto('turma_id', 36), nome: texto('nome', 120), telefone, idade,
    responsavel: idade < 18 ? texto('responsavel', 120) : null,
    endereco: texto('endereco', 200), bairro: texto('bairro', 80), cidade: texto('cidade', 80), gmail,
    experiencia: NIVEIS.find((n) => n === form.get('experiencia')) ?? null,
    alfabetizado: form.get('alfabetizado') === 'on', consentimento: form.get('consentimento') === 'on',
    versao_politica: texto('versao_politica', 20),
  }
  const valido = dados.turma_id && UUID.test(dados.turma_id) && dados.nome && /^\d{10,11}$/.test(telefone)
    && Number.isInteger(idade) && idade >= 10 && idade <= 110 && (idade >= 18 || dados.responsavel)
    && dados.endereco && dados.bairro && dados.cidade && (!form.get('gmail') || (gmail && /^[^@\s]+@gmail\.com$/i.test(gmail)))
    && dados.alfabetizado && dados.consentimento && dados.versao_politica
  if (!valido) return recusa('dados_invalidos')

  const arquivo = form.get('foto')
  let foto: Uint8Array | null = null
  if (arquivo instanceof File && arquivo.size > 0) {
    if (arquivo.size > FOTO_MAX) return recusa('foto_grande', 413)
    foto = new Uint8Array(await arquivo.arrayBuffer())
    // O tipo declarado pode mentir: conferimos o começo do arquivo.
    if (foto[0] !== 0xff || foto[1] !== 0xd8 || foto[2] !== 0xff) return recusa('foto_invalida')
  }

  try {
    if (!(await servicos.humano(texto('cf-turnstile-response', 2048) ?? ''))) return recusa('verificacao', 403)
  } catch { return recusa('falha', 502) }

  const caminho = foto ? `${crypto.randomUUID()}.jpg` : null
  const limpar = async () => {
    if (caminho) await servicos.apagarFoto(caminho).catch(() => console.error('foto sem dono não foi apagada', caminho))
  }
  try {
    if (caminho) await servicos.guardarFoto(caminho, foto!)
    const { resultado, erro } = await servicos.inscrever({ ...dados, foto_caminho: caminho })
    if (!resultado) {
      await limpar()
      const [codigo, status] = motivo(erro ?? '')
      if (status === 500) console.error('o banco recusou por motivo não previsto')
      return recusa(codigo, status)
    }
    // Quem já tinha cadastro mantém a foto antiga.
    if (!resultado.cadastro_novo) await limpar()
    return Response.json({ situacao: resultado.situacao, posicao: resultado.posicao_na_espera })
  } catch {
    await limpar()
    return recusa('falha', 500)
  }
}
