import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Check, ExternalLink } from 'lucide-react'
import { InstagramIcon, Keycap, YoutubeIcon } from '@/components/brand'
import { StudentFields } from '@/components/courses/StudentFields'
import { Consent, DemoNote, SelectField } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { CLASS_LIMIT, CLASS_MIN, courses, signups, type Course } from '@/data/courses'
import { contact } from '@/data/site'
import { cn } from '@/lib/utils'

/** Situação da turma em uma frase. */
const stage = (n: number) => n >= CLASS_LIMIT ? 'Turma formada, com lista de espera' : n >= CLASS_MIN ? 'Turma confirmada' : `${CLASS_MIN - n === 1 ? 'Falta 1 inscrição' : `Faltam ${CLASS_MIN - n} inscrições`} para confirmar a turma`
const left = (n: number) => (n === 1 ? '1 vaga livre' : `${n} vagas livres`)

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
  { name: 'YouTube', handle: contact.youtube, url: contact.youtubeUrl, icon: YoutubeIcon, field: 'segue-youtube', done: 'Já me inscrevi no canal' },
  { name: 'Instagram', handle: contact.instagram, url: contact.instagramUrl, icon: InstagramIcon, field: 'segue-instagram', done: 'Já sigo o perfil' },
]

/** Última etapa: seguir os canais do projeto. É uma declaração, as redes não permitem conferir. */
function FollowStep({ minor, onBack, onDone }: { minor: boolean; onBack: () => void; onDone: () => void }) {
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => { title.current?.focus() }, [])
  return (
    <form onSubmit={(e) => { e.preventDefault(); onDone() }}>
      <h3 ref={title} tabIndex={-1} className="t-heading outline-none">Falta seguir nossos canais</h3>
      <p className="mt-3 text-lg">Os vídeos das aulas ficam no YouTube e os avisos saem no Instagram. Abra os dois, siga e marque abaixo para concluir.</p>
      <p className="mt-3 text-muted-foreground">{minor ? 'Como a inscrição é de menor de idade, quem segue é o responsável, com a própria conta.' : 'Não usa uma dessas redes? Alguém da família pode seguir por você.'}</p>
      <ul className="mt-6 space-y-4">
        {channels.map((c) => (
          <li key={c.name} className="rounded-xl bg-ground p-5">
            <a href={c.url} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-4 text-lg font-bold hover:underline">
              <c.icon className="size-8 shrink-0 text-brand-strong" />
              <span className="min-w-0 flex-1">Abrir o {c.name}<span className="block text-base font-normal text-muted-foreground">{c.handle}</span></span>
              <ExternalLink className="size-5 shrink-0" aria-label="abre em outra aba" />
            </a>
            <div className="mt-3"><Consent name={c.field}>{c.done}</Consent></div>
          </li>
        ))}
      </ul>
      <div className="mt-7 flex flex-wrap gap-3">
        <Button size="lg">Concluir inscrição</Button>
        <Button type="button" size="lg" variant="outline" onClick={onBack}>Voltar aos dados</Button>
      </div>
    </form>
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
  const [following, setFollowing] = useState(false)
  const result = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (sent) result.current?.focus() }, [sent])

  const takenOf = (s: string) => signups[s].taken + (mine[s] === 'vaga' ? 1 : 0)
  const course = courses.find((c) => c.slug === slug)!
  const taken = takenOf(slug)
  const full = taken >= CLASS_LIMIT
  const pick = (s: string) => { setSlug(s); setSent(false); setMinor(false); setFollowing(false) }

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
                    <span className="mt-1 block font-semibold">{free > 0 ? `${left(free)}. ${stage(takenOf(c.slug))}.` : stage(CLASS_LIMIT)}</span>
                  </span>
                  {on && <Check className="size-6 shrink-0" strokeWidth={3} aria-hidden="true" />}
                </label>
              )
            })}
          </div>
        </fieldset>
      )}

      <div className="min-w-0 self-start rounded-xl bg-white p-6 md:p-8">
        <div className="mb-7">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 className="text-xl">{full ? 'Turma formada' : left(CLASS_LIMIT - taken)}</h3>
            <p className="text-muted-foreground">{taken} de {CLASS_LIMIT} inscritos</p>
          </div>
          <SeatKeys taken={taken} mine={mine[slug] === 'vaga'} />
          {!full && <p className="mt-4 font-semibold">{stage(taken)}. <span className="font-normal text-muted-foreground">O mínimo é {CLASS_MIN} e o limite é {CLASS_LIMIT}.</span></p>}
          <DemoNote className="mt-4">Inscritos fictícios, para demonstração</DemoNote>
        </div>

        {sent ? (
          <div>
            <h3 ref={result} tabIndex={-1} className="t-heading outline-none">{mine[slug] === 'vaga' ? 'Vaga reservada no exemplo' : 'Você está na lista de espera do exemplo'}</h3>
            <p className="mt-3 text-lg">{course.title}. {course.day}, {course.time}, na Casa da Cultura de Serra Azul.</p>
            <p className="mt-3 text-muted-foreground">Este é um protótipo: nada foi enviado ou salvo.</p>
            <Button type="button" variant="outline" className="mt-6" onClick={() => setSent(false)}>Voltar ao formulário</Button>
          </div>
        ) : mine[slug] ? (
          <p className="text-lg font-semibold">{mine[slug] === 'vaga' ? 'Você já tem uma vaga neste curso.' : 'Você já está na lista de espera deste curso.'}{!fixed && ' Escolha outro para fazer mais uma inscrição.'}</p>
        ) : (
          <>
          {following && <FollowStep minor={minor} onBack={() => setFollowing(false)} onDone={() => { setMine({ ...mine, [slug]: full ? 'espera' : 'vaga' }); setSent(true); setMinor(false); setFollowing(false) }} />}
          {/* Continua montado na última etapa para não perder o que foi preenchido. */}
          <form key={slug} className={following ? 'hidden' : 'grid gap-5 sm:grid-cols-2'} onSubmit={(e) => { e.preventDefault(); setFollowing(true) }}>
            <p className="text-xl font-bold sm:col-span-2">{fixed ? 'Seus dados' : `2. Seus dados para ${course.short}`}</p>
            {full && <p className="sm:col-span-2">As {CLASS_LIMIT} vagas já foram preenchidas. Deixe seu contato: chamamos você se alguém desistir ou se abrir outra turma.</p>}
            <StudentFields onAge={(n) => setMinor(n > 0 && n < 18)} />
            <SelectField label="Como você usa o computador hoje?" name="nivel" options={['Nunca usei', 'Sei o básico', 'Uso bem e quero evoluir']} className="sm:col-span-2" />
            <Consent name="alfabetizado">Quem vai estudar sabe ler e escrever.</Consent>
            <Consent>{minor ? 'Sou responsável por quem vai estudar, autorizo a participação e o uso destes dados e da foto no cadastro do curso e para contato.' : 'Autorizo o Tech Solidário a usar estes dados e a foto no cadastro do curso e para falar comigo.'}</Consent>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 sm:col-span-2">
              <Button size="lg">Continuar</Button>
              {!fixed && <Link to={`/cursos/${slug}`} className="inline-flex min-h-11 items-center font-semibold text-brand-strong underline decoration-2 underline-offset-4">Ver detalhes do curso</Link>}
            </div>
          </form>
          </>
        )}
      </div>
    </div>
  )
}
