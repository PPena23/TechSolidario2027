import { toast } from 'sonner'
import { contact } from '@/data/site'
import { mensagensReais } from '@/lib/ambiente'

/**
 * Os formulários de contato não guardam nada no site: montam a mensagem com o que
 * foi preenchido e abrem o WhatsApp do projeto. Quem envia é a própria pessoa.
 */
export function sendByWhatsApp(form: HTMLFormElement, title: string) {
  const lines = [title]
  for (const el of Array.from(form.elements) as HTMLInputElement[]) {
    if (!el.name || el.type === 'checkbox' || el.type === 'submit' || !el.value.trim()) continue
    const label = el.labels?.[0]?.textContent?.replace(/\s*\(opcional\)\s*$/i, '').trim() ?? el.name
    lines.push(`${label}: ${el.value.trim()}`)
  }
  if (!mensagensReais) {
    // Não registra o texto no console: ele pode ter nome e telefone de quem preencheu.
    toast.info('Homologação: a mensagem foi montada, mas o WhatsApp não foi aberto.')
    return
  }
  const number = contact.whatsappUrl.replace(/\D/g, '')
  window.open(`https://wa.me/${number}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener')
  toast.success('Abrimos o WhatsApp com a sua mensagem. Confira e toque em enviar.')
}
