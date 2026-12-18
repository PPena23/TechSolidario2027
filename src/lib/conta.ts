import { useEffect, useState } from 'react'
import { createClient, type Session } from '@supabase/supabase-js'

/**
 * Entrada com Google pelo Supabase. Só fica ligada com VITE_ENTRADA_GOOGLE=sim;
 * sem isso, o portal e o painel abrem direto, como demonstração.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
export const supabase = url && key ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null
export const authLive = import.meta.env.VITE_ENTRADA_GOOGLE === 'sim' && supabase !== null

export type Papel = 'coordenacao' | 'professor' | 'comunicacao'
export type Conta =
  | { estado: 'carregando' }
  | { estado: 'fora' }
  | { estado: 'erro' }
  | { estado: 'dentro'; email: string; papel: Papel | null; aluno: boolean }

/** O banco só devolve a linha da própria pessoa: é assim que sabemos quem ela é. */
async function quem(session: Session): Promise<Conta> {
  const uid = session.user.id
  const [equipe, aluno] = await Promise.all([
    supabase!.from('equipe').select('papel').eq('user_id', uid).eq('ativo', true).maybeSingle(),
    supabase!.from('estudantes').select('id').eq('user_id', uid).maybeSingle(),
  ])
  if (equipe.error || aluno.error) return { estado: 'erro' }
  return { estado: 'dentro', email: session.user.email ?? '', papel: (equipe.data?.papel as Papel) ?? null, aluno: Boolean(aluno.data) }
}

export function useConta(): Conta {
  const [conta, setConta] = useState<Conta>({ estado: authLive ? 'carregando' : 'fora' })
  useEffect(() => {
    if (!authLive) return
    let atual = 0
    const resolver = (s: Session | null) => {
      const vez = ++atual
      if (!s) { setConta({ estado: 'fora' }); return }
      // Fora do aviso do Supabase, para não travar a troca de sessão.
      setTimeout(() => { quem(s).then((c) => { if (vez === atual) setConta(c) }, () => { if (vez === atual) setConta({ estado: 'erro' }) }) }, 0)
    }
    const { data } = supabase!.auth.onAuthStateChange((evento, s) => { if (evento !== 'TOKEN_REFRESHED') resolver(s) })
    return () => data.subscription.unsubscribe()
  }, [])
  return conta
}

/** Volta para /entrar, que decide para onde levar a pessoa. */
export async function entrarComGoogle(trocarConta = false) {
  const { error } = await supabase!.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${window.location.origin}/entrar`, queryParams: trocarConta ? { prompt: 'select_account' } : undefined },
  })
  if (error) throw error
}

export const sair = async () => { if (supabase) await supabase.auth.signOut() }
