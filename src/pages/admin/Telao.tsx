import { useEffect, useState } from 'react'
import { Maximize } from 'lucide-react'
import { QuadroTelao } from '@/components/aulas/QuadroTelao'
import { canalTelao, type MensagemTelao } from '@/lib/professor'

/**
 * A janela do telão (A12). Não lê o banco: só mostra o que a janela de controle do professor envia
 * pelo BroadcastChannel (mesma origem, mesmo navegador). Assim nada privado chega à projeção.
 */
export function Telao() {
  const [slide, setSlide] = useState<Extract<MensagemTelao, { tipo: 'slide' }> | null>(null)
  const [cheia, setCheia] = useState(false)
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    // Só ouve o encontro indicado no endereço (?sala=), aberto pela janela do professor.
    const canal = new BroadcastChannel(canalTelao(new URLSearchParams(location.search).get('sala')))
    canal.onmessage = (ev: MessageEvent<MensagemTelao>) => {
      if (ev.data?.tipo === 'slide') setSlide(ev.data)
      if (ev.data?.tipo === 'apagar') setSlide(null)
    }
    canal.postMessage({ tipo: 'pronto' } satisfies MensagemTelao)
    const fs = () => setCheia(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', fs)
    return () => { canal.close(); document.removeEventListener('fullscreenchange', fs) }
  }, [])
  useEffect(() => { document.title = slide ? `${slide.titulo} | Telão` : 'Telão | Tech Solidário' }, [slide])
  const semCanal = typeof BroadcastChannel === 'undefined'
  return (
    <div className="flex min-h-dvh items-center justify-center bg-black">
      <main className="w-full max-w-[177.78dvh]">
        <h1 className="sr-only">Telão</h1>
        <div aria-live="polite"><QuadroTelao slide={slide} /></div>
        {!cheia && (
          <div className="flex flex-wrap items-center justify-center gap-4 p-4 text-white">
            {semCanal ? <p>Este navegador não sincroniza janelas. Use “Apresentar aqui” na janela do professor.</p>
              : <p>{slide ? 'Conectado à janela do professor.' : 'Aguardando a janela do professor…'}</p>}
            <button type="button" onClick={() => void document.documentElement.requestFullscreen?.()} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/70 px-4 font-semibold"><Maximize className="size-5" aria-hidden="true" />Tela cheia</button>
          </div>
        )}
      </main>
    </div>
  )
}
