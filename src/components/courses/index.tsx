import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, Clock, UserRound } from 'lucide-react'
import { Keycap } from '@/components/brand'
import { LessonKeys, Photo } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { courses, type Course } from '@/data/courses'
import { pct, type Enrolment } from '@/data/student'
import { cn } from '@/lib/utils'

/** Cartão de curso do portal público. */
export function CourseCard({ course }: { course: Course }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl bg-white">
      <Photo src={course.photo} alt={course.alt} reference className="aspect-[16/9] rounded-none" imgClass="transition-transform duration-500 group-hover:scale-[1.03]" />
      <div className="flex flex-1 flex-col p-6 md:p-7">
        <div className="flex items-start gap-4">
          <Keycap tone={course.tone} className="mt-0.5">{course.dayShort}</Keycap>
          <h3 className="text-[1.4375rem]">
            <Link to={`/cursos/${course.slug}`} className="after:absolute after:inset-0">{course.title}</Link>
          </h3>
        </div>
        <p className="mt-4 text-muted-foreground">{course.summary}</p>
        <ul className="mt-5 mb-6 space-y-2 font-semibold">
          <li className="flex items-center gap-2.5"><Clock className="size-5 text-brand-strong" aria-hidden="true" />{course.day}, {course.time}</li>
          <li className="flex items-center gap-2.5"><UserRound className="size-5 text-brand-strong" aria-hidden="true" />{course.level}</li>
        </ul>
        <span className="mt-auto inline-flex items-center gap-2 font-semibold text-brand-strong underline decoration-2 underline-offset-4">Ver o curso <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
      </div>
    </article>
  )
}

/** A semana de cursos: uma tecla por dia, com a foto do curso em foco ao lado. */
export function CourseWeek() {
  const [on, setOn] = useState(0)
  return (
    <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:gap-14">
      <ul className="space-y-3">
        {courses.map((c, i) => (
          <li key={c.slug}>
            <Link
              to={`/cursos/${c.slug}`}
              onMouseEnter={() => setOn(i)}
              onFocus={() => setOn(i)}
              className={cn('group grid grid-cols-[auto_1fr] items-center gap-x-5 gap-y-3 rounded-xl bg-white p-5 transition-colors sm:grid-cols-[auto_1fr_auto] md:p-6', on === i && 'lg:bg-navy lg:text-white')}
            >
              <Keycap tone={c.tone} size="lg" className="max-sm:h-14 max-sm:min-w-14 max-sm:text-lg">{c.dayShort}</Keycap>
              <span>
                <span className="block text-[1.3125rem] leading-tight font-bold [font-stretch:88%]">{c.title}</span>
                <span className={cn('mt-1.5 block text-muted-foreground', on === i && 'lg:text-on-navy')}>{c.time}. {c.level}.</span>
              </span>
              <ArrowRight className="size-6 transition-transform group-hover:translate-x-1 max-sm:hidden" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      <div className="relative hidden lg:block" aria-hidden="true">
        {courses.map((c, i) => (
          <figure key={c.slug} className={cn('absolute inset-0 overflow-hidden rounded-xl transition-opacity duration-300', on === i ? 'opacity-100' : 'opacity-0')}>
            <img src={c.photo} alt="" className="size-full object-cover" />
            <figcaption className="absolute bottom-3 left-3 rounded-md bg-navy px-2.5 py-1 text-[0.8125rem] font-semibold text-white">Foto de referência</figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}

/** Curso em andamento, no portal do aluno. */
export function EnrolmentCard({ e }: { e: Enrolment }) {
  const { course, done } = e
  const total = course.lessons.length
  return (
    <article className="flex flex-col rounded-xl border bg-white p-5 md:p-6">
      <div className="flex items-center gap-4">
        <img src={course.photo} alt="" className="size-18 shrink-0 rounded-lg object-cover" />
        <div className="min-w-0">
          <h3 className="text-xl">{course.short}</h3>
          <p className="mt-1 text-muted-foreground">{done} de {total} aulas feitas <strong className="text-foreground">({pct(e)}%)</strong></p>
        </div>
      </div>
      <div className="my-5"><LessonKeys total={total} done={done} label={`Aulas de ${course.short}`} /></div>
      <p className="mb-5">Próxima aula na sala: <strong>{e.next}</strong></p>
      <Button asChild variant="outline" className="mt-auto w-full"><Link to={`/aluno/cursos/${course.slug}`}>Abrir curso</Link></Button>
    </article>
  )
}
