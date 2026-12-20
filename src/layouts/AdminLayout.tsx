import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { LogOut, BookOpen, Building2, CalendarDays, ChartColumn, FileCheck2, HeartHandshake, Inbox, ListChecks, LayoutDashboard, Menu, Newspaper, Settings, Users } from 'lucide-react'
import { Logo } from '@/components/brand'
import { DemoNote, PrototypeBar } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { reviewing } from '@/data/admin'
import { authLive } from '@/lib/conta'
import { PainelProvider } from '@/components/shared/PainelProvider'
import { usePainel } from '@/lib/painel'
import { cn } from '@/lib/utils'

const groups = [
  { title: 'Visão geral', items: [{ to: '/admin', label: 'Painel', icon: LayoutDashboard, end: true }, { to: '/admin/acompanhamento', label: 'Acompanhamento', icon: ListChecks }, { to: '/admin/indicadores', label: 'Indicadores', icon: ChartColumn }] },
  { title: 'Ensino', items: [
    { to: '/admin/inscricoes', label: 'Inscrições', icon: Inbox, count: reviewing }, { to: '/admin/estudantes', label: 'Estudantes', icon: Users },
    { to: '/admin/turmas', label: 'Turmas', icon: CalendarDays }, { to: '/admin/cursos', label: 'Cursos', icon: BookOpen },
  ] },
  { title: 'Apoio', items: [{ to: '/admin/campanha', label: 'Campanha', icon: HeartHandshake }, { to: '/admin/parceiros', label: 'Empresas parceiras', icon: Building2 }] },
  { title: 'Portal', items: [{ to: '/admin/noticias', label: 'Notícias', icon: Newspaper }, { to: '/admin/transparencia', label: 'Transparência', icon: FileCheck2 }, { to: '/admin/configuracoes', label: 'Configurações', icon: Settings }] },
  { title: 'Conta', items: [{ to: '/sair', label: 'Sair', icon: LogOut }] },
] as { title: string; items: { to: string; label: string; icon: typeof Users; end?: boolean; count?: number }[] }[]

/** Na versão real, o menu leva só às telas que leem o banco (e à lista de tarefas do projeto). */
const reais = [
  { title: 'Visão geral', items: [{ to: '/admin', label: 'Painel', icon: LayoutDashboard, end: true }, { to: '/admin/inscricoes', label: 'Inscrições', icon: Inbox }] },
  { title: 'Projeto', items: [{ to: '/admin/acompanhamento', label: 'Acompanhamento', icon: ListChecks }] },
  { title: 'Conta', items: [{ to: '/sair', label: 'Sair', icon: LogOut }] },
] as typeof groups

function Nav() {
  const painel = usePainel()
  const contar = (to: string, count?: number) => (authLive && to === '/admin/inscricoes' ? painel?.pendentes : count)
  return (
    <nav aria-label="Administração" className="space-y-6">
      {(authLive ? reais : groups).map((g) => (
        <div key={g.title}>
          <p className="mb-1 px-3 text-sm text-on-navy">{g.title}</p>
          <ul>
            {g.items.map(({ to, label, icon: Icon, end, count: demo }) => { const count = contar(to, demo); return (
              <li key={to}>
                <NavLink to={to} end={end} className={({ isActive }) => cn('flex h-11 items-center gap-3 rounded-lg px-3 text-[0.9375rem] font-semibold text-white/90 hover:bg-navy-soft lg:h-10', isActive && 'bg-white text-navy hover:bg-white')}>
                  <Icon className="size-[1.15rem] shrink-0" aria-hidden="true" /> {label}
                  {!!count && <span className="ml-auto rounded-md bg-brand-strong px-2 text-sm text-white">{count}<span className="sr-only"> {authLive ? 'esperando mensagem' : 'aguardando resposta'}</span></span>}
                </NavLink>
              </li>
            )})}
          </ul>
        </div>
      ))}
    </nav>
  )
}

export default function AdminLayout() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  return (
    <PainelProvider ativo={authLive}>
    <div className="min-h-dvh bg-ground">
      <a href="#conteudo" className="skip">Ir para o conteúdo</a>
      <PrototypeBar />
      <div className="lg:grid lg:grid-cols-[15.5rem_1fr]">
        <aside className="on-dark sticky top-0 hidden h-dvh overflow-y-auto bg-navy p-4 text-white lg:block">
          <div className="px-2 pt-2 pb-7"><Logo to="/admin" label="Painel administrativo, início" className="h-9" /></div>
          <Nav />
        </aside>
        <div className="min-w-0">
          <header className="sticky top-0 z-30 border-b bg-white">
            <div className="flex h-16 items-center gap-4 px-4 md:px-8">
              <Sheet open={open} onOpenChange={setOpen}>
                <SheetTrigger asChild><Button variant="navy" size="sm" className="lg:hidden"><Menu aria-hidden="true" /> Menu</Button></SheetTrigger>
                <SheetContent side="left" className="on-dark w-72 gap-0 overflow-y-auto overscroll-contain border-0 bg-navy p-5 text-white">
                  <SheetTitle className="mb-5 px-3 text-xl text-white">Administração</SheetTitle>
                  <SheetDescription className="sr-only">Páginas do painel</SheetDescription>
                  <Nav />
                </SheetContent>
              </Sheet>
              <p className="font-semibold max-sm:hidden">{authLive ? 'Ciclo 2027' : 'Novo ciclo'} <span className="font-normal text-muted-foreground">Casa da Cultura, Serra Azul</span></p>
              {authLive || pathname === '/admin/acompanhamento' ? <span className="ml-auto" /> : <DemoNote className="ml-auto">Registros fictícios</DemoNote>}
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-bold text-white" title="Equipe do projeto" aria-hidden="true">EP</span>
            </div>
          </header>
          <main id="conteudo" tabIndex={-1} className="mx-auto max-w-[90rem] px-4 py-7 md:px-8 md:py-8"><Outlet /></main>
        </div>
      </div>
    </div>
    </PainelProvider>
  )
}
