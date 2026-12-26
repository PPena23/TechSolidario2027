// Confere qual versão está no ar e se as páginas principais respondem. Só leitura.
// Uso: node scripts/publicar/conferir-no-ar.mjs [releases/<nome>.json]
import { readFileSync } from 'node:fs'

const SITE = 'https://techsolidario.com.br'
const esperado = process.argv[2] ? JSON.parse(readFileSync(process.argv[2], 'utf8')).pacote_js : null

const html = await (await fetch(SITE + '/', { cache: 'no-store' })).text()
const noAr = html.match(/assets\/(index-[\w-]+\.js)/)?.[1]
console.log('Pacote no ar:', noAr ?? '(não encontrado)')
if (esperado) console.log(esperado === noAr ? '✓ Igual à versão esperada.' : `✗ Esperado ${esperado}.`)
console.log('Indexação pelo Google:', /name="robots"[^>]*noindex/.test(html) ? 'bloqueada (noindex)' : 'liberada')

let falhas = 0
for (const p of ['/', '/cursos', '/entrar', '/privacidade', '/aluno', `/assets/${noAr}`]) {
  const r = await fetch(SITE + p, { redirect: 'manual' })
  const ok = r.status === 200
  if (!ok) falhas++
  console.log(`${ok ? '✓' : '✗'} ${r.status} ${p}`)
}
process.exit(falhas || (esperado && esperado !== noAr) ? 1 : 0)
