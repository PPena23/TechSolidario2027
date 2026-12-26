import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { LogIn, Mail, MapPin, Menu, MessageCircle } from 'lucide-react'
import { InstagramIcon, Logo, YoutubeIcon } from '@/components/brand'
import { PrototypeBar } from '@/components/shared'
import { TextSize } from '@/components/shared/TextSize'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { contact, photoCredits } from '@/data/site'
import { producao } from '@/lib/modo'
import { cn } from '@/lib/utils'

const nav = [
  { to: '/sobre', label: 'O projeto' },
  { to: '/cursos', label: 'Cursos' },
  { to: '/impacto', label: 'Impacto' },
  { to: '/parceiros', label: 'Empresas parceiras' },
  { to: '/transparencia', label: 'Transparência' },
  { to: '/noticias', label: 'Notícias' },
  { to: '/contato', label: 'Contato' },
]

function Header() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  return (
    <header className="sticky top-0 z-40 border-b bg-white">
      <div className="wrap flex h-[4.5rem] items-center gap-6">
        <Logo />
        <nav aria-label="Principal" className="ml-2 hidden flex-1 xl:block">
          <ul className="flex">
            {nav.map((n) => (
              <li key={n.to}>
                <NavLink to={n.to} className={({ isActive }) => cn('flex h-[4.5rem] items-center border-b-[3px] border-transparent px-3 text-[0.9375rem] font-semibold whitespace-nowrap hover:text-brand-strong', isActive && 'border-brand text-brand-strong')}>
                  {n.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2.5">
          <Button asChild variant="outline" size="sm" className="max-sm:hidden"><Link to="/entrar"><LogIn aria-hidden="true" /> Sou aluno</Link></Button>
          <Button asChild size="sm" className="max-[26rem]:hidden"><Link to="/apadrinhe-um-computador">Apadrinhe</Link></Button>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="navy" size="sm" className="xl:hidden"><Menu aria-hidden="true" /> Menu</Button>
            </SheetTrigger>
            <SheetContent className="gap-0 data-[side=right]:w-[90%] overflow-y-auto overscroll-contain p-6 sm:max-w-md">
              <SheetTitle className="text-2xl">Menu</SheetTitle>
              <SheetDescription className="sr-only">Páginas do portal</SheetDescription>
              <nav aria-label="Menu do celular" className="mt-4">
                <ul>
                  {[{ to: '/', label: 'Início' }, ...nav].map((n) => (
                    <li key={n.to}>
                      <NavLink end to={n.to} className={({ isActive }) => cn('flex min-h-13 items-center rounded-lg px-3 text-lg font-semibold hover:bg-muted', isActive && 'bg-brand-tint text-brand-deep')}>{n.label}</NavLink>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="mt-6 grid grid-cols-1 gap-3">
                <Button asChild size="lg"><Link to="/apadrinhe-um-computador">Apadrinhe um computador</Link></Button>
                <Button asChild size="lg" variant="outline"><Link to="/entrar"><LogIn aria-hidden="true" /> Entrar como aluno</Link></Button>
                <TextSize className="mt-2" />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}

const footerCols = [
  { title: 'Estudar', links: [['/cursos', 'Cursos gratuitos'], ['/aluno', 'Portal do aluno'], ['/criar-gmail', 'Como criar um Gmail'], ['/perdi-o-acesso', 'Perdi o acesso'], ['/contato', 'Tirar uma dúvida']] },
  { title: 'Apoiar', links: [['/apadrinhe-um-computador', 'Apadrinhe um computador'], ['/parceiros', 'Empresas parceiras'], ['/transparencia', 'Transparência']] },
  { title: 'Conhecer', links: [['/sobre', 'O projeto'], ['/impacto', 'Projetos e impacto'], ['/noticias', 'Notícias']] },
]

function Footer() {
  return (
    <footer className="on-dark bg-navy text-white">
      <div className="wrap grid gap-12 py-16 lg:grid-cols-[1.25fr_2fr] lg:gap-20 lg:py-20">
        <div>
          <Logo claro className="h-12" />
          <p className="mt-6 max-w-sm text-lg text-on-navy">Educação e inclusão digital gratuita, na Casa da Cultura de Serra Azul.</p>
          <ul className="mt-7 space-y-1">
            <li><a href={contact.whatsappUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-3 font-semibold hover:underline"><MessageCircle className="size-5 text-brand" aria-hidden="true" />{contact.whatsapp}</a></li>
            <li><a href={`mailto:${contact.email}`} className="inline-flex min-h-11 items-center gap-3 font-semibold hover:underline"><Mail className="size-5 text-brand" aria-hidden="true" />{contact.email}</a></li>
            <li><a href={contact.instagramUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-3 font-semibold hover:underline"><InstagramIcon className="size-5 text-brand" />{contact.instagram}</a></li>
            <li><a href={contact.youtubeUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-3 font-semibold hover:underline"><YoutubeIcon className="size-5 text-brand" /><span className="sr-only">YouTube: </span>{contact.youtube}</a></li>
            <li><a href={contact.mapUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-3 font-semibold hover:underline"><MapPin className="size-5 text-brand" aria-hidden="true" />{contact.city}</a></li>
          </ul>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
          {footerCols.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className="text-xl">{c.title}</h2>
              <ul className="mt-3">
                {c.links.map(([to, label]) => (
                  <li key={to}><Link to={to} className="inline-flex min-h-11 items-center text-on-navy hover:text-white hover:underline">{label}</Link></li>
                ))}
              </ul>
            </nav>
          ))}
          <p className="col-span-full max-w-2xl text-[0.9375rem] text-on-navy">
            Os cursos do Tech Solidário são cursos livres, de caráter não formal. O certificado comprova horas complementares e capacitação pessoal e não equivale a curso técnico ou graduação reconhecidos pelo MEC.
          </p>
        </div>
      </div>
      <div className="bg-white text-navy">
        <div className="wrap flex flex-col gap-x-16 gap-y-7 py-8 sm:flex-row sm:items-center">
          <div className="flex items-center gap-5">
            <img src="/img/marca/brasao-serra-azul.webp" alt="Brasão de Serra Azul" loading="lazy" className="h-24 w-auto" />
            <div><p className="text-muted-foreground">Realização</p><p className="text-xl leading-tight font-bold [font-stretch:88%]">Prefeitura Municipal<br />de Serra Azul</p></div>
          </div>
          <div><p className="text-muted-foreground">Apoio</p><p className="text-xl leading-tight font-bold [font-stretch:88%]">Casa da Cultura<br />de Serra Azul</p></div>
          <div className="flex items-center gap-4 sm:ml-auto">
            <img src="/img/marca/mp-digital.webp" alt="" width={374} height={227} loading="lazy" className="h-14 w-auto" />
            <div><p className="text-muted-foreground">Desenvolvimento do sistema</p><p className="text-xl leading-tight font-bold">MP Digital</p></div>
          </div>
        </div>
      </div>
      <div className="bg-ink-deep">
        <div className="wrap flex flex-col gap-4 py-6 text-[0.9375rem] text-on-navy lg:flex-row lg:items-start lg:justify-between lg:gap-12">
          <div className="shrink-0">
            <p>© 2026 Tech Solidário.{producao ? '' : ' Protótipo visual, sem coleta de dados.'}</p>
            <Link to="/privacidade" className="inline-flex min-h-9 items-center font-semibold text-white underline underline-offset-4">Política de privacidade</Link>
          </div>
          {/* As fotos de banco aberto só aparecem na demonstração; o site real usa as fotos da sala. */}
          {!producao && (
            <details className="lg:text-right">
              <summary className="inline-flex min-h-9 cursor-pointer items-center font-semibold text-white underline underline-offset-4">Créditos das fotos de referência</summary>
              <ul className="mt-2 space-y-1">
                {photoCredits.map((c) => (
                  <li key={c.url}><a href={c.url} target="_blank" rel="noreferrer" className="hover:underline">“{c.title}”, {c.author}, {c.licence}</a></li>
                ))}
              </ul>
            </details>
          )}
        </div>
      </div>
    </footer>
  )
}

export default function PublicLayout() {
  return (
    <>
      <a href="#conteudo" className="skip">Ir para o conteúdo</a>
      <PrototypeBar />
      <Header />
      <main id="conteudo" tabIndex={-1}><Outlet /></main>
      <Footer />
    </>
  )
}
