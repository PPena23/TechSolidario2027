/**
 * Supabase SIMULADO, só para testes locais: o banco é um PGlite na memória com as migrations reais
 * (RLS, funções de nota, presença e importação valem de verdade) e dados fictícios (semente.mjs).
 *
 * Imita só o que o site usa:
 *   /rest/v1      tabelas (select com relações, filtros eq/neq/in/is/gt/gte/lt/lte/like/ilike, not, order, limit),
 *                 insert, upsert, update, delete e rpc
 *   /auth/v1      entrada "com Google" de mentira (escolha de conta fictícia), troca PKCE, renovação, usuário e saída
 *   /storage/v1   envio, lista e endereço assinado (arquivos ficam na memória)
 *   /functions/v1/inscrever  a mesma lógica da Edge Function (receber.ts), sem o Turnstile
 *
 * Não há segredo nem chave: o "token" não é assinado e só existe enquanto o simulador roda.
 * Nunca aponte o site de produção para cá, nem este simulador para a produção.
 */
import http from 'node:http'
import { randomUUID } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { CONTAS, semear } from './semente.mjs'
import { receber } from '../../supabase/functions/inscrever/receber.ts'

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const NOME = /^[a-z_][a-z0-9_]*$/
const q = (n) => { if (!NOME.test(n)) throw erroPedido(`nome inválido: ${n}`); return `"${n}"` }
const erroPedido = (message) => Object.assign(new Error(message), { status: 400, code: 'PGRST100' })

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
const lerToken = (t) => { try { return JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString()) } catch { return null } }

