import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, HeartHandshake } from 'lucide-react'
import { LabCampaign } from '@/components/brand'
import { EnrolForm } from '@/components/courses/Enrol'
import { Photo, Reveal, SectionTitle } from '@/components/shared'
import { CampaignMeter } from '@/components/shared/Campaign'
import { Button } from '@/components/ui/button'
import { money, STATION, UNITS, unitsFunded } from '@/data/campaign'
import { CLASS_LIMIT, CLASS_MIN, CLASS_TIME, MIN_AGE, START, WORKLOAD } from '@/data/courses'
import { history, indicators, partners } from '@/data/site'

/** Antes e depois com fotos reais da sala. Funciona com mouse, dedo e teclado. */
export function BeforeAfter() {
  const [x, setX] = useState(50)
  return (
    <figure>
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-secondary has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand">
        <img src="/img/sala/sala-2025.webp" alt="Depois, em 2025: sala com fileiras de computadores montados" className="absolute inset-0 size-full object-cover" loading="lazy" />
        <img src="/img/sala/sala-antes.webp" alt="Antes, em maio de 2024: mesas improvisadas e fios soltos" className="absolute inset-0 size-full object-cover" style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }} loading="lazy" />
        <div className="pointer-events-none absolute inset-y-0 w-1 -translate-x-1/2 bg-white" style={{ left: `${x}%` }}>
          <span className="key absolute top-1/2 left-1/2 flex h-12 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-lg bg-white pb-1 text-xl font-bold text-navy [--key-depth:4px] [--key-edge:#b9cad9]" aria-hidden="true">‹ ›</span>
        </div>
        <span className="absolute bottom-3 left-3 rounded-md bg-navy px-2.5 py-1 text-sm font-semibold text-white">Maio de 2024</span>
        <span className="absolute right-3 bottom-3 rounded-md bg-white px-2.5 py-1 text-sm font-semibold text-navy">Maio de 2025</span>
        <input type="range" min={0} max={100} value={x} onChange={(e) => setX(+e.target.value)} aria-label="Comparar a sala antes e depois" className="absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0" />
      </div>
      <figcaption className="mt-3 text-[0.9375rem] text-muted-foreground">A mesma sala da Casa da Cultura, um ano depois.</figcaption>
    </figure>
  )
}

export function PartnerWall({ limit }: { limit?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
      {partners.slice(0, limit).map((p) => (
        <li key={p.name} className="overflow-hidden rounded-lg bg-white"><img src={`/img/parceiros/${p.img}.webp`} alt={p.name} width={300} height={232} loading="lazy" className="w-full" /></li>
      ))}
    </ul>
  )
}

