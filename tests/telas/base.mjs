/**
 * Base dos testes de tela: sobe o simulador local (banco real na memória + dados fictícios),
 * abre o Google Chrome deste computador pelo Playwright e oferece ajudas comuns.
 * Nada aqui fala com a produção: o site aponta só para 127.0.0.1.
 *
 * Rode com: npm run test:telas
 * Variáveis opcionais: TELAS_VISIVEL=1 (mostra o navegador), TELAS_CANAL=chromium (usa o Chromium do Playwright).
 */
import assert from 'node:assert/strict'
import { after, before } from 'node:test'
import { chromium } from 'playwright'
import { iniciarTudo } from '../../scripts/simulador/iniciar.mjs'
export { CONTAS, conta } from '../../scripts/simulador/semente.mjs'

export const TELAS = { celular: { width: 390, height: 800 }, computador: { width: 1366, height: 800 } }

/** Troca o script do Cloudflare Turnstile por um falso que aprova na hora (o simulador não confere o captcha). */
const TURNSTILE_FALSO = `window.turnstile = {
  render(el, o) { const i = document.createElement('input'); i.type = 'hidden'; i.name = 'cf-turnstile-response'; i.value = 'teste-simulador'; el.append(i); setTimeout(() => o.callback && o.callback('teste-simulador'), 0); return 'falso' },
  remove() {}, reset() {},
}`

/**
 * Prepara um arquivo de teste: um simulador e um navegador só para ele.
 * Cada arquivo usa portas próprias para poder rodar sozinho.
 */
export function prepararTelas({ portaApi, portaSite }) {
  const ctx = { site: '', api: null, navegador: null, fechar: null }
  before(async () => {
    const t = await iniciarTudo({ portaApi, portaSite })
    ctx.site = t.site; ctx.api = t.api; ctx.fechar = t.fechar
    const canal = process.env.TELAS_CANAL === 'chromium' ? undefined : 'chrome'
    ctx.navegador = await chromium.launch({ channel: canal, headless: !process.env.TELAS_VISIVEL })
  })
  after(async () => {
    await ctx.navegador?.close()
    await ctx.fechar?.()
  })
  return ctx
}

/**
 * Abre uma página nova, com tela de celular ou computador, e junta os erros do console
 * (erros do React, falhas de rede do próprio site e exceções). Use `pagina.erros()` no fim.
 */
export async function abrir(ctx, tela = 'computador') {
  const contexto = await ctx.navegador.newContext({ viewport: TELAS[tela], locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', reducedMotion: 'reduce' })
  await contexto.route('https://challenges.cloudflare.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: TURNSTILE_FALSO }))
  const page = await contexto.newPage()
  const erros = []
  page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()) })
  page.on('pageerror', (e) => erros.push(`exceção: ${e.message}`))
  page.erros = () => erros.filter((e) => !/favicon|Failed to load resource: the server responded with a status of 40[134]/.test(e))
  page.fechar = () => contexto.close()
  return page
}

/** Entra pelo caminho real do site: /entrar → "Entrar com Google" → conta fictícia do simulador. */
export async function entrar(ctx, page, c) {
  await page.goto(`${ctx.site}/entrar`)
  await page.getByRole('button', { name: 'Entrar com Google' }).click()
  await page.getByRole('link', { name: new RegExp(c.email.replace(/[.]/g, '\\.')) }).click()
  // Volta ao site já sem o código da troca (quem não tem inscrição fica em /entrar, com a orientação).
  await page.waitForURL((u) => u.port === new URL(ctx.site).port && !u.searchParams.has('code'))
  await page.waitForLoadState('networkidle')
}

/** A página não pode rolar para o lado (texto cortado no celular). */
export async function semRolagemLateral(page, onde = '') {
  const { largura, janela } = await page.evaluate(() => ({ largura: document.documentElement.scrollWidth, janela: window.innerWidth }))
  assert.ok(largura <= janela, `${onde}: a página rola para o lado (${largura}px numa tela de ${janela}px)`)
}

/** Botões e campos precisam de alvo de toque de 44 px (regra do projeto). Devolve os que não têm. */
export async function alvosPequenos(page) {
  return page.evaluate(() => [...document.querySelectorAll('main button, main input:not([type=hidden]), main select, main [role=button], header button, header a[href]')]
    // Campo dentro de um <label> (ex.: arquivo invisível sobre o botão): o alvo de toque é o label.
    .map((el) => (el.tagName === 'INPUT' && el.closest('label') ? el.closest('label') : el))
    .filter((el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && el.type !== 'checkbox' && el.type !== 'radio' && (r.height < 44 || r.width < 44) })
    .map((el) => `${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') || el.textContent || el.name || '').trim().slice(0, 40)}" ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`))
}

export const semErros = (page, onde) => assert.deepEqual(page.erros(), [], `${onde}: erros no console`)
