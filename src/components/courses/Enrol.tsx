import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Check, ExternalLink } from 'lucide-react'
import { InstagramIcon, Keycap, YoutubeIcon } from '@/components/brand'
import { StudentFields } from '@/components/courses/StudentFields'
import { Turnstile } from '@/components/courses/Turnstile'
import { Consent, PrivacyLink, DemoNote, SelectField } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { CLASS_LIMIT, courses, signups, type Course } from '@/data/courses'
import { contact, POLICY_VERSION } from '@/data/site'
import { live, seatsShared, sendEnrolment, type Seats } from '@/lib/inscricao'
import { cn } from '@/lib/utils'

/** Da quarta parte final da turma em diante, o aviso muda de tom. */
const isLast = (n: number) => n > 0 && n <= CLASS_LIMIT / 4
const left = (n: number) => (n === 1 ? 'Última vaga' : isLast(n) ? `Últimas ${n} vagas` : `${n} vagas livres`)

/** As 12 vagas da turma, uma tecla por pessoa. */
function SeatKeys({ taken, mine }: { taken: number; mine: boolean }) {
  return (
    <div className="grid grid-cols-6 gap-2 sm:grid-cols-12" aria-hidden="true">
      {Array.from({ length: CLASS_LIMIT }, (_, i) => {
        const on = i < taken
        const you = mine && i === taken - 1
        return (
          <span key={i} className={cn('key flex h-9 items-center justify-center rounded-md text-sm font-bold', on ? 'translate-y-[2px] [--key-depth:0px]' : 'bg-secondary [--key-edge:#c5d0da]', on && (you ? 'bg-green text-white' : 'bg-navy text-white'))}>
            {you ? <Check className="size-4" strokeWidth={3} /> : null}
          </span>
        )
      })}
    </div>
  )
}

const channels = [
  { name: 'YouTube', handle: contact.youtube, url: contact.youtubeUrl, icon: YoutubeIcon },
  { name: 'Instagram', handle: contact.instagram, url: contact.instagramUrl, icon: InstagramIcon },
]

