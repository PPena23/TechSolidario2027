// Testa a função de servidor com o banco de verdade (PGlite) e serviços de foto e verificação simulados.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { before, beforeEach, test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'
import { receber } from '../functions/inscrever/receber.ts'
import { prepararSupabase } from './ambiente.mjs'

const db = new PGlite()
let turma, n = 0, fotos, chamadas, humano
const jpeg = (tamanho = 100) => { const b = new Uint8Array(tamanho); b.set([0xff, 0xd8, 0xff]); return new File([b], 'eu.jpg', { type: 'image/jpeg' }) }

before(async () => {
  await db.exec(prepararSupabase)
  const dir = new URL('../migrations/', import.meta.url)
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(f, dir), 'utf8'))
  turma = (await db.query("update public.turmas set inscricoes_abertas = true, inicio = current_date + 30, fim = current_date + 120 where curso_id = 'criacao-de-sites' returning id")).rows[0].id
})
beforeEach(() => { fotos = new Map(); chamadas = 0; humano = async (t) => t === 'ok' })

const enviar = async (extra = {}, opcoes = {}) => {
  const f = new FormData(), i = ++n
  const campos = { turma_id: turma, nome: `Pessoa ${i}`, telefone: `(16) 9${String(10000000 + i)}`, idade: '30', endereco: 'Rua A, 1', bairro: 'Centro', cidade: 'Serra Azul', gmail: `p${i}@gmail.com`, experiencia: 'Nunca usei', alfabetizado: 'on', consentimento: 'on', versao_politica: '2026-12-16', 'cf-turnstile-response': 'ok', ...extra }
  for (const [k, v] of Object.entries(campos)) if (v !== null) f.set(k, v)
  const r = await receber(new Request('http://x/', { method: 'POST', body: f }), {
    humano: (t) => humano(t),
    guardarFoto: async (c, b) => { if (opcoes.semArquivo) throw Error('fora do ar'); fotos.set(c, b) },
    apagarFoto: async (c) => { fotos.delete(c) },
    inscrever: async (dados) => {
      chamadas++
      try {
        await db.exec('set role service_role')
        return { resultado: (await db.query('select public.inscrever($1) r', [dados])).rows[0].r }
      } catch (e) { return { erro: e.message } } finally { await db.exec('reset role') }
    },
  })
  return { status: r.status, ...(await r.json()) }
}
const total = async () => (await db.query('select count(*)::int c from public.estudantes')).rows[0].c

test('recusa dados inválidos antes de tocar no banco', async () => {
  const ruins = [{ nome: null }, { nome: ' ' }, { telefone: '123' }, { idade: '9' }, { idade: 'dez' }, { idade: '12.5' }, { idade: '15' }, { endereco: null }, { bairro: null }, { cidade: null },
    { gmail: 'a@hotmail.com' }, { alfabetizado: null }, { consentimento: null }, { versao_politica: null }, { turma_id: 'x' }, { nome: 'a'.repeat(121) }]
  for (const r of ruins) assert.deepEqual(await enviar(r), { status: 400, erro: 'dados_invalidos' }, JSON.stringify(r))
  assert.equal(chamadas, 0)
})

test('recusa robô e falha fechada quando a verificação não responde', async () => {
  assert.equal((await enviar({ 'cf-turnstile-response': null })).erro, 'verificacao')
  humano = async () => { throw Error('sem chave') }
  assert.equal((await enviar({ foto: jpeg() })).status, 502)
  assert.equal(chamadas, 0); assert.equal(fotos.size, 0)
})

test('foto: só JPEG de verdade e até 2 MB', async () => {
  assert.equal((await enviar({ foto: new File(['<script>'], 'a.jpg', { type: 'image/jpeg' }) })).erro, 'foto_invalida')
  assert.equal((await enviar({ foto: jpeg(2 * 1024 * 1024 + 1) })).erro, 'foto_grande')
  assert.equal((await enviar({ foto: jpeg() }, { semArquivo: true })).erro, 'falha')
  assert.equal(chamadas, 0)
})

test('grava com e sem foto e limpa o telefone', async () => {
  assert.deepEqual(await enviar({ nome: 'Ana Souza', gmail: 'ana@gmail.com', telefone: '+55 (16) 99999-1234', foto: jpeg() }), { status: 200, situacao: 'reservada', posicao: null })
  const ana = (await db.query("select telefone, foto_caminho, experiencia from public.estudantes where nome = 'Ana Souza'")).rows[0]
  assert.equal(ana.telefone, '16999991234'); assert.equal(ana.experiencia, 'Nunca usei'); assert.ok(fotos.has(ana.foto_caminho))
  assert.equal((await enviar({ nome: 'Bia Lima', idade: '12', responsavel: 'Carla Lima', gmail: null })).situacao, 'reservada')
})

test('inscrição repetida ou em turma fechada não deixa foto nem cadastro para trás', async () => {
  const antes = await total()
  assert.deepEqual(await enviar({ gmail: 'a.na@gmail.com', foto: jpeg() }), { status: 409, erro: 'ja_inscrito' })
  const fechada = (await db.query("select id from public.turmas where curso_id = 'informatica-do-zero'")).rows[0].id
  assert.deepEqual(await enviar({ turma_id: fechada, foto: jpeg() }), { status: 409, erro: 'inscricoes_fechadas' })
  assert.equal(fotos.size, 0); assert.equal(await total(), antes)
})

test('quem já tem cadastro entra em outro curso sem trocar a foto', async () => {
  const outra = (await db.query("update public.turmas set inscricoes_abertas = true where curso_id = 'programacao-do-zero' returning id")).rows[0].id
  assert.equal((await enviar({ turma_id: outra, gmail: 'ana@gmail.com', foto: jpeg() })).situacao, 'reservada')
  assert.equal(fotos.size, 0)
})

test('a 13ª pessoa recebe a posição na espera', async () => {
  for (let i = 0; i < 10; i++) assert.equal((await enviar()).situacao, 'reservada')
  assert.deepEqual(await enviar(), { status: 200, situacao: 'espera', posicao: 1 })
})
