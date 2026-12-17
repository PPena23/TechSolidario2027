/**
 * Testa as regras do banco em um Postgres local, sem Docker e sem internet.
 * Rode com: npm run test:banco
 * O que é do Supabase (auth, storage e papéis) é imitado aqui só no necessário.
 */
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { before, test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'

const dir = new URL('../migrations/', import.meta.url)
const db = new PGlite()
const sql = async (text, params) => (await db.query(text, params)).rows
const one = async (text, params) => (await sql(text, params))[0]

/** Executa como visitante (anon), pessoa logada (authenticated) ou servidor (service_role). */
async function como(papel, uid, fn) {
  await db.exec(`select set_config('teste.uid', '${uid ?? ''}', false); set role ${papel}`)
  try { return await fn() } finally { await db.exec("reset role; select set_config('teste.uid', '', false)") }
}
const visitante = (fn) => como('anon', null, fn)
const logado = (uid, fn) => como('authenticated', uid, fn)
const servidor = (fn) => como('service_role', null, fn)
const negado = (fn) => assert.rejects(fn, /permission denied|row-level security/)

const uid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`
const COORD = uid(1), PROF = uid(2), OUTRO_PROF = uid(3), COMUNICA = uid(4), ANA = uid(10), BIA = uid(11)
const conta = (id, email, confirmado = true) => sql('insert into auth.users (id, email, email_confirmed_at) values ($1, $2, $3)', [id, email, confirmado ? new Date() : null])

let turma, outraTurma, n = 0
const dados = (extra = {}) => ({
  turma_id: turma, nome: `Pessoa ${++n}`, telefone: String(16900000000 + n), idade: 30, endereco: 'Rua A, 1', bairro: 'Centro', cidade: 'Serra Azul',
  gmail: `pessoa${n}@gmail.com`, foto_caminho: `foto-${n}.jpg`, alfabetizado: true, consentimento: true, versao_politica: '2027-01', ...extra,
})
const inscrever = (extra) => servidor(async () => (await one('select public.inscrever($1) r', [dados(extra)])).r)

before(async () => {
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    -- Imita o padrão antigo do Supabase, que abre tudo. A migração precisa fechar.
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
    create schema auth; grant usage on schema auth to anon, authenticated, service_role;
    create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('teste.uid', true), '')::uuid $$;
    create schema storage; grant usage on schema storage to anon, authenticated, service_role;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
    alter table storage.objects enable row level security;
    grant all on storage.objects to anon, authenticated, service_role;`)
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(f, dir), 'utf8'))
  turma = (await one("select id from public.turmas where curso_id = 'informatica-do-zero'")).id
  outraTurma = (await one("select id from public.turmas where curso_id = 'criacao-de-sites'")).id
  await conta(COORD, 'coord@gmail.com'); await conta(PROF, 'prof@gmail.com'); await conta(OUTRO_PROF, 'prof2@gmail.com'); await conta(COMUNICA, 'comunica@gmail.com')
  await sql(`insert into public.equipe (user_id, nome, papel) values ($1, 'Coordenação', 'coordenacao'), ($2, 'Professor 1', 'professor'), ($3, 'Professor 2', 'professor'), ($4, 'Comunicação', 'comunicacao')`, [COORD, PROF, OUTRO_PROF, COMUNICA])
  await sql('update public.turmas set professor_id = $1 where id = $2', [PROF, turma])
  await sql('update public.turmas set professor_id = $1 where id = $2', [OUTRO_PROF, outraTurma])
})

test('começa com 4 cursos, 4 turmas de 12 vagas, 48 aulas e inscrições fechadas', async () => {
  assert.deepEqual(await one('select (select count(*)::int from public.cursos) c, (select count(*)::int from public.aulas) a, (select count(*)::int from public.turmas where vagas = 12 and minimo = 7 and not inscricoes_abertas) t'), { c: 4, a: 48, t: 4 })
  await assert.rejects(inscrever(), /inscricoes_fechadas/)
  await sql('update public.turmas set inscricoes_abertas = true')
})

test('toda tabela tem RLS ligado', async () => {
  assert.deepEqual(await sql("select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity"), [])
})

test('visitante só lê cursos e números de vagas', async () => {
  await visitante(async () => {
    assert.equal((await sql('select * from public.cursos')).length, 4)
    assert.equal((await sql('select * from public.vagas')).length, 4)
    for (const t of ['equipe', 'turmas', 'aulas', 'estudantes', 'inscricoes', 'consentimentos', 'presencas', 'atividades', 'entregas', 'historico']) await negado(() => sql(`select * from public.${t}`))
    await negado(() => sql('select public.inscrever($1)', [dados()]))
    await negado(() => sql('select * from public.dados_vencidos()'))
    await negado(() => sql("insert into public.cursos (id, titulo) values ('x', 'x')"))
  })
})

