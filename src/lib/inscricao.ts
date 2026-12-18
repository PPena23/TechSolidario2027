import { useEffect, useState } from 'react'
/**
 * Inscrição ligada ao Supabase. Só funciona com VITE_INSCRICOES_REAIS=sim e as três
 * chaves públicas do .env.example; sem isso o formulário continua como demonstração.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
export const turnstileKey = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined
export const live = import.meta.env.VITE_INSCRICOES_REAIS === 'sim' && Boolean(url && key && turnstileKey)

export type Seats = { turma_id: string; curso_id: string; ocupadas: number; em_espera: number; inscricoes_abertas: boolean }

export async function loadSeats(): Promise<Record<string, Seats>> {
  const r = await fetch(`${url}/rest/v1/vagas?select=turma_id,curso_id,ocupadas,em_espera,inscricoes_abertas&order=inicio`, { headers: { apikey: key! } })
  if (!r.ok) throw new Error('vagas')
  const rows = (await r.json()) as Seats[]
  // Se houver mais de um ciclo do mesmo curso, vale o primeiro aberto.
  const out: Record<string, Seats> = {}
  for (const s of rows) if (!out[s.curso_id] || (!out[s.curso_id].inscricoes_abertas && s.inscricoes_abertas)) out[s.curso_id] = s
  return out
}

const messages: Record<string, string> = {
  ja_inscrito: 'Esta pessoa já está inscrita neste curso. Se precisar mudar algum dado, fale com a equipe.',
  inscricoes_fechadas: 'As inscrições deste curso estão fechadas no momento.',
  dados_invalidos: 'Algum dado não foi aceito. Confira os campos e envie de novo.',
  foto_invalida: 'Não conseguimos ler a foto. Escolha outra ou envie sem foto.',
  foto_grande: 'A foto ficou grande demais. Escolha outra ou envie sem foto.',
  verificacao: 'Não foi possível confirmar a verificação de segurança. Aguarde ela concluir e envie de novo.',
}
export class EnrolError extends Error {
  constructor(code: string) { super(messages[code] ?? 'Sua inscrição não foi gravada. Confira a internet e tente de novo, ou fale com a equipe pelo WhatsApp.') }
}

/** Reduz a foto e grava como JPEG. Isso também remove a localização guardada pelo celular. */
async function shrink(file: File): Promise<Blob> {
  try {
    const image = await createImageBitmap(file)
    const scale = Math.min(1, 800 / Math.max(image.width, image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale)
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    image.close()
    return await new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('foto'))), 'image/jpeg', 0.85))
  } catch { throw new EnrolError('foto_invalida') }
}

export async function sendEnrolment(form: HTMLFormElement, turmaId: string, policy: string): Promise<{ situacao: 'reservada' | 'espera'; posicao: number | null }> {
  const data = new FormData(form)
  const photo = data.get('foto')
  data.delete('foto'); data.delete('tem-gmail')
  for (const [from, to] of [['tel', 'telefone'], ['nivel', 'experiencia']]) { data.set(to, data.get(from) ?? ''); data.delete(from) }
  data.set('turma_id', turmaId); data.set('versao_politica', policy)
  if (photo instanceof File && photo.size > 0) data.set('foto', await shrink(photo), 'foto.jpg')
  let r: Response
  try { r = await fetch(`${url}/functions/v1/inscrever`, { method: 'POST', headers: { apikey: key! }, body: data }) } catch { throw new EnrolError('rede') }
  const body = await r.json().catch(() => ({}))
  if (!r.ok) throw new EnrolError(body.erro)
  return body
}

let seatsOnce: Promise<Record<string, Seats>> | undefined
/** Uma consulta por visita, dividida entre o banner, as páginas de curso e o formulário. */
export const seatsShared = () => (seatsOnce ??= loadSeats().catch((e) => { seatsOnce = undefined; throw e }))

/** Se alguma turma está com inscrições abertas. Na demonstração, sempre sim. Enquanto consulta, também. */
export function useEnrolmentOpen(slug?: string) {
  const [open, setOpen] = useState(true)
  useEffect(() => {
    if (!live) return
    let on = true
    seatsShared().then((s) => { if (on) setOpen(slug ? Boolean(s[slug]?.inscricoes_abertas) : Object.values(s).some((x) => x.inscricoes_abertas)) }, () => {})
    return () => { on = false }
  }, [slug])
  return open
}
