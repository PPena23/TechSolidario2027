// Guarda o build atual (dist/) como pacote datado em releases/, para publicar e para voltar atrás.
// Uso: npm run build && node scripts/publicar/guardar-versao.mjs
// Não envia nada para a internet. Mantém as 5 versões mais recentes.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const MANTER = 5
if (!existsSync('dist/index.html')) { console.error('Rode npm run build antes.'); process.exit(1) }

const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim()
const commit = git('rev-parse', '--short', 'HEAD')
const limpo = git('status', '--porcelain', '--', 'src', 'public', 'index.html', 'package.json') === ''
const pacote = readFileSync('dist/index.html', 'utf8').match(/assets\/(index-[\w-]+\.js)/)?.[1]
const quando = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '').replace(/^(\d{8})/, '$1-')
const nome = `${quando}_${commit}${limpo ? '' : '-alterado'}`

mkdirSync('releases', { recursive: true })
const zip = join('releases', nome + '.zip')
// O tar do Windows 10+ (bsdtar) cria ZIP com -a. Compacta o conteúdo de dist/, não a pasta.
// Usa o caminho do System32: no Git Bash, "tar" é o GNU tar, que grava um tar com nome .zip
// e a Hostinger recusa extrair ("danificado ou incompleto").
const tar = process.platform === 'win32' ? join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe') : 'bsdtar'
execFileSync(tar, ['-a', '-c', '-f', join('..', zip), ...readdirSync('dist')], { cwd: 'dist' })
if (readFileSync(zip).subarray(0, 2).toString('latin1') !== 'PK') { rmSync(zip); console.error('O pacote gerado não é ZIP. Nada foi guardado.'); process.exit(1) }
const sha256 = createHash('sha256').update(readFileSync(zip)).digest('hex')
writeFileSync(join('releases', nome + '.json'), JSON.stringify({ nome, commit, codigo_alterado: !limpo, pacote_js: pacote, sha256, criado_em: new Date().toISOString() }, null, 2))

const antigos = readdirSync('releases').filter((f) => f.endsWith('.zip')).sort().slice(0, -MANTER)
for (const f of antigos) { rmSync(join('releases', f)); rmSync(join('releases', f.replace(/\.zip$/, '.json')), { force: true }) }

console.log(`Versão guardada: ${zip}\nPacote JS: ${pacote}\nSHA-256: ${sha256}`)
if (!limpo) console.warn('Atenção: há alterações sem commit. Esta versão não corresponde exatamente a um commit.')
