import { Link, useParams } from 'react-router'
import { ArrowLeft, ArrowRight, FileText, Mail, MapPin, MessageCircle } from 'lucide-react'
import { InstagramIcon, YoutubeIcon } from '@/components/brand'
import { Consent, PrivacyLink, Field, PageHero, Photo, Reveal, SectionTitle, SelectField, Status, TextField } from '@/components/shared'
import { CampaignMeter } from '@/components/shared/Campaign'
import { Button } from '@/components/ui/button'
import { documents } from '@/data/admin'
import { items, money } from '@/data/campaign'
import { contact, news, partners } from '@/data/site'
import { sendByWhatsApp } from '@/lib/whatsapp'

/* ---------- Empresas parceiras ---------- */

const offers = [
  { title: 'Estação de trabalho', text: 'Apadrinhe um ou mais dos 13 computadores do laboratório.' },
  { title: 'Apoio financeiro', text: 'Contribua com o valor total ou com uma parte da meta.' },
  { title: 'Equipamentos e componentes', text: 'Monitores, processadores, placas, memórias ou fontes.' },
  { title: 'Apoio técnico', text: 'Montagem, manutenção, elétrica, internet ou transporte.' },
  { title: 'Palestras e oficinas', text: 'Um profissional da sua equipe conversa com a turma sobre o trabalho que faz.' },
  { title: 'Divulgação', text: 'Conte aos seus clientes e funcionários que há cursos gratuitos na cidade.' },
]

export function Partners() {
  return (
    <>
      <PageHero title="Empresas que ensinam junto" lead="Quem apoia o Tech Solidário coloca gente da região em contato com o computador, a internet e o trabalho.">
        <Button asChild size="lg"><a href="#quero">Seja uma empresa parceira</a></Button>
      </PageHero>
      <section className="bg-ground py-16 md:py-24">
        <div className="wrap">
          <SectionTitle title="Quem já apoiou" lead={`${partners.length} empresas e profissionais de Serra Azul e região, reconhecidos no site do projeto.`} />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {partners.map((p) => (
              <li key={p.name} className="flex items-center gap-4 rounded-xl bg-white p-4 lg:flex-col lg:items-stretch lg:p-5">
                <img src={`/img/parceiros/${p.img}.webp`} alt="" width={300} height={232} loading="lazy" className="w-24 rounded-md lg:w-full" />
                <div><h3 className="text-lg">{p.name}</h3><p className="mt-1 text-[0.9375rem] text-muted-foreground">{p.field}<br />{p.city}</p></div>
              </li>
            ))}
            <li className="flex flex-col justify-between gap-5 rounded-xl bg-brand-strong p-6 text-white sm:col-span-2">
              <p className="t-title leading-tight font-bold [font-stretch:88%]">O próximo lugar pode ser o da sua empresa.</p>
              <Button asChild variant="light" className="self-start"><a href="#quero">Quero conversar</a></Button>
            </li>
          </ul>
        </div>
      </section>
      <section className="py-20 md:py-28">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
          <div><h2 className="t-title">Dinheiro não é a única forma</h2><p className="t-lead mt-4 text-muted-foreground">A sala foi montada com o que cada um tinha para oferecer.</p></div>
          <dl className="grid gap-x-10 gap-y-9 sm:grid-cols-2">{offers.map((o) => <div key={o.title}><dt className="text-2xl font-bold [font-stretch:88%]">{o.title}</dt><dd className="mt-2 text-lg text-muted-foreground">{o.text}</dd></div>)}</dl>
        </div>
      </section>
      <section id="quero" className="bg-ground py-20 md:py-28">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <div><h2 className="t-title">Vamos conversar</h2><p className="t-lead mt-4 text-muted-foreground">Conte o que sua empresa faz e como gostaria de participar. Ao enviar, abrimos o WhatsApp do projeto com a sua mensagem pronta.</p></div>
          <form className="grid gap-5 rounded-xl bg-white p-6 sm:grid-cols-2 md:p-8" onSubmit={(e) => { e.preventDefault(); sendByWhatsApp(e.currentTarget, 'Olá! Quero conversar sobre apoiar o Tech Solidário.') }}>
            <Field label="Nome da empresa" name="empresa" autoComplete="organization" required />
            <Field label="Cidade" name="cidade" autoComplete="address-level2" />
            <Field label="Com quem falamos?" name="nome" autoComplete="name" required />
            <Field label="Cargo" name="cargo" autoComplete="organization-title" />
            <Field label="E-mail da empresa" name="email" type="email" autoComplete="email" required />
            <Field label="WhatsApp com DDD" name="tel" type="tel" inputMode="tel" autoComplete="tel" required placeholder="(16) 90000-0000" />
            <SelectField label="Como gostaria de apoiar?" name="forma" options={[...offers.map((o) => o.title), 'Ainda não sei']} className="sm:col-span-2" />
            <TextField label="Mensagem (opcional)" name="mensagem" className="sm:col-span-2" />
            <Consent>Autorizo o Tech Solidário a entrar em contato sobre a parceria. <PrivacyLink />.</Consent>
            <Button size="lg" className="sm:col-span-2 sm:justify-self-start"><MessageCircle aria-hidden="true" />Enviar pelo WhatsApp</Button>
          </form>
        </div>
      </section>
    </>
  )
}

