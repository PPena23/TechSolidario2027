import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

const sizes = [
  { id: '', label: 'Texto normal', cls: 'text-base' },
  { id: 'lg', label: 'Texto grande', cls: 'text-xl' },
  { id: 'xl', label: 'Texto muito grande', cls: 'text-2xl' },
]
const KEY = 'ts-text-size'
const read = () => { try { return localStorage.getItem(KEY) ?? '' } catch { return '' } }
document.documentElement.dataset.text = read()

/** Três tamanhos de letra, lembrados no aparelho. Tudo na interface usa rem. */
export function TextSize({ className }: { className?: string }) {
  const [size, setSize] = useState(read)
  useEffect(() => {
    document.documentElement.dataset.text = size
    try { localStorage.setItem(KEY, size) } catch { /* navegação privada */ }
  }, [size])
  return (
    <div role="group" aria-label="Tamanho do texto" className={cn('flex flex-wrap items-center gap-x-3 gap-y-1', className)}>
      <span className="text-[0.9375rem] font-semibold">Tamanho do texto</span>
      <div className="flex gap-1">
        {sizes.map((s) => (
          <button key={s.id} type="button" aria-label={s.label} aria-pressed={size === s.id} onClick={() => setSize(s.id)} className={cn('flex size-11 items-center justify-center rounded-lg leading-none font-bold', s.cls, size === s.id ? 'bg-navy text-white' : 'hover:bg-secondary')}>A</button>
        ))}
      </div>
    </div>
  )
}