export function Home() {
  return (
    <>
      {/* Abertura */}
      <section className="on-dark bg-navy text-white">
        <div className="wrap grid gap-8 pt-12 pb-10 md:pt-14 lg:grid-cols-[1.5fr_1fr] lg:items-end lg:gap-12 lg:pb-12">
          <h1 className="t-display">Tecnologia que transforma conhecimento em oportunidades.</h1>
          <div>
            <p className="t-lead text-on-navy">Cursos gratuitos e presenciais de informática, programação, sites e inteligência artificial, em Serra Azul.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="lg"><a href="#inscricao">Quero me inscrever</a></Button>
              <Button asChild size="lg" variant="light"><Link to="/cursos">Conheça nossos cursos</Link></Button>
            </div>
          </div>
        </div>
        <div className="relative">
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-white" aria-hidden="true" />
          <div className="wrap relative max-sm:px-0">
            <Photo src="/img/referencia/curso-biblioteca.webp" alt="Grupo de adultos com notebooks em volta de uma mesa, em um curso dentro de uma biblioteca" reference eager className="aspect-[4/3] max-sm:rounded-none sm:aspect-[16/7]" imgClass="object-[50%_70%]" />
          </div>
        </div>
      </section>

      {/* Inscrição presencial */}
      <section id="inscricao" className="scroll-mt-20 bg-ground py-16 md:py-24">
        <div className="wrap">
          <SectionTitle title="Inscreva-se em um curso presencial" lead={`De segunda a quinta, das ${CLASS_TIME}, um curso por noite, durante ${WORKLOAD.weeks} semanas, a partir de ${START}. A turma começa com pelo menos ${CLASS_MIN} inscritos e fecha com ${CLASS_LIMIT}. Para alunos a partir de ${MIN_AGE} anos que já sabem ler e escrever.`} action={<Button asChild variant="outline"><Link to="/cursos">Comparar os cursos</Link></Button>} />
          <EnrolForm />
        </div>
      </section>

      {/* Indicadores: resultado e planejamento nunca se misturam */}
      <section className="py-16 md:py-24" aria-label="Indicadores do projeto">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.25fr] lg:items-stretch lg:gap-16">
          <Reveal className="flex flex-col justify-center">
            <p className="flex items-end gap-5">
              <span className="num text-[7rem] text-brand md:text-[10rem]">{indicators.reached.value}</span>
              <span className="pb-3 text-2xl leading-tight font-bold [font-stretch:88%] md:pb-5 md:text-3xl">estudantes<br />alcançados</span>
            </p>
            <p className="mt-3 max-w-md text-lg text-muted-foreground">Pessoas que já passaram pelas atividades do projeto.</p>
          </Reveal>
          <Reveal delay={90} className="rounded-xl bg-ground p-7 md:p-10">
            <h2 className="t-heading">Planejado para o novo ciclo</h2>
            <p className="mt-2 text-muted-foreground">Metas, ainda não realizadas.</p>
            <dl className="mt-8 grid gap-8 sm:grid-cols-2">
              <div className="flex items-end gap-4 sm:block"><dd className="num text-[4.5rem] md:text-[5.5rem]">{indicators.computers.value}</dd><dt className="text-lg font-semibold sm:mt-3">computadores para renovar o laboratório</dt></div>
              <div className="flex items-end gap-4 sm:block"><dd className="num text-[4.5rem] md:text-[5.5rem]">{indicators.courses.value}</dd><dt className="text-lg font-semibold sm:mt-3">cursos previstos, todos gratuitos</dt></div>
            </dl>
          </Reveal>
        </div>
      </section>

      {/* O projeto */}
      <section className="pb-20 md:pb-28">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-center lg:gap-16">
          <Reveal>
            <h2 className="t-title">Da sala alagada à sala conectada</h2>
            <div className="mt-6 space-y-4 text-lg">
              <p>O Tech Solidário nasceu dentro da Casa da Cultura, ao lado da biblioteca. A sala de informática estava tomada pela umidade e tinha quatro computadores quebrados.</p>
              <p>Prefeitura, servidores, voluntários e empresas da região reformaram o espaço e recuperaram as máquinas. Hoje, quem nunca teve a chance aprende ali a usar o computador e a internet.</p>
            </div>
            <Button asChild variant="outline" size="lg" className="mt-8"><Link to="/sobre">Conheça o projeto</Link></Button>
          </Reveal>
          <Reveal delay={90}><BeforeAfter /></Reveal>
        </div>
      </section>

      {/* Campanha */}
      <section className="on-dark bg-brand-strong py-20 text-white [--off:#00466a] [--screen:var(--navy)] md:py-28">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.35fr] lg:items-center lg:gap-20">
          <Reveal>
            <h2 className="t-title">Apadrinhe um computador</h2>
            <p className="t-lead mt-5">O laboratório precisa de 13 máquinas novas. Cada apoio acende uma tela na sala. Toque em uma bancada para ver.</p>
            <CampaignMeter dark className="mt-10" />
            <Button asChild variant="light" size="lg" className="mt-9"><Link to="/apadrinhe-um-computador"><HeartHandshake aria-hidden="true" /> Quero apadrinhar</Link></Button>
          </Reveal>
          <Reveal delay={90}><LabCampaign lit={unitsFunded} total={UNITS} unitPrice={money(STATION)} /></Reveal>
        </div>
      </section>

      {/* Parceiros */}
      <section className="bg-ground py-20 md:py-28">
        <div className="wrap">
          <SectionTitle title="Quem já fez junto" lead="Empresas da região que doaram equipamentos e recursos para a sala existir." action={<Button asChild variant="outline"><Link to="/parceiros">Seja uma empresa parceira</Link></Button>} />
          <Reveal><PartnerWall /></Reveal>
        </div>
      </section>

      {/* Resultados e atividades */}
      <section className="py-20 md:py-28">
        <div className="wrap">
          <SectionTitle title="O que já aconteceu na sala" action={<Button asChild variant="outline"><Link to="/impacto">Projetos e impacto</Link></Button>} />
          <div className="grid gap-x-8 gap-y-12 md:grid-cols-12">
            {history.map((h, i) => (
              <Reveal key={h.when} delay={i * 80} className={i === 2 ? 'md:order-first md:col-span-12 lg:grid lg:grid-cols-[1.6fr_1fr] lg:items-center lg:gap-12' : 'md:col-span-6'}>
                <Photo src={h.photo} alt={h.alt} className="aspect-[16/10]" />
                <div className="mt-5">
                  <p className="font-semibold text-brand-strong">{h.when}</p>
                  <h3 className="mt-1 text-2xl">{h.title}</h3>
                  <p className="mt-3 text-muted-foreground">{h.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Fechamento: dois caminhos */}
      <section className="grid md:grid-cols-2">
        {[
          { to: '/cursos', title: 'Quero aprender', text: 'De graça, mesmo que você nunca tenha ligado um computador.', cls: 'bg-teal-tint md:pl-[max(2.5rem,calc((100vw-84rem)/2+2.5rem))]' },
          { to: '/apadrinhe-um-computador', title: 'Quero apoiar', text: 'Um computador, um equipamento ou a divulgação do projeto: tudo ajuda.', cls: 'bg-brand-tint md:pr-[max(2.5rem,calc((100vw-84rem)/2+2.5rem))]' },
        ].map((c) => (
          <Link key={c.to} to={c.to} className={`group flex flex-col justify-between gap-10 px-5 py-14 md:px-10 md:py-20 ${c.cls}`}>
            <span className="t-title font-bold [font-stretch:88%]">{c.title}</span>
            <span className="flex items-end justify-between gap-8 text-lg"><span className="max-w-sm">{c.text}</span><ArrowRight className="size-10 shrink-0 transition-transform group-hover:translate-x-2" aria-hidden="true" /></span>
          </Link>
        ))}
      </section>
    </>
  )
}