/* ---------- Transparência ---------- */

export function Transparency() {
  const groups = [...new Set(documents.map((d) => d.group))]
  return (
    <>
      <PageHero title="De onde vem e para onde vai" lead="Aqui ficam os documentos, o orçamento e a prestação de contas do projeto. Esta página mostra como a informação será organizada." />
      <section className="py-16 md:py-24">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
          <div><h2 className="t-title">Campanha de computadores</h2><p className="t-lead mt-4 text-muted-foreground">Cada apoio confirmado aparece aqui, com o item que ele pagou.</p></div>
          <CampaignMeter />
        </div>
        <div className="wrap mt-14">
          <div className="overflow-x-auto rounded-xl bg-ground px-5 py-2 md:px-8" tabIndex={0} role="region" aria-label="Orçamento por item">
            <table className="w-full min-w-[34rem] text-left">
              <caption className="sr-only">Orçamento de referência por item</caption>
              <thead><tr className="border-b border-input text-muted-foreground">{['Item', 'Quantidade', 'Valor previsto', 'Apoiado'].map((h, i) => <th key={h} scope="col" className={`py-4 font-semibold ${i ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
              <tbody className="tabular-nums">
                {items.map((i) => <tr key={i.name} className="border-b last:border-0"><th scope="row" className="py-4 pr-4 font-semibold">{i.name}</th><td className="py-4 text-right">{i.qty}</td><td className="py-4 text-right">{money(i.qty * i.unit)}</td><td className="py-4 text-right">{i.funded ? money(i.funded * i.unit) : <span className="text-muted-foreground">Nenhum</span>}</td></tr>)}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      <section className="bg-ground py-16 md:py-24">
        <div className="wrap">
          <SectionTitle title="Documentos" lead="Nenhum documento foi publicado ainda. A situação de cada um está indicada ao lado." />
          <div className="grid gap-x-14 gap-y-10 lg:grid-cols-2">
            {groups.map((g) => (
              <div key={g}>
                <h3 className="text-xl">{g}</h3>
                <ul className="mt-4 space-y-2">
                  {documents.filter((d) => d.group === g).map((d) => (
                    <li key={d.title} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-white p-4"><FileText className="size-6 shrink-0 text-brand-strong" aria-hidden="true" /><span className="min-w-48 flex-1 font-semibold">{d.title}</span><Status>{d.status}</Status></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

/* ---------- Notícias ---------- */

export function News() {
  const [first, ...rest] = news
  return (
    <>
      <PageHero title="Notícias da sala" lead="O que acontece no Tech Solidário e na Casa da Cultura. Textos de modelo, escritos com fatos da história do projeto." />
      <section className="py-16 md:py-24">
        <div className="wrap">
          <Link to={`/noticias/${first.slug}`} className="group grid gap-7 lg:grid-cols-[1.5fr_1fr] lg:items-center lg:gap-14">
            <Photo src={first.photo} alt={first.alt} eager className="aspect-[16/10]" imgClass="transition-transform duration-500 group-hover:scale-[1.02]" />
            <div>
              <p className="font-semibold text-brand-strong">{first.topic}, {first.date}</p>
              <h2 className="t-title mt-3 group-hover:underline">{first.title}</h2>
              <p className="t-lead mt-4 text-muted-foreground">{first.summary}</p>
            </div>
          </Link>
          <ul className="mt-16 grid gap-x-8 gap-y-12 md:grid-cols-2">
            {rest.map((n) => (
              <Reveal as="li" key={n.slug}>
                <Link to={`/noticias/${n.slug}`} className="group block">
                  <Photo src={n.photo} alt={n.alt} className="aspect-[16/9]" imgClass="transition-transform duration-500 group-hover:scale-[1.02]" />
                  <p className="mt-5 font-semibold text-brand-strong">{n.topic}, {n.date}</p>
                  <h2 className="mt-2 text-2xl group-hover:underline">{n.title}</h2>
                  <p className="mt-2 text-muted-foreground">{n.summary}</p>
                </Link>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>
    </>
  )
}

export function Article() {
  const { slug } = useParams()
  const i = news.findIndex((n) => n.slug === slug)
  if (i < 0) return <NotFound />
  const n = news[i]
  const next = news[(i + 1) % news.length]
  return (
    <article className="pt-8 md:pt-12">
      <div className="wrap">
        <Link to="/noticias" className="inline-flex min-h-11 items-center gap-2 font-semibold text-brand-strong hover:underline"><ArrowLeft className="size-5" aria-hidden="true" />Todas as notícias</Link>
        <div className="mt-5 grid gap-8 lg:grid-cols-[1.6fr_1fr] lg:items-end lg:gap-16">
          <h1 className="t-display">{n.title}</h1>
          <p className="t-lead text-muted-foreground">{n.summary}<span className="mt-3 block text-base font-semibold text-brand-strong">{n.topic}, {n.date}</span></p>
        </div>
        <Photo src={n.photo} alt={n.alt} eager className="mt-10 aspect-[4/3] md:aspect-[2/1]" />
        <div className="grid gap-12 py-14 md:py-20 lg:grid-cols-[1.6fr_1fr] lg:gap-16">
          <div className="max-w-[42rem] space-y-6 text-[1.1875rem] leading-relaxed">{n.body.map((p) => <p key={p}>{p}</p>)}</div>
          <Link to={`/noticias/${next.slug}`} className="group self-start rounded-xl bg-ground p-6"><span className="text-muted-foreground">Leia também</span><span className="mt-2 block text-xl font-bold [font-stretch:88%] group-hover:underline">{next.title}</span><ArrowRight className="mt-4 size-6 text-brand-strong" aria-hidden="true" /></Link>
        </div>
      </div>
    </article>
  )
}

/* ---------- Contato ---------- */

export function Contact() {
  const ways = [
    { icon: MessageCircle, title: 'WhatsApp', text: contact.whatsapp, href: contact.whatsappUrl, hint: 'O jeito mais rápido' },
    { icon: Mail, title: 'E-mail', text: contact.email, href: `mailto:${contact.email}`, hint: 'Para propostas e documentos' },
    { icon: InstagramIcon, title: 'Instagram', text: contact.instagram, href: contact.instagramUrl, hint: 'Novidades e bastidores' },
    { icon: YoutubeIcon, title: 'YouTube', text: contact.youtube, href: contact.youtubeUrl, hint: 'Os vídeos do projeto' },
  ]
  return (
    <>
      <PageHero title="Fale com a gente" lead="Dúvida sobre um curso, vontade de ajudar ou convite para a sua cidade: escolha o caminho mais fácil para você." />
      <section className="py-16 md:py-24">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
          <div className="min-w-0">
            <h2 className="t-title">Contato direto</h2>
            <ul className="mt-7 space-y-3">
              {ways.map((w) => (
                <li key={w.title}><a href={w.href} target="_blank" rel="noreferrer" className="flex items-center gap-4 rounded-xl bg-ground p-5 hover:bg-brand-tint"><w.icon className="size-8 shrink-0 text-brand-strong" /><span className="min-w-0"><span className="block text-muted-foreground">{w.title}. {w.hint}</span><span className="block text-lg font-bold [overflow-wrap:anywhere]">{w.text.split('@').map((s, i) => i ? <span key={s}>@<wbr />{s}</span> : s)}</span></span></a></li>
              ))}
            </ul>
            <div className="mt-10 overflow-hidden rounded-xl bg-ground">
              <Photo src="/img/sala/biblioteca.webp" alt="Estantes de livros e janela na biblioteca da Casa da Cultura" className="aspect-[16/9] rounded-none" />
              <div className="p-6"><h3 className="text-xl">{contact.place}</h3><p className="mt-1 text-muted-foreground">{contact.city}. As aulas acontecem na sala ao lado da biblioteca.</p><Button asChild variant="outline" className="mt-5"><a href={contact.mapUrl} target="_blank" rel="noreferrer"><MapPin aria-hidden="true" />Abrir no mapa</a></Button></div>
            </div>
          </div>
          <form className="grid gap-5 self-start rounded-xl bg-ground p-6 md:p-9" onSubmit={(e) => { e.preventDefault(); sendByWhatsApp(e.currentTarget, 'Olá! Escrevo pelo site do Tech Solidário.') }}>
            <h2 className="t-heading">Ou escreva aqui</h2>
            <Field label="Seu nome" name="nome" autoComplete="name" required />
            <Field label="WhatsApp ou e-mail" name="contato" hint="Para podermos responder." required />
            <SelectField label="Assunto" name="assunto" options={['Quero fazer um curso', 'Quero apoiar o projeto', 'Sou de uma empresa', 'Imprensa', 'Outro assunto']} />
            <TextField label="Sua mensagem" name="mensagem" required />
            <div><Button size="lg"><MessageCircle aria-hidden="true" />Enviar pelo WhatsApp</Button><p className="mt-3 text-muted-foreground">Abrimos o WhatsApp do projeto com a sua mensagem pronta. É só conferir e enviar.</p></div>
          </form>
        </div>
      </section>
    </>
  )
}

export function NotFound() {
  return (
    <section className="wrap py-28 md:py-40">
      <h1 className="t-display">Esta página não existe</h1>
      <p className="t-lead mt-5 text-muted-foreground">O endereço pode ter mudado. Volte ao início ou veja os cursos.</p>
      <div className="mt-8 flex flex-wrap gap-3"><Button asChild size="lg"><Link to="/">Ir para o início</Link></Button><Button asChild size="lg" variant="outline"><Link to="/cursos">Ver cursos</Link></Button></div>
    </section>
  )
}
