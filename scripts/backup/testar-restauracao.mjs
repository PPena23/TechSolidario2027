/**
 * Teste de restauração isolado do backup.
 *
 * Restaura banco.dump e auth.dump num PostgreSQL que existe só na memória deste processo (PGlite),
 * sem internet e sem tocar em nenhum projeto do Supabase. No fim o banco é descartado.
 * Confere se cada tabela voltou com o mesmo número de linhas do contagens.csv gerado no backup.
 * Só mostra nomes de tabelas e números: nenhum dado pessoal aparece na tela.
 *
 * Uso: node scripts/backup/testar-restauracao.mjs <pasta-do-backup> [--bin <pasta do pg_restore>]
 *      node scripts/backup/testar-restauracao.mjs <pasta> --sql   (usa banco.sql e auth.sql já convertidos; para testar o próprio script)
 */
import { PGlite } from '@electric-sql/pglite'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { prepararSupabase } from '../../supabase/tests/ambiente.mjs'

const args = process.argv.slice(2)
const iBin = args.indexOf('--bin')
const pasta = args.find((a, i) => !a.startsWith('--') && (iBin < 0 || i !== iBin + 1))
if (!pasta || !existsSync(pasta)) {
  console.error('Uso: node scripts/backup/testar-restauracao.mjs <pasta-do-backup> [--bin <pasta>]')
  process.exit(2)
}
const modoSql = args.includes('--sql')

function acharPgRestore() {
  const i = args.indexOf('--bin')
  const candidatos = []
  if (i >= 0) candidatos.push(join(args[i + 1], 'pg_restore.exe'), join(args[i + 1], 'pg_restore'))
  const base = 'C:/Program Files/PostgreSQL'
  if (existsSync(base)) for (const v of readdirSync(base).sort((a, b) => b - a)) candidatos.push(join(base, v, 'bin', 'pg_restore.exe'))
  return candidatos.find(existsSync) ?? 'pg_restore'
}

/** O dump vira SQL em memória (nada é gravado em disco). */
function lerDump(nome) {
  if (modoSql) return readFileSync(join(pasta, nome.replace('.dump', '.sql')), 'utf8')
  // --no-owner/--no-privileges: os papéis internos do Supabase não existem no banco de teste.
  return execFileSync(acharPgRestore(), ['--no-owner', '--no-privileges', '-f', '-', join(pasta, nome)], {
    encoding: 'utf8', maxBuffer: 1024 * 1024 * 1024,
  })
}

/**
 * Divide a saída do pg_restore nas entradas do índice ("-- Name: X; Type: Y; ...").
 * Cada entrada traz SQL comum e, nas de dados, um bloco COPY ... FROM stdin terminado por "\.".
 */
function separarEntradas(sql) {
  const linhas = sql.replace(/\r\n/g, '\n').split('\n')
  const entradas = [{ nome: '(cabeçalho)', tipo: 'CABECALHO', sql: [], copias: [] }]
  let atual = entradas[0]
  for (let i = 0; i < linhas.length; i++) {
    const l = linhas[i]
    const m = /^-- (?:Data for )?Name: (.*?); Type: (.*?); Schema: (.*?);/.exec(l)
    if (m && linhas[i - 1] === '--') {
      atual = { nome: `${m[3]}.${m[1]}`, tipo: m[2], sql: [], copias: [] }
      entradas.push(atual)
      continue
    }
    if (/^\\(un)?restrict\b/.test(l)) continue // metacomandos do psql (pg_dump 17.6+)
    const copia = /^COPY (.+) FROM stdin;$/.exec(l)
    if (copia) {
      const dados = []
      for (i++; i < linhas.length && linhas[i] !== '\\.'; i++) dados.push(linhas[i])
      atual.copias.push({ alvo: copia[1], dados })
      continue
    }
    atual.sql.push(l)
  }
  return entradas
}

/** Mensagem de erro sem valores (o Postgres às vezes cita o conteúdo da linha). */
const limpar = (e) => String(e?.message ?? e).split('\n')[0].replace(/\(([^)]*)\)=\([^)]*\)/g, '($1)=(…)').slice(0, 200)

