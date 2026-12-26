/**
 * Site público no celular (390 px) e no computador (1366 px): carrega sem erro, tem título,
 * não rola para o lado, as imagens abrem e os botões têm alvo de toque de 44 px.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { abrir, alvosPequenos, prepararTelas, semErros, semRolagemLateral } from './base.mjs'

const ctx = prepararTelas({ portaApi: 54341, portaSite: 5241 })
const PAGINAS = ['/', '/sobre', '/cursos', '/cursos/informatica-do-zero', '/cursos/programacao-do-zero', '/cursos/criacao-de-sites', '/cursos/aplicativos-ia-e-automacao',
  '/impacto', '/apadrinhe-um-computador', '/parceiros', '/transparencia', '/noticias', '/contato', '/criar-gmail', '/perdi-o-acesso', '/privacidade', '/entrar', '/pagina-que-nao-existe']

for (const tela of ['celular', 'computador']) {
  test(`páginas públicas no ${tela}`, async () => {
    const page = await abrir(ctx, tela)
    const problemas = []
    try {
      for (const p of PAGINAS) {
        await page.goto(`${ctx.site}${p}`, { waitUntil: 'networkidle' })
        await page.locator('h1').first().waitFor()
        await semRolagemLateral(page, `${tela} ${p}`)
        const quebradas = await page.evaluate(async () => {
          const imgs = [...document.querySelectorAll('img')]
          imgs.forEach((i) => { i.loading = 'eager' })
          await Promise.all(imgs.map((i) => (i.complete ? null : new Promise((ok) => { i.onload = i.onerror = ok }))))
          return imgs.filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src'))
        })
        assert.deepEqual(quebradas, [], `${tela} ${p}: imagens que não abriram`)
        const pequenos = await alvosPequenos(page)
        if (pequenos.length) problemas.push(`${p}: ${pequenos.join('; ')}`)
      }
      semErros(page, tela)
      assert.deepEqual(problemas, [], `${tela}: alvos de toque menores que 44 px`)
    } finally { await page.fechar() }
  })
}

test('o logotipo oficial aparece no topo (fundo claro) e no rodapé (versão clara)', async () => {
  const page = await abrir(ctx)
  try {
    await page.goto(ctx.site, { waitUntil: 'networkidle' })
    const fontes = await page.evaluate(() => [...document.querySelectorAll('img[src*="logo-techsolidario"]')].map((i) => [i.closest('header, footer')?.tagName.toLowerCase(), i.getAttribute('src'), i.naturalWidth > 0]))
    assert.deepEqual(fontes, [['header', '/img/marca/logo-techsolidario.webp', true], ['footer', '/img/marca/logo-techsolidario-claro.webp', true]])
  } finally { await page.fechar() }
})
