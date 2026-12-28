/**
 * Área da equipe, no computador: professor conduz o encontro e valida a presença; coordenação confirma
 * inscrição (sem abrir o WhatsApp de verdade), confere o importador e publica uma aula.
 * Tudo com dados fictícios, no simulador; as permissões são as do banco real (RLS e funções).
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { abrir, alvosPequenos, conta, entrar, prepararTelas, semErros, semRolagemLateral } from './base.mjs'

const ctx = prepararTelas({ portaApi: 54343, portaSite: 5243 })
const prof = conta('professor', 'informatica-do-zero')
const aluno = conta('aluno', 'informatica-do-zero')
const coord = conta('coordenacao')
const umValor = async (texto, params) => Object.values((await ctx.api.sql(texto, params))[0] ?? {})[0]

test('professor: só a própria turma, abre o encontro de hoje e valida a presença', async () => {
  const page = await abrir(ctx)
  try {
    // O aluno pede presença pelo caminho do banco (o teste do portal já cobre a tela do aluno).
    await ctx.api.rpcComo(aluno.id, 'solicitar_presenca', { p_aula: await umValor("select id from public.aulas where curso_id = 'informatica-do-zero' and numero = 0") })

    await entrar(ctx, page, prof)
    await page.goto(`${ctx.site}/admin/conduzir`)
    await page.getByRole('heading', { name: 'Conduzir aulas' }).waitFor()
    await page.waitForLoadState('networkidle')
    const texto = await page.locator('main').innerText()
    assert.match(texto, /Informática do Zero/)
    for (const outro of ['Programação do Zero', 'Criação de Sites', 'Aplicativos']) assert.doesNotMatch(texto, new RegExp(outro), `professor não vê a turma de ${outro}`)

    await page.getByRole('link', { name: 'Abrir encontro' }).click()
    await page.getByRole('heading', { name: /Encontro 01/ }).waitFor()
    const grupo = page.getByRole('group', { name: `Presença de ${aluno.nome}` })
    await grupo.waitFor()
    await grupo.getByRole('button', { name: 'Presente' }).click()
    await grupo.getByRole('button', { name: 'Presente', pressed: true }).waitFor()
    await page.getByText('Salvo: Presente').waitFor()
    assert.equal(await umValor('select situacao from public.presencas where user_id = $1', [aluno.id]), 'validada')
    await page.getByRole('tab', { name: 'Telão' }).click()
    await page.getByRole('region', { name: 'Telão' }).waitFor()
    await semRolagemLateral(page, 'encontro')
    assert.deepEqual(await alvosPequenos(page), [], 'encontro: alvos de toque menores que 44 px')
    semErros(page, 'professor')
  } finally { await page.fechar() }
})

test('coordenação: confirma uma inscrição e o WhatsApp fica desligado fora da produção', async () => {
  const page = await abrir(ctx)
  try {
    await entrar(ctx, page, coord)
    await page.goto(`${ctx.site}/admin/inscricoes`)
    const cartao = page.getByRole('listitem').filter({ hasText: 'Pessoa Fictícia 05' }).last()
    await cartao.waitFor()
    const popups = []
    page.context().on('page', (p) => popups.push(p.url()))
    await cartao.getByRole('link', { name: /WhatsApp/ }).click()
    await page.getByText(/WhatsApp desligado/).first().waitFor()
    assert.deepEqual(popups, [], 'nenhuma janela do WhatsApp abriu')
    // Sem Gmail a matrícula não fecha: a tela pede o Gmail antes (conta fictícia).
    await cartao.getByRole('button', { name: 'Confirmar matrícula' }).click()
    await page.getByRole('dialog', { name: 'Falta o Gmail' }).waitFor()
    await page.getByLabel('Gmail de Pessoa Fictícia 05').fill('ficticio.techsolidario.05@gmail.com')
    await page.getByRole('button', { name: 'Salvar e confirmar' }).click()
    await page.getByRole('dialog').waitFor({ state: 'detached' })
    // O resultado aparece num aviso (toast): de sucesso ou com o motivo da recusa.
    const aviso = page.locator('[data-sonner-toast]').filter({ hasNotText: /WhatsApp desligado/ }).last()
    await aviso.waitFor()
    assert.match(await aviso.innerText(), /Matrícula de Pessoa Fictícia 05 confirmada/)
    assert.equal(await umValor("select i.situacao from public.inscricoes i join public.estudantes e on e.id = i.estudante_id where e.nome = 'Pessoa Fictícia 05'"), 'matriculada')
    semErros(page, 'inscrições')
  } finally { await page.fechar() }
})

test('coordenação: o importador lista as versões, reconhece aula já importada e publica a aula 3', async () => {
  const page = await abrir(ctx)
  try {
    await entrar(ctx, page, coord)
    await page.goto(`${ctx.site}/admin/aulas-v2`)
    await page.getByRole('heading', { name: 'Versões das aulas v2' }).waitFor()
    await page.getByText(/Versão 1/).first().waitFor()

    // A aula cita a foto de capa: ela vai junto, como a coordenação faz.
    const pasta = new URL('../../conteudo/aulas/informatica-do-zero/', import.meta.url)
    await page.locator('input[type=file]').setInputFiles([
      { name: '00-acolhida.json', mimeType: 'application/json', buffer: readFileSync(new URL('00-acolhida.json', pasta)) },
      { name: '00-capa.webp', mimeType: 'image/webp', buffer: readFileSync(new URL('00-capa.webp', pasta)) },
    ])
    await page.getByText(/Igual a uma versão já guardada/).waitFor()

    const aula3 = await umValor("select id from public.aulas where curso_id = 'informatica-do-zero' and numero = 3")
    page.once('dialog', (d) => d.accept())
    const titulo3 = await umValor('select titulo from public.aulas where id = $1', [aula3])
    await page.getByRole('button', { name: `Publicar (versão 1 de ${titulo3})` }).click()
    await page.getByText('Versão 1 publicada').waitFor()
    assert.equal(await umValor('select publicada from public.aulas where id = $1', [aula3]), true)
    semErros(page, 'importador')
  } finally { await page.fechar() }
})

test('professor vê o importador, mas não tem botão de publicar', async () => {
  const page = await abrir(ctx)
  try {
    await entrar(ctx, page, prof)
    await page.goto(`${ctx.site}/admin/aulas-v2`)
    await page.getByText(/Versão 1/).first().waitFor()
    assert.equal(await page.getByRole('button', { name: /^Publicar/ }).count(), 0)
  } finally { await page.fechar() }
})