async function carregar(pg, entradas, problemas, avisos) {
  for (const e of entradas) {
    const texto = e.sql.join('\n').trim()
    if (texto && !/^(--.*\n?)*$/.test(texto)) {
      try { await pg.exec(texto) } catch (err) {
        const msg = limpar(err)
        // Diferenças esperadas entre o Supabase e o banco de teste local
        const esperado = /already exists|publication .* does not exist|extension .* (is not available|does not exist)|role .* does not exist|event trigger/i.test(msg)
        ;(esperado ? avisos : problemas).push(`${e.tipo} ${e.nome}: ${msg}`)
      }
    }
    for (const c of e.copias) {
      try {
        const corpo = c.dados.length ? c.dados.join('\n') + '\n' : ''
        await pg.query(`COPY ${c.alvo} FROM '/dev/blob'`, [], { blob: new Blob([corpo]) })
      } catch (err) { problemas.push(`DADOS ${c.alvo.split(' ')[0]}: ${limpar(err)}`) }
    }
  }
}

/** O banco de teste só tem um esboço de auth.users; recria as duas tabelas com as colunas do backup. */
async function prepararAuth(pg, entradasAuth) {
  for (const tabela of ['users', 'identities']) {
    const c = entradasAuth.flatMap((e) => e.copias).find((x) => x.alvo.startsWith(`auth.${tabela} `))
    if (!c) continue
    const colunas = /\((.*)\)/.exec(c.alvo)[1].split(',').map((s) => s.trim())
    const defs = colunas.map((col) => (col === 'id' ? 'id uuid primary key' : `${col} text`))
    await pg.exec(`drop table if exists auth.${tabela} cascade; create table auth.${tabela} (${defs.join(', ')});`)
  }
}

const esperado = new Map(
  readFileSync(join(pasta, 'contagens.csv'), 'utf8').trim().split(/\r?\n/).slice(1)
    .map((l) => l.split(',')).map(([t, n, h]) => [t, { n: Number(n), h: h || null }]),
)

console.log('Restaurando num banco temporário na memória (sem internet)…')
const pg = new PGlite()
const problemas = [], avisos = []
try {
  await pg.exec(prepararSupabase)
  const auth = separarEntradas(lerDump('auth.dump'))
  await prepararAuth(pg, auth)
  await carregar(pg, auth, problemas, avisos)
  await carregar(pg, separarEntradas(lerDump('banco.dump')), problemas, avisos)

  await pg.exec("set timezone = 'UTC'")
  console.log('\nTabela                                   backup   restaurado   conteúdo')
  let divergentes = 0
  for (const [tabela, { n, h }] of esperado) {
    if (tabela.startsWith('storage.')) continue // o Storage não entra no pg_dump (ver doc 15)
    const [esquema, nome] = tabela.split('.')
    let obtido = '—'
    try { obtido = Number((await pg.query(`select count(*)::int as n from "${esquema}"."${nome}"`)).rows[0].n) } catch { /* tabela ausente */ }
    let conteudo = '—'
    if (h && obtido !== '—') {
      const r = await pg.query(`select md5(coalesce(string_agg(md5(t::text), '' order by md5(t::text) collate "C"), '')) as h from "${esquema}"."${nome}" t`)
      conteudo = r.rows[0].h === h ? 'idêntico' : 'DIFERENTE'
    }
    const ok = obtido === n && conteudo !== 'DIFERENTE'
    if (!ok) divergentes++
    console.log(`${ok ? '✓' : '✗'} ${tabela.padEnd(38)} ${String(n).padStart(7)} ${String(obtido).padStart(11)}   ${conteudo}`)
  }
  const estrutura = (await pg.query(`
    select (select count(*) from pg_tables where schemaname in ('public','interno'))::int as tabelas,
           (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public','interno'))::int as funcoes,
           (select count(*) from pg_policies where schemaname in ('public','interno'))::int as politicas,
           (select count(*) from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace
             where not t.tgisinternal and n.nspname in ('public','interno'))::int as gatilhos`)).rows[0]
  console.log(`\nEstrutura restaurada: ${estrutura.tabelas} tabelas, ${estrutura.funcoes} funções, ${estrutura.politicas} políticas de acesso, ${estrutura.gatilhos} gatilhos.`)

  if (avisos.length) {
    console.log(`\n${avisos.length} diferença(s) esperada(s) do ambiente local (não afetam os dados):`)
    for (const a of avisos.slice(0, 15)) console.log('  · ' + a)
  }
  if (problemas.length) {
    console.log(`\n${problemas.length} problema(s):`)
    for (const p of problemas) console.log('  ✗ ' + p)
  }
  const aprovado = !problemas.length && !divergentes
  console.log(aprovado
    ? '\nRESTAURAÇÃO APROVADA: todas as tabelas voltaram com o mesmo número de linhas e o mesmo conteúdo.'
    : '\nRESTAURAÇÃO COM PROBLEMAS: não confie neste backup até resolver.')
  process.exitCode = aprovado ? 0 : 1
} finally {
  await pg.close() // o banco temporário some aqui
  console.log('Banco temporário descartado.')
}
