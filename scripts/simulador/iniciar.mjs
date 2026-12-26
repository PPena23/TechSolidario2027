/**
 * Sobe o SIMULADOR LOCAL: o site (Vite) ligado a um Supabase de mentira com o banco real na memória
 * e dados fictícios. Serve para clicar no portal do aluno, no painel e no importador sem tocar a produção.
 *
 *   npm run simulador            → http://127.0.0.1:5192 (API do simulador em http://127.0.0.1:54329)
 *
 * Seguranças:
 *  - envDir aponta para esta pasta, que não tem .env: o .env.local da produção nunca é lido;
 *  - o endereço do Supabase é sempre 127.0.0.1; se alguém apontar para *.supabase.co, o simulador recusa;
 *  - VITE_AMBIENTE=desenvolvimento: o WhatsApp e outras mensagens reais ficam desligados.
 * Ao fechar (Ctrl+C), tudo some: o banco existe só na memória.
 */
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { iniciarSimulador } from './servidor.mjs'

const projeto = path.resolve(import.meta.dirname, '../..')

export async function iniciarTudo({ portaApi = 54329, portaSite = 5192, log = false } = {}) {
  const api = await iniciarSimulador({ porta: portaApi, log })
  if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(api.url)) throw new Error('O simulador só pode rodar em 127.0.0.1.')
  Object.assign(process.env, {
    VITE_AMBIENTE: 'desenvolvimento',
    VITE_SUPABASE_URL: api.url,
    VITE_SUPABASE_PUBLISHABLE_KEY: 'simulador-sem-chave',
    VITE_ENTRADA_GOOGLE: 'sim',
    VITE_INSCRICOES_REAIS: 'sim',
    // Chave PÚBLICA de teste do Cloudflare Turnstile (sempre aprova). O simulador não confere o captcha.
    VITE_TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
  })
  const site = await createServer({
    configFile: false,
    root: projeto,
    envDir: import.meta.dirname,
    plugins: [react(), tailwindcss()],
    resolve: { alias: { '@': path.join(projeto, 'src') } },
    server: { port: portaSite, strictPort: true, host: '127.0.0.1' },
    logLevel: log ? 'info' : 'warn',
  })
  await site.listen()
  return {
    api, site: `http://127.0.0.1:${portaSite}`,
    fechar: async () => { await site.close(); await api.fechar() },
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const log = process.argv.includes('--log')
  const t = await iniciarTudo({ log })
  console.log(`\nSimulador local pronto (dados FICTÍCIOS, banco só na memória).`)
  console.log(`  Site:  ${t.site}`)
  console.log(`  API:   ${t.api.url}`)
  console.log(`  Aulas importadas: ${t.api.resumo.aulas}, publicadas: ${t.api.resumo.publicadas} (00 a 02 de cada curso)`)
  console.log(`  Para entrar: "Sou aluno" → "Entrar com Google" → escolha uma conta fictícia.`)
  console.log(`  Ctrl+C fecha tudo.\n`)
  const sair = async () => { await t.fechar(); process.exit(0) }
  process.on('SIGINT', sair); process.on('SIGTERM', sair)
}
