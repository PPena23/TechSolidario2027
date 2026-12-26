// Confere a configuração antes de rodar ou gerar o site num ambiente.
// Uso: node scripts/ambiente/conferir.mjs <producao|homologacao|desenvolvimento>
// Para, com erro, se a homologação apontar para o banco da produção (ou o contrário).
// Nunca mostra valores de chaves: só o que está certo ou errado.
import { loadEnv } from 'vite'

const PROJETO_PRODUCAO = 'iiykfvrxxuccfssmhdnr'
const TURNSTILE_TESTE = '1x00000000000000000000AA'
const modo = process.argv[2]
if (!['producao', 'homologacao', 'desenvolvimento'].includes(modo)) {
  console.error('Informe o ambiente: producao, homologacao ou desenvolvimento.')
  process.exit(2)
}

// Mesma ordem do Vite: .env, .env.local, .env.<modo>, .env.<modo>.local (o último vence).
const env = loadEnv(modo === 'producao' ? 'production' : modo, process.cwd(), 'VITE_')
const erros = []
const ref = (env.VITE_SUPABASE_URL ?? '').match(/^https:\/\/([a-z0-9]{20})\.supabase\.co\/?$/)?.[1]
const ambiente = env.VITE_AMBIENTE || 'producao'

if (ambiente !== modo) erros.push(`VITE_AMBIENTE é "${ambiente}", mas o comando é de ${modo}.`)

if (modo === 'producao') {
  if (env.VITE_SUPABASE_URL && ref !== PROJETO_PRODUCAO) erros.push('O build de produção não aponta para o projeto Supabase da produção.')
  if (env.VITE_TURNSTILE_SITE_KEY === TURNSTILE_TESTE) erros.push('O build de produção está com a chave de teste do Turnstile.')
} else {
  if (ref === PROJETO_PRODUCAO) erros.push(`${modo} está apontando para o banco da PRODUÇÃO. Use o projeto de homologação.`)
  if (env.VITE_SUPABASE_URL && !ref) erros.push('VITE_SUPABASE_URL não parece um endereço do Supabase.')
  if (env.VITE_TURNSTILE_SITE_KEY && env.VITE_TURNSTILE_SITE_KEY !== TURNSTILE_TESTE) erros.push('Fora da produção, use a chave de teste do Turnstile.')
}

if (erros.length) {
  console.error(`\n✗ Ambiente ${modo} recusado:\n` + erros.map((e) => '  - ' + e).join('\n') + '\n')
  process.exit(1)
}
console.log(`✓ Ambiente ${modo} conferido${ref ? ` (projeto ${ref === PROJETO_PRODUCAO ? 'da produção' : 'separado'})` : ' (sem banco: modo demonstração)'}.`)