test('campos obrigatórios e regras da matrícula', async () => {
  for (const falta of ['nome', 'telefone', 'idade', 'endereco', 'bairro', 'cidade']) await assert.rejects(inscrever({ [falta]: null }), /null value|cadastro_completo/, falta)
  await assert.rejects(inscrever({ idade: 9 }), /idade/)
  await assert.rejects(inscrever({ idade: 15 }), /menor_tem_responsavel/)
  await assert.rejects(inscrever({ gmail: 'a@hotmail.com' }), /gmail/)
  await assert.rejects(inscrever({ alfabetizado: false }), /alfabetizado/)
  await assert.rejects(inscrever({ consentimento: false }), /falta_consentimento/)
  await assert.rejects(inscrever({ versao_politica: '' }), /falta_consentimento/)
  assert.equal((await one('select count(*)::int c from public.estudantes')).c, 0, 'inscrição recusada não deixa cadastro para trás')
})

test('a 13ª pessoa vai para a espera e o banco recusa passar de 12', async () => {
  assert.equal((await inscrever({ nome: 'Ana Souza', gmail: 'ana.souza@gmail.com', foto_caminho: 'ana.jpg' })).situacao, 'reservada')
  assert.equal((await inscrever({ nome: 'Bia Lima', idade: 12, responsavel: 'Carla Lima', gmail: '' })).situacao, 'reservada')
  for (let i = 0; i < 10; i++) assert.equal((await inscrever()).situacao, 'reservada')
  const r = await inscrever({ nome: 'Espera Um' })
  assert.equal(r.situacao, 'espera'); assert.equal(r.posicao_na_espera, 1)
  assert.equal((await inscrever({ nome: 'Espera Dois' })).posicao_na_espera, 2)
  await assert.rejects(sql("update public.inscricoes set situacao = 'reservada' where id = $1", [r.inscricao_id]), /turma_cheia/)
  const v = await visitante(() => one('select ocupadas, em_espera from public.vagas where turma_id = $1', [turma]))
  assert.deepEqual(v, { ocupadas: 12, em_espera: 2 })
})

test('a foto é opcional, inclusive para quem já tem cadastro', async () => {
  await db.exec('begin')
  const sem = { turma_id: outraTurma, nome: 'Sem Foto', gmail: 'semfoto@gmail.com', foto_caminho: '' }
  const r = await inscrever(sem)
  assert.equal(r.cadastro_novo, true)
  assert.equal((await one("select foto_caminho from public.estudantes where gmail = 'semfoto@gmail.com'")).foto_caminho, null)
  await sql('delete from public.inscricoes where id = $1', [r.inscricao_id])
  assert.equal((await inscrever(sem)).cadastro_novo, false)
  await db.exec('rollback')
})

test('não inscreve duas vezes e reaproveita o cadastro em outro curso', async () => {
  await assert.rejects(inscrever({ gmail: 'anasouza@gmail.com' }), /ja_inscrito/)
  const r = await inscrever({ turma_id: outraTurma, nome: 'Outro Nome', gmail: 'AnaSouza@gmail.com' })
  assert.equal(r.cadastro_novo, false)
  assert.equal((await one("select nome from public.estudantes where gmail = 'ana.souza@gmail.com'")).nome, 'Ana Souza')
})

test('o consentimento guarda quem autorizou', async () => {
  const c = await one("select aceito_por, como_responsavel, versao_politica from public.consentimentos c join public.estudantes e on e.id = c.estudante_id where e.nome = 'Bia Lima'")
  assert.deepEqual(c, { aceito_por: 'Carla Lima', como_responsavel: true, versao_politica: '2027-01' })
})

test('só matricula com Gmail, e a conta se liga nas duas ordens', async () => {
  const bia = await one("select e.id, i.id inscricao from public.estudantes e join public.inscricoes i on i.estudante_id = e.id where e.nome = 'Bia Lima'")
  await logado(COORD, () => assert.rejects(sql("update public.inscricoes set situacao = 'matriculada' where id = $1", [bia.inscricao]), /falta_gmail/))
  await conta(BIA, 'bialima@gmail.com')
  await logado(COORD, async () => {
    await sql("update public.estudantes set gmail = 'bia.lima@gmail.com' where id = $1", [bia.id])
    await sql("update public.inscricoes set situacao = 'matriculada' where id = $1", [bia.inscricao])
  })
  assert.equal((await one('select user_id from public.estudantes where id = $1', [bia.id])).user_id, BIA)
  await conta(ANA, 'ana.souza@gmail.com', false)
  assert.equal((await one("select user_id from public.estudantes where nome = 'Ana Souza'")).user_id, null, 'e-mail sem confirmar não liga')
  await sql('update auth.users set email_confirmed_at = now() where id = $1', [ANA])
  assert.equal((await one("select user_id from public.estudantes where nome = 'Ana Souza'")).user_id, ANA)
})

