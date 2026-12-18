import { withSupabase } from 'npm:@supabase/server@1'
import { receber } from './receber.ts'

/**
 * Porta de entrada da inscrição. Segredo necessário: TURNSTILE_SECRET_KEY.
 * Sem ele nenhuma inscrição passa.
 */
async function humano(token: string) {
  const secret = Deno.env.get('TURNSTILE_SECRET_KEY')
  if (!secret) throw new Error('falta TURNSTILE_SECRET_KEY')
  if (!token) return false
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: new URLSearchParams({ secret, response: token }) })
  return (await r.json()).success === true
}

export default {
  fetch: withSupabase({ auth: 'publishable' }, (req, { supabaseAdmin }) => receber(req, {
    humano,
    guardarFoto: async (caminho, foto) => {
      const { error } = await supabaseAdmin.storage.from('fotos').upload(caminho, foto, { contentType: 'image/jpeg' })
      if (error) throw error
    },
    apagarFoto: async (caminho) => {
      const { error } = await supabaseAdmin.storage.from('fotos').remove([caminho])
      if (error) throw error
    },
    inscrever: async (dados) => {
      const { data, error } = await supabaseAdmin.rpc('inscrever', { dados })
      return error ? { erro: error.message } : { resultado: data }
    },
  })),
}
