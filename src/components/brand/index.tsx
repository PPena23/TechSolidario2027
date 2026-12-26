import { useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import { cn } from '@/lib/utils'
import type { Tone } from '@/data/courses'
import type { DeskState } from '@/data/admin'
import { producao } from '@/lib/modo'

export function Logo({ to = '/', className, label = 'Tech Solidário, página inicial', claro = false }: { to?: string; className?: string; label?: string; claro?: boolean }) {
  // Logotipo oficial #TECHSOLIDÁRIO em pincel, enviado pelo Pedro em 26/12/2026
  // (docs/logo/oficial/logo-oficial-2026-12-26.png). O desenho nunca muda; só a cor pode mudar.
  // `claro` usa o mesmo desenho num azul mais claro, para fundos escuros (rodapé, painel).
  const src = claro ? '/img/marca/logo-techsolidario-claro.webp' : '/img/marca/logo-techsolidario.webp'
  return (
    <Link to={to} aria-label={label} className="inline-flex min-h-11 shrink-0 items-center">
      <img src={src} alt="" width={758} height={144} className={cn('h-10 w-auto', className)} />
    </Link>
  )
}

export const toneKey: Record<Tone | 'off' | 'ink', string> = {
  ink: 'bg-navy text-white [--key-edge:var(--ink-deep)]',
  brand: 'bg-brand-strong text-white [--key-edge:var(--brand-deep)]',
  teal: 'bg-teal-strong text-white [--key-edge:#064640]',
  orange: 'bg-orange-strong text-white [--key-edge:#5f3205]',
  green: 'bg-green text-white [--key-edge:#0c4d24]',
  off: 'bg-white text-muted-foreground border border-dashed border-input [--key-edge:transparent]',
}
export const toneTint: Record<Tone, string> = {
  brand: 'bg-brand-tint text-brand-deep',
  teal: 'bg-teal-tint text-teal-strong',
  orange: 'bg-orange-tint text-orange-strong',
  green: 'bg-green-tint text-green',
}

/** Tecla: peça gráfica da marca. Usada em conquistas, dias da semana e atalhos. */
export function Keycap({ children, tone = 'brand', size = 'md', className }: { children: ReactNode; tone?: Tone | 'off' | 'ink'; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  return (
    <span
      className={cn(
        'key inline-flex shrink-0 items-center justify-center rounded-lg font-bold tracking-tight whitespace-nowrap [--key-depth:4px]',
        size === 'sm' && 'h-9 min-w-9 px-2 pb-1 text-sm',
        size === 'md' && 'h-14 min-w-14 px-3 pb-1 text-lg',
        size === 'lg' && 'h-20 min-w-20 rounded-xl px-4 pb-1.5 text-2xl [--key-depth:6px]',
        toneKey[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

function Station({ lit, broken }: { lit: boolean; broken?: boolean }) {
  return (
    <svg viewBox="0 0 64 60" className="block w-full" aria-hidden="true">
      <rect x="4" y="2" width="56" height="37" rx="5" className={cn('station-case', lit ? 'fill-white' : 'fill-current opacity-25')} />
      {lit ? (
        <g className="power-on" style={{ transformOrigin: '32px 20px' }}>
          <rect x="8.5" y="6.5" width="47" height="28" rx="2" fill="var(--screen, var(--brand))" />
          <rect x="14" y="12.5" width="20" height="3.4" rx="1.7" fill="#fff" />
          <rect x="14" y="19" width="29" height="3.4" rx="1.7" fill="#fff" opacity=".65" />
          <rect x="14" y="25.5" width="7" height="3.4" fill="#fff" />
        </g>
      ) : (
        <rect x="8.5" y="6.5" width="47" height="28" rx="2" fill="var(--off, var(--navy))" opacity=".75" />
      )}
      {broken && <path d="M26 14l12 12M38 14l-12 12" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />}
      <rect x="28" y="39" width="8" height="5" className={lit ? 'fill-white' : 'fill-current opacity-25'} />
      <rect x="8" y="46" width="48" height="11" rx="3" className={lit ? 'fill-white' : 'fill-current opacity-25'} />
    </svg>
  )
}

/**
 * A sala: 13 bancadas. Na campanha, cada apoio acende uma tela e a pessoa pode
 * tocar em qualquer bancada para saber a situação dela.
 */
export function LabCampaign({ lit, total, unitPrice, className }: { lit: number; total: number; unitPrice: string; className?: string }) {
  const [sel, setSel] = useState(lit + 1)
  const isLit = sel <= lit
  return (
    <div className={cn('text-white', className)}>
      <ul className="grid grid-cols-4 gap-x-3 gap-y-4 sm:grid-cols-5 md:grid-cols-7 md:gap-x-5 md:gap-y-6" aria-label={`Sala com ${total} bancadas`}>
        {Array.from({ length: total }, (_, i) => i + 1).map((n) => (
          <li key={n}>
            <button
              type="button"
              aria-pressed={sel === n}
              aria-label={`Computador ${n}: ${n <= lit ? (producao ? 'apadrinhado' : 'apadrinhado no exemplo') : 'aguardando apoio'}`}
              onClick={() => setSel(n)}
              className={cn('block w-full rounded-lg p-2 text-center transition-colors duration-150 hover:bg-navy/30', sel === n && 'bg-navy/45')}
              style={{ '--d': `${n * 70}ms` } as CSSProperties}
            >
              <Station lit={n <= lit} />
              <span className="mt-1.5 block text-sm font-bold tabular-nums">{n}</span>
            </button>
          </li>
        ))}
        <li className="col-span-3 flex items-center pl-3 sm:col-span-2 md:col-span-1 md:pl-0">
          <p className="leading-tight font-bold"><span className="num block text-[2.25rem]">{lit}/{total}</span> {producao ? 'apadrinhados' : 'no exemplo'}</p>
        </li>
      </ul>
      <p className="mt-5 min-h-14 rounded-lg bg-navy/45 px-5 py-3.5 text-base" aria-live="polite">
        <strong>Computador {sel}.</strong>{' '}
        {isLit ? (producao ? 'Apadrinhado. A tela acende quando o apoio é confirmado.' : 'Apadrinhado neste exemplo. A tela acende quando o apoio é confirmado.') : `Aguardando apoio. Referência: ${unitPrice} em processador, placa-mãe, memória, fonte e monitor.`}
      </p>
    </div>
  )
}

const deskText: Record<DeskState, string> = { uso: 'Em uso', livre: 'Livre', manutencao: 'Manutenção' }
/** A mesma sala, na visão de quem administra. */
export function LabStatus({ desks }: { desks: { n: number; state: DeskState }[] }) {
  const count = (s: DeskState) => desks.filter((d) => d.state === s).length
  return (
    <div>
      <ul className="grid grid-cols-5 gap-2 sm:grid-cols-7">
        {desks.map((d) => (
          <li
            key={d.n}
            className={cn('rounded-lg px-2 pt-2 pb-1 text-center', d.state === 'uso' && 'bg-brand-strong text-white', d.state === 'livre' && 'bg-secondary text-navy [--off:#8496a8]', d.state === 'manutencao' && 'bg-orange-strong text-white [--off:#5f3205]')}
          >
            <Station lit={d.state === 'uso'} broken={d.state === 'manutencao'} />
            <span className="text-xs font-bold tabular-nums">{d.n}</span>
            <span className="sr-only">: {deskText[d.state]}</span>
          </li>
        ))}
      </ul>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {(['uso', 'livre', 'manutencao'] as const).map((s) => (
          <li key={s} className="flex items-center gap-2">
            <span className={cn('size-3 rounded-[3px]', s === 'uso' ? 'bg-brand-strong' : s === 'livre' ? 'bg-[#b6c3cf]' : 'bg-orange-strong')} />
            {deskText[s]}: <strong className="tabular-nums">{count(s)}</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* Ícones de redes: o lucide não traz marcas. */
export const InstagramIcon = ({ className = 'size-5' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.3" cy="6.7" r=".9" fill="currentColor" />
  </svg>
)
export const YoutubeIcon = ({ className = 'size-5' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="2" y="5" width="20" height="14" rx="4" />
    <path d="m10 9 5 3-5 3z" fill="currentColor" />
  </svg>
)
