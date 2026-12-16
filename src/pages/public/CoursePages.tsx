import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Check } from 'lucide-react'
import { CourseCard } from '@/components/courses'
import { EnrolForm } from '@/components/courses/Enrol'
import { Choice, PageHero, Photo, SectionTitle } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { contact } from '@/data/site'
import { CLASS_LIMIT, CLASS_TIME, courseBySlug, courses } from '@/data/courses'
import { NotFound } from './Other'

const areas = ['Todos', 'Primeiros passos', 'Programação e sites', 'Produtividade'] as const

export function Courses() {
  const [area, setArea] = useState<(typeof areas)[number]>('Todos')
  const shown = courses.filter((c) => area === 'Todos' || c.area === area)
  return (
    <>
      <PageHero title="Cursos gratuitos, do primeiro clique ao primeiro projeto" lead={`Quatro cursos previstos para 2027, um por noite, de segunda a quinta, das ${CLASS_TIME}. Na Casa da Cultura de Serra Azul, com ${CLASS_LIMIT} vagas por turma.`} />
      <section className="bg-ground py-14 md:py-20">
        <div className="wrap">
          <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <h2 className="t-heading">O que você quer fazer?</h2>
            <Choice label="Filtrar cursos por objetivo" options={areas} value={area} onChange={setArea} />
          </div>
          <div className="grid gap-6 md:grid-cols-2">{shown.map((c) => <CourseCard key={c.slug} course={c} />)}</div>
        </div>
      </section>
      <section className="py-20 md:py-24">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <div>
            <h2 className="t-title">Não sabe por onde começar?</h2>
            <p className="t-lead mt-4 text-muted-foreground">Escolha a frase mais parecida com você.</p>
          </div>
          <ul className="space-y-3">
            {[
              ['Tenho medo de mexer no computador', 'informatica-do-zero'],
              ['Quero aprender a programar', 'programacao-do-zero'],
              ['Quero fazer meu próprio site', 'criacao-de-sites'],
              ['Quero ganhar tempo com a IA', 'aplicativos-ia-e-automacao'],
            ].map(([t, slug]) => {
              const c = courseBySlug(slug)!
              return (
                <li key={slug}>
                  <Link to={`/cursos/${slug}`} className="flex min-h-18 flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded-xl bg-ground px-6 py-4 hover:bg-brand-tint">
                    <span className="text-xl font-semibold">“{t}”</span>
                    <span className="font-semibold text-brand-strong underline decoration-2 underline-offset-4">{c.short}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      </section>
    </>
  )
}

export function CourseDetail() {
  const c = courseBySlug(useParams().slug)
  if (!c) return <NotFound />
  const facts = [['Quando', `${c.day}, ${c.time}`], ['Onde', contact.place], ['Vagas', `${CLASS_LIMIT} pessoas, presencial`], ['Para quem', c.audience], ['O que levar', c.bring], ['Quanto custa', 'Nada. É gratuito.']]
  return (
    <>
      <PageHero title={c.title} lead={c.summary} photo={c.photo} alt={c.alt} credit>
        <Button asChild size="lg"><a href="#inscricao">Quero me inscrever</a></Button>
      </PageHero>
      <section className="py-16 md:py-24">
        <div className="wrap grid gap-14 lg:grid-cols-[1.5fr_1fr] lg:gap-20">
          <div>
            <h2 className="t-title">O que você vai aprender</h2>
            <ul className="mt-7 space-y-4 text-lg">
              {c.topics.map((l) => <li key={l} className="flex gap-4"><span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-green text-white"><Check className="size-4.5" strokeWidth={3} aria-hidden="true" /></span>{l}</li>)}
            </ul>
            <p className="mt-10 rounded-xl bg-ground p-6 text-lg">O programa completo, com aulas, carga horária e critérios de conclusão, está em preparação.</p>
          </div>
          <aside className="self-start rounded-xl bg-ground p-7 lg:sticky lg:top-28">
            <h2 className="t-heading">Informações do curso</h2>
            <dl className="mt-5 space-y-5">
              {facts.map(([k, v]) => <div key={k}><dt className="text-muted-foreground">{k}</dt><dd className="text-lg font-semibold">{v}</dd></div>)}
            </dl>
            <p className="mt-6 text-[0.9375rem] text-muted-foreground">A data de início será confirmada na abertura das turmas.</p>
          </aside>
        </div>
      </section>
      <section id="inscricao" className="scroll-mt-20 bg-ground py-16 md:py-24">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <div>
            <h2 className="t-title">Faça sua inscrição</h2>
            <p className="t-lead mt-4 text-muted-foreground">A turma é presencial e fecha com {CLASS_LIMIT} pessoas. Depois disso, as inscrições vão para a lista de espera.</p>
          </div>
          <EnrolForm key={c.slug} fixed={c} />
        </div>
      </section>
      <section className="py-16 md:py-24">
        <div className="wrap">
          <SectionTitle title="Veja também" />
          <ul className="grid gap-5 sm:grid-cols-3">
            {courses.filter((o) => o !== c).map((o) => (
              <li key={o.slug}><Link to={`/cursos/${o.slug}`} className="group block"><Photo src={o.photo} alt="" reference className="aspect-[3/2]" imgClass="transition-transform duration-500 group-hover:scale-[1.03]" /><span className="mt-4 block text-xl font-bold [font-stretch:88%] group-hover:underline">{o.short}</span><span className="text-muted-foreground">{o.day}</span></Link></li>
            ))}
          </ul>
        </div>
      </section>
    </>
  )
}