/** Convite depois da inscrição. É opcional: nada é conferido nem guardado. */
function FollowInvite() {
  return (
    <div className="mt-8">
      <p className="text-lg font-bold">Se puder, siga nossos canais</p>
      <p className="mt-1 text-muted-foreground">Os vídeos das aulas ficam no YouTube e as novidades saem no Instagram. Sua inscrição não depende disso.</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {channels.map((c) => (
          <li key={c.name}>
            <a href={c.url} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-3 rounded-xl bg-ground p-4 font-bold hover:bg-brand-tint">
              <c.icon className="size-7 shrink-0 text-brand-strong" />
              <span className="min-w-0 flex-1">{c.name}<span className="block text-base font-normal break-words text-muted-foreground">{c.handle}</span></span>
              <ExternalLink className="size-5 shrink-0" aria-label="abre em outra aba" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * Inscrição presencial. A turma se forma com 12 pessoas; a partir daí o mesmo
 * formulário passa a receber a lista de espera. Com `fixed`, não há escolha de curso.
 */
export function EnrolForm({ fixed }: { fixed?: Course }) {
  const [slug, setSlug] = useState((fixed ?? courses[0]).slug)
  const [mine, setMine] = useState<Record<string, 'vaga' | 'espera'>>({})
  const [sent, setSent] = useState(false)
  const [minor, setMinor] = useState(false)
  const [seats, setSeats] = useState<Record<string, Seats> | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [place, setPlace] = useState<number | null>(null)
  const refresh = (fresh = false) => (fresh ? import('@/lib/inscricao').then((m) => m.loadSeats()) : seatsShared()).then((s) => { setSeats(s); setLoadFailed(false) }, () => setLoadFailed(true))
  useEffect(() => { if (live) void refresh() }, [])
  const result = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (sent) result.current?.focus() }, [sent])

  const takenOf = (s: string) => (live ? (seats?.[s]?.ocupadas ?? 0) : signups[s].taken + (mine[s] === 'vaga' ? 1 : 0))
  const course = courses.find((c) => c.slug === slug)!
  const taken = takenOf(slug)
  const full = taken >= CLASS_LIMIT
  const pick = (s: string) => { setSlug(s); setSent(false); setMinor(false); setError('') }
  const open = !live || Boolean(seats?.[slug]?.inscricoes_abertas)

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (sending) return
    let to: 'vaga' | 'espera' = full ? 'espera' : 'vaga'
    if (live) {
      setSending(true); setError('')
      try {
        const r = await sendEnrolment(e.currentTarget, seats![slug].turma_id, POLICY_VERSION)
        to = r.situacao === 'espera' ? 'espera' : 'vaga'
        setPlace(r.posicao)
        void refresh(true)
      } catch (err) {
        // O código da verificação só vale uma vez: a próxima tentativa pede outro.
        setError((err as Error).message); setAttempt((n) => n + 1)
        return
      } finally { setSending(false) }
    }
    setMine((m) => ({ ...m, [slug]: to })); setSent(true); setMinor(false)
  }

  return (
    <div className={cn('grid gap-6', !fixed && 'lg:grid-cols-[1fr_1.15fr] lg:gap-10')}>
      {!fixed && (
        <fieldset className="min-w-0">
          <legend className="mb-4 text-xl font-bold">1. Escolha o curso</legend>
          <div className="space-y-3">
            {courses.map((c) => {
              const on = c.slug === slug
              const free = CLASS_LIMIT - takenOf(c.slug)
              return (
                <label key={c.slug} className={cn('flex cursor-pointer items-center gap-4 rounded-xl p-4 transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand md:gap-5 md:p-5', on ? 'bg-navy text-white' : 'bg-white hover:bg-brand-tint')}>
                  <input type="radio" name="curso" value={c.slug} checked={on} onChange={() => pick(c.slug)} className="sr-only" />
                  <Keycap tone={c.tone}>{c.dayShort}</Keycap>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xl leading-tight font-bold [font-stretch:88%]">{c.title}</span>
                    <span className={cn('mt-1 block', on ? 'text-on-navy' : 'text-muted-foreground')}>{c.day}, {c.time}</span>
                    <span className={cn('mt-1.5 font-semibold', isLast(free) ? 'inline-block rounded-md bg-orange-tint px-2 py-0.5 text-orange-strong' : 'block')}>{live && !seats ? 'Consultando vagas' : live && !seats?.[c.slug]?.inscricoes_abertas ? 'Inscrições fechadas' : free > 0 ? left(free) : 'Turma formada, com lista de espera'}</span>
                  </span>
                  {on && <Check className="size-6 shrink-0" strokeWidth={3} aria-hidden="true" />}
                </label>
              )
            })}
          </div>
        </fieldset>
      )}

      <div className="min-w-0 self-start rounded-xl bg-white p-6 md:p-8">
        {live && !seats ? (
          <div role="status"><p className="text-lg font-semibold">{loadFailed ? 'Não conseguimos consultar as vagas.' : 'Consultando vagas…'}</p>{loadFailed && <Button type="button" variant="outline" className="mt-4" onClick={() => void refresh()}>Tentar de novo</Button>}</div>
        ) : <>
        <div className="mb-7">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 className="text-xl">{full ? 'Turma formada' : left(CLASS_LIMIT - taken)}</h3>
            <p className="text-muted-foreground">{taken} de {CLASS_LIMIT} inscritos</p>
          </div>
          <SeatKeys taken={taken} mine={mine[slug] === 'vaga'} />
          {!live && <DemoNote className="mt-4">Inscritos fictícios, para demonstração</DemoNote>}
        </div>

        {sent ? (
          <div>
            <h3 ref={result} tabIndex={-1} className="t-heading outline-none">{mine[slug] === 'vaga' ? (live ? 'Vaga reservada' : 'Vaga reservada no exemplo') : live ? 'Você está na lista de espera' : 'Você está na lista de espera do exemplo'}</h3>
            <p className="mt-3 text-lg">{course.title}. {course.day}, {course.time}, na Casa da Cultura de Serra Azul.</p>
            <p className="mt-3 text-muted-foreground">{!live ? 'Este é um protótipo: nada foi enviado ou salvo.' : mine[slug] === 'vaga' ? 'Recebemos sua inscrição. A equipe vai falar com você pelo WhatsApp para confirmar a matrícula.' : `Recebemos seus dados.${place ? ` Você é a ${place}ª pessoa da lista.` : ''} Chamamos pelo WhatsApp se abrir uma vaga.`}</p>
            <FollowInvite />
            <Button type="button" variant="outline" className="mt-6" onClick={() => setSent(false)}>Voltar ao formulário</Button>
          </div>
        ) : mine[slug] ? (
          <p className="text-lg font-semibold">{mine[slug] === 'vaga' ? 'Você já tem uma vaga neste curso.' : 'Você já está na lista de espera deste curso.'}{!fixed && ' Escolha outro para fazer mais uma inscrição.'}</p>
        ) : !open ? (
          <div><p className="text-lg font-semibold">As inscrições deste curso abrem em breve.</p><p className="mt-2 text-muted-foreground">Os avisos saem no Instagram {contact.instagram} e no WhatsApp {contact.whatsapp}.</p></div>
        ) : (
          <form key={slug} className="grid gap-5 sm:grid-cols-2" onSubmit={submit}>
            <p className="text-xl font-bold sm:col-span-2">{fixed ? 'Seus dados' : `2. Seus dados para ${course.short}`}</p>
            {full && <p className="sm:col-span-2">As {CLASS_LIMIT} vagas já foram preenchidas. Deixe seu contato: chamamos você se alguém desistir ou se abrir outra turma.</p>}
            <StudentFields onAge={(n) => setMinor(n > 0 && n < 18)} />
            <SelectField label="Como você usa o computador hoje?" name="nivel" options={['Nunca usei', 'Sei o básico', 'Uso bem e quero evoluir']} className="sm:col-span-2" />
            <Consent name="alfabetizado">Quem vai estudar sabe ler e escrever.</Consent>
            <Consent>{minor ? 'Sou responsável por quem vai estudar, autorizo a participação e o uso destes dados, e da foto se eu enviar, no cadastro do curso e para contato.' : 'Autorizo o Tech Solidário a usar estes dados, e a foto se eu enviar, no cadastro do curso e para falar comigo.'} <PrivacyLink />.</Consent>
            {live && <Turnstile key={attempt} />}
            {error && <p role="alert" className="rounded-lg bg-destructive/10 p-4 font-semibold text-destructive sm:col-span-2">{error}</p>}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 sm:col-span-2">
              <Button size="lg" disabled={sending}>{sending ? 'Enviando…' : full ? 'Entrar na lista de espera' : 'Garantir minha vaga'}</Button>
              {!fixed && <Link to={`/cursos/${slug}`} className="inline-flex min-h-11 items-center font-semibold text-brand-strong underline decoration-2 underline-offset-4">Ver detalhes do curso</Link>}
            </div>
          </form>
        )}
        </>}
      </div>
    </div>
  )
}
