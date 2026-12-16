import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { Award, BookOpen, ChartNoAxesColumnIncreasing, CircleHelp, FolderOpen, House, LogOut, Menu, PencilLine, UserRound } from 'lucide-react'
import { Logo } from '@/components/brand'
import { PrototypeBar } from '@/components/shared'
import { TextSize } from '@/components/shared/TextSize'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { contact } from '@/data/site'
import { points, student } from '@/data/student'
import { cn } from '@/lib/utils'

const nav = [
  { to: '/aluno', label: 'Início', icon: House, end: true },
  { to: '/aluno/cursos', label: 'Meus cursos', icon: BookOpen },
  { to: '/aluno/atividades', label: 'Atividades', icon: PencilLine },
  { to: '/aluno/materiais', label: 'Materiais', icon: FolderOpen },
  { to: '/aluno/progresso', label: 'Meu progresso', icon: ChartNoAxesColumnIncreasing },
  { to: '/aluno/certificados', label: 'Certificados', icon: Award },
  { to: '/aluno/perfil', label: 'Meu perfil', icon: UserRound },
]

function NavList({ items }: { items: typeof nav }) {
  return (
    <ul className="space-y-1">
      {items.map(({ to, label, icon: Icon, end }) => (
        <li key={to}>
          <NavLink to={to} end={end} className={({ isActive }) => cn('flex min-h-13 items-center gap-3.5 rounded-lg px-4 text-[1.0625rem] font-semibold', isActive ? 'bg-brand-strong text-white' : 'hover:bg-brand-tint')}>
            <Icon className="size-6 shrink-0" aria-hidden="true" /> {label}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}

function Help({ className }: { className?: string }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className={className}><CircleHelp aria-hidden="true" /> Ajuda</Button>
      </DialogTrigger>
      <DialogContent className="gap-0 p-7 sm:max-w-lg">
        <DialogTitle className="text-2xl">Como podemos ajudar?</DialogTitle>
        <DialogDescription className="mt-2 text-base">Você não precisa resolver sozinho. Escolha um caminho:</DialogDescription>
        <ul className="mt-5 space-y-3 text-base">
          <li className="rounded-lg bg-muted p-4"><strong className="block text-lg">Na sala</strong>Levante a mão. O professor vai até você.</li>
          <li className="rounded-lg bg-muted p-4"><strong className="block text-lg">Em casa</strong>Mande uma mensagem no WhatsApp do projeto: {contact.whatsapp}.</li>
          <li className="rounded-lg bg-muted p-4"><strong className="block text-lg">Me perdi na página</strong>Toque em “Início”. Ele sempre traz você de volta.</li>
        </ul>
      </DialogContent>
    </Dialog>
  )
}

export default function StudentLayout() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  return (
    <div className="min-h-dvh bg-ground text-[1.0625rem]">
      <a href="#conteudo" className="skip">Ir para o conteúdo</a>
      <PrototypeBar />
      <div className="lg:grid lg:grid-cols-[17.5rem_1fr]">
        <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto border-r bg-white p-5 lg:flex">
          <div className="px-2 pt-2 pb-7"><Logo to="/aluno" label="Início do portal do aluno" /></div>
          <nav aria-label="Portal do aluno"><NavList items={nav} /></nav>
          <Link to="/" className="mt-auto flex min-h-12 items-center gap-3.5 rounded-lg px-4 font-semibold text-muted-foreground hover:bg-muted"><LogOut className="size-6" aria-hidden="true" /> Sair</Link>
        </aside>

        <div className="min-w-0">
          <header className="sticky top-0 z-30 border-b bg-white">
            <div className="flex h-[4.5rem] items-center justify-between gap-4 px-4 md:px-8">
              <div className="lg:hidden"><Logo to="/aluno" label="Início do portal do aluno" className="h-9" /></div>
              <TextSize className="max-lg:hidden" />
              <div className="flex items-center gap-3">
                <p className="hidden items-center gap-2 font-semibold md:flex"><span className="num text-2xl text-brand-strong">{points}</span> pontos</p>
                <Help />
                <Link to="/aluno/perfil" className="flex items-center gap-3 rounded-lg hover:underline" aria-label={`Meu perfil, ${student.name}`}>
                  <span className="flex size-11 items-center justify-center rounded-full bg-teal-strong font-bold text-white" aria-hidden="true">{student.initials}</span>
                  <span className="hidden font-semibold xl:block">{student.name}</span>
                </Link>
              </div>
            </div>
          </header>
          <main id="conteudo" tabIndex={-1} className="mx-auto max-w-[76rem] px-4 py-7 pb-32 md:px-8 md:py-9 lg:pb-16"><Outlet /></main>
        </div>
      </div>

      <nav aria-label="Atalhos" className="pad-safe fixed inset-x-0 bottom-0 z-40 border-t bg-white lg:hidden">
        <ul className="grid grid-cols-5">
          {nav.slice(0, 4).map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink to={to} end={end} className={({ isActive }) => cn('flex h-[4.25rem] flex-col items-center justify-center gap-1 border-t-[3px] border-transparent text-[0.8125rem] font-semibold', isActive && 'border-brand text-brand-strong')}>
                <Icon className="size-6" aria-hidden="true" /> {label.replace('Meus cursos', 'Cursos')}
              </NavLink>
            </li>
          ))}
          <li>
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger className="flex h-[4.25rem] w-full flex-col items-center justify-center gap-1 border-t-[3px] border-transparent text-[0.8125rem] font-semibold"><Menu className="size-6" aria-hidden="true" /> Mais</SheetTrigger>
              <SheetContent side="bottom" className="pad-safe max-h-[85dvh] gap-0 overflow-y-auto overscroll-contain rounded-t-2xl p-5">
                <SheetTitle className="px-4 text-xl">Mais opções</SheetTitle>
                <SheetDescription className="sr-only">Outras páginas do portal do aluno</SheetDescription>
                <nav aria-label="Mais opções" className="mt-3"><NavList items={nav.slice(4)} /></nav>
                <TextSize className="mt-4 flex-wrap rounded-lg bg-muted p-4" />
                <Link to="/" className="mt-2 flex min-h-13 items-center gap-3.5 px-4 text-[1.0625rem] font-semibold"><LogOut className="size-6" aria-hidden="true" /> Sair</Link>
              </SheetContent>
            </Sheet>
          </li>
        </ul>
      </nav>
    </div>
  )
}