export async function iniciarSimulador({ porta = 54329, host = '127.0.0.1', publicarAte = 2, log = false } = {}) {
  // Datas, horários e números saem como o PostgREST entrega (texto ISO e número), não como objetos do JavaScript.
  const iso = (t) => t.replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00')
  const db = new PGlite({ parsers: { 1082: (t) => t, 1114: iso, 1184: iso, 1083: (t) => t, 1700: Number, 20: Number } })
  await db.exec("set timezone to 'UTC'")
  const resumo = await semear(db, { publicarAte })
  const base = `http://${host}:${porta}`

  // O PGlite tem uma conexão só: uma consulta por vez.
  let fila = Promise.resolve()
  const exclusivo = (fn) => { const p = fila.then(fn, fn); fila = p.catch(() => {}); return p }

  /** Roda como o papel da pessoa (anon, authenticated ou service_role), dentro de uma transação. */
  const como = (papel, uid, fn) => exclusivo(() => db.transaction(async (tx) => {
    if (uid && !UUID.test(uid)) throw erroPedido('uid inválido')
    await tx.exec(`select set_config('teste.uid', '${uid ?? ''}', true); set local role ${papel}`)
    return fn(tx)
  }))

  /* ---------- Catálogo: chaves estrangeiras e funções ---------- */
  const fks = (await db.query(`
    select c.conname as nome, c.conrelid::regclass::text as de, a.attname as col, c.confrelid::regclass::text as para, b.attname as ref
    from pg_constraint c
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    join pg_attribute b on b.attrelid = c.confrelid and b.attnum = c.confkey[1]
    where c.contype = 'f' and array_length(c.conkey, 1) = 1 and c.connamespace = 'public'::regnamespace`)).rows
    .map((r) => ({ ...r, de: r.de.replace(/^public\./, ''), para: r.para.replace(/^public\./, '') }))
  const funcoes = new Map((await db.query(`
    select p.proname as nome, p.proretset as conjunto, t.typtype = 'c' or p.prorettype = 'record'::regtype as registro
    from pg_proc p join pg_type t on t.oid = p.prorettype where p.pronamespace = 'public'::regnamespace`)).rows.map((r) => [r.nome, r]))

  /* ---------- select=... com relações (PostgREST) ---------- */
  function partes(s) {
    const out = []; let nivel = 0, atual = ''
    for (const ch of s) {
      if (ch === '(') nivel++
      if (ch === ')') nivel--
      if (ch === ',' && nivel === 0) { out.push(atual.trim()); atual = '' } else atual += ch
    }
    if (atual.trim()) out.push(atual.trim())
    return out
  }
  let apelidos = 0
  function colunas(tabela, alias, select) {
    return partes(select || '*').map((item) => {
      if (item === '*') return `${alias}.*`
      const m = item.match(/^(?:([a-z_][a-z0-9_]*):)?([a-z_][a-z0-9_]*)(?:!([a-z0-9_]+))?(?:\((.*)\))?$/s)
      if (!m) throw erroPedido(`select inválido: ${item}`)
      const [, apelido, nome, dica, dentro] = m
      if (dentro === undefined) return apelido ? `${alias}.${q(nome)} as ${q(apelido)}` : `${alias}.${q(nome)}`
      const filho = `t${++apelidos}`
      // Como o PostgREST: com mais de uma ligação entre as tabelas, sem dica (!nome_da_fk), a consulta é recusada.
      const serve = (f) => !dica || dica === 'inner' || dica === 'left' || f.nome === dica || f.col === dica
      const cima = fks.filter((f) => f.de === tabela && f.para === nome && serve(f))
      const baixo = fks.filter((f) => f.de === nome && f.para === tabela && serve(f))
      if (cima.length + baixo.length > 1) throw Object.assign(new Error(`Could not embed because more than one relationship was found for '${tabela}' and '${nome}'`), { status: 300, code: 'PGRST201' })
      const paraCima = cima[0]
      if (paraCima) {
        return `(select to_jsonb(x) from (select ${colunas(nome, filho, dentro)} from public.${q(nome)} ${filho} where ${filho}.${q(paraCima.ref)} = ${alias}.${q(paraCima.col)}) x) as ${q(apelido ?? nome)}`
      }
      const paraBaixo = baixo[0]
      if (!paraBaixo) throw erroPedido(`sem relação entre ${tabela} e ${nome}`)
      return `coalesce((select jsonb_agg(to_jsonb(x)) from (select ${colunas(nome, filho, dentro)} from public.${q(nome)} ${filho} where ${filho}.${q(paraBaixo.col)} = ${alias}.${q(paraBaixo.ref)}) x), '[]'::jsonb) as ${q(apelido ?? nome)}`
    }).join(', ')
  }

  /* ---------- Filtros da URL ---------- */
  const RESERVADOS = new Set(['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'])
  const OPS = { eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=', like: 'like', ilike: 'ilike' }
  const semAspas = (v) => v.replace(/^"(.*)"$/, '$1')
  function filtros(params, alias, valores) {
    const conds = []
    for (const [chave, bruto] of params) {
      if (RESERVADOS.has(chave) || chave.includes('.')) continue
      let v = bruto, nao = false
      if (v.startsWith('not.')) { nao = true; v = v.slice(4) }
      const ponto = v.indexOf('.')
      const op = v.slice(0, ponto), val = v.slice(ponto + 1)
      const col = `${alias}.${q(chave)}`
      let c
      if (op === 'is') {
        const lit = { null: 'null', true: 'true', false: 'false' }[val]
        if (!lit) throw erroPedido(`is inválido: ${val}`)
        c = `${col} is ${lit}`
      } else if (op === 'in') {
        valores.push(val.replace(/^\(|\)$/g, '').split(',').filter(Boolean).map(semAspas))
        c = `${col} = any($${valores.length})`
      } else if (OPS[op]) {
        valores.push(op.endsWith('like') ? val.replaceAll('*', '%') : val)
        c = `${col} ${OPS[op]} $${valores.length}`
      } else throw erroPedido(`operador não imitado: ${op}`)
      conds.push(nao ? `not (${c})` : c)
    }
    return conds.length ? ` where ${conds.join(' and ')}` : ''
  }
  function ordem(params, alias) {
    const o = params.get('order')
    if (!o) return ''
    return ' order by ' + o.split(',').map((p) => {
      const [col, ...mods] = p.split('.')
      return `${alias}.${q(col)}${mods.includes('desc') ? ' desc' : ' asc'}${mods.includes('nullsfirst') ? ' nulls first' : mods.includes('nullslast') ? ' nulls last' : ''}`
    }).join(', ')
  }
  const limite = (params) => {
    const l = params.get('limit'), o = params.get('offset')
    return `${l && /^\d+$/.test(l) ? ` limit ${l}` : ''}${o && /^\d+$/.test(o) ? ` offset ${o}` : ''}`
  }

  /* ---------- REST ---------- */
  async function rest(req, url, corpo, papel, uid) {
    const caminho = url.pathname.replace(/^\/rest\/v1\//, '')
    const params = url.searchParams
    const prefer = req.headers['prefer'] ?? ''
    const umSo = (req.headers['accept'] ?? '').includes('vnd.pgrst.object')

    if (caminho.startsWith('rpc/')) {
      const nome = caminho.slice(4)
      const f = funcoes.get(nome)
      if (!f) return { status: 404, json: { code: 'PGRST202', message: `função ${nome} não existe no simulador`, details: null, hint: null } }
      const args = Object.entries(corpo ?? {})
      const valores = args.map(([, v]) => (v !== null && typeof v === 'object' ? JSON.stringify(v) : v))
      const chamada = `public.${q(nome)}(${args.map(([k], i) => `${q(k)} => $${i + 1}`).join(', ')})`
      const rows = await como(papel, uid, async (tx) => (await tx.query(f.conjunto || f.registro ? `select * from ${chamada}` : `select ${chamada} as r`, valores)).rows)
      const dados = f.conjunto ? rows : f.registro ? rows[0] ?? null : rows[0]?.r ?? null
      return { status: 200, json: umSo && Array.isArray(dados) ? dados[0] ?? null : dados }
    }

    const tabela = caminho
    q(tabela)
    const alias = 't0'
    apelidos = 0
    const valores = []
    const retorna = prefer.includes('return=representation')
    let texto

    if (req.method === 'GET' || req.method === 'HEAD') {
      texto = `select ${colunas(tabela, alias, params.get('select'))} from public.${q(tabela)} ${alias}${filtros(params, alias, valores)}${ordem(params, alias)}${limite(params)}`
    } else if (req.method === 'POST') {
      const linhas = Array.isArray(corpo) ? corpo : [corpo]
      const cols = [...new Set(linhas.flatMap((l) => Object.keys(l)))]
      const vals = linhas.map((l) => `(${cols.map((c) => {
        if (!(c in l)) return 'default'
        const v = l[c]; valores.push(v !== null && typeof v === 'object' ? JSON.stringify(v) : v); return `$${valores.length}`
      }).join(', ')})`)
      let conflito = ''
      if (prefer.includes('resolution=')) {
        const chaves = (params.get('on_conflict') ?? 'id').split(',').map(q).join(', ')
        conflito = prefer.includes('ignore-duplicates') ? ` on conflict (${chaves}) do nothing`
          : ` on conflict (${chaves}) do update set ${cols.map((c) => `${q(c)} = excluded.${q(c)}`).join(', ')}`
      }
      texto = `with novo as (insert into public.${q(tabela)} as ${alias} (${cols.map(q).join(', ')}) values ${vals.join(', ')}${conflito} returning *)
        select ${retorna ? colunas(tabela, alias, params.get('select')) : 'null'} from novo ${alias}`
    } else if (req.method === 'PATCH') {
      const sets = Object.entries(corpo ?? {}).map(([c, v]) => { valores.push(v !== null && typeof v === 'object' ? JSON.stringify(v) : v); return `${q(c)} = $${valores.length}` })
      texto = `with mudou as (update public.${q(tabela)} ${alias} set ${sets.join(', ')}${filtros(params, alias, valores)} returning ${alias}.*)
        select ${retorna ? colunas(tabela, alias, params.get('select')) : 'null'} from mudou ${alias}`
    } else if (req.method === 'DELETE') {
      texto = `with saiu as (delete from public.${q(tabela)} ${alias}${filtros(params, alias, valores)} returning ${alias}.*)
        select ${retorna ? colunas(tabela, alias, params.get('select')) : 'null'} from saiu ${alias}`
    } else return { status: 405, json: { message: 'método' } }

    const rows = await como(papel, uid, async (tx) => (await tx.query(texto, valores)).rows)
    const cabecalhos = { 'Content-Range': `0-${Math.max(rows.length - 1, 0)}/${prefer.includes('count=') ? rows.length : '*'}` }
    if (req.method !== 'GET' && !retorna) return { status: req.method === 'POST' ? 201 : 204, cabecalhos }
    if (umSo) {
      if (rows.length !== 1) return { status: 406, json: { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned', details: `The result contains ${rows.length} rows`, hint: null } }
      return { status: 200, json: rows[0], cabecalhos }
    }
    return { status: req.method === 'POST' ? 201 : 200, json: rows, cabecalhos }
  }

  /* ---------- Entrada de mentira ---------- */
  const codigos = new Map()
  const usuario = (c) => ({ id: c.id, aud: 'authenticated', role: 'authenticated', email: c.email, email_confirmed_at: new Date(0).toISOString(), app_metadata: { provider: 'google', providers: ['google'] }, user_metadata: { full_name: c.nome }, created_at: new Date(0).toISOString() })
  function sessao(c) {
    const agora = Math.floor(Date.now() / 1000)
    const access_token = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: c.id, email: c.email, role: 'authenticated', aud: 'authenticated', iat: agora, exp: agora + 3600 * 24, session_id: randomUUID() })}.simulador`
    return { access_token, token_type: 'bearer', expires_in: 3600 * 24, expires_at: agora + 3600 * 24, refresh_token: `renovar-${c.id}`, user: usuario(c) }
  }
  const contaPorId = (id) => CONTAS.find((c) => c.id === id)
  const escapar = (s) => String(s).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`)

  function paginaEntrar(url) {
    const volta = url.searchParams.get('redirect_to') ?? '/'
    const desafio = url.searchParams.get('code_challenge') ?? ''
    const itens = CONTAS.map((c) => {
      const link = `/auth/v1/simulador/entrar?uid=${c.id}&redirect_to=${encodeURIComponent(volta)}&code_challenge=${encodeURIComponent(desafio)}`
      const papel = { coordenacao: 'Coordenação', professor: 'Professor', aluno: 'Aluno matriculado', nenhum: 'Sem inscrição' }[c.papel]
      return `<li><a href="${escapar(link)}"><strong>${escapar(c.nome)}</strong><span>${papel}${c.curso ? ` · ${escapar(c.curso)}` : ''}</span><small>${escapar(c.email)}</small></a></li>`
    }).join('')
    return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Simulador: escolher conta fictícia</title>
<style>body{font:16px/1.4 system-ui,sans-serif;margin:0;background:#f3f5f7;color:#0f2942}main{max-width:32rem;margin:auto;padding:1.5rem}
p.aviso{background:#ffd43b;padding:.75rem 1rem;border-radius:.5rem;font-weight:600}ul{list-style:none;padding:0;display:grid;gap:.5rem}
a{display:grid;min-height:44px;padding:.75rem 1rem;background:#fff;border:1px solid #d8e0e7;border-radius:.5rem;color:inherit;text-decoration:none}
a:hover,a:focus-visible{border-color:#0072a8;outline:3px solid #0092d6;outline-offset:2px}span,small{color:#4a5d70}</style>
<main><h1>Entrar no simulador</h1><p class="aviso">Isto não é o Google. É o simulador local, com contas fictícias. Nenhuma senha é pedida.</p><ul>${itens}</ul></main></html>`
  }

  async function auth(req, url, corpo) {
    const rota = url.pathname.replace(/^\/auth\/v1\//, '')
    if (rota === 'authorize') return { status: 200, html: paginaEntrar(url) }
    if (rota === 'simulador/entrar') {
      const c = contaPorId(url.searchParams.get('uid'))
      if (!c) return { status: 404, json: { error: 'conta' } }
      const code = randomUUID()
      codigos.set(code, c.id)
      const volta = new URL(url.searchParams.get('redirect_to') || 'http://127.0.0.1/')
      volta.searchParams.set('code', code)
      return { status: 302, cabecalhos: { Location: volta.toString() } }
    }
    if (rota === 'token') {
      const tipo = url.searchParams.get('grant_type')
      let id
      if (tipo === 'pkce') { id = codigos.get(corpo?.auth_code); codigos.delete(corpo?.auth_code) }
      if (tipo === 'refresh_token') id = String(corpo?.refresh_token ?? '').replace(/^renovar-/, '')
      const c = contaPorId(id)
      return c ? { status: 200, json: sessao(c) } : { status: 400, json: { error: 'invalid_grant', error_description: 'código inválido', code: 'invalid_grant' } }
    }
    if (rota === 'user') {
      const c = contaPorId(lerToken((req.headers.authorization ?? '').replace(/^Bearer /, ''))?.sub)
      return c ? { status: 200, json: usuario(c) } : { status: 401, json: { code: 'not_authenticated', message: 'sem sessão' } }
    }
    if (rota === 'logout') return { status: 204 }
    if (rota === 'settings') return { status: 200, json: { external: { google: true }, disable_signup: false } }
    return { status: 404, json: { message: `auth/${rota} não imitado` } }
  }

  /* ---------- Armazenamento na memória ---------- */
  const arquivos = new Map()
  async function storage(req, url, bruto, corpo) {
    const rota = decodeURIComponent(url.pathname.replace(/^\/storage\/v1\//, ''))
    let m
    if ((m = rota.match(/^object\/list\/([^/]+)$/))) {
      const busca = corpo?.search ?? ''
      return { status: 200, json: [...arquivos.keys()].filter((k) => k.startsWith(`${m[1]}/`) && k.includes(busca)).map((k) => ({ name: k.split('/').slice(1).join('/'), id: k, metadata: { size: arquivos.get(k).dados.length } })) }
    }
    if ((m = rota.match(/^object\/sign\/([^/]+)$/))) {
      return { status: 200, json: (corpo?.paths ?? []).map((p) => ({ path: p, signedURL: `/object/sign/${m[1]}/${p}?token=simulador`, error: null })) }
    }
    if ((m = rota.match(/^object\/sign\/([^/]+)\/(.+)$/))) {
      if (req.method === 'POST') return { status: 200, json: { signedURL: `/object/sign/${m[1]}/${m[2]}?token=simulador` } }
      const a = arquivos.get(`${m[1]}/${m[2]}`)
      return a ? { status: 200, bytes: a.dados, tipo: a.tipo } : { status: 404, json: { message: 'arquivo não está no simulador' } }
    }
    if ((m = rota.match(/^object\/([^/]+)\/(.+)$/)) && (req.method === 'POST' || req.method === 'PUT')) {
      const chave = `${m[1]}/${m[2]}`
      if (arquivos.has(chave) && req.method === 'POST' && req.headers['x-upsert'] !== 'true') return { status: 400, json: { statusCode: '409', error: 'Duplicate', message: 'The resource already exists' } }
      arquivos.set(chave, { dados: bruto, tipo: req.headers['content-type'] ?? 'application/octet-stream' })
      return { status: 200, json: { Key: chave, Id: randomUUID() } }
    }
    if ((m = rota.match(/^object\/([^/]+)$/)) && req.method === 'DELETE') {
      for (const p of corpo?.prefixes ?? []) arquivos.delete(`${m[1]}/${p}`)
      return { status: 200, json: [] }
    }
    return { status: 404, json: { message: `storage/${rota} não imitado` } }
  }

  /* ---------- Edge Function da inscrição (mesma lógica, sem Turnstile) ---------- */
  async function inscrever(req, bruto) {
    const pedido = new Request(`${base}/functions/v1/inscrever`, { method: 'POST', headers: { 'content-type': req.headers['content-type'] ?? '', 'content-length': String(bruto.length) }, body: bruto })
    const resposta = await receber(pedido, {
      humano: async () => true,
      guardarFoto: async (caminho, foto) => { arquivos.set(`fotos/${caminho}`, { dados: Buffer.from(foto), tipo: 'image/jpeg' }) },
      apagarFoto: async (caminho) => { arquivos.delete(`fotos/${caminho}`) },
      inscrever: async (dados) => {
        try { return { resultado: await como('service_role', null, async (tx) => (await tx.query('select public.inscrever($1) r', [JSON.stringify(dados)])).rows[0].r) } }
        catch (e) { return { erro: e.message } }
      },
    })
    return { status: resposta.status, json: await resposta.json() }
  }

  /* ---------- HTTP ---------- */
  const cors = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, prefer, accept, accept-profile, content-profile, range, x-client-info, x-upsert, x-supabase-api-version, cache-control',
    'Access-Control-Allow-Methods': 'GET, HEAD, POST, PATCH, PUT, DELETE, OPTIONS',
    'Access-Control-Expose-Headers': 'Content-Range, Location',
  }
  const servidor = http.createServer(async (req, res) => {
    const url = new URL(req.url, base)
    const pedacos = []
    for await (const p of req) pedacos.push(p)
    const bruto = Buffer.concat(pedacos)
    let r
    try {
      if (req.method === 'OPTIONS') r = { status: 204 }
      else {
        const tipo = req.headers['content-type'] ?? ''
        const corpo = bruto.length && tipo.includes('json') ? JSON.parse(bruto.toString()) : null
        const token = lerToken((req.headers.authorization ?? '').replace(/^Bearer /, ''))
        const uid = token?.role === 'authenticated' && contaPorId(token.sub) ? token.sub : null
        if (url.pathname.startsWith('/rest/v1/')) r = await rest(req, url, corpo, uid ? 'authenticated' : 'anon', uid)
        else if (url.pathname.startsWith('/auth/v1/')) r = await auth(req, url, corpo)
        else if (url.pathname.startsWith('/storage/v1/')) r = await storage(req, url, bruto, corpo)
        else if (url.pathname === '/functions/v1/inscrever') r = await inscrever(req, bruto)
        else r = { status: 404, json: { message: 'rota não imitada pelo simulador' } }
      }
    } catch (e) {
      const negado = e.code === '42501'
      r = { status: e.status ?? (negado ? 403 : 400), json: { code: e.code ?? 'P0001', message: e.message, details: e.detail ?? null, hint: e.hint ?? null } }
    }
    if (log) console.log(`${req.method} ${url.pathname}${url.search} → ${r.status}${r.status >= 400 && r.json ? ` ${r.json.message}` : ''}`)
    const cab = { ...cors, ...(r.cabecalhos ?? {}) }
    if (r.html) { res.writeHead(r.status, { ...cab, 'Content-Type': 'text/html; charset=utf-8' }); res.end(r.html); return }
    if (r.bytes) { res.writeHead(r.status, { ...cab, 'Content-Type': r.tipo }); res.end(r.bytes); return }
    if (r.json === undefined) { res.writeHead(r.status, cab); res.end(); return }
    res.writeHead(r.status, { ...cab, 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify(r.json))
  })
  await new Promise((ok, erro) => { servidor.once('error', erro); servidor.listen(porta, host, ok) })

  return {
    url: base, resumo, db,
    /** Consulta direta ao banco do simulador (como dono), para os testes conferirem o resultado. */
    sql: (texto, params) => exclusivo(async () => (await db.query(texto, params)).rows),
    /** Chama uma função do banco como a pessoa (uid), com as mesmas permissões que ela tem no site. */
    rpcComo: (uid, nome, args = {}) => como('authenticated', uid, async (tx) => {
      const e = Object.entries(args)
      const lista = e.map(([k], i) => `${q(k)} => $${i + 1}`).join(', ')
      return (await tx.query('select public.' + q(nome) + '(' + lista + ') r', e.map(([, v]) => v))).rows[0]?.r
    }),
    fechar: () => new Promise((ok) => servidor.close(() => { void db.close().finally(ok) })),
  }
}