test('aluno vê só o que é seu e não muda nada do cadastro', async () => {
  await logado(ANA, async () => {
    assert.deepEqual((await sql('select nome from public.estudantes')).map((e) => e.nome), ['Ana Souza'])
    assert.equal((await sql('select * from public.inscricoes')).length, 2)
    assert.equal((await sql('select * from public.consentimentos')).length, 2)
    assert.equal((await sql("update public.estudantes set foto_caminho = 'outra.jpg' returning id")).length, 0, 'não troca a foto')
    assert.equal((await sql("update public.inscricoes set situacao = 'matriculada' returning id")).length, 0, 'não se matricula sozinha')
    assert.equal((await sql('delete from public.estudantes returning id')).length, 0)
    await negado(() => sql("insert into public.equipe (user_id, nome, papel) values ($1, 'Ana Souza', 'coordenacao')", [ANA]))
    await negado(() => sql('update public.estudantes set user_id = $1', [ANA]))
    assert.equal((await sql('select * from public.equipe')).length, 0)
    assert.equal((await sql('select * from public.historico')).length, 0)
  })
})

test('professor vê só a própria turma; comunicação não vê alunos', async () => {
  await logado(PROF, async () => {
    assert.equal((await sql('select * from public.estudantes')).length, 12)
    assert.equal((await sql('select distinct turma_id from public.inscricoes')).length, 1)
    assert.equal((await sql("update public.estudantes set nome = 'Trocado' returning id")).length, 0)
  })
  await logado(OUTRO_PROF, async () => assert.deepEqual((await sql('select nome from public.estudantes')).map((e) => e.nome), ['Ana Souza']))
  await logado(COMUNICA, async () => { for (const t of ['estudantes', 'inscricoes', 'consentimentos', 'presencas', 'entregas']) assert.equal((await sql(`select * from public.${t}`)).length, 0, t) })
  await sql('update public.equipe set ativo = false where user_id = $1', [OUTRO_PROF])
  await logado(OUTRO_PROF, async () => assert.equal((await sql('select * from public.estudantes')).length, 0, 'quem saiu da equipe perde o acesso'))
})

test('coordenação não muda o próprio papel', async () => {
  await logado(COORD, async () => {
    assert.equal((await sql("update public.equipe set papel = 'professor' where user_id = $1 returning user_id", [COORD])).length, 0)
    assert.equal((await sql('update public.equipe set ativo = true where user_id = $1 returning user_id', [OUTRO_PROF])).length, 1)
  })
})

test('aulas, atividades, entregas e presença', async () => {
  const aula = (await one("select id from public.aulas where curso_id = 'informatica-do-zero' and numero = 1")).id
  const deSites = (await one("select id from public.aulas where curso_id = 'criacao-de-sites' and numero = 1")).id
  const insc = (nome) => one('select i.id from public.inscricoes i join public.estudantes e on e.id = i.estudante_id where e.nome = $1 and i.turma_id = $2', [nome, turma]).then((r) => r.id)
  const bia = await insc('Bia Lima'), ana = await insc('Ana Souza')
  let atividade
  await logado(PROF, async () => {
    atividade = (await one("insert into public.atividades (aula_id, titulo, publicada) values ($1, 'Desafio', true) returning id", [aula])).id
    await sql('insert into public.presencas (inscricao_id, aula_id, presente) values ($1, $2, true)', [bia, aula])
    await negado(() => sql('insert into public.presencas (inscricao_id, aula_id, presente) values ($1, $2, true)', [bia, deSites]))
  })
  await logado(OUTRO_PROF, () => negado(() => sql('insert into public.presencas (inscricao_id, aula_id, presente) values ($1, $2, true)', [ana, aula])))
  await logado(BIA, async () => {
    assert.equal((await sql('select * from public.aulas')).length, 0, 'aula não publicada fica escondida')
    await negado(() => sql('insert into public.entregas (atividade_id, inscricao_id) values ($1, $2)', [atividade, bia]))
  })
  await logado(PROF, () => sql('update public.aulas set publicada = true where id = $1', [aula]))
  await logado(BIA, async () => {
    assert.equal((await sql('select * from public.aulas')).length, 1); assert.equal((await sql('select * from public.atividades')).length, 1)
    await sql("insert into public.entregas (atividade_id, inscricao_id, resposta) values ($1, $2, 'Fiz')", [atividade, bia])
    await negado(() => sql('insert into public.entregas (atividade_id, inscricao_id) values ($1, $2)', [atividade, ana]))
    assert.equal((await sql('update public.entregas set nota = 10 returning nota')).length, 0, 'não dá nota para si')
    assert.equal((await sql('select * from public.presencas')).length, 1)
  })
  await logado(ANA, async () => assert.equal((await sql('select * from public.aulas')).length, 0, 'vaga reservada ainda não abre as aulas'))
  await logado(PROF, async () => assert.equal((await sql('update public.entregas set nota = 9 returning nota')).length, 1))
})

