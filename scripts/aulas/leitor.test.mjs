// Testes das regras puras do leitor em etapas (A11) e do telão (A12), com as aulas-piloto.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { acertouArea, canalTelao, contagem, conferirInteracao, ehArea, etapasDa, etapasDoAluno, indiceInicial, letrasCertas, palavrasUsadas, slidesTelao, ultimaLiberada, vista } from '../../src/lib/aulas/leitor.ts'
import { separar } from '../../src/lib/aulas/comparar.ts'

const raiz = new URL('../../conteudo/aulas/informatica-do-zero/', import.meta.url)
const temPiloto = existsSync(new URL('00-acolhida.json', raiz))
const t = temPiloto ? test : test.skip
const ler = (n) => JSON.parse(readFileSync(new URL(n, raiz), 'utf8'))

const etapa = {
  id: 'mesa', tipo: 'imagem', titulo: 'Original', experiencias: ['telao', 'celular'], texto: 'Texto longo', dica: 'Dica original', recurso: 'mapa',
  variantes: { celular: { texto: 'Texto curto' }, telao: { titulo: 'Título do telão', texto: '' } },
}

test('a variante substitui só os campos que traz', () => {
  const c = vista(etapa, 'celular')
  assert.equal(c.texto, 'Texto curto')
  assert.equal(c.titulo, 'Original')
  assert.equal(c.dica, 'Dica original')
  assert.equal(c.recurso, 'mapa')
})

test('variante com texto vazio não apaga o texto original', () => {
  const c = vista(etapa, 'telao')
  assert.equal(c.titulo, 'Título do telão')
  assert.equal(c.texto, 'Texto longo')
})

test('sem variante, a etapa fica como está', () => {
  assert.equal(vista(etapa, 'presencial'), etapa)
})

test('no celular, etapa só de laboratório vira alternativa ou aviso de reposição; no telão, nunca aparece', () => {
  const aula = { etapas: [
    { id: 'a', tipo: 'explicacao', titulo: 'Todos', experiencias: ['presencial', 'celular'] },
    { id: 'b', tipo: 'exercicio', titulo: 'Na sala', experiencias: ['presencial'], texto: 'Use o mouse', alternativa_celular: { texto: 'Toque na imagem' } },
    { id: 'c', tipo: 'exercicio', titulo: 'Só na sala', experiencias: ['presencial'], reposicao_no_laboratorio: true },
    { id: 'd', tipo: 'abertura', titulo: 'Telão', experiencias: ['telao'] },
  ] }
  const cel = etapasDoAluno(aula, 'celular')
  assert.deepEqual(cel.map((e) => e.id), ['a', 'b', 'c'])
  assert.equal(cel[1].texto, 'Toque na imagem')
  assert.equal(cel[1].alternativa, true)
  assert.equal(cel[2].soLaboratorio, true)
  assert.deepEqual(etapasDoAluno(aula, 'presencial').map((e) => e.id), ['a', 'b', 'c'])
})

test('retoma na última etapa só quando ela existe nesta experiência', () => {
  const lista = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
  assert.equal(indiceInicial(lista, 'b'), 1)
  assert.equal(indiceInicial(lista, 'sumiu'), 0)
  assert.equal(indiceInicial(lista, null), 0)
})

test('progresso conta o que foi concluído, não o que foi só visto, e ignora as opcionais', () => {
  const lista = [{ id: 'a' }, { id: 'b' }, { id: 'extra', opcional: true }]
  const c = contagem(lista, [{ etapa: 'a', concluida_em: 'x' }, { etapa: 'b', vista_em: 'x' }, { etapa: 'extra', concluida_em: 'x' }])
  assert.equal(c.concluidas, 1)
  assert.equal(c.total, 2)
  assert.equal(c.porcentagem, 50)
  assert.equal(c.tudo, false)
  assert.equal(c.situacao('b'), 'vista')
  assert.equal(c.situacao('a'), 'concluida')
})

test('interações de treino: escolha, verdadeiro ou falso, ordenar e associar', () => {
  assert.equal(conferirInteracao({ modo: 'escolha', enunciado: '', resposta: 1 }, 1), true)
  assert.equal(conferirInteracao({ modo: 'escolha', enunciado: '', resposta: 1 }, 0), false)
  assert.equal(conferirInteracao({ modo: 'verdadeiro_falso', enunciado: '', resposta: false }, false), true)
  assert.equal(conferirInteracao({ modo: 'ordenar', enunciado: '', resposta: [2, 0, 1] }, [2, 0, 1]), true)
  assert.equal(conferirInteracao({ modo: 'ordenar', enunciado: '', resposta: [2, 0, 1] }, [0, 2, 1]), false)
  assert.equal(conferirInteracao({ modo: 'associar', enunciado: '', pares: [['a', 'A'], ['b', 'B']] }, [0, 1]), true)
  assert.equal(conferirInteracao({ modo: 'associar', enunciado: '', pares: [['a', 'A'], ['b', 'B']] }, [1, 0]), false)
  assert.equal(conferirInteracao({ modo: 'tocar_na_imagem', enunciado: '' }, 1), null)
})

