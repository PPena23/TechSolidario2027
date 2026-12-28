/**
 * Testes do validador de aulas (src/lib/aulas/regras.ts), incluindo os casos que a auditoria de 20/12 viu passarem.
 * Rode com: npm run test:aulas
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { conferirRegras } from '../../src/lib/aulas/regras.ts'

const BASE = {
  formato: 'tech-solidario/aula@2', chave: 'informatica-do-zero/05-teste', curso: 'informatica-do-zero', numero: 5, titulo: 'Teste',
  habilidades: [{ id: 'ligar', nome: 'Ligar' }],
  etapas: [
    { id: 'inicio', tipo: 'abertura', titulo: 'Início', experiencias: ['telao', 'celular'], texto: 'Olá. Veja [o guia](https://exemplo.org).' },
    { id: 'quiz-etapa', tipo: 'questionario', titulo: 'Quiz', experiencias: ['celular'], questionario: 'quiz', atividade: 'quiz-nota' },
  ],
  atividades: [{ codigo: 'quiz-nota', titulo: 'Quiz', modalidade: 'online', tipo: 'questionario', avaliativa: true, nota_maxima: 10, categoria: 'online', correcao: 'automatica', instrucoes_celular: 'Pelo celular.' }],
  questionarios: [{ id: 'quiz', proposito: 'avaliacao', conta_nota: true, atividade: 'quiz-nota', questoes: [{ enunciado: 'P?', alternativas: ['a', 'b'], correta: 0, habilidade: 'ligar' }] }],
}
const com = (mudar) => { const a = structuredClone(BASE); mudar(a); return a }
const reprova = (aula, regra) => assert.ok(conferirRegras(aula).some((e) => regra.test(e)), `esperava ${regra}, veio ${JSON.stringify(conferirRegras(aula))}`)

test('aula correta passa', () => assert.deepEqual(conferirRegras(BASE), []))

test('aulas-piloto passam', { skip: !existsSync('conteudo/aulas/informatica-do-zero/00-acolhida.json') }, () => {
  for (const f of ['00-acolhida.json', '01-conhecendo-o-computador.json'])
    assert.deepEqual(conferirRegras(JSON.parse(readFileSync(`conteudo/aulas/informatica-do-zero/${f}`, 'utf8'))), [], f)
})

test('casos que a auditoria viu passar agora reprovam', () => {
  reprova(com((a) => a.habilidades.push({ id: 'ligar', nome: 'De novo' })), /R1: .*"ligar" aparece 2 vezes/)
  reprova(com((a) => { a.questionarios[0].questoes[0].habilidade = 'nao-existe' }), /R2: .*habilidade "nao-existe"/)
  reprova(com((a) => { a.questionarios[0].questoes[0].correta = 2 }), /R8/)
  reprova(com((a) => { a.chave = 'criacao-de-sites/05-teste' }), /R7: .*outro curso/)
  reprova(com((a) => { a.chave = 'informatica-do-zero/06-teste' }), /R7: .*numero é 5/)
  reprova(com((a) => { a.etapas[0].texto = 'Texto <b>negrito</b>' }), /R10: há HTML/)
  reprova(com((a) => { a.etapas[0].texto = '<div onclick="x()">oi</div>' }), /R10: há HTML/)
})

test('identificador repetido entre tipos diferentes (etapa × questionário)', () => {
  reprova(com((a) => { a.etapas[1].id = 'quiz' }), /R1: .*"quiz"/)
})

test('referências quebradas', () => {
  reprova(com((a) => { a.etapas[1].questionario = 'outro' }), /R2: .*questionario "outro"/)
  reprova(com((a) => { a.cronograma = [{ inicio: '19h00', etapa: 'sumiu', minutos: 5 }] }), /R2: o cronograma/)
  reprova(com((a) => { a.etapas[0].variantes = { celular: { recurso: 'foto' } } }), /R2: uma variante/)
})

test('equidade, Vale nota e simulador sem nota', () => {
  reprova(com((a) => { delete a.atividades[0].instrucoes_celular }), /R3: .*instrucoes_celular/)
  reprova(com((a) => { a.etapas.push({ id: 'lab', tipo: 'exercicio', titulo: 'Lab', experiencias: ['presencial'] }) }), /R3: a etapa "lab"/)
  reprova(com((a) => { a.etapas[1].atividade = undefined; delete a.etapas[1].atividade }), /R4: a atividade avaliativa "quiz-nota" não aparece/)
  reprova(com((a) => { a.questionarios[0].atividade = undefined; delete a.questionarios[0].atividade }), /R4: o questionário "quiz" vale nota/)
  reprova(com((a) => { a.atividades[0].tipo = 'treino' }), /R9/)
  reprova(com((a) => { a.diagnostica = true }), /R9: aula diagnóstica/)
})

test('acessibilidade e peso', () => {
  reprova(com((a) => { a.etapas[0].video = { youtube: 'abcdefghijk' } }), /R5: o vídeo/)
  reprova(com((a) => { a.recursos = [{ id: 'foto', arquivo: 'foto.webp', tipo: 'imagem', sha256: 'a'.repeat(64), bytes: 1000 }] }), /R5: a imagem "foto" precisa de alt/)
  reprova(com((a) => { a.recursos = [{ id: 'foto', arquivo: 'foto.webp', tipo: 'imagem', sha256: 'a'.repeat(64), bytes: 400 * 1024, alt: 'x' }] }), /R6: a imagem "foto" passa de 300 KB/)
})

test('link que não é https e HTML só é aceito em exemplo de código', () => {
  reprova(com((a) => { a.etapas[0].texto = 'Veja [isto](javascript:alert(1))' }), /R10: há link/)
  reprova(com((a) => { a.etapas[0].texto = 'Veja [isto](http://exemplo.org)' }), /R10: há link/)
  const codigo = com((a) => a.etapas.push({ id: 'cod', tipo: 'codigo', titulo: 'HTML', experiencias: ['celular'], codigo: { linguagem: 'html', exemplo: '<p>Olá</p>' } }))
  assert.deepEqual(conferirRegras(codigo), [])
  assert.deepEqual(conferirRegras(com((a) => { a.etapas[0].texto = 'Se a < b e <https://exemplo.org>' })), [])
  // Igual ao banco: style, script, iframe, object e embed são recusados até dentro do exemplo de código.
  for (const tag of ['<style>', '</STYLE>', '< script src="x.js">', '<iframe>', '<object>', '<embed>'])
    reprova(com((a) => a.etapas.push({ id: 'cod', tipo: 'codigo', titulo: 'HTML', experiencias: ['celular'], codigo: { linguagem: 'html', exemplo: `<p>Olá</p>${tag}` } })), /R10: o banco recusa/)
  const comLink = com((a) => a.etapas.push({ id: 'cod', tipo: 'codigo', titulo: 'HTML', experiencias: ['celular'], codigo: { linguagem: 'html', exemplo: '<link rel="stylesheet" href="estilo.css">\n<p style="color: red">Olá</p>' } }))
  assert.deepEqual(conferirRegras(comLink), [])
})

test('R11: os cinco modos de interação com dados e resposta coerentes', () => {
  const comInteracao = (interacao, extra = {}) => com((a) => { a.etapas.push({ id: 'treino', tipo: 'exercicio', titulo: 'Treino', experiencias: ['celular'], interacao, ...extra }) })
  assert.deepEqual(conferirRegras(comInteracao({ modo: 'escolha', enunciado: 'E?', itens: ['a', 'b'], resposta: 1 })), [])
  reprova(comInteracao({ modo: 'escolha', enunciado: 'E?', itens: ['a', 'b'], resposta: 2 }), /R11: .*fora dos itens/)
  reprova(comInteracao({ modo: 'verdadeiro_falso', enunciado: 'V?', resposta: 1 }), /R11: .*true ou false/)
  assert.deepEqual(conferirRegras(comInteracao({ modo: 'ordenar', enunciado: 'O', itens: ['a', 'b', 'c'], resposta: [2, 0, 1] })), [])
  reprova(comInteracao({ modo: 'ordenar', enunciado: 'O', itens: ['a', 'b', 'c'], resposta: [0, 0, 1] }), /R11: .*sem repetir/)
  assert.deepEqual(conferirRegras(comInteracao({ modo: 'associar', enunciado: 'A', pares: [['Monitor', 'Mostra'], ['Mouse', 'Aponta']] })), [])
  reprova(comInteracao({ modo: 'associar', enunciado: 'A', pares: [['Monitor', 'Mostra'], ['Mouse', 'Mostra']] }), /R11: .*repete um texto na segunda/)
  reprova(comInteracao({ modo: 'associar', enunciado: 'A', pares: [['Monitor', 'Mostra'], ['Mouse', 'Aponta']], resposta: [0, 1] }), /R11: .*não usa "resposta"/)
  reprova(comInteracao({ modo: 'tocar_na_imagem', enunciado: 'T', resposta: { x: 50, y: 50, raio: 10 } }), /R11: .*recurso do tipo imagem/)
  const comImagem = (resposta) => com((a) => {
    a.recursos = [{ id: 'mesa', tipo: 'imagem', arquivo: 'mesa.svg', bytes: 100, sha256: 'a'.repeat(64), alt: 'Mesa' }]
    a.etapas.push({ id: 'treino', tipo: 'exercicio', titulo: 'Treino', experiencias: ['celular'], recurso: 'mesa', interacao: { modo: 'tocar_na_imagem', enunciado: 'T', resposta } })
  })
  assert.deepEqual(conferirRegras(comImagem({ x: 79, y: 88, raio: 8 })), [])
  reprova(comImagem({ x: 120, y: 88, raio: 8 }), /R11: .*\{x, y, raio\}/)
  reprova(comImagem({ x: 10, y: 10, raio: 0 }), /R11: .*\{x, y, raio\}/)
})

test('R11: escrever, completar e digitar', () => {
  const comInteracao = (interacao) => com((a) => { a.etapas.push({ id: 'treino', tipo: 'exercicio', titulo: 'Treino', experiencias: ['celular'], interacao }) })
  assert.deepEqual(conferirRegras(comInteracao({ modo: 'escrever', enunciado: 'Conte', minimo: 30, palavras: ['mouse'], modelo: 'Uso o mouse.' })), [])
  reprova(comInteracao({ modo: 'escrever', enunciado: 'Conte', resposta: 'x' }), /R11: .*escrita livre não tem gabarito/)
  reprova(comInteracao({ modo: 'escrever', enunciado: 'Conte', minimo: 0 }), /R11: .*mínimo fora/)
  assert.deepEqual(conferirRegras(comInteracao({ modo: 'completar', enunciado: 'C', texto: 'O ___ mostra e o ___ aponta.', resposta: ['monitor', ['mouse', 'rato']] })), [])
  reprova(comInteracao({ modo: 'completar', enunciado: 'C', texto: 'Sem lacuna', resposta: [] }), /R11: .*pelo menos uma lacuna/)
  reprova(comInteracao({ modo: 'completar', enunciado: 'C', texto: 'O ___ mostra.', resposta: ['a', 'b'] }), /R11: .*uma resposta para cada lacuna \(1\)/)
  reprova(comInteracao({ modo: 'completar', enunciado: 'C', texto: 'O ___ mostra.', resposta: [' '] }), /R11: .*resposta vazia/)
  assert.deepEqual(conferirRegras(comInteracao({ modo: 'digitar', enunciado: 'D', modelo: 'Olá, mundo!' })), [])
  reprova(comInteracao({ modo: 'digitar', enunciado: 'D' }), /R11: .*precisa de "modelo"/)
})
