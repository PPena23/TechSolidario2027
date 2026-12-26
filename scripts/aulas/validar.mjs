/**
 * Confere arquivos de aula contra o contrato v2 (src/lib/aulas/esquema-aula-v2.json, cópia de docs/05).
 * Só lê arquivos locais: não fala com o banco nem publica nada.
 *
 * Uso: npm run aulas:validar                      (todos os .json de conteudo/aulas)
 *      npm run aulas:validar -- caminho/aula.json  (um ou mais arquivos)
 *
 * Formato pelo JSON Schema; regras entre campos (R1 a R10) em src/lib/aulas/regras.ts, as mesmas da tela de importação.
 * Também confere se o recurso citado existe ao lado do JSON, com o tamanho e o SHA-256 declarados.
 * Organização: a mesma chave em dois arquivos reprova os dois (versões paralelas), e dentro de conteudo/aulas
 * cada aula fica em conteudo/aulas/<chave>.json, isto é, na pasta do curso e com o nome da chave.
 */
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { aulasDoArquivo, conferirRegras } from '../../src/lib/aulas/regras.ts'

const require = createRequire(import.meta.url)
const Ajv2020 = require('ajv/dist/2020').default
const CONTRATO = 'src/lib/aulas/esquema-aula-v2.json'
const esquema = JSON.parse(readFileSync(CONTRATO, 'utf8'))
const validarFormato = new Ajv2020({ allErrors: true, strict: false }).compile(esquema)

// As cópias do contrato não podem divergir: um contrato só.
for (const copia of ['docs/05-ESQUEMA-IMPORTACAO-AULAS.json', 'HANDOFF-CHATGPT/05-ESQUEMA-IMPORTACAO-AULAS.json']) {
  if (existsSync(copia) && readFileSync(copia, 'utf8') !== readFileSync(CONTRATO, 'utf8')) {
    console.log(`✗ ${copia} difere de ${CONTRATO}. Mantenha um contrato só: copie o arquivo certo por cima do outro.`)
    process.exitCode = 1
  }
}

function listar(caminho) {
  if (!existsSync(caminho)) return []
  if (statSync(caminho).isFile()) return [caminho]
  return readdirSync(caminho, { recursive: true }).map((f) => join(caminho, String(f))).filter((f) => f.endsWith('.json'))
}

const alvos = process.argv.slice(2)
const arquivos = (alvos.length ? alvos : ['conteudo/aulas']).flatMap(listar)
if (!arquivos.length) {
  console.log('Nenhuma aula encontrada. Coloque os arquivos em conteudo/aulas/<curso>/NN-nome.json')
  process.exit(process.exitCode ?? 0)
}

const RAIZ = join('conteudo', 'aulas')
const donos = new Map() // chave -> arquivos que a usam
for (const arq of arquivos) {
  try { for (const a of aulasDoArquivo(JSON.parse(readFileSync(arq, 'utf8')))) if (typeof a?.chave === 'string') donos.set(a.chave, [...(donos.get(a.chave) ?? []), arq]) } catch { /* o laço abaixo relata o JSON inválido */ }
}

let falhas = 0
for (const arq of arquivos) {
  let dados
  try { dados = JSON.parse(readFileSync(arq, 'utf8')) } catch (e) {
    falhas++; console.log(`✗ ${arq}\n    JSON inválido: ${e.message}`); continue
  }
  const erros = []
  if (!validarFormato(dados)) {
    for (const e of validarFormato.errors) erros.push(`formato: ${e.instancePath || '(raiz)'} ${e.message}${e.params?.allowedValues ? ' ' + JSON.stringify(e.params.allowedValues) : ''}`)
  }
  const aulas = aulasDoArquivo(dados)
  const rel = relative(RAIZ, arq)
  const dentro = !rel.startsWith('..') && !rel.startsWith(sep) && !/^[a-z]:/i.test(rel)
  for (const aula of aulas) {
    erros.push(...conferirRegras(aula))
    const outros = (donos.get(aula.chave) ?? []).filter((f) => f !== arq)
    if (outros.length) erros.push(`organização: a chave "${aula.chave}" também está em ${outros.join(', ')}. Deixe um arquivo só por aula`)
    if (dentro && aulas.length === 1 && typeof aula.chave === 'string' && rel.split(sep).join('/') !== `${aula.chave}.json`)
      erros.push(`organização: este arquivo deveria estar em ${join(RAIZ, ...aula.chave.split('/'))}.json`)
    for (const r of Array.isArray(aula.recursos) ? aula.recursos : []) {
      const f = join(dirname(arq), String(r.arquivo))
      if (!existsSync(f)) { erros.push(`R6: o arquivo do recurso "${r.id}" (${r.arquivo}) não está ao lado do JSON`); continue }
      const bytes = readFileSync(f)
      if (bytes.length !== r.bytes) erros.push(`R6: "${r.arquivo}" tem ${bytes.length} bytes, mas o JSON diz ${r.bytes}`)
      if (createHash('sha256').update(bytes).digest('hex') !== r.sha256) erros.push(`R6: o SHA-256 de "${r.arquivo}" não confere`)
    }
  }
  if (erros.length) {
    falhas++
    console.log(`✗ ${arq}`)
    for (const e of [...new Set(erros)].slice(0, 30)) console.log('    ' + e)
  } else console.log(`✓ ${arq}`)
}
console.log(`\n${arquivos.length - falhas} de ${arquivos.length} aula(s) aprovada(s).`)
if (falhas) process.exitCode = 1
