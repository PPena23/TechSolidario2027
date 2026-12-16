import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Check } from 'lucide-react'
import { Keycap } from '@/components/brand'
import { CourseCard } from '@/components/courses'
import { Choice, demoToast, DemoNote, Field, PageHero, Photo, SectionTitle, SelectField } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { contact } from '@/data/site'
import { courseBySlug, courses } from '@/data/courses'
import { NotFound } from './Other'

const areas = ['Todos', 'Primeiros passos', 'Trabalho e renda', 'Criação'] as const

export function Courses() {
  const [area, setArea] = useState<(typeof areas)[number]>('Todos')
  const shown = courses.filter((c) => area === 'Todos' || c.area === area)
  return (
    <>
      <PageHero title="Cursos gratuitos, do primeiro clique ao primeiro projeto" lead="Quatro cursos previstos para o novo ciclo, presenciais, na Casa da Cultura de Serra Azul. Não precisa ter computador." />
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
              ['Tenho medo de mexer no computador', 'informatica-com-ia'],
              ['Quero vender mais pelo celular', 'marketing-digital'],
              ['Tenho uma ideia de aplicativo', 'aplicativos-low-code'],
              ['Quero gravar vídeos', 'universo-youtube'],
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
  const facts = [['Quando', `${c.day}, ${c.time}`], ['Onde', contact.place], ['Para quem', c.audience], ['O que levar', c.bring], ['Quanto custa', 'Nada. É gratuito.']]
  return (
    <>
      <PageHero title={c.title} lead={c.summary} photo={c.photo} alt={c.alt} credit>
        <Button asChild size="lg"><a href="#interesse">Quero participar</a></Button>
      </PageHero>
      <section className="py-16 md:py-24">
        <div className="wrap grid gap-14 lg:grid-cols-[1.5fr_1fr] lg:gap-20">
          <div>
            <h2 className="t-title">O que você vai aprender</h2>
            <ul className="mt-7 space-y-4 text-lg">
              {c.learn.map((l) => <li key={l} className="flex gap-4"><span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-green text-white"><Check className="size-4.5" strokeWidth={3} aria-hidden="true" /></span>{l}</li>)}
            </ul>
            <h2 className="t-title mt-16">As {c.lessons.length} aulas</h2>
            <p className="mt-3 text-muted-foreground">Programa previsto. Pode mudar de acordo com a turma.</p>
            <ol className="mt-7 grid gap-x-8 gap-y-4 sm:grid-cols-2">
              {c.lessons.map((l, i) => <li key={l} className="flex items-center gap-4 text-lg"><Keycap tone={c.tone} size="sm">{i + 1}</Keycap>{l}</li>)}
            </ol>
          </div>
          <aside className="self-start rounded-xl bg-ground p-7 lg:sticky lg:top-28">
            <h2 className="t-heading">Informações do curso</h2>
            <dl className="mt-5 space-y-5">
              {facts.map(([k, v]) => <div key={k}><dt className="text-muted-foreground">{k}</dt><dd className="text-lg font-semibold">{v}</dd></div>)}
            </dl>
            <p className="mt-6 text-[0.9375rem] text-muted-foreground">Dia e horário de referência, a confirmar na abertura das turmas.</p>
          </aside>
        </div>
      </section>
      <section id="interesse" className="bg-ground py-16 md:py-24">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <div>
            <h2 className="t-title">Avise que você quer participar</h2>
            <p className="t-lead mt-4 text-muted-foreground">Quando as turmas abrirem, chamamos você. Leva um minuto.</p>
            <DemoNote className="mt-6">Formulário de demonstração: nada é enviado</DemoNote>
          </div>
          <form className="grid gap-5 rounded-xl bg-white p-6 sm:grid-cols-2 md:p-8" onSubmit={(e) => { e.preventDefault(); demoToast('Interesse registrado no exemplo') }}>
            <Field label="Seu nome" name="nome" autoComplete="name" required className="sm:col-span-2" />
            <Field label="WhatsApp com DDD" name="tel" type="tel" inputMode="tel" autoComplete="tel" required placeholder="(16) 90000-0000" />
            <SelectField label="Idade de quem vai estudar" name="idade" options={['Até 17 anos', '18 a 29', '30 a 59', '60 ou mais']} />
            <SelectField label="Como você usa o computador hoje?" name="nivel" options={['Nunca usei', 'Sei o básico', 'Uso bem e quero evoluir']} className="sm:col-span-2" />
            <Button size="lg" className="sm:col-span-2 sm:justify-self-start">Enviar interesse</Button>
          </form>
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