test('fotos: só quem vê o cadastro vê a foto', async () => {
  await servidor(() => sql("insert into storage.objects (bucket_id, name) values ('fotos', 'ana.jpg'), ('fotos', 'foto-sem-dono.jpg')"))
  const ver = () => sql('select name from storage.objects')
  assert.equal((await visitante(ver)).length, 0)
  assert.deepEqual((await logado(ANA, ver)).map((f) => f.name), ['ana.jpg'])
  assert.equal((await logado(BIA, ver)).length, 0)
  assert.equal((await logado(COMUNICA, ver)).length, 0)
  assert.equal((await logado(PROF, ver)).length, 1)
  await logado(ANA, async () => {
    await negado(() => sql("insert into storage.objects (bucket_id, name) values ('fotos', 'nova.jpg')"))
    assert.equal((await sql("update storage.objects set name = 'x.jpg' returning id")).length, 0)
    assert.equal((await sql('delete from storage.objects returning id')).length, 0)
  })
})

test('cancelar chama a primeira pessoa da espera, só antes do início', async () => {
  const situacao = async (nome) => (await one('select i.situacao s from public.inscricoes i join public.estudantes e on e.id = i.estudante_id where e.nome = $1', [nome])).s
  const livre = () => one("select i.id, i.estudante_id from public.inscricoes i join public.estudantes e on e.id = i.estudante_id where i.turma_id = $1 and i.situacao = 'reservada' and e.nome like 'Pessoa%' limit 1", [turma])
  const a = await livre()
  await logado(COORD, () => sql("update public.inscricoes set situacao = 'cancelada' where id = $1", [a.id]))
  assert.equal(await situacao('Espera Um'), 'reservada'); assert.equal(await situacao('Espera Dois'), 'espera')
  await sql("update public.turmas set inicio = (now() at time zone 'America/Sao_Paulo')::date - 1 where id = $1", [turma])
  const b = await livre()
  await logado(COORD, () => sql('delete from public.estudantes where id = $1', [b.estudante_id]))
  assert.equal(await situacao('Espera Dois'), 'espera', 'com as aulas em andamento a equipe decide')
  await sql("update public.turmas set inicio = current_date + 5 where id = $1", [turma])
  const c = await livre()
  await logado(COORD, () => sql('delete from public.estudantes where id = $1', [c.estudante_id]))
  assert.equal(await situacao('Espera Dois'), 'reservada', 'excluir o cadastro também libera a vaga')
})

test('prazos de guarda', async () => {
  const vencidos = () => servidor(() => sql('select * from public.dados_vencidos()'))
  assert.equal((await vencidos()).length, 0)
  await sql("update public.turmas set inicio = current_date - 300, fim = current_date - 200")
  const v = await vencidos(), bia = await one("select id from public.estudantes where nome = 'Bia Lima'")
  assert.equal(v.find((x) => x.estudante_id === bia.id).acao, 'apagar_contato')
  assert.ok(v.filter((x) => x.estudante_id !== bia.id).every((x) => x.acao === 'excluir') && v.length > 1)
  await servidor(() => sql('select public.apagar_contato($1)', [bia.id]))
  assert.deepEqual(await one('select nome, telefone, endereco, gmail, foto_caminho, user_id from public.estudantes where id = $1', [bia.id]), { nome: 'Bia Lima', telefone: null, endereco: null, gmail: null, foto_caminho: null, user_id: null })
  assert.ok(!(await vencidos()).some((x) => x.estudante_id === bia.id))
  await sql("update public.turmas set inicio = current_date - 3000, fim = current_date - 2900")
  assert.equal((await vencidos()).find((x) => x.estudante_id === bia.id).acao, 'excluir')
})

test('histórico registra quem mexeu, sem copiar dados', async () => {
  const h = await logado(COORD, () => sql("select * from public.historico where por = $1", [COORD]))
  assert.ok(h.length > 0)
  assert.deepEqual(Object.keys(h[0]).sort(), ['acao', 'em', 'id', 'por', 'registro_id', 'tabela'])
})
