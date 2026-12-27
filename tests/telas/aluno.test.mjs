/**
 * Portal do aluno, de ponta a ponta, no celular: entrar com a conta fictícia, ver as aulas liberadas,
 * pedir presença, fazer a aula 0 em etapas, marcar como feita, ver a aula 1 abrir e o boletim.
 * Também confere que o aluno não abre aula de outro curso e que a conta sem inscrição recebe orientação.
 * As regras (bloqueio, presença, nota) são as do banco real, rodando no simulador.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { abrir, alvosPequenos, conta, entrar, prepararTelas, semErros, semRolagemLateral } from './base.mjs'

const ctx = prepararTelas({ portaApi: 54342, portaSite: 5242 })
const aluno = conta('aluno', 'informatica-do-zero')
const aulaId = async (curso, numero) => (await ctx.api.sql('select id from public.aulas where curso_id = $1 and numero = $2', [curso, numero]))[0].id
const itemDaAula = (page, n) => page.getByRole('listitem').filter({ hasText: new RegExp(`^Aula ${n}\\b`) })

test('aluno no celular: aula 0 em etapas, presença, conclusão, aula 1 liberada e boletim', async () => {
  const page = await abrir(ctx, 'celular')
  try {
    await entrar(ctx, page, aluno)
    assert.equal(new URL(page.url()).pathname, '/aluno')
    await page.getByRole('heading', { name: /Olá, Pessoa/ }).waitFor()
    // Menu da conta: mostra quem entrou e leva para Sair.
    await page.getByRole('button', { name: /^Sua conta: Pessoa Fictícia \d+, Aluno/ }).click()
    await page.getByRole('menuitem', { name: 'Sair' }).waitFor()
    await page.keyboard.press('Escape')
    await semRolagemLateral(page, '/aluno')
    assert.match(await itemDaAula(page, 0).innerText(), /Disponível/)
    assert.match(await itemDaAula(page, 1).innerText(), /Bloqueada/)
    assert.equal(await itemDaAula(page, 1).getByRole('link').count(), 0, 'aula bloqueada não tem link')

    await itemDaAula(page, 0).getByRole('link').click()
    await page.getByRole('heading', { level: 1 }).waitFor()
    await semRolagemLateral(page, 'aula 0')
    assert.deepEqual(await alvosPequenos(page), [], 'aula 0: alvos de toque menores que 44 px')

    await page.getByRole('button', { name: 'Confirmar presença' }).click()
    await page.getByRole('button', { name: 'Confirmar presença' }).waitFor({ state: 'detached' })
    // O botão some antes de a gravação terminar: espera o banco por até 5 segundos.
    let p
    for (let i = 0; i < 25 && !p; i++) {
      ;[p] = await ctx.api.sql("select situacao from public.presencas where user_id = $1", [aluno.id])
      if (!p) await page.waitForTimeout(200)
    }
    assert.equal(p?.situacao, 'solicitada', 'o pedido de presença chegou ao banco')

    // Percorre todas as etapas pelo botão de baixo, como o aluno faz.
    for (let i = 0; i < 40; i++) {
      const proximo = page.getByRole('button', { name: /^(Concluir e continuar|Continuar|Concluir etapa)/ })
      if (!(await proximo.count())) break
      const rotulo = (await proximo.innerText()).trim()
      await proximo.click()
      if (rotulo.startsWith('Concluir etapa')) break
      await page.waitForTimeout(150)
    }
    await page.getByRole('button', { name: 'Marcar aula como feita' }).click()
    await page.getByText(/Você marcou esta aula como feita/).waitFor()

    await page.goto(`${ctx.site}/aluno`)
    await page.getByRole('heading', { name: /Olá, Pessoa/ }).waitFor()
    await itemDaAula(page, 1).getByRole('link').waitFor()
    assert.doesNotMatch(await itemDaAula(page, 1).innerText(), /Bloqueada/, 'concluir a 0 abre a 1 no mesmo encontro')
    assert.match(await itemDaAula(page, 2).innerText(), /Bloqueada/)

    await page.getByRole('link', { name: 'Ver boletim' }).click()
    await page.getByRole('heading', { level: 1 }).waitFor()
    await page.waitForLoadState('networkidle')
    const boletim = await page.locator('main').innerText()
    assert.match(boletim, /60%/, 'boletim mostra o peso do projeto')
    assert.match(boletim, /40%/, 'boletim mostra o peso da presença')
    await semRolagemLateral(page, 'boletim')
    semErros(page, 'portal do aluno')
  } finally { await page.fechar() }
})

test('aluno não abre aula de outro curso nem aula ainda bloqueada', async () => {
  const page = await abrir(ctx, 'celular')
  try {
    await entrar(ctx, page, aluno)
    await page.goto(`${ctx.site}/aluno/aula/${await aulaId('criacao-de-sites', 0)}`)
    await page.getByRole('alert').or(page.getByText(/não está disponível|não tem acesso|sem acesso/i)).first().waitFor()
    assert.doesNotMatch(await page.locator('body').innerText(), /Concluir e continuar/)
    await page.goto(`${ctx.site}/aluno/aula/${await aulaId('informatica-do-zero', 2)}`)
    await page.getByRole('alert').or(page.getByText(/bloquead|ainda não/i)).first().waitFor()
    assert.doesNotMatch(await page.locator('body').innerText(), /Concluir e continuar/)
  } finally { await page.fechar() }
})

test('conta Google sem inscrição recebe orientação, sem ver o portal', async () => {
  const page = await abrir(ctx, 'celular')
  try {
    await entrar(ctx, page, conta('nenhum'))
    await page.getByText(/não encontramos/i).first().waitFor()
    await page.getByRole('link', { name: 'Perdi o acesso' }).first().waitFor()
    assert.doesNotMatch(await page.locator('body').innerText(), /Suas aulas/)
  } finally { await page.fechar() }
})

test('aula no computador: abre no modo "na sala" e não rola para o lado', async () => {
  const page = await abrir(ctx, 'computador')
  try {
    await entrar(ctx, page, conta('aluno', 'programacao-do-zero'))
    await page.goto(`${ctx.site}/aluno/aula/${await aulaId('programacao-do-zero', 0)}`)
    await page.getByRole('button', { name: 'Na sala, no computador' }).waitFor()
    assert.equal(await page.getByRole('button', { name: 'Na sala, no computador' }).getAttribute('aria-pressed'), 'true')
    await semRolagemLateral(page, 'aula no computador')
    semErros(page, 'aula no computador')
  } finally { await page.fechar() }
})
