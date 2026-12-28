/**
 * O validador como o Pedro e os agentes o usam (npm run aulas:validar), rodando sobre cópias numa pasta temporária.
 * Não mexe em conteudo/aulas.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, mkdirSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const projeto = resolve(new URL('../..', import.meta.url).pathname.replace(/^\/([a-z]:)/i, '$1'))
const piloto = join(projeto, 'conteudo', 'aulas', 'informatica-do-zero', '00-acolhida.json')
// A aula piloto cita a foto de capa; ela vai junto para a pasta temporária.
const capa = join(projeto, 'conteudo', 'aulas', 'informatica-do-zero', '00-capa.webp')
const t = existsSync(piloto) ? test : test.skip

/** Monta um projeto mínimo numa pasta temporária: o validador, as regras, o contrato e as aulas pedidas. */
function rodar(aulas) {
  const dir = mkdtempSync(join(tmpdir(), 'ts-validar-'))
  try {
    for (const p of ['scripts/aulas/validar.mjs', 'src/lib/aulas', 'package.json']) cpSync(join(projeto, p), join(dir, p), { recursive: true })
    symlinkSync(join(projeto, 'node_modules'), join(dir, 'node_modules'), 'junction')
    for (const [destino, origem] of aulas) { mkdirSync(join(dir, destino, '..'), { recursive: true }); cpSync(origem, join(dir, destino)) }
    const r = spawnSync(process.execPath, ['scripts/aulas/validar.mjs'], { cwd: dir, encoding: 'utf8' })
    return { codigo: r.status, saida: r.stdout + r.stderr }
  } finally { rmSync(dir, { recursive: true, force: true }) }
}

t('organização: a aula na pasta do curso com o nome da chave passa', () => {
  const r = rodar([['conteudo/aulas/informatica-do-zero/00-acolhida.json', piloto], ['conteudo/aulas/informatica-do-zero/00-capa.webp', capa]])
  assert.equal(r.codigo, 0, r.saida); assert.match(r.saida, /1 de 1 aula\(s\) aprovada/)
})

t('organização: a mesma chave em dois arquivos reprova os dois; arquivo fora da pasta do curso reprova', () => {
  const r = rodar([['conteudo/aulas/informatica-do-zero/00-acolhida.json', piloto], ['conteudo/aulas/00-acolhida (1).json', piloto]])
  assert.equal(r.codigo, 1)
  assert.match(r.saida, /0 de 2 aula\(s\) aprovada/)
  assert.match(r.saida, /também está em/)
  assert.match(r.saida, /deveria estar em conteudo[\\/]aulas[\\/]informatica-do-zero[\\/]00-acolhida\.json/)
})
