import { useEffect, useId, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import { ArrowLeft, Camera, Check, ChevronDown, FlaskConical } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { producao } from '@/lib/modo'

/* ---------- Protótipo ---------- */

const areas = [
  { to: '/', label: 'Portal', end: true },
  { to: '/aluno', label: 'Aluno' },
  { to: '/admin', label: 'Administração' },
  { to: '/design-system', label: 'Design system' },
]
/** Faixa presente em todas as telas: avisa que é protótipo e troca de experiência. */
export function PrototypeBar() {
  if (producao) return null
  return (
    <aside aria-label="Aviso de protótipo" className="on-dark no-print bg-[#081a2b] text-white">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-6 px-4 md:px-6">
        <p className="text-sm text-on-navy max-md:w-full max-md:pt-2">Protótipo visual<span className="max-md:hidden">. Números marcados como exemplo são fictícios.</span><span className="md:hidden">, com números de exemplo</span></p>
        <nav aria-label="Trocar de experiência do protótipo" className="-mx-1 flex overflow-x-auto">
          {areas.map((a) => (
            <NavLink
              key={a.to}
              to={a.to}
              end={a.end}
              className={({ isActive }) => cn('flex h-11 items-center px-2.5 text-sm font-semibold whitespace-nowrap text-on-navy hover:text-white', isActive && 'text-white underline decoration-brand decoration-[3px] underline-offset-8')}
            >
              {a.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </aside>
  )
}

/** Selo obrigatório ao lado de qualquer valor fictício. */
export function DemoNote({ children = 'Dados fictícios de protótipo', className, dark }: { children?: ReactNode; className?: string; dark?: boolean }) {
  return (
    <p className={cn('inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-semibold', dark ? 'bg-navy text-white' : 'bg-orange-tint text-orange-strong', className)}>
      <FlaskConical className="size-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  )
}

export const demoToast = (what = 'Ação de demonstração') => toast(what, { description: 'Este é um protótipo: nada foi enviado ou salvo.' })

/* ---------- Estrutura ---------- */

export function Reveal({ children, className, delay = 0, as: Tag = 'div' }: { children: ReactNode; className?: string; delay?: number; as?: 'div' | 'li' | 'section' }) {
  const ref = useRef<HTMLElement>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) return setSeen(true)
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setSeen(true), io.disconnect()), { rootMargin: '0px 0px -6% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <Tag ref={ref as never} className={cn('reveal', seen && 'in', className)} style={{ '--d': `${delay}ms` } as CSSProperties}>
      {children}
    </Tag>
  )
}

/** Abertura das páginas internas do portal. */
export function PageHero({ title, lead, children, photo, alt, credit, caption }: { title: string; lead: string; children?: ReactNode; photo?: string; alt?: string; credit?: boolean; caption?: string }) {
  return (
    <section className="on-dark bg-navy text-white">
      <div className={cn('wrap grid gap-10 py-12 md:py-16', photo && 'lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-16')}>
        <div className={cn(!photo && 'lg:grid lg:grid-cols-[1.3fr_1fr] lg:items-end lg:gap-16')}>
          <h1 className="t-display">{title}</h1>
          <div>
            <p className={cn('t-lead max-w-[38rem] text-on-navy', photo ? 'mt-6' : 'mt-6 lg:mt-0')}>{lead}</p>
            {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
          </div>
        </div>
        {photo && <Photo src={photo} alt={alt!} reference={credit} caption={caption} eager className="aspect-[4/3] lg:aspect-[5/4]" />}
      </div>
    </section>
  )
}

export function SectionTitle({ id, title, lead, className, dark, action }: { id?: string; title: string; lead?: string; className?: string; dark?: boolean; action?: ReactNode }) {
  return (
    <div className={cn('mb-10 flex flex-col gap-5 md:mb-12 lg:flex-row lg:items-end lg:justify-between lg:gap-12', className)}>
      <div className="max-w-[46rem]">
        <h2 id={id} className="t-title">{title}</h2>
        {lead && <p className={cn('t-lead mt-4', dark ? 'text-on-navy' : 'text-muted-foreground')}>{lead}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

/** Foto. `reference` marca imagens de banco aberto, que não mostram o projeto. */
export function Photo({ src, alt, className, imgClass, reference, caption, eager, dark = true }: { src: string; alt: string; className?: string; imgClass?: string; reference?: boolean; caption?: string; eager?: boolean; dark?: boolean }) {
  const note = caption ?? (reference ? 'Foto de referência' : undefined)
  return (
    <figure className={cn('relative overflow-hidden rounded-xl bg-secondary', className)}>
      <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" className={cn('size-full object-cover', imgClass)} />
      {note && <figcaption className={cn('absolute bottom-3 left-3 rounded-md px-2.5 py-1 text-[0.8125rem] font-semibold', dark ? 'bg-navy text-white' : 'bg-white text-navy')}>{note}</figcaption>}
    </figure>
  )
}

/** Bloco das áreas logadas. */
export function Panel({ title, action, children, className, note, as: H = 'h2' }: { title?: string; action?: ReactNode; children: ReactNode; className?: string; note?: string; as?: 'h2' | 'h3' }) {
  return (
    <section className={cn('rounded-xl border bg-card p-5 md:p-6', className)}>
      {(title || action) && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div>
            {title && <H className="text-[1.1875rem]">{title}</H>}
            {note && <p className="mt-1 text-[0.9375rem] text-muted-foreground">{note}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function PanelLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link to={to} className="-my-2 inline-flex min-h-11 items-center font-semibold text-brand-strong underline decoration-2 underline-offset-4 hover:text-brand-deep">{children}</Link>
}

export function AppHeading({ title, lead, action, back }: { title: string; lead?: string; action?: ReactNode; back?: { to: string; label: string } }) {
  return (
    <header className="mb-7">
      {back && (
        <Link to={back.to} className="mb-3 inline-flex min-h-11 items-center gap-2 font-semibold text-brand-strong hover:underline">
          <ArrowLeft className="size-5" aria-hidden="true" /> {back.label}
        </Link>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[1.75rem] md:text-[2.125rem]">{title}</h1>
          {lead && <p className="mt-2 max-w-[44rem] text-[1.0625rem] text-muted-foreground">{lead}</p>}
        </div>
        {action && <div className="flex shrink-0 flex-wrap gap-3">{action}</div>}
      </div>
    </header>
  )
}

/* ---------- Indicadores e situação ---------- */

/** Indicador. `kind` impede que uma meta seja lida como resultado. */
export function Stat({ value, label, hint, className }: { value: ReactNode; label: string; hint?: string; className?: string }) {
  return (
    <div className={cn('flex flex-col', className)}>
      <dt className="text-[0.9375rem] text-muted-foreground">{label}</dt>
      <dd className="num mt-2 text-[2.125rem]">{value}</dd>
      {hint && <dd className="mt-2 text-sm text-muted-foreground">{hint}</dd>}
    </div>
  )
}

const statusTone: Record<string, string> = {
  'Em dia': 'bg-green-tint text-green-strong', Aprovada: 'bg-green-tint text-green-strong', Confirmado: 'bg-green-tint text-green-strong', Publicada: 'bg-green-tint text-green-strong', 'Com vagas': 'bg-green-tint text-green-strong', Ativo: 'bg-green-tint text-green-strong',
  Nova: 'bg-brand-tint text-brand-deep', 'Em análise': 'bg-brand-tint text-brand-deep', 'Em conversa': 'bg-brand-tint text-brand-deep', 'Em preparação': 'bg-brand-tint text-brand-deep', 'Em revisão': 'bg-brand-tint text-brand-deep',
  'Atenção': 'bg-orange-tint text-orange-strong', 'Lista de espera': 'bg-orange-tint text-orange-strong', 'Aguardando mínimo': 'bg-orange-tint text-orange-strong', 'Quase cheia': 'bg-orange-tint text-orange-strong', 'A publicar': 'bg-orange-tint text-orange-strong',
  Formada: 'bg-navy text-white',
  'Vaga reservada': 'bg-brand-tint text-brand-deep', 'Chamada da espera': 'bg-orange-tint text-orange-strong', Confirmada: 'bg-green-tint text-green-strong', Desistiu: 'bg-secondary text-muted-foreground',
}
export function Status({ children }: { children: string }) {
  return <Badge className={cn('rounded-md', (statusTone[children] ?? statusTone[children.split(',')[0]]) ?? 'bg-secondary text-navy')}>{children}</Badge>
}

/* ---------- Progresso ---------- */

export function ProgressBar({ value, label, className, tone = 'bg-brand', track = 'bg-secondary' }: { value: number; label: string; className?: string; tone?: string; track?: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className={cn('h-3 w-full overflow-hidden rounded-[4px]', track, className)}>
      <div className={cn('grow-x h-full rounded-[4px]', tone)} style={{ width: `${value}%` }} />
    </div>
  )
}

/** Progresso em teclas: uma tecla por aula. Feita = apertada; a próxima chama. */
export function LessonKeys({ total, done, label }: { total: number; done: number; label: string }) {
  return (
    <div>
      <ol className="flex flex-wrap gap-1.5" aria-label={label}>
        {Array.from({ length: total }, (_, i) => {
          const state = i < done ? 'done' : i === done ? 'next' : 'todo'
          return (
            <li
              key={i}
              className={cn(
                'key flex size-9 items-center justify-center rounded-md text-sm font-bold tabular-nums',
                state === 'done' && 'translate-y-[2px] bg-green text-white [--key-depth:0px]',
                state === 'next' && 'bg-brand-strong text-white [--key-edge:var(--brand-deep)]',
                state === 'todo' && 'bg-secondary text-muted-foreground [--key-edge:#c5d0da]',
              )}
            >
              {state === 'done' ? <Check className="size-4" strokeWidth={3} aria-hidden="true" /> : i + 1}
              <span className="sr-only">{state === 'done' ? `Aula ${i + 1} feita` : state === 'next' ? ' próxima aula' : ' a fazer'}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/* ---------- Formulários ---------- */

type Common = { label: string; hint?: string; className?: string }
export function Field({ label, hint, className, ...props }: Common & ComponentProps<'input'>) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      {hint && <p id={id + 'h'} className="-mt-1 mb-2 text-[0.9375rem] text-muted-foreground">{hint}</p>}
      <Input id={id} aria-describedby={hint ? id + 'h' : undefined} {...props} />
    </div>
  )
}
export function TextField({ label, hint, className, ...props }: Common & ComponentProps<'textarea'>) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      {hint && <p id={id + 'h'} className="-mt-1 mb-2 text-[0.9375rem] text-muted-foreground">{hint}</p>}
      <Textarea id={id} className="min-h-32 px-3.5 py-3" aria-describedby={hint ? id + 'h' : undefined} {...props} />
    </div>
  )
}
/** Lista nativa de propósito: no celular abre o seletor que a pessoa já conhece. */
export function SelectField({ label, options, className, hideLabel, ...props }: { label: string; options: string[]; className?: string; hideLabel?: boolean } & Omit<ComponentProps<'select'>, 'className'>) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'mb-1.5 block font-semibold'}>{label}</label>
      <div className="relative">
        <select id={id} className="h-12 w-full appearance-none rounded-lg border border-input bg-white pr-10 pl-3.5 text-base" {...props}>
          {options.map((o) => <option key={o}>{o}</option>)}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      </div>
    </div>
  )
}

const MAX_PHOTO_MB = 10
/** Foto opcional do cadastro. Se enviada, vai para o perfil e o aluno não troca depois. */
export function PhotoField({ className }: { className?: string }) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
  const pick = (input: HTMLInputElement) => {
    const file = input.files?.[0]
    const problem = !file ? '' : !file.type.startsWith('image/') ? 'Escolha um arquivo de imagem.' : file.size > MAX_PHOTO_MB * 1024 * 1024 ? `A foto precisa ter até ${MAX_PHOTO_MB} MB.` : ''
    if (problem) input.value = ''
    setError(problem)
    setUrl(file && !problem ? URL.createObjectURL(file) : '')
  }
  return (
    <div className={cn('flex items-center gap-5', className)}>
      <span className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary text-muted-foreground">
        {url ? <img src={url} alt="Foto escolhida" className="size-full object-cover" /> : <Camera className="size-8" aria-hidden="true" />}
      </span>
      <div className="min-w-0">
        <p className="font-semibold" id={id + 'l'}>Foto de quem vai estudar (opcional)</p>
        <p id={id + 'h'} className="text-[0.9375rem] text-muted-foreground">Ajuda o professor a reconhecer a turma. Se enviar, use uma foto de rosto: depois não dá para trocar pelo portal.</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
        <label className="relative inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-input bg-white px-4 font-semibold hover:bg-muted has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand">
          <span aria-hidden="true">{url ? 'Escolher outra' : 'Escolher foto'}</span>
          <input ref={input} type="file" name="foto" accept="image/*" aria-labelledby={id + 'l'} aria-describedby={`${id}h ${id}e`} onChange={(e) => pick(e.target)} className="absolute inset-0 size-full cursor-pointer opacity-0" />
        </label>
        {url && <button type="button" onClick={() => { if (input.current) input.current.value = ''; setUrl(''); input.current?.focus() }} className="inline-flex min-h-11 items-center font-semibold text-brand-strong underline underline-offset-4">Tirar foto</button>}
        </div>
        <p id={id + 'e'} role="alert" className="mt-2 font-semibold text-destructive empty:hidden">{error}</p>
      </div>
    </div>
  )
}

/** Abre em outra aba para não perder o que já foi preenchido. */
export function PrivacyLink() {
  return <a href="/privacidade" target="_blank" rel="noreferrer" className="font-semibold text-brand-strong underline underline-offset-4">Leia a política de privacidade<span className="sr-only"> (abre em outra aba)</span></a>
}

/** Consentimento de uso dos dados, obrigatório nos formulários. */
export function Consent({ children, name = 'consentimento' }: { children: ReactNode; name?: string }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 sm:col-span-full">
      <input type="checkbox" name={name} required className="mt-0.5 size-5 shrink-0 accent-brand-strong" />
      <span>{children}</span>
    </label>
  )
}

/** Escolha única em botões, para poucas opções. */
export function Choice<T extends string>({ label, options, value, onChange, className }: { label: string; options: readonly T[]; value: T; onChange: (v: T) => void; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cn('flex flex-wrap gap-2', className)}>
      {options.map((o) => (
        <button
          key={o}
          type="button"
          aria-pressed={value === o}
          onClick={() => onChange(o)}
          className={cn('key h-11 rounded-lg px-4 font-semibold', value === o ? 'translate-y-px bg-navy text-white [--key-depth:0px]' : 'bg-white text-navy ring-1 ring-input ring-inset [--key-edge:#d0dae3] hover:bg-brand-tint')}
        >
          {o}
        </button>
      ))}
    </div>
  )
}

export function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-xl bg-muted px-6 py-12 text-center">
      <p className="text-lg font-bold">{title}</p>
      <p className="mt-1 text-muted-foreground">{text}</p>
    </div>
  )
}
