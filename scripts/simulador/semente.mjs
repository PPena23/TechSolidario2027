/**
 * Dados FICTÍCIOS do simulador: banco na memória (PGlite) com as migrations reais e pessoas inventadas.
 * Nada aqui toca a produção. Pessoas: "Pessoa Fictícia NN", telefone 000000000NN.
 *
 * Contas de teste (todas entram pelo "Google" de mentira do simulador):
 *   coordenação, um professor por curso, um aluno matriculado por curso e uma conta sem inscrição.
 * As turmas começam hoje, para a presença e o desbloqueio das aulas funcionarem no mesmo dia.
 * As aulas de conteudo/aulas entram como rascunho pelo importador do servidor; a coordenação publica as 00 a 02.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { prepararSupabase } from '../../supabase/tests/ambiente.mjs'

export const CURSOS = ['informatica-do-zero', 'programacao-do-zero', 'criacao-de-sites', 'aplicativos-ia-e-automacao']
const uid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`
const nn = (i) => String(i).padStart(2, '0')

/** Quem aparece na tela de "entrar com Google" do simulador. */
export const CONTAS = [
  { id: uid(1), email: 'coordenacao.ficticia@gmail.com', nome: 'Coordenação Fictícia', papel: 'coordenacao' },
  ...CURSOS.map((curso, i) => ({ id: uid(10 + i), email: `professor${nn(i + 1)}.ficticio@gmail.com`, nome: `Professor Fictício ${nn(i + 1)}`, papel: 'professor', curso })),
  ...CURSOS.map((curso, i) => ({ id: uid(50 + i), email: `ficticio.techsolidario.${nn(i + 1)}@gmail.com`, nome: `Pessoa Fictícia ${nn(i + 1)}`, papel: 'aluno', curso })),
  { id: uid(90), email: 'sem.inscricao.ficticia@gmail.com', nome: 'Conta sem inscrição', papel: 'nenhum' },
]
export const conta = (papel, curso) => CONTAS.find((c) => c.papel === papel && (!curso || c.curso === curso))

const raiz = new URL('../../', import.meta.url)

/** Aulas de um curso, em ordem. A pasta conteudo/ é local; sem ela o simulador sobe sem aulas importadas. */
function aulasDoCurso(curso) {
  const pasta = new URL(`conteudo/aulas/${curso}/`, raiz)
  if (!existsSync(pasta)) return []
  return readdirSync(pasta).filter((f) => /^\d\d-.*\.json$/.test(f)).sort().map((arquivo) => ({ arquivo, json: JSON.parse(readFileSync(new URL(arquivo, pasta), 'utf8')) }))
}

export async function semear(db, { publicarAte = 2 } = {}) {
  const sql = async (text, params) => (await db.query(text, params)).rows
  const one = async (text, params) => (await sql(text, params))[0]
  const rpc = async (quem, nome, ...args) => {
    await db.exec(`select set_config('teste.uid', '${quem}', false); set role authenticated`)
    try { return (await one(`select public.${nome}(${args.map((_, i) => `$${i + 1}`).join(', ')}) r`, args)).r }
    finally { await db.exec("reset role; select set_config('teste.uid', '', false)") }
  }

  await db.exec(prepararSupabase)
  const dir = new URL('supabase/migrations/', raiz)
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(f, dir), 'utf8'))
  await db.exec("comment on schema public is 'tech-solidario: SIMULADOR LOCAL (dados ficticios)'")

  for (const c of CONTAS) await sql('insert into auth.users (id, email, email_confirmed_at) values ($1, $2, now())', [c.id, c.email])
  const coord = conta('coordenacao')
  await sql("insert into public.equipe (user_id, nome, papel) values ($1, $2, 'coordenacao')", [coord.id, coord.nome])

  const resumo = { aulas: 0, publicadas: 0 }
  for (const [i, curso] of CURSOS.entries()) {
    const prof = conta('professor', curso), aluno = conta('aluno', curso)
    await sql("insert into public.equipe (user_id, nome, papel) values ($1, $2, 'professor')", [prof.id, prof.nome])
    const turma = (await one("select id from public.turmas where curso_id = $1 and ciclo = '2027-1'", [curso])).id
    await sql('update public.turmas set professor_id = $1, inicio = interno.hoje(), fim = interno.hoje() + 77, presenca_livre = false, inscricoes_abertas = true where id = $2', [prof.id, turma])
    await sql('delete from public.encontros where turma_id = $1', [turma])
    await sql('select interno.gerar_encontros($1)', [turma])
    // O aluno com conta: cadastro direto (o gatilho do banco liga a conta Google pelo Gmail) e matrícula.
    const e = await one(`insert into public.estudantes (nome, telefone, idade, endereco, bairro, cidade, gmail)
      values ($1, $2, 30, 'Rua Inventada, 1', 'Centro', 'Serra Azul', $3) returning id`, [aluno.nome, `000000000${nn(i + 1)}`, aluno.email])
    await sql("insert into public.inscricoes (turma_id, estudante_id, situacao, alfabetizado) values ($1, $2, 'matriculada', true)", [turma, e.id])

    for (const { arquivo, json } of aulasDoCurso(curso)) {
      const r = await rpc(prof.id, 'importar_aula', json, arquivo)
      resumo.aulas++
      if (json.numero <= publicarAte) { await rpc(coord.id, 'publicar_versao', r.versao_id); resumo.publicadas++ }
    }
  }

  // Inscrições novas pelo caminho real (public.inscrever), para o painel de inscrições ter o que mostrar.
  const informatica = (await one("select id from public.turmas where curso_id = 'informatica-do-zero' and ciclo = '2027-1'")).id
  await db.exec('set role service_role')
  try {
    for (let i = 5; i <= 8; i++) {
      await sql('select public.inscrever($1)', [{
        turma_id: informatica, nome: `Pessoa Fictícia ${nn(i)}`, telefone: `000000000${nn(i)}`, idade: i === 8 ? 14 : 20 + i * 3,
        responsavel: i === 8 ? 'Responsável Fictício 08' : null, endereco: `Rua Inventada, ${100 + i}`, bairro: 'Centro', cidade: 'Serra Azul',
        experiencia: 'Nunca usei', alfabetizado: true, consentimento: true, versao_politica: 'simulador',
      }])
    }
  } finally { await db.exec('reset role') }
  return resumo
}
