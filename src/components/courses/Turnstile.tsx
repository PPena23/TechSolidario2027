import { useEffect, useRef, useState } from 'react'
import { turnstileKey } from '@/lib/inscricao'

type Api = { render: (el: HTMLElement, o: Record<string, unknown>) => string; remove: (id: string) => void }
declare global { interface Window { turnstile?: Api } }

let script: Promise<void> | undefined
const load = () => (script ??= new Promise((ok, no) => {
  const s = document.createElement('script')
  s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
  s.onload = () => ok(); s.onerror = () => { script = undefined; s.remove(); no(new Error('turnstile')) }
  document.head.append(s)
}))

/** Verificação contra robôs. Cada código vale uma vez: troque a `key` para pedir outro. */
export function Turnstile() {
  const box = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let id: string | undefined, gone = false
    load().then(() => {
      if (!gone && box.current) id = window.turnstile!.render(box.current, { sitekey: turnstileKey, language: 'pt-br', theme: 'light', size: 'flexible', 'error-callback': () => { setFailed(true); return true }, callback: () => setFailed(false) })
    }).catch(() => { if (!gone) setFailed(true) })
    return () => { gone = true; if (id) window.turnstile?.remove(id) }
  }, [])
  return <div className="min-w-0 sm:col-span-2"><div ref={box} />{failed && <p role="alert" className="mt-2 font-semibold text-destructive">A verificação de segurança não carregou. Recarregue a página ou fale com a equipe pelo WhatsApp.</p>}</div>
}
