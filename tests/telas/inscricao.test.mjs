/**
 * Inscrição pelo site, no celular, com dados fictícios: o formulário passa pela mesma lógica da Edge Function
 * (receber.ts) e pela função public.inscrever do banco real. O captcha é trocado por um falso que aprova.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { abrir, alvosPequenos, prepararTelas, semErros, semRolagemLateral } from './base.mjs'

const ctx = prepararTelas({ portaApi: 54344, portaSite: 5244 })

async function preencher(page, { nome, telefone, idade, responsavel }) {
  const f = page.locator('form').filter({ has: page.locator('[name=nome]') })
  await f.locator('[name=nome]').fill(nome)
  await f.locator('[name=tel]').fill(telefone)
  await f.locator('[name=idade]').fill(String(idade))
  if (responsavel) await f.locator('[name=responsavel]').fill(responsavel)
  await f.locator('[name=endereco]').fill('Rua Inventada, 20')
  await f.locator('[name=bairro]').fill('Centro')
  await f.locator('[name=cidade]').fill('Serra Azul')
  const semGmail = f.locator('[name=tem-gmail]').last()
  if (await semGmail.count()) await semGmail.check({ force: true })
  for (const caixa of await f.locator('input[type=checkbox]').all()) await caixa.check({ force: true })
  return f
}

test('pessoa adulta se inscreve pelo celular e não consegue se inscrever duas vezes', async () => {
  const page = await abrir(ctx, 'celular')
  try {
    await page.goto(`${ctx.site}/cursos/criacao-de-sites`)
    await page.locator('[name=nome]').waitFor()
    await semRolagemLateral(page, 'formulário')
    assert.deepEqual(await alvosPequenos(page), [], 'formulário: alvos de toque menores que 44 px')
    const f = await preencher(page, { nome: 'Pessoa Fictícia 20', telefone: '00000000020', idade: 34 })
    await f.getByRole('button', { name: 'Garantir minha vaga' }).click()
    await page.getByRole('heading', { name: 'Vaga reservada' }).waitFor()
    const [r] = await ctx.api.sql(`select i.situacao, e.telefone from public.inscricoes i join public.estudantes e on e.id = i.estudante_id
      join public.turmas t on t.id = i.turma_id where e.nome = 'Pessoa Fictícia 20' and t.curso_id = 'criacao-de-sites'`)
    assert.deepEqual(r, { situacao: 'reservada', telefone: '00000000020' })

    // Mesma pessoa de novo, em outra aba: o banco recusa e o site explica.
    const outra = await abrir(ctx, 'celular')
    try {
      await outra.goto(`${ctx.site}/cursos/criacao-de-sites`)
      await outra.locator('[name=nome]').waitFor()
      const g = await preencher(outra, { nome: 'Pessoa Fictícia 20', telefone: '00000000020', idade: 34 })
      await g.getByRole('button', { name: 'Garantir minha vaga' }).click()
      await outra.getByRole('alert').filter({ hasText: /já/i }).waitFor()
    } finally { await outra.fechar() }
    semErros(page, 'inscrição')
  } finally { await page.fechar() }
})

test('menor de idade precisa do nome do responsável', async () => {
  const page = await abrir(ctx, 'celular')
  try {
    await page.goto(`${ctx.site}/cursos/programacao-do-zero`)
    await page.locator('[name=nome]').waitFor()
    const f = await preencher(page, { nome: 'Pessoa Fictícia 21', telefone: '00000000021', idade: 15, responsavel: 'Responsável Fictício 21' })
    await f.getByRole('button', { name: 'Garantir minha vaga' }).click()
    await page.getByRole('heading', { name: 'Vaga reservada' }).waitFor()
    const [r] = await ctx.api.sql("select idade, responsavel from public.estudantes where nome = 'Pessoa Fictícia 21'")
    assert.deepEqual(r, { idade: 15, responsavel: 'Responsável Fictício 21' })
  } finally { await page.fechar() }
})