t('Aula 00: a parte pública que o aluno recebe gera as etapas do celular', () => {
  const publica = separar(ler('00-acolhida.json')).publico
  const cel = etapasDa(publica, 'celular')
  assert.ok(cel.length >= 8)
  assert.ok(cel.every((e) => e.experiencias.includes('celular')))
  assert.ok(cel.every((e) => !('professor' in e)), 'notas do professor não chegam ao aluno')
  const boas = cel.find((e) => e.id === 'boas-vindas')
  assert.match(boas.texto, /Em 10 minutos/)
})

t('telão: só etapas do telão, com a variante e sem campos privados', () => {
  for (const n of ['00-acolhida.json', '01-conhecendo-o-computador.json']) {
    const completa = ler(n)
    const slides = slidesTelao(completa)
    assert.ok(slides.length > 0)
    const ids = completa.etapas.filter((e) => e.experiencias.includes('telao')).map((e) => e.id)
    assert.deepEqual(slides.map((s) => s.id), ids)
    for (const s of slides) {
      assert.deepEqual(Object.keys(s).filter((k) => !['id', 'tipo', 'titulo', 'texto', 'texto_falado', 'recurso'].includes(k)), [])
    }
    const texto = JSON.stringify(slides)
    assert.ok(!texto.includes('"professor"') && !texto.includes('"correta"') && !texto.includes('"notas"'))
  }
})

test('tocar_na_imagem: área circular pelo menor lado, sem contar fora da imagem', () => {
  const alvo = { x: 50, y: 50, raio: 10 }
  assert.equal(acertouArea(50, 25, 100, 50, alvo), true)   // centro da imagem 100 × 50
  assert.equal(acertouArea(55, 25, 100, 50, alvo), true)   // raio = 10% de 50 = 5 px
  assert.equal(acertouArea(56, 25, 100, 50, alvo), false)
  assert.equal(acertouArea(-1, 25, 100, 50, alvo), false)
  assert.equal(acertouArea(50, 25, 0, 50, alvo), false)
  assert.equal(ehArea({ x: 79, y: 88, raio: 8 }), true)
  assert.equal(ehArea({ x: 79, y: 88, raio: 0 }), false)
})

test('telão: cada encontro tem o próprio canal; endereço inválido não ouve nenhum encontro', () => {
  const a = '11111111-1111-1111-1111-111111111111', b = '22222222-2222-2222-2222-222222222222'
  assert.notEqual(canalTelao(a), canalTelao(b))
  assert.equal(canalTelao(a.toUpperCase()), canalTelao(a))
  for (const ruim of [null, undefined, '', 'x', `${a}x`, '../telao']) assert.equal(canalTelao(ruim), 'ts-telao:sem-sala')
})

test('completar: aceita sem acento, sem maiúscula e qualquer das respostas da lista', () => {
  const i = { modo: 'completar', enunciado: 'C', texto: 'O ___ mostra a imagem e o ___ aponta.', resposta: ['Monitor', ['mouse', 'rato']] }
  assert.equal(conferirInteracao(i, ['  MONITOR ', 'Rato.']), true)
  assert.equal(conferirInteracao(i, ['monitor', 'teclado']), false)
  assert.equal(conferirInteracao(i, ['monitor']), false)
  assert.equal(conferirInteracao({ ...i, resposta: ['so uma'] }, ['monitor', 'mouse']), null, 'gabarito incoerente não corrige')
})

test('digitar confere o texto exato, menos os espaços sobrando', () => {
  const i = { modo: 'digitar', enunciado: 'D', modelo: 'Olá, Tech Solidário!' }
  assert.equal(conferirInteracao(i, ' Olá,  Tech Solidário! '), true)
  assert.equal(conferirInteracao(i, 'Ola, Tech Solidario!'), false, 'no treino de digitação o acento conta')
  assert.equal(letrasCertas('Olá', 'Olx'), 2)
  assert.equal(conferirInteracao({ modo: 'digitar', enunciado: 'D', modelo: 'print("Olá")' }, 'print(“Olá”)'), true, 'aspa curva do celular vale')
})

test('escrever conta como feito a partir do mínimo e mostra as palavras usadas', () => {
  const i = { modo: 'escrever', enunciado: 'E', minimo: 10, palavras: ['teclado', 'Mouse', 'tela'] }
  assert.equal(conferirInteracao(i, 'curto'), false)
  assert.equal(conferirInteracao(i, 'Usei o teclado e os mouses.'), true)
  assert.deepEqual(palavrasUsadas(i, 'Usei o TECLADO e os mouses.'), { usadas: ['teclado', 'Mouse'], faltam: ['tela'] })
  assert.equal(conferirInteracao({ modo: 'escrever', enunciado: 'E' }, 'a'.repeat(19)), false, 'mínimo padrão de 20')
})

test('as etapas abrem em ordem: só até a primeira obrigatória não concluída', () => {
  const etapas = [{ id: 'a' }, { id: 'b', opcional: true }, { id: 'c' }, { id: 'd' }]
  const feita = (etapa) => ({ etapa, vista_em: 'x', concluida_em: 'x' })
  assert.equal(ultimaLiberada(etapas, []), 0)
  assert.equal(ultimaLiberada(etapas, [feita('a')]), 2, 'a opcional não segura')
  assert.equal(ultimaLiberada(etapas, [feita('a'), feita('c'), feita('d')]), 3)
  assert.equal(ultimaLiberada(etapas, [{ etapa: 'd', vista_em: 'x', concluida_em: null }]), 3, 'o que já foi aberto continua aberto')
})
