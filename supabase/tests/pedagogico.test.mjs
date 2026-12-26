/**
 * Gestão pedagógica e aulas v2, de ponta a ponta, num Postgres descartável na memória (PGlite).
 * Sem internet, sem Docker e sem o banco de produção: as migrations rodam só aqui dentro.
 * Pessoas e contatos são fictícios ("Pessoa Fictícia NN", telefone 000000000NN).
 *
 * Cobre: isolamento do teste, importação das aulas-piloto (00 e 01 de Informática), versões, gabarito separado,
 * publicação só pela coordenação, aula bloqueada, frequência, progressão, atividade presencial sem nota,
 * questionário avaliativo, recuperação, boletim, certificação e isolamento entre alunos e entre turmas.
 * Rode com: npm run test:banco
 */
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { before, test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'
import { prepararSupabase } from './ambiente.mjs'
import { compararAulas, estavel, separar } from '../../src/lib/aulas/comparar.ts'

const dir = new URL('../migrations/', import.meta.url)
// As aulas-piloto ficam fora do Git (material de autoria). Sem elas, os testes são pulados, não reprovados.
const piloto = (arq) => new URL(`../../conteudo/aulas/informatica-do-zero/${arq}`, import.meta.url)
const temPiloto = existsSync(piloto('00-acolhida.json')) && existsSync(piloto('01-conhecendo-o-computador.json'))
const aulaPiloto = (arq) => (temPiloto ? JSON.parse(readFileSync(piloto(arq), 'utf8')) : {})
const A00 = aulaPiloto('00-acolhida.json')
const A01 = aulaPiloto('01-conhecendo-o-computador.json')
const t = temPiloto ? test : test.skip

const db = new PGlite() // sem dataDir: só memória, apagado ao terminar
const sql = async (text, params) => (await db.query(text, params)).rows
const one = async (text, params) => (await sql(text, params))[0]
async function como(papel, uid, fn) {
  await db.exec(`select set_config('teste.uid', '${uid ?? ''}', false); set role ${papel}`)
  try { return await fn() } finally { await db.exec("reset role; select set_config('teste.uid', '', false)") }
}
const visitante = (fn) => como('anon', null, fn)
const logado = (uid, fn) => como('authenticated', uid, fn)
const rpc = (uid, nome, ...args) => logado(uid, async () => (await one(`select public.${nome}(${args.map((_, i) => `$${i + 1}`).join(', ')}) r`, args)).r)
const negado = (fn) => assert.rejects(fn, /permission denied|row-level security/)

const uid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`
const COORD = uid(1), PROF = uid(2), PROF2 = uid(3)
const A1 = uid(21), A2 = uid(22), A3 = uid(23), C1 = uid(31), FORA = uid(41)
const CURSO = 'informatica-do-zero'

let turma, turmaSites, enc1, aula0, aula1, aula2, v00, v01
const aulaDoNumero = async (n) => (await one('select id from public.aulas where curso_id = $1 and numero = $2', [CURSO, n])).id
const estado = async (aluno) => Object.fromEntries((await rpc(aluno, 'meu_progresso', CURSO)).map((e) => [e.numero, e.estado]))

async function aluno(user, n, turmaId, situacao = 'matriculada') {
  await sql('insert into auth.users (id, email, email_confirmed_at) values ($1, $2, now())', [user, `ficticia${n}@gmail.com`])
  const e = await one(`insert into public.estudantes (nome, telefone, idade, endereco, bairro, cidade, gmail)
    values ($1, $2, 30, 'Rua Fictícia, 1', 'Centro', 'Cidade Fictícia', $3) returning id`, [`Pessoa Fictícia ${n}`, `000000000${n}`, `ficticia${n}@gmail.com`])
  await sql('insert into public.inscricoes (turma_id, estudante_id, situacao, alfabetizado) values ($1, $2, $3, true)', [turmaId, e.id, situacao])
}

before(async () => {
  if (!temPiloto) return
  await db.exec(prepararSupabase)
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(f, dir), 'utf8'))
  for (const [id, email] of [[COORD, 'coord'], [PROF, 'prof'], [PROF2, 'prof2'], [FORA, 'fora']]) {
    await sql('insert into auth.users (id, email, email_confirmed_at) values ($1, $2, now())', [id, `${email}.ficticio@gmail.com`])
  }
  await sql(`insert into public.equipe (user_id, nome, papel) values ($1, 'Coordenação Fictícia', 'coordenacao'),
    ($2, 'Professor Fictício 1', 'professor'), ($3, 'Professor Fictício 2', 'professor')`, [COORD, PROF, PROF2])
  turma = (await one('select id from public.turmas where curso_id = $1', [CURSO])).id
  turmaSites = (await one("select id from public.turmas where curso_id = 'criacao-de-sites'")).id
  await sql('update public.turmas set professor_id = $1 where id = $2', [PROF, turma])
  await sql('update public.turmas set professor_id = $1 where id = $2', [PROF2, turmaSites])
  // Encontro 1 é hoje; os outros, de 7 em 7 dias.
  await sql("update public.turmas set inicio = interno.hoje(), fim = interno.hoje() + 77, presenca_livre = false where id in ($1, $2)", [turma, turmaSites])
  await sql('delete from public.encontros where turma_id in ($1, $2)', [turma, turmaSites])
  await sql('select interno.gerar_encontros($1), interno.gerar_encontros($2)', [turma, turmaSites])
  enc1 = (await one('select id from public.encontros where turma_id = $1 and numero = 1', [turma])).id
  await aluno(A1, '01', turma); await aluno(A2, '02', turma); await aluno(A3, '03', turma, 'reservada'); await aluno(C1, '04', turmaSites)
  aula0 = await aulaDoNumero(0); aula1 = await aulaDoNumero(1); aula2 = await aulaDoNumero(2)
})

t('isolamento: banco só na memória, sem endereço de rede, com as 52 aulas-base', async () => {
  assert.equal(db.dataDir, undefined)
  assert.equal((await one('select inet_server_addr() a')).a, null)
  assert.equal((await one('select count(*)::int n from public.aulas')).n, 52)
  assert.equal((await one("select count(*)::int n from public.estudantes where nome not like 'Pessoa Fictícia %'")).n, 0)
})

t('toda tabela nova tem RLS e o aluno não grava direto nelas', async () => {
  assert.deepEqual(await sql("select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity"), [])
  await logado(A1, async () => {
    for (const t of ['aula_versoes', 'aula_versoes_privado', 'importacoes', 'recursos']) assert.equal((await sql(`select * from public.${t}`)).length, 0, t)
    await negado(() => sql("insert into public.progresso_etapas (aula_id, etapa, user_id) values ($1, 'x', $2)", [aula0, A1]))
    await negado(() => sql('insert into public.tentativas_questionario (aula_id, questionario, user_id, acertos, total) values ($1, $2, $3, 1, 1)', [aula0, 'q', A1]))
  })
})

t('importação: só a equipe do curso; a prévia vincula às aulas-base 0 e 1', async () => {
  await assert.rejects(rpc(A1, 'previa_importacao', A00), /sem_acesso/)
  await assert.rejects(rpc(PROF2, 'previa_importacao', A00), /sem_acesso/, 'professor de outro curso')
  await visitante(() => negado(() => sql('select public.importar_aula($1)', [A00])))
  const p = await rpc(PROF, 'previa_importacao', A00)
  assert.equal(p.situacao, 'vincular'); assert.equal(p.existente.aula_id, aula0)
  assert.match(p.hash, /^[a-f0-9]{64}$/)
})

t('importação das aulas-piloto como rascunho, sem duplicar e sem publicar', async () => {
  const r0 = await rpc(PROF, 'importar_aula', A00, '00-acolhida.json')
  const r1 = await rpc(PROF, 'importar_aula', A01, '01-conhecendo-o-computador.json')
  assert.deepEqual([r0.resultado, r0.versao, r1.resultado, r1.versao], ['vinculada', 1, 'vinculada', 1])
  v00 = r0.versao_id; v01 = r1.versao_id
  assert.equal(r1.recursos.length, 1)
  assert.equal(r1.recursos[0].caminho, `${A01.recursos[0].sha256}.svg`)
  const a = await sql('select numero, chave, publicada, versao_id from public.aulas where id in ($1, $2) order by numero', [aula0, aula1])
  assert.deepEqual(a, [
    { numero: 0, chave: A00.chave, publicada: false, versao_id: null },
    { numero: 1, chave: A01.chave, publicada: false, versao_id: null }])
  assert.equal((await one('select count(*)::int n from public.aulas')).n, 52, 'nenhuma aula nova')
  assert.equal((await one("select count(*)::int n from public.aula_versoes where situacao = 'rascunho'")).n, 2)
})

t('etapas, variantes, atividades e questionários preservados; gabarito e notas do professor separados', async () => {
  for (const [aulaJson, versao] of [[A00, v00], [A01, v01]]) {
    const { conteudo } = await one('select conteudo from public.aula_versoes where id = $1', [versao])
    const priv = await one('select * from public.aula_versoes_privado where versao_id = $1', [versao])
    assert.deepEqual(conteudo.etapas.map((e) => e.id), aulaJson.etapas.map((e) => e.id))
    for (const [i, e] of aulaJson.etapas.entries()) {
      const { professor, ...publico } = e
      assert.deepEqual(conteudo.etapas[i], publico, `etapa ${e.id}`)
      if (professor) assert.deepEqual(priv.professor[e.id], professor)
    }
    assert.deepEqual(conteudo.atividades, aulaJson.atividades)
    assert.deepEqual(conteudo.dicionario, aulaJson.dicionario)
    const questoes = aulaJson.questionarios.flatMap((q) => q.questoes)
    assert.equal(priv.gabaritos.length, questoes.length)
    assert.deepEqual(priv.gabaritos.map((g) => g.correta), questoes.map((q) => q.correta))
    assert.deepEqual(priv.cronograma, aulaJson.cronograma ?? [])
    const texto = JSON.stringify(conteudo)
    for (const proibido of ['"correta"', '"explicacoes"', '"professor"', '"cronograma"', '"notas_da_revisao"']) assert.ok(!texto.includes(proibido), proibido)
    assert.deepEqual(conteudo.questionarios.map((q) => q.questoes.map((x) => x.alternativas)), aulaJson.questionarios.map((q) => q.questoes.map((x) => x.alternativas)))
  }
})

t('a tela separa e compara igual ao servidor (prévia de diferenças)', async () => {
  for (const [aulaJson, versao] of [[A00, v00], [A01, v01]]) {
    const { conteudo } = await one('select conteudo from public.aula_versoes where id = $1', [versao])
    const priv = await one('select professor, cronograma, gabaritos from public.aula_versoes_privado where versao_id = $1', [versao])
    const s = separar(aulaJson)
    assert.equal(estavel(s.publico), estavel(conteudo))
    assert.equal(estavel(s.gabaritos), estavel(priv.gabaritos))
    assert.equal(estavel(s.professor), estavel(priv.professor))
    assert.deepEqual(compararAulas(aulaJson, { ...priv, conteudo, versao_id: versao, versao: 1, situacao: 'rascunho' }), [], 'mesmo conteúdo: nenhuma diferença')
  }
  const mudada = structuredClone(A01)
  mudada.etapas[0].texto += ' (revisado)'
  mudada.etapas.pop()
  mudada.questionarios[0].questoes[0].correta = (mudada.questionarios[0].questoes[0].correta + 1) % mudada.questionarios[0].questoes[0].alternativas.length
  const pv = await rpc(PROF, 'previa_importacao', mudada)
  assert.equal(pv.situacao, 'nova_versao')
  const d = compararAulas(mudada, pv.anterior).map((x) => `${x.parte}|${x.item}|${x.mudanca}`)
  assert.ok(d.includes(`Etapas|${A01.etapas[0].id}|alterada`), d.join())
  assert.ok(d.includes(`Etapas|${A01.etapas.at(-1).id}|removida`), d.join())
  assert.ok(d.includes('Só da equipe|gabarito e explicações|alterada'), d.join())
})

t('reimportar é idempotente; versão nova vira rascunho; o mesmo arquivo reativa o rascunho', async () => {
  const igual = await rpc(PROF, 'importar_aula', A00, '00-acolhida.json')
  assert.deepEqual([igual.resultado, igual.versao], ['sem_mudanca', 1])
  const reordenado = Object.fromEntries(Object.entries(A00).reverse()) // mesmas informações, outra ordem de campos
  assert.equal((await rpc(PROF, 'importar_aula', reordenado)).resultado, 'sem_mudanca')
  const nova = await rpc(PROF, 'importar_aula', { ...A01, subtitulo: 'Revisão fictícia de teste' })
  assert.deepEqual([nova.resultado, nova.versao], ['nova_versao', 2])
  assert.deepEqual((await sql('select versao, situacao from public.aula_versoes where aula_id = $1 order by versao', [aula1])),
    [{ versao: 1, situacao: 'descartada' }, { versao: 2, situacao: 'rascunho' }])
  const volta = await rpc(PROF, 'importar_aula', A01)
  assert.deepEqual([volta.resultado, volta.versao], ['reativada', 1])
  assert.equal((await one("select id from public.aula_versoes where aula_id = $1 and situacao = 'rascunho'", [aula1])).id, v01)
  assert.equal((await one('select count(*)::int n from public.aula_versoes')).n, 3)
})

t('duplicidade e conflito de chave (R7) param a importação e ficam no histórico', async () => {
  const outra = { ...A01, chave: 'informatica-do-zero/01-outra-chave' }
  const r = await rpc(PROF, 'importar_aula', outra)
  assert.equal(r.resultado, 'conflito'); assert.match(r.motivo, /outra chave/)
  await assert.rejects(rpc(PROF, 'importar_aula', { ...A01, numero: 2 }), /aula_invalida: R7/)
  await assert.rejects(rpc(PROF, 'importar_aula', { ...A01, curso: 'criacao-de-sites' }), /sem_acesso/)
  const errada = structuredClone(A01); errada.questionarios[0].questoes[0].correta = 9
  await assert.rejects(rpc(PROF, 'importar_aula', errada), /R8/)
  const repetida = structuredClone(A01); repetida.etapas[1].id = repetida.etapas[0].id
  await assert.rejects(rpc(PROF, 'importar_aula', repetida), /R1/)
  const html = structuredClone(A01); html.etapas[0].texto = '<script>alert(1)</script>'
  await assert.rejects(rpc(PROF, 'importar_aula', html), /R10/)
  assert.equal((await one('select count(*)::int n from public.aulas')).n, 52)
  const hist = await logado(PROF, () => sql('select resultado from public.importacoes order by em'))
  assert.ok(hist.some((h) => h.resultado === 'conflito'))
  assert.equal((await logado(PROF2, () => sql('select * from public.importacoes'))).length, 0, 'outro curso não vê o histórico')
})

t('publicar é só da coordenação; professor não altera aula publicada nem de outro curso', async () => {
  await assert.rejects(rpc(PROF, 'publicar_versao', v00), /publicar_so_coordenacao/)
  await logado(PROF, () => assert.rejects(sql('update public.aulas set publicada = true where id = $1', [aula0]), /publicar_so_coordenacao/))
  await logado(PROF2, async () => assert.equal((await sql("update public.aulas set titulo = 'x' where id = $1 returning id", [aula0])).length, 0))
  const p0 = await rpc(COORD, 'publicar_versao', v00)
  await rpc(COORD, 'publicar_versao', v01)
  assert.equal(p0.versao, 1)
  await logado(PROF, () => assert.rejects(sql("update public.aulas set titulo = 'x' where id = $1", [aula0]), /publicar_so_coordenacao/))
  const a1 = await one('select publicada, versao_id, titulo, encontro from public.aulas where id = $1', [aula1])
  assert.deepEqual(a1, { publicada: true, versao_id: v01, titulo: A01.titulo, encontro: 1 })
  assert.deepEqual((await sql('select codigo, modalidade, obrigatoria, avaliativa from public.atividades where aula_id = $1 order by ordem, codigo', [aula1])).map((x) => x.codigo).sort(),
    A01.atividades.map((x) => x.codigo).sort())
  assert.equal((await one('select count(*)::int n from public.questoes q join public.gabaritos g on g.questao_id = q.id where q.aula_id = $1', [aula1])).n, 5)
  assert.equal((await one("select count(*)::int n from public.aula_versoes where situacao = 'publicada'")).n, 2)
})

t('gabarito: aluno e professor de outro curso não leem; a equipe do curso lê', async () => {
  assert.equal((await logado(A1, () => sql('select * from public.gabaritos'))).length, 0)
  assert.equal((await logado(PROF2, () => sql('select * from public.gabaritos'))).length, 0)
  assert.equal((await logado(PROF, () => sql('select * from public.gabaritos'))).length, 10)
  const prof = await rpc(PROF, 'aula_professor', aula1)
  assert.equal(prof.gabaritos.length, 5); assert.ok(Object.keys(prof.professor).length > 0)
  await assert.rejects(rpc(PROF2, 'aula_professor', aula1), /sem_acesso/)
  await assert.rejects(rpc(A1, 'aula_professor', aula1), /sem_acesso/)
})

t('aula bloqueada: o aluno não lê o conteúdo, as questões nem as atividades', async () => {
  assert.deepEqual(await estado(A1), { 0: 'disponivel', 1: 'bloqueada' })
  await logado(A1, async () => {
    assert.deepEqual((await sql('select numero from public.aulas')).map((a) => a.numero), [0])
    assert.equal((await sql('select * from public.questoes where aula_id = $1', [aula1])).length, 0)
    assert.equal((await sql('select * from public.atividades where aula_id = $1', [aula1])).length, 0)
  })
  await assert.rejects(rpc(A1, 'aula_estudo', aula1), /aula_bloqueada/)
  await assert.rejects(rpc(A1, 'registrar_etapa', aula1, A01.etapas[0].id, false), /aula_bloqueada/)
  const leitura = await rpc(A1, 'aula_estudo', aula0)
  assert.equal(leitura.formato, 'v2'); assert.equal(leitura.conteudo.etapas.length, A00.etapas.length)
  assert.ok(!JSON.stringify(leitura).includes('"correta"') && !JSON.stringify(leitura).includes('"professor"'))
})

t('matrícula: vaga reservada, outro curso e quem não se inscreveu não abrem as aulas', async () => {
  for (const quem of [A3, C1, FORA]) await assert.rejects(rpc(quem, 'aula_estudo', aula0), /sem_acesso/)
  await logado(A3, async () => assert.equal((await sql('select * from public.aulas')).length, 0))
  await visitante(() => negado(() => sql('select public.aula_estudo($1)', [aula0])))
})

t('retomada por etapa', async () => {
  await rpc(A1, 'registrar_etapa', aula0, A00.etapas[0].id, true)
  await rpc(A1, 'registrar_etapa', aula0, A00.etapas[1].id, false)
  await assert.rejects(rpc(A1, 'registrar_etapa', aula0, 'etapa-que-nao-existe', false), /etapa_inexistente/)
  const l = await rpc(A1, 'aula_estudo', aula0)
  assert.equal(l.ultima_etapa, A00.etapas[1].id); assert.equal(l.progresso.length, 2)
  assert.equal((await logado(A2, () => sql('select * from public.progresso_etapas'))).length, 0, 'um aluno não vê o progresso do outro')
  assert.equal((await logado(PROF, () => sql('select * from public.progresso_etapas'))).length, 2)
})

t('frequência: uma presença por encontro, compartilhada pelas aulas 0 e 1, com hora do servidor', async () => {
  const p = await rpc(A1, 'solicitar_presenca', aula0)
  assert.equal(p.situacao, 'solicitada')
  const deNovo = await rpc(A1, 'solicitar_presenca', aula0)
  assert.equal(deNovo.solicitada_em, p.solicitada_em, 'a primeira confirmação fica')
  await logado(A1, () => assert.rejects(sql("insert into public.presencas (encontro_id, user_id, situacao) values ($1, $2, 'validada')", [enc1, A1]), /row-level security|permission denied/))
  assert.equal((await one('select count(*)::int n from public.presencas where user_id = $1', [A1])).n, 1)
})

t('progressão: concluir a aula 0 abre a aula 1 no mesmo encontro, sem esperar validação', async () => {
  await rpc(A1, 'registrar_progresso', aula0, 'concluir')
  assert.deepEqual(await estado(A1), { 0: 'aguardando_avaliacao', 1: 'em_andamento' })
  // A2 conclui a aula 0 sem confirmar presença: a aula 1 abre e a presença pode ser pedida nela.
  await rpc(A2, 'registrar_progresso', aula0, 'concluir')
  assert.notEqual((await estado(A2))[1], 'bloqueada')
  await rpc(A2, 'solicitar_presenca', aula1)
  await rpc(A2, 'solicitar_presenca', aula0)
  assert.equal((await one('select count(*)::int n from public.presencas where user_id = $1', [A2])).n, 1)
  await logado(A1, async () => assert.equal((await sql('select * from public.atividades where aula_id = $1', [aula1])).length, A01.atividades.length))
})

t('compatibilidade: as leituras do site no ar (build b99b86a) seguem funcionando na aula aberta', async () => {
  // As mesmas consultas que src/pages/student/Aula.tsx fazia no commit b99b86a, campo por campo.
  await logado(A1, async () => {
    const a = await sql(`select id, curso_id, numero, titulo, subtitulo, duracao_presencial, duracao_online, conteudo, entrega, desafio,
      dicionario, encerramento, youtube_id, material_url from public.aulas where id = $1 and publicada = true`, [aula1])
    assert.equal(a.length, 1, 'aula 1 aberta e publicada é lida')
    const q = await sql('select enunciado, alternativas, conta_nota from public.questoes where aula_id = $1 order by ordem', [aula1])
    assert.equal(q.length, A01.questionarios.flatMap((x) => x.questoes).length)
    assert.ok(!JSON.stringify(q).includes('"correta"'), 'a leitura antiga não traz o gabarito')
    const at = await sql(`select id, codigo, ordem, titulo, instrucoes, modalidade, tipo, obrigatoria, avaliativa, nota_maxima, categoria, peso,
      criterios, prazo_dias, tentativas, correcao, permite_recuperacao from public.atividades where aula_id = $1 order by ordem`, [aula1])
    assert.equal(at.length, A01.atividades.length)
    await sql('select atividade_id, situacao, nota, nota_recuperacao, tentativas, entregue_em from public.entregas where atividade_id = any($1)', [at.map((x) => x.id)])
    assert.ok((await one("select has_function_privilege('public.corrigir_questionario(uuid, smallint[])', 'execute') ok")).ok, 'correção antiga continua disponível')
  })
  // A2 ainda não abriu nada além do que concluiu: a aula 2 segue trancada também pela leitura antiga.
  await logado(A2, async () => assert.equal((await sql('select id from public.aulas where id = $1', [aula2])).length, 0))
})

t('atividade presencial obrigatória sem nota não tranca o curso; a equipe registra', async () => {
  const ident = (await one("select id from public.atividades where aula_id = $1 and codigo = 'identificar-componentes'", [aula1])).id
  await rpc(COORD, 'publicar_versao', v00) // já publicada: não pode publicar de novo
    .then(() => assert.fail('publicou duas vezes'), (e) => assert.match(e.message, /versao_nao_publicavel/))
  await sql('update public.aulas set publicada = true where id = $1', [aula2]) // aula 2 do editor antigo, só para ver a liberação
  await sql('update public.turmas set presenca_livre = true where id = $1', [turma])
  await rpc(A1, 'registrar_progresso', aula1, 'concluir')
  const e = await estado(A1)
  assert.equal(e[1], 'aguardando_avaliacao', 'depende da equipe, não do aluno')
  assert.notEqual(e[2], 'bloqueada', 'a aula seguinte abre')
  await assert.rejects(rpc(PROF, 'registrar_entrega', ident, A1, 'realizada', 8, null, null), /atividade_sem_nota/)
  await assert.rejects(rpc(PROF2, 'registrar_entrega', ident, A1, 'realizada', null, null, null), /sem_acesso/)
  await assert.rejects(rpc(A1, 'registrar_entrega', ident, A1, 'realizada', null, null, null), /sem_acesso/)
  const r = await rpc(PROF, 'registrar_entrega', ident, A1, 'realizada', null, 'Apresentou oralmente.', true)
  assert.deepEqual([r.situacao, r.nota], ['entregue', null])
  await rpc(PROF, 'registrar_presenca', enc1, A1, 'validada', false, null)
  assert.deepEqual([(await estado(A1))[0], (await estado(A1))[1]], ['concluida', 'concluida'])
  // não realizada: vira recuperação, mas não tranca a aula seguinte
  await rpc(PROF, 'registrar_entrega', ident, A2, 'nao_realizada', null, null, null)
  await rpc(A2, 'registrar_progresso', aula1, 'concluir')
  const e2 = await estado(A2)
  assert.equal(e2[1], 'recuperacao_pendente'); assert.notEqual(e2[2], 'bloqueada')
})

t('chamada: professor só da própria turma e só de alunos matriculados; ausência, justificativa e reposição', async () => {
  await assert.rejects(rpc(PROF2, 'chamada', enc1), /sem_acesso/)
  await assert.rejects(rpc(PROF2, 'registrar_presenca', enc1, A2, 'validada', false, null), /sem_acesso/)
  await assert.rejects(rpc(PROF, 'registrar_presenca', enc1, C1, 'validada', false, null), /aluno_fora_da_turma/)
  await assert.rejects(rpc(PROF, 'registrar_presenca', enc1, A2, 'solicitada', false, null), /situacao_invalida/)
  const lista = await rpc(PROF, 'chamada', enc1)
  assert.deepEqual(lista.map((x) => [x.nome, x.situacao]), [['Pessoa Fictícia 01', 'validada'], ['Pessoa Fictícia 02', 'solicitada']])
  await rpc(PROF, 'registrar_presenca', enc1, A2, 'ausente', false, null)
  assert.equal((await estado(A2))[0], 'recuperacao_pendente')
  await rpc(PROF, 'registrar_presenca', enc1, A2, 'justificada', true, 'Atestado; reposição no laboratório.')
  const b = await rpc(A2, 'boletim', CURSO, null)
  assert.deepEqual([b.presencas[0].situacao, b.presencas[0].reposicao], ['justificada', true])
  assert.ok(b.presencas[0].solicitada_em, 'guarda a hora da primeira confirmação')
  assert.equal((await rpc(PROF, 'minhas_turmas')).length, 1)
  assert.equal((await rpc(COORD, 'minhas_turmas')).length, 4)
  assert.equal((await rpc(PROF, 'progresso_turma', turma)).length, 2)
  await assert.rejects(rpc(PROF2, 'progresso_turma', turma), /sem_acesso/)
})

t('auditoria: presenças, entregas e versões registradas; só a coordenação lê', async () => {
  const tabelas = (await logado(COORD, () => sql('select distinct tabela from public.auditoria order by 1'))).map((x) => x.tabela)
  for (const t of ['aula_versoes', 'entregas', 'presencas', 'progresso_aulas']) assert.ok(tabelas.includes(t), t)
  assert.equal((await logado(PROF, () => sql('select * from public.auditoria'))).length, 0)
})

// Aula fictícia com tudo o que vale nota, para testar avaliações, boletim e certificação.
const AVALIATIVA = {
  formato: 'tech-solidario/aula@2', chave: 'informatica-do-zero/02-teste-avaliacao', curso: CURSO, numero: 2, encontro: 2,
  titulo: 'Aula fictícia de avaliação', duracao_presencial: 60, duracao_online: 20,
  etapas: [
    { id: 'abertura', tipo: 'abertura', titulo: 'Começo', experiencias: ['telao', 'presencial', 'celular'], texto: 'Texto fictício.' },
    { id: 'pratica', tipo: 'exercicio', titulo: 'Prática', experiencias: ['presencial', 'celular'], atividade: 'exercicio-sala' },
    { id: 'etapa-quiz', tipo: 'questionario', titulo: 'Questionário', experiencias: ['presencial', 'celular'], questionario: 'quiz', atividade: 'quiz-nota' },
    { id: 'envio', tipo: 'atividade', titulo: 'Envio', experiencias: ['presencial', 'celular'], atividade: 'entrega-online' },
    { id: 'proj', tipo: 'atividade', titulo: 'Projeto', experiencias: ['presencial', 'celular'], atividade: 'projeto' },
  ],
  atividades: [
    { codigo: 'exercicio-sala', titulo: 'Exercício em sala', modalidade: 'presencial', tipo: 'exercicio', obrigatoria: true, avaliativa: true, nota_maxima: 10, categoria: 'presencial', permite_recuperacao: true, reposicao_no_laboratorio: true },
    { codigo: 'quiz-nota', titulo: 'Questionário com nota', modalidade: 'online', tipo: 'questionario', obrigatoria: true, avaliativa: true, nota_maxima: 10, categoria: 'online', correcao: 'automatica', tentativas: 2, instrucoes_celular: 'Responda pelo celular.' },
    { codigo: 'entrega-online', titulo: 'Entrega online', modalidade: 'online', tipo: 'exercicio', obrigatoria: true, avaliativa: true, nota_maxima: 10, categoria: 'online', instrucoes_celular: 'Escreva pelo celular.' },
    { codigo: 'projeto', titulo: 'Projeto', modalidade: 'presencial', tipo: 'projeto', obrigatoria: true, avaliativa: true, nota_maxima: 10, categoria: 'projeto', reposicao_no_laboratorio: true },
  ],
  questionarios: [{ id: 'quiz', proposito: 'avaliacao', conta_nota: true, atividade: 'quiz-nota', tentativas: 2, questoes: [
    { enunciado: 'Pergunta fictícia 1', alternativas: ['certa', 'errada'], correta: 0, explicacoes: ['Isso.', 'Não é essa.'] },
    { enunciado: 'Pergunta fictícia 2', alternativas: ['errada', 'certa'], correta: 1, explicacoes: ['Não é essa.', 'Isso.'] },
  ] }],
}

t('questionário avaliativo: correção no servidor, tentativas e explicação sem entregar o gabarito', async () => {
  const r = await rpc(PROF, 'importar_aula', AVALIATIVA)
  assert.equal(r.resultado, 'vinculada')
  await rpc(COORD, 'publicar_versao', r.versao_id)
  const t1 = await rpc(A1, 'responder_questionario', aula2, 'quiz', [1, 1])
  assert.deepEqual([t1.acertos, t1.total, Number(t1.nota), t1.tentativas_restantes], [1, 2, 5, 1])
  assert.deepEqual(t1.questoes, [{ certa: false, explicacao: 'Não é essa.' }, { certa: true, explicacao: 'Isso.' }])
  assert.ok(!JSON.stringify(t1).includes('correta'))
  const t2 = await rpc(A1, 'responder_questionario', aula2, 'quiz', [0, 1])
  assert.equal(Number(t2.nota), 10)
  await assert.rejects(rpc(A1, 'responder_questionario', aula2, 'quiz', [0, 1]), /sem_tentativas/)
  await assert.rejects(rpc(A1, 'responder_questionario', aula2, 'outro', [0]), /questionario_inexistente/)
  const quiz = (await one("select id from public.atividades where aula_id = $1 and codigo = 'quiz-nota'", [aula2])).id
  assert.equal(Number((await one('select nota from public.entregas where atividade_id = $1 and user_id = $2', [quiz, A1])).nota), 10)
  await assert.rejects(rpc(C1, 'responder_questionario', aula2, 'quiz', [0, 1]), /sem_acesso/)
})

t('atividades online e presenciais com nota, recuperação, boletim com os pesos oficiais', async () => {
  const id = async (c) => (await one('select id from public.atividades where aula_id = $1 and codigo = $2', [aula2, c])).id
  const [sala, online, projeto] = [await id('exercicio-sala'), await id('entrega-online'), await id('projeto')]
  await assert.rejects(rpc(A1, 'entregar_atividade', sala, 'texto'), /entrega_nao_online/)
  await rpc(A1, 'entregar_atividade', online, 'Resposta fictícia.')
  assert.equal((await estado(A1))[2], 'em_andamento')
  await rpc(PROF, 'registrar_entrega', online, A1, 'corrigida', 8, null, null)
  await rpc(PROF, 'registrar_entrega', sala, A1, 'corrigida', 5, null, null)
  await assert.rejects(rpc(PROF, 'registrar_entrega', sala, A1, 'corrigida', 11, null, null), /nota_acima_do_maximo/)
  await rpc(A1, 'registrar_progresso', aula2, 'concluir')
  assert.equal((await estado(A1))[2], 'recuperacao_pendente', 'nota abaixo de 7 com recuperação')
  await rpc(PROF, 'registrar_entrega', sala, A1, 'recuperada', 9, null, null)
  await rpc(PROF, 'registrar_entrega', projeto, A1, 'corrigida', 9, 'Apresentado em sala.', true)
  const b = await rpc(A1, 'boletim', CURSO, null)
  assert.deepEqual(Object.fromEntries(Object.entries(b.categorias).map(([k, v]) => [k, v.peso])), { presencial: 30, projeto: 30, participacao: 20, online: 20 })
  assert.equal(Number(b.categorias.presencial.media), 9, 'recuperação conta a maior nota')
  assert.equal(Number(b.categorias.online.media), 9, 'média de 10 (questionário) e 8 (entrega)')
  const c = b.categorias, esperado = (0.3 * c.presencial.media + 0.3 * c.projeto.media + 0.2 * c.participacao.media + 0.2 * c.online.media)
  assert.ok(Math.abs(Number(b.media_parcial) - esperado) < 0.02, `${b.media_parcial} × ${esperado}`)
  assert.equal(b.projeto, 'apresentado_e_corrigido')
  assert.equal(b.certificacao.situacao, 'em_andamento')
  await assert.rejects(rpc(A2, 'boletim', CURSO, A1), /sem_acesso/)
  await assert.rejects(rpc(PROF2, 'boletim', CURSO, A1), /sem_acesso/)
  assert.equal((await rpc(PROF, 'boletim', CURSO, A1)).curso, CURSO)
  await logado(A2, async () => {
    assert.equal((await sql('select * from public.entregas where user_id = $1', [A1])).length, 0)
    assert.equal((await sql('select * from public.presencas where user_id = $1', [A1])).length, 0)
    assert.equal((await sql('select * from public.tentativas_questionario')).length, 0)
  })
})

t('certificação: frequência 75%, entregas 70%, média 7 e projeto apresentado', async () => {
  const s = async (...a) => (await one('select interno.situacao_certificacao($1, $2, $3, $4, $5) s', a)).s
  assert.equal(await s(0.75, 0.70, 7, true, true), 'apto')
  assert.equal(await s(0.74, 1, 10, true, true), 'nao_apto')
  assert.equal(await s(1, 0.69, 10, true, true), 'nao_apto')
  assert.equal(await s(1, 1, 6.99, true, true), 'nao_apto')
  assert.equal(await s(1, 1, 10, false, true), 'nao_apto')
  assert.equal(await s(0.5, 0.5, 5, false, false), 'em_andamento')
  await sql('update public.turmas set inicio = interno.hoje() - 84, fim = interno.hoje() - 7 where id = $1', [turma])
  await sql('update public.encontros set data = data - 84 where turma_id = $1', [turma])
  const b = await rpc(A1, 'boletim', CURSO, null)
  assert.equal(b.certificacao.situacao, 'nao_apto', 'curso encerrado com 1 presença em 12')
  assert.equal(b.certificacao.frequencia.ok, false)
})

t('aula diagnóstica não aceita atividade com nota: a publicação inteira é desfeita', async () => {
  const diag = { ...AVALIATIVA, chave: 'informatica-do-zero/03-teste-diagnostico', numero: 3, encontro: 3, diagnostica: true }
  const r = await rpc(PROF, 'importar_aula', diag)
  await assert.rejects(rpc(COORD, 'publicar_versao', r.versao_id), /aula_diagnostica_sem_nota/)
  assert.equal((await one('select situacao from public.aula_versoes where id = $1', [r.versao_id])).situacao, 'rascunho')
  assert.equal((await one('select publicada from public.aulas where numero = 3 and curso_id = $1', [CURSO])).publicada, false)
})

t('reversão: publicar a versão anterior volta o conteúdo', async () => {
  const nova = await rpc(PROF, 'importar_aula', { ...A01, subtitulo: 'Versão 2 fictícia' })
  await rpc(COORD, 'publicar_versao', nova.versao_id)
  assert.equal((await one('select subtitulo from public.aulas where id = $1', [aula1])).subtitulo, 'Versão 2 fictícia')
  await rpc(COORD, 'publicar_versao', v01)
  assert.equal((await one('select subtitulo, versao_id from public.aulas where id = $1', [aula1])).versao_id, v01)
  assert.deepEqual((await sql("select versao, situacao from public.aula_versoes where aula_id = $1 and situacao in ('publicada', 'arquivada') order by versao", [aula1])),
    [{ versao: 1, situacao: 'publicada' }, { versao: 3, situacao: 'arquivada' }])
  const ident = await one("select count(*)::int n from public.entregas e join public.atividades x on x.id = e.atividade_id where x.aula_id = $1", [aula1])
  assert.equal(ident.n, 2, 'entregas preservadas na troca de versão')
})
