import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Check, ChevronDown } from 'lucide-react'
import { Keycap, toneTint } from '@/components/brand'
import { CourseCard } from '@/components/courses'
import { CourseDemo, ProjectPreview } from '@/components/courses/CourseDemo'
import { EnrolForm } from '@/components/courses/Enrol'
import { Choice, PageHero, Photo, Reveal, SectionTitle } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { contact } from '@/data/site'
import { certificateRules, CLASS_LIMIT, CLASS_TIME, courseBySlug, courses, firstClass, grading, MIN_AGE, WORKLOAD } from '@/data/courses'
import { coursePages } from '@/data/course-pages'
import { cn } from '@/lib/utils'
import { NotFound } from './Other'
import { useEnrolmentOpen } from '@/lib/inscricao'

const areas = ['Todos', 'Primeiros passos', 'Programação e sites', 'Produtividade'] as const

export function Courses() {
  const [area, setArea] = useState<(typeof areas)[number]>('Todos')
  const shown = courses.filter((c) => area === 'Todos' || c.area === area)
  return (
    <>
      <PageHero title="Cursos gratuitos, do primeiro clique ao primeiro projeto" lead={`Quatro cursos previstos para 2027, um por noite, de segunda a quinta, das ${CLASS_TIME}. Na Casa da Cultura de Serra Azul, com só ${CLASS_LIMIT} vagas por turma. Inscrições abertas.`} />
      <section className="bg-ground py-14 md:py-20">
        <div className="wrap">
          <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <h2 className="t-heading">O que você quer fazer?</h2>
            <Choice label="Filtrar cursos por objetivo" options={areas} value={area} onChange={setArea} />
          </div>
          <div className="grid gap-6 md:grid-cols-2">{shown.map((c) => <CourseCard key={c.slug} course={c} />)}</div>
        </div>
      </section>
      <section className="pt-20 md:pt-24">
        <div className="wrap">
          <SectionTitle title="Aprender, praticar, produzir e partilhar" lead={`São ${WORKLOAD.weeks} semanas com aula na sala e reforço online, pelo celular ou pelo computador.`} />
          <dl className="grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
            {[['Aprender', 'Um vídeo curto e a explicação de quem ensina apresentam o assunto.'], ['Praticar', 'Cada pessoa repete o passo a passo no próprio computador.'], ['Produzir', 'Um desafio por semana, individual ou em dupla, até o projeto final.'], ['Partilhar', 'A turma mostra o que fez, tira dúvidas e aprende junto.']].map(([t, d]) => <div key={t}><dt className="text-2xl font-bold [font-stretch:88%]">{t}</dt><dd className="mt-2 text-lg text-muted-foreground">{d}</dd></div>)}
          </dl>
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

/** Página de cada curso: por que aprender, experimente, onde usar, ementa, projeto final e inscrição. */
export function CourseDetail() {
  const slug = useParams().slug
  const open = useEnrolmentOpen(slug)
  const c = courseBySlug(slug)
  if (!c) return <NotFound />
  const page = coursePages[c.slug]
  const next = courseBySlug(page.next.slug)!
  const highlights = [[c.day, c.time], [firstClass[c.dayShort].replace(' de 2027', ''), 'Primeira aula, com acolhida'], [`${WORKLOAD.weeks} semanas`, `${WORKLOAD.inPerson} horas na sala`], ['Gratuito', `${CLASS_LIMIT} alunos por turma`]]
  const facts = [['Objetivo', c.goal], ['Onde', contact.place], ['Carga horária', `${WORKLOAD.inPerson} horas na sala e cerca de ${WORKLOAD.online} horas online`], ['Vagas', `${CLASS_LIMIT} alunos por turma`], ['Ferramentas', c.tools], ['Para quem', c.audience], ['Requisitos', `Ter a partir de ${MIN_AGE} anos, saber ler e escrever e ter um Gmail`], ['O que levar', c.bring]]
  return (
    <>
      <PageHero title={c.title} lead={page.pitch} photo={c.cardImage?.src ?? c.photo} alt={c.cardImage?.alt ?? c.alt} caption={c.cardImage?.ilustrativa ? 'Imagem ilustrativa' : undefined}>
        <Button asChild size="lg"><a href="#inscricao">Garantir minha vaga</a></Button>
        <Button asChild size="lg" variant="light"><a href="#ementa">Ver a ementa</a></Button>
        <p className="w-full text-lg">{open ? <><strong>Inscrições abertas. São só {CLASS_LIMIT} vagas.</strong> Completou a turma, só lista de espera.</> : <><strong>Inscrições em breve.</strong> São só {CLASS_LIMIT} vagas. Acompanhe pelo Instagram ou pelo WhatsApp.</>}</p>
      </PageHero>
      <section aria-label="Resumo do curso" className="bg-brand-tint">
        <dl className="wrap grid grid-cols-2 gap-x-6 gap-y-6 py-8 lg:grid-cols-4">
          {highlights.map(([k, v]) => <div key={k} className="flex flex-col"><dt className="text-xl leading-tight font-bold [font-stretch:88%] md:text-2xl">{k}</dt><dd className="mt-1">{v}</dd></div>)}
        </dl>
      </section>

      <section className="py-16 md:py-24">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
          <div>
            <h2 className="t-title">{page.why.title}</h2>
            <p className="t-lead mt-5">{page.why.text}</p>
          </div>
          <dl className="space-y-8">
            {page.why.reasons.map(([t, d], i) => (
              <Reveal key={t} delay={i * 70}>
                <dt className="text-2xl leading-tight font-bold [font-stretch:88%]">{t}</dt>
                <dd className="mt-2 text-lg text-muted-foreground">{d}</dd>
              </Reveal>
            ))}
          </dl>
        </div>
      </section>

      <section className="pb-16 md:pb-24">
        <div className="wrap">
          <SectionTitle title={page.demo.title} lead={page.demo.lead} />
          <CourseDemo key={c.slug} slug={c.slug} />
        </div>
      </section>

      <section className="bg-ground py-16 md:py-24">
        <div className="wrap">
          <SectionTitle title="Onde você vai usar" lead="Exemplos do dia a dia de quem mora aqui na região." />
          <ul className="grid gap-4 md:grid-cols-2 md:gap-5">
            {page.uses.map(([t, d]) => <li key={t} className="rounded-xl bg-white p-6 md:p-8"><h3 className={cn('inline-block rounded-md px-3 py-1 text-xl', toneTint[c.tone])}>{t}</h3><p className="mt-4 text-xl leading-relaxed">{d}</p></li>)}
          </ul>
        </div>
      </section>

      <section id="ementa" className="py-16 md:py-24">
        <div className="wrap grid gap-14 lg:grid-cols-[1.7fr_1fr] lg:gap-16">
          <div className="min-w-0">
            <h2 className="t-title">Ementa: {c.weeks.length} aulas, uma por semana</h2>
            <p className="t-lead mt-4 text-muted-foreground">Toda aula termina com algo feito por você. O programa pode mudar de acordo com a turma.</p>
            <p className="mt-6 rounded-lg bg-brand-tint p-5 text-lg"><strong>A primeira aula começa com a acolhida.</strong> A equipe mostra o sistema e ajuda quem ainda não tem Gmail a criar o seu.</p>
            {page.modules.map((m, mi) => (
              <section key={m} className="mt-10">
                <h3 className="text-2xl">{m}</h3>
                <ol start={mi * 3 + 1} className="mt-4 space-y-3">
                  {c.weeks.slice(mi * 3, mi * 3 + 3).map(([lesson, delivery], j) => {
                    const n = mi * 3 + j
                    return (
                      <li key={lesson} className="flex gap-4 rounded-xl bg-ground p-4 md:gap-5 md:p-5">
                        <Keycap tone={c.tone} size="sm">{n + 1}</Keycap>
                        <div className="min-w-0">
                          <h4 className="text-xl leading-snug">{lesson}</h4>
                          <p className="mt-1 text-lg text-muted-foreground">{page.details[n]}</p>
                          <p className="mt-2">Você faz: <strong>{delivery.charAt(0).toLowerCase() + delivery.slice(1)}</strong></p>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              </section>
            ))}
          </div>
          <aside className="self-start rounded-xl bg-ground p-7 lg:sticky lg:top-28">
            <h2 className="t-heading">Informações do curso</h2>
            <dl className="mt-5 space-y-4">
              {facts.map(([k, v]) => <div key={k}><dt className="text-muted-foreground">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
            </dl>
          </aside>
        </div>
      </section>

      <section className="on-dark bg-navy py-16 text-white md:py-24">
        <div className="wrap grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-20">
          <div>
            <h2 className="t-title">Projeto final: {c.project.title.charAt(0).toLowerCase() + c.project.title.slice(1)}</h2>
            <p className="t-lead mt-5 text-on-navy">{page.project.lead}</p>
            <h3 className="mt-8 text-xl">O que ele precisa ter</h3>
            <ul className="mt-4 space-y-3 text-lg">{c.project.items.map((l) => <li key={l} className="flex gap-3"><Check className="mt-1 size-5 shrink-0" strokeWidth={3} aria-hidden="true" />{l}</li>)}</ul>
            <p className="mt-8 text-lg">{page.project.keep}</p>
            <Button asChild size="lg" variant="light" className="mt-8"><a href="#inscricao">Garantir minha vaga</a></Button>
          </div>
          <ProjectPreview slug={c.slug} title={c.project.title} />
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="wrap grid gap-14 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 className="t-title">Dúvidas comuns</h2>
            <div className="mt-7 space-y-3">
              {[...page.faq, ['E se eu faltar em uma aula?', 'Avise a equipe pelo WhatsApp e revise o conteúdo online. Para o certificado, é preciso estar em pelo menos 75% das aulas, ou seja, 9 das 12.'] as [string, string]].map(([q, a]) => (
                <details key={q} className="group rounded-xl bg-ground">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">{q}<ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
                  <p className="px-5 pb-5 text-lg text-muted-foreground">{a}</p>
                </details>
              ))}
            </div>
          </div>
          <div>
            <h2 className="t-title">Para receber o certificado</h2>
            <ul className="mt-7 space-y-3 text-lg">{certificateRules.map((l) => <li key={l} className="flex gap-3"><Check className="mt-1 size-5 shrink-0 text-green" strokeWidth={3} aria-hidden="true" />{l}</li>)}</ul>
            <p className="mt-6 text-muted-foreground">A nota final vem {grading.map(([g, n]) => `${g.startsWith('Presença') ? 'da' : 'do'} ${g.toLowerCase()} (${n}%)`).join(' e ')}. Os exercícios da aula e os treinos online não valem nota: servem para praticar, e o professor acompanha cada um.</p>
          </div>
        </div>
      </section>

      <section id="inscricao" className="bg-ground py-16 md:py-24">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <div>
            <h2 className="t-title">Garanta sua vaga</h2>
            <p className="t-lead mt-4 text-muted-foreground">O curso é presencial, com só {CLASS_LIMIT} alunos por turma. Quando completa, quem chega depois vai para a lista de espera.</p>
            <p className="mt-4 text-lg">Para alunos a partir de {MIN_AGE} anos que já sabem ler e escrever.</p>
          </div>
          <EnrolForm key={c.slug} fixed={c} />
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="wrap">
          <SectionTitle title="Depois deste curso" lead={page.next.text} action={<Button asChild variant="outline"><Link to={`/cursos/${next.slug}`}>Conhecer {next.short}</Link></Button>} />
          <ul className="grid gap-5 sm:grid-cols-3">
            {courses.filter((o) => o !== c).map((o) => (
              <li key={o.slug}><Link to={`/cursos/${o.slug}`} className="group block"><Photo src={o.cardImage?.src ?? o.photo} alt="" className="aspect-[3/2]" imgClass="transition-transform duration-500 group-hover:scale-[1.03]" /><span className="mt-4 block text-xl font-bold [font-stretch:88%] group-hover:underline">{o.short}</span><span className="text-muted-foreground">{o.day}</span></Link></li>
            ))}
          </ul>
        </div>
      </section>
    </>
  )
}
