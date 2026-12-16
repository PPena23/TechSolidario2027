import { Link } from 'react-router'
import { ArrowRight, Armchair, Clock, UserRound } from 'lucide-react'
import { Keycap } from '@/components/brand'
import { LessonKeys, Photo } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { CLASS_LIMIT, type Course } from '@/data/courses'
import { pct, type Enrolment } from '@/data/student'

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
          <li className="flex items-center gap-2.5 text-orange-strong"><Armchair className="size-5" aria-hidden="true" />Só {CLASS_LIMIT} vagas nesta turma</li>
        </ul>
        <span className="mt-auto inline-flex items-center gap-2 font-semibold text-brand-strong underline decoration-2 underline-offset-4">Conhecer e garantir vaga <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
      </div>
    </article>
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
