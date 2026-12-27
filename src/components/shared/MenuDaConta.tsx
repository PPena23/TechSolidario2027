import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { ArrowLeftRight, BookOpen, Globe, LayoutDashboard, LogOut } from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { entrarComGoogle, sair, useContaAtual, type Papel } from '@/lib/conta'
import { cn } from '@/lib/utils'

const PAPEIS: Record<Papel, string> = { coordenacao: 'Coordenação', professor: 'Professor', comunicacao: 'Comunicação' }

/** Duas letras do nome: primeira e última palavra. */
function iniciais(nome: string) {
  const p = nome.replace(/@.*/, '').trim().split(/[\s._-]+/).filter((w) => /^\p{L}/u.test(w))
  return ((p[0]?.[0] ?? '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase() || '?'
}

function Foto({ nome, foto, className }: { nome: string; foto: string | null; className?: string }) {
  const [falhou, setFalhou] = useState(false)
  const base = cn('flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-navy font-bold text-white', className)
  if (foto && !falhou) return <span className={base}><img src={foto} alt="" referrerPolicy="no-referrer" className="size-full object-cover" onError={() => setFalhou(true)} /></span>
  return <span className={base} aria-hidden="true">{iniciais(nome)}</span>
}

/** Foto de quem entrou, com nome e papel; abre o menu da conta. Sem sessão, não aparece. */
export function MenuDaConta({ className }: { className?: string }) {
  const conta = useContaAtual()
  const { pathname } = useLocation()
  if (conta?.estado !== 'dentro') return null
  const papel = conta.papel ? PAPEIS[conta.papel] : conta.aluno ? 'Aluno' : ''
  const noPainel = pathname.startsWith('/admin')
  const trocar = async () => { await sair(); await entrarComGoogle(true) }
  const item = 'min-h-11 gap-3 px-3 text-[0.9375rem]'
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Sua conta: ${conta.nome}${papel ? `, ${papel}` : ''}. Abrir menu`}
        className={cn('flex min-h-11 items-center gap-3 rounded-full py-0.5 pr-0.5 pl-3 text-left outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50', className)}
      >
        <span className="hidden min-w-0 leading-tight md:block">
          <span className="block max-w-48 truncate font-semibold">{conta.nome}</span>
          {papel && <span className="block text-sm text-muted-foreground">{papel}</span>}
        </span>
        <Foto nome={conta.nome} foto={conta.foto} className="size-10 text-sm" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 max-w-[calc(100vw-2rem)] p-1.5">
        <DropdownMenuLabel className="flex items-center gap-3 px-2 py-2 text-foreground">
          <Foto nome={conta.nome} foto={conta.foto} className="size-11 text-sm" />
          <span className="min-w-0">
            <span className="block truncate text-base font-semibold">{conta.nome}</span>
            <span className="block text-sm font-normal break-all text-muted-foreground">{conta.email}</span>
            {papel && <span className="block text-sm font-normal text-muted-foreground">{papel}</span>}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {conta.papel && !noPainel && <DropdownMenuItem asChild className={item}><Link to="/admin"><LayoutDashboard aria-hidden="true" />Painel da equipe</Link></DropdownMenuItem>}
        {conta.aluno && noPainel && <DropdownMenuItem asChild className={item}><Link to="/aluno"><BookOpen aria-hidden="true" />Portal do aluno</Link></DropdownMenuItem>}
        <DropdownMenuItem asChild className={item}><Link to="/"><Globe aria-hidden="true" />Ver o site</Link></DropdownMenuItem>
        <DropdownMenuItem className={item} onSelect={() => { void trocar() }}><ArrowLeftRight aria-hidden="true" />Entrar com outra conta</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className={item}><Link to="/sair"><LogOut aria-hidden="true" />Sair</Link></DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
