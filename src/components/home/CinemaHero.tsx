import { useState } from 'react'
import { Link } from 'react-router'
import { Pause, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CLASS_LIMIT, courses, daysToStart, START } from '@/data/courses'
import { useEnrolmentOpen } from '@/lib/inscricao'
import { cn } from '@/lib/utils'

/**
 * Abertura em forma de filme: quatro tomadas com fotos REAIS da sala, legendadas.
 * Só CSS (transform e opacity). Com "reduzir movimento", fica parada na sala pronta.
 */
const shots = [
  { src: '/img/sala/sala-antes.webp', move: 'film-push', pos: 'object-[50%_40%] saturate-[.55]', line: 'Maio de 2024. A sala estava parada.' },
  { src: '/img/sala/manutencao.webp', move: 'film-pan', pos: 'object-[65%_60%] brightness-110', line: 'Voluntários recuperaram 12 computadores.' },
  { src: '/img/sala/sala-2025.webp', move: 'film-pull', pos: 'object-[78%_70%] brightness-[1.35] saturate-[1.15]', line: '2025. A sala ficou pronta para ensinar.' },
  { src: '/img/sala/bancada-2025.webp', move: 'film-push', pos: 'object-[50%_24%] brightness-[1.3] saturate-[1.15]', line: 'Agora, um destes lugares espera por você.' },
]

export function CinemaHero() {
  const [paused, setPaused] = useState(false)
  const days = daysToStart()
  const open = useEnrolmentOpen()
  const title = open ? 'Inscrições abertas' : 'Inscrições em breve'
  const facts: [string, string][] = [
    [`${CLASS_LIMIT} vagas por curso`, 'Completou a turma, só lista de espera'],
    [`${CLASS_LIMIT * courses.length} vagas no total`, `${courses.length} cursos presenciais e gratuitos`],
    days > 1 ? [`Faltam ${days} dias`, `Primeira aula em ${START.replace(' de 2027', '')}`] : days === 1 ? ['É amanhã', 'Primeira aula em 11 de janeiro'] : ['Aulas em andamento', `Desde ${START}`],
  ]
  return (
    <section aria-label={title} data-paused={paused || undefined} className="film on-dark relative isolate flex min-h-[40rem] flex-col overflow-hidden bg-[#06121f] text-white lg:min-h-[min(calc(100svh-7rem),56rem)]">
      <div className="absolute inset-0 -z-10" aria-hidden="true">
        {shots.map((s, i) => (
          <div key={s.src} className="film-shot absolute inset-0" style={{ animationDelay: `${i * 6}s` }}>
            <img src={s.src} alt="" fetchPriority={i ? 'low' : 'high'} decoding="async" className={cn('size-full object-cover', s.move, s.pos)} style={{ animationDelay: `${i * 6}s` }} />
          </div>
        ))}
        {/* A cor acompanha a história: fria em 2024, clara na sala pronta. O degradê garante a leitura do texto. */}
        <div className="absolute inset-0 bg-brand-deep/15 mix-blend-multiply" />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,#06121f_8%,rgb(6_18_31/.82)_56%,rgb(6_18_31/.62)_78%,rgb(6_18_31/.05)_100%)] lg:bg-[linear-gradient(to_right,rgb(6_18_31/.95)_0%,rgb(6_18_31/.84)_36%,rgb(6_18_31/.12)_72%,rgb(6_18_31/0)_100%),linear-gradient(to_top,rgb(6_18_31/.85)_12%,transparent_32%)]" />
      </div>
      <div className="film-bar absolute inset-x-0 top-0 -z-10 h-1/2 origin-top bg-[#06121f]" aria-hidden="true" />
      <div className="film-bar absolute inset-x-0 bottom-0 -z-10 h-1/2 origin-bottom bg-[#06121f]" aria-hidden="true" />

      <div className="wrap flex flex-1 flex-col justify-end pt-40 pb-8 lg:justify-center lg:py-14">
        <h1 className="text-[clamp(2.75rem,1.1rem+7vw,6.75rem)] leading-[0.98] font-extrabold tracking-[-0.035em] [font-stretch:82%]">
          <span className="block overflow-hidden pb-[0.12em]"><span className="film-line block">{title}</span></span>{' '}
          <span className="-mt-[0.06em] block overflow-hidden pb-[0.14em]"><span className="film-line block text-[0.56em] leading-[1.05] font-bold tracking-[-0.025em] [animation-delay:420ms]">para os novos cursos</span></span>
        </h1>
        <div className="film-rise">
          <p className="mt-4 max-w-[34rem] text-xl leading-relaxed md:text-[1.375rem]">Programação, criação de sites, informática e inteligência artificial. De graça, em Serra Azul. <strong>São só {CLASS_LIMIT} vagas por curso.</strong></p>
          <div className="mt-7 flex flex-wrap gap-3">
            {open && <Button asChild size="lg"><a href="#inscricao">Garantir minha vaga</a></Button>}
            <Button asChild size="lg" variant="light"><Link to="/cursos">Ver os quatro cursos</Link></Button>
          </div>
        </div>
      </div>

      <div className="wrap flex items-center justify-between gap-5 pb-5">
        <div className="grid min-h-14 flex-1 items-center text-lg text-white lg:text-right" aria-hidden="true">
          {shots.map((s, i) => <p key={s.line} className="film-caption [grid-area:1/1]" style={{ animationDelay: `${i * 6}s` }}>{s.line}</p>)}
        </div>
        <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? 'Continuar o filme de abertura' : 'Pausar o filme de abertura'} className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-white text-navy motion-reduce:hidden">
          {paused ? <Play className="size-5" aria-hidden="true" /> : <Pause className="size-5" aria-hidden="true" />}
        </button>
      </div>

      <div className="bg-brand-strong">
        <dl className="wrap grid gap-x-8 gap-y-4 py-5 sm:grid-cols-3 md:py-6">
          {facts.map(([k, v]) => <div key={k}><dt className="text-2xl leading-tight font-extrabold [font-stretch:85%] md:text-3xl">{k}</dt><dd>{v}</dd></div>)}
        </dl>
      </div>
    </section>
  )
}
