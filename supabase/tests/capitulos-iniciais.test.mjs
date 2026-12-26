/**
 * Os 8 capítulos iniciais (aulas 00 e 01 dos 4 cursos), de ponta a ponta, num Postgres descartável na memória (PGlite).
 * Sem internet, sem Docker e sem o banco de produção. Pessoas fictícias ("Pessoa Fictícia NN", telefone 000000000NN).
 *
 * É a parte do roteiro de homologação (docs/17) que dá para automatizar no servidor:
 * importação e prévia, rascunho, publicação só pela coordenação, gabarito fora do navegador,
 * uma presença para 00 e 01, passagem da 00 para a 01 sem esperar a revisão online,
 * e isolamento entre cursos e turmas. Não substitui o teste no navegador e no celular.
 * Rode com: npm run test:banco
 */
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { before, test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'
import { prepararSupabase } from './ambiente.mjs'

const CURSOS = ['informatica-do-zero', 'programacao-do-zero', 'criacao-de-sites', 'aplicativos-ia-e-automacao']
const pasta = (curso) => new URL(`../../conteudo/aulas/${curso}/`, import.meta.url)
const arquivos = (curso) => (existsSync(pasta(curso)) ? readdirSync(pasta(curso)).filter((f) => /^0[01]-.*\.json$/.test(f)).sort() : [])
// As aulas ficam fora do Git (material de autoria). Sem os 8 arquivos, os testes são pulados, não reprovados.
const completo = CURSOS.every((c) => arquivos(c).length === 2)
const t = completo ? test : test.skip
const AULAS = completo ? Object.fromEntries(CURSOS.map((c) => [c, arquivos(c).map((f) => ({ arquivo: f, json: JSON.parse(readFileSync(new URL(f, pasta(c)), 'utf8')) }))])) : {}

const db = new PGlite() // sem dataDir: só memória, apagado ao terminar
const sql = async (text, params) => (await db.query(text, params)).rows
const one = async (text, params) => (await sql(text, params))[0]
async function como(uid, fn) {
  await db.exec(`select set_config('teste.uid', '${uid}', false); set role authenticated`)
  try { return await fn() } finally { await db.exec("reset role; select set_config('teste.uid', '', false)") }
}
const rpc = (uid, nome, ...args) => como(uid, async () => (await one(`select public.${nome}(${args.map((_, i) => `$${i + 1}`).join(', ')}) r`, args)).r)

const uid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`
const COORD = uid(1)
const PROF = Object.fromEntries(CURSOS.map((c, i) => [c, uid(10 + i)]))
const ALUNO = Object.fromEntries(CURSOS.map((c, i) => [c, uid(50 + i)]))
const turma = {}, aula = {}, versao = {}
const estado = async (curso) => Object.fromEntries((await rpc(ALUNO[curso], 'meu_progresso', curso)).filter((e) => e.numero <= 1).map((e) => [e.numero, e.estado]))

before(async () => {
  if (!completo) return
  await db.exec(prepararSupabase)
  const dir = new URL('../migrations/', import.meta.url)
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(f, dir), 'utf8'))
  await sql("insert into auth.users (id, email, email_confirmed_at) values ($1, 'coord.ficticio@gmail.com', now())", [COORD])
  await sql("insert into public.equipe (user_id, nome, papel) values ($1, 'Coordenação Fictícia', 'coordenacao')", [COORD])
  for (const [i, curso] of CURSOS.entries()) {
    const n = String(i + 1).padStart(2, '0')
    await sql('insert into auth.users (id, email, email_confirmed_at) values ($1, $2, now())', [PROF[curso], `prof${n}.ficticio@gmail.com`])
    await sql('insert into public.equipe (user_id, nome, papel) values ($1, $2, \'professor\')', [PROF[curso], `Professor Fictício ${n}`])
    turma[curso] = (await one('select id from public.turmas where curso_id = $1', [curso])).id
    await sql("update public.turmas set professor_id = $1, inicio = interno.hoje(), fim = interno.hoje() + 77, presenca_livre = false where id = $2", [PROF[curso], turma[curso]])
    await sql('delete from public.encontros where turma_id = $1', [turma[curso]])
    await sql('select interno.gerar_encontros($1)', [turma[curso]])
    await sql('insert into auth.users (id, email, email_confirmed_at) values ($1, $2, now())', [ALUNO[curso], `ficticia${n}@gmail.com`])
    const e = await one(`insert into public.estudantes (nome, telefone, idade, endereco, bairro, cidade, gmail)
      values ($1, $2, 30, 'Rua Fictícia, 1', 'Centro', 'Cidade Fictícia', $3) returning id`, [`Pessoa Fictícia ${n}`, `000000000${n}`, `ficticia${n}@gmail.com`])
    await sql("insert into public.inscricoes (turma_id, estudante_id, situacao, alfabetizado) values ($1, $2, 'matriculada', true)", [turma[curso], e.id])
    aula[curso] = {}
    for (const num of [0, 1]) aula[curso][num] = (await one('select id from public.aulas where curso_id = $1 and numero = $2', [curso, num])).id
  }
})

t('importação: os 8 capítulos passam pela prévia e entram como rascunho, cada um pelo professor do próprio curso', async () => {
  for (const curso of CURSOS) {
    versao[curso] = {}
    for (const { arquivo, json } of AULAS[curso]) {
      const pv = await rpc(PROF[curso], 'previa_importacao', json)
      assert.equal(pv.situacao, 'vincular', `${curso}/${arquivo}`)
      const outro = CURSOS.find((c) => c !== curso)
      await assert.rejects(rpc(PROF[outro], 'importar_aula', json, arquivo), /sem_acesso/, `${curso}/${arquivo}: professor de outro curso`)
      const r = await rpc(PROF[curso], 'importar_aula', json, arquivo)
      assert.deepEqual([r.resultado, r.versao], ['vinculada', 1], `${curso}/${arquivo}`)
      versao[curso][json.numero] = r.versao_id
      const again = await rpc(PROF[curso], 'importar_aula', json, arquivo)
      assert.equal(again.resultado, 'sem_mudanca', `${curso}/${arquivo}: reimportar não cria versão`)
    }
  }
  assert.equal((await one("select count(*)::int n from public.aula_versoes where situacao = 'rascunho'")).n, 8)
  assert.equal((await one('select count(*)::int n from public.aulas')).n, 52, 'nenhuma aula-base criada ou apagada')
})

t('rascunho não aparece para o aluno; só a coordenação publica', async () => {
  for (const curso of CURSOS) {
    await assert.rejects(rpc(PROF[curso], 'publicar_versao', versao[curso][0]), /publicar_so_coordenacao/)
    const l = await rpc(ALUNO[curso], 'aula_estudo', aula[curso][0]).catch((e) => e)
    assert.ok(l instanceof Error || l.formato !== 'v2', `${curso}: rascunho não chega ao aluno`)
    for (const n of [0, 1]) await rpc(COORD, 'publicar_versao', versao[curso][n])
  }
})

t('o aluno lê a aula 00 em etapas, sem gabarito nem notas do professor; a 01 começa trancada', async () => {
  for (const curso of CURSOS) {
    const [a0] = AULAS[curso]
    const l = await rpc(ALUNO[curso], 'aula_estudo', aula[curso][0])
    assert.equal(l.formato, 'v2', curso)
    assert.equal(l.conteudo.etapas.length, a0.json.etapas.length, curso)
    const texto = JSON.stringify(l)
    for (const proibido of ['"correta"', '"explicacoes"', '"professor"', '"cronograma"', '"notas_da_revisao"']) assert.ok(!texto.includes(proibido), `${curso}: ${proibido}`)
    assert.equal((await estado(curso))[1], 'bloqueada', curso)
    await assert.rejects(rpc(ALUNO[curso], 'aula_estudo', aula[curso][1]), /aula_bloqueada/, curso)
  }
})

t('uma presença por encontro para 00 e 01; concluir a 00 abre a 01 sem esperar a revisão online', async () => {
  for (const curso of CURSOS) {
    const a = ALUNO[curso]
    const [a0] = AULAS[curso]
    await rpc(a, 'registrar_etapa', aula[curso][0], a0.json.etapas[0].id, true)
    const p0 = await rpc(a, 'solicitar_presenca', aula[curso][0])
    assert.equal(p0.situacao, 'solicitada', curso)
    await rpc(a, 'registrar_progresso', aula[curso][0], 'concluir')
    assert.notEqual((await estado(curso))[1], 'bloqueada', `${curso}: a 01 abriu no mesmo encontro`)
    const l1 = await rpc(a, 'aula_estudo', aula[curso][1])
    assert.equal(l1.formato, 'v2', curso)
    await rpc(a, 'solicitar_presenca', aula[curso][1])
    assert.equal((await one('select count(*)::int n from public.presencas where user_id = $1', [a])).n, 1, `${curso}: uma presença só`)
  }
})

t('isolamento: aluno não abre aula de outro curso; professor não abre a aula nem a chamada de outra turma', async () => {
  for (const [i, curso] of CURSOS.entries()) {
    const outro = CURSOS[(i + 1) % CURSOS.length]
    await assert.rejects(rpc(ALUNO[curso], 'aula_estudo', aula[outro][0]), /sem_acesso/, `${curso} → ${outro}`)
    await assert.rejects(rpc(PROF[curso], 'aula_professor', aula[outro][1]), /sem_acesso/, `${curso} → ${outro}`)
    const prof = await rpc(PROF[curso], 'aula_professor', aula[curso][1])
    assert.equal(prof.gabaritos.length, AULAS[curso][1].json.questionarios.flatMap((q) => q.questoes).length, `${curso}: a equipe do curso lê o gabarito`)
    const enc = (await one('select id from public.encontros where turma_id = $1 and numero = 1', [turma[outro]])).id
    await assert.rejects(rpc(PROF[curso], 'chamada', enc), /sem_acesso/, `${curso}: chamada de ${outro}`)
    await assert.rejects(rpc(PROF[curso], 'registrar_presenca', enc, ALUNO[outro], 'validada', false, null), /sem_acesso/, `${curso}: presença em ${outro}`)
    assert.equal((await rpc(PROF[curso], 'minhas_turmas')).length, 1, `${curso}: só a própria turma`)
  }
})
