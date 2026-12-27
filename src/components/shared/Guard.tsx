import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { authLive, ContaAtual, useConta } from '@/lib/conta'

/** Com a entrada ligada, só passa quem tem cadastro de aluno ou está na equipe. */
export function Guard({ need, children }: { need: 'aluno' | 'equipe'; children: ReactNode }) {
  const conta = useConta()
  const { pathname } = useLocation()
  if (!authLive) return children
  if (conta.estado === 'carregando') return <p role="status" className="p-10 text-lg text-muted-foreground">Conferindo seu acesso…</p>
  const pode = conta.estado === 'dentro' && (need === 'equipe' ? conta.papel !== null : conta.aluno)
  if (!pode) {
    sessionStorage.setItem('volta', pathname)
    return <Navigate to="/entrar" replace />
  }
  return <ContaAtual.Provider value={conta}>{children}</ContaAtual.Provider>
}
