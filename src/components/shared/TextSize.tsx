import { useEffect, useState } from 'react'
import { Contrast } from 'lucide-react'
import { cn } from '@/lib/utils'

/* A8: tamanho da letra (4 níveis) e alto contraste, lembrados no aparelho. */

const sizes = [
  { id: '', label: 'Texto normal (100%)', cls: 'text-base' },
  { id: 'm', label: 'Texto médio (115%)', cls: 'text-lg' },
  { id: 'lg', label: 'Texto grande (130%)', cls: 'text-xl' },
  { id: 'xl', label: 'Texto muito grande (150%)', cls: 'text-2xl' },
]
const KEY = 'ts-text-size'
const KEY_CONTRASTE = 'ts-contraste'
const ler = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const guardar = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* navegação privada */ } }

const tamanhoSalvo = () => { const v = ler(KEY) ?? ''; return sizes.some((s) => s.id === v) ? v : '' }
/** Sem escolha salva, segue a preferência do sistema (prefers-contrast: more). */
const contrasteSalvo = () => {
  const v = ler(KEY_CONTRASTE)
  if (v === 'alto' || v === 'normal') return v === 'alto'
  return typeof matchMedia === 'function' && matchMedia('(prefers-contrast: more)').matches
}
document.documentElement.dataset.text = tamanhoSalvo()
if (contrasteSalvo()) document.documentElement.dataset.contraste = 'alto'

/** Quatro tamanhos de letra. Tudo na interface usa rem. */
export function TextSize({ className }: { className?: string }) {
  const [size, setSize] = useState(tamanhoSalvo)
  useEffect(() => { document.documentElement.dataset.text = size; guardar(KEY, size) }, [size])
  return (
    <div role="group" aria-label="Tamanho do texto" className={cn('flex flex-wrap items-center gap-x-3 gap-y-1', className)}>
      <span className="text-[0.9375rem] font-semibold">Tamanho do texto</span>
      <div className="flex gap-1">
        {sizes.map((s) => (
          <button key={s.id} type="button" aria-label={s.label} aria-pressed={size === s.id} onClick={() => setSize(s.id)} className={cn('flex size-11 items-center justify-center rounded-lg border border-transparent leading-none font-bold', s.cls, size === s.id ? 'bg-navy text-white' : 'hover:bg-secondary')}>A</button>
        ))}
      </div>
    </div>
  )
}

/** Liga e desliga o alto contraste. */
export function Contraste({ className }: { className?: string }) {
  const [alto, setAlto] = useState(contrasteSalvo)
  useEffect(() => {
    if (alto) document.documentElement.dataset.contraste = 'alto'
    else delete document.documentElement.dataset.contraste
  }, [alto])
  return (
    <button type="button" aria-pressed={alto} onClick={() => { setAlto(!alto); guardar(KEY_CONTRASTE, alto ? 'normal' : 'alto') }}
      className={cn('inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 font-semibold', alto ? 'border-foreground bg-foreground text-background' : 'bg-white hover:bg-secondary', className)}>
      <Contrast className="size-5" aria-hidden="true" />Contraste {alto ? 'alto' : 'normal'}
    </button>
  )
}

/** Os dois controles juntos, para o topo da aula e o perfil. */
export function Acessibilidade({ className }: { className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-x-5 gap-y-2', className)}>
      <TextSize />
      <Contraste />
    </div>
  )
}
