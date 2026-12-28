/**
 * Regras R1 a R11 do contrato tech-solidario/aula@2 (src/lib/aulas/esquema-aula-v2.json) que olham mais de um campo.
 * R11 (22/12/2026): semântica dos cinco modos de interação de treino, combinada com a revisão do ChatGPT.
 * O formato (tipos, tamanhos, campos permitidos) é conferido à parte pelo JSON Schema.
 * Sem dependências: usado pelo validador de linha de comando (scripts/aulas/validar.mjs) e pela tela de importação.
 * R7 (conflito com o banco), R8 (gabarito separado) e R9 (simulador sem nota) também são garantidos pelo servidor.
 */
type Obj = Record<string, unknown>

const lista = (x: unknown): Obj[] => (Array.isArray(x) ? (x as Obj[]) : [])
const textoDe = (x: unknown): string | undefined => (typeof x === 'string' ? x : undefined)
export const LIMITE = { imagem: 300 * 1024, simulador: 1.5 * 1024 * 1024, celular: 1024 * 1024 }

/** Tags HTML de verdade (<b>, </div>, <img ...>). Não pega "a < b" nem autolink <https://...>. */
const TAG_HTML = /<\/?[a-z][a-z0-9-]*(\s[^<>]*)?\/?>/i
/** Mesma expressão da R10 do banco (migration 20261222130000): vale para o JSON inteiro. */
const TAG_PROIBIDA = /<\s*\/?\s*(script|iframe|style|object|embed)/i
const LINK_INSEGURO =/\]\(\s*(?!https:\/\/|#|\/)[^)]*\)/i

export function conferirRegras(aula: Obj): string[] {
  const erros: string[] = []
  const etapas = lista(aula.etapas)
  const recursos = lista(aula.recursos)
  const atividades = lista(aula.atividades)
  const questionarios = lista(aula.questionarios)
  const habilidadesLista = lista(aula.habilidades)

  // Chave, curso e número contam a mesma história (R7 local).
  const chave = textoDe(aula.chave)
  if (chave) {
    const [curso, resto = ''] = chave.split('/')
    if (curso !== aula.curso) erros.push(`R7: a chave "${chave}" é de outro curso (curso: "${String(aula.curso)}")`)
    const nn = Number(resto.slice(0, 2))
    if (Number.isInteger(aula.numero) && nn !== aula.numero) erros.push(`R7: a chave começa com ${resto.slice(0, 2)}, mas numero é ${String(aula.numero)}`)
  }

  // R1: identificadores únicos dentro da aula, contados antes de qualquer agrupamento.
  const ids = [
    ...etapas.map((e) => e.id), ...recursos.map((r) => r.id), ...atividades.map((a) => a.codigo),
    ...questionarios.map((q) => q.id), ...habilidadesLista.map((h) => h.id),
  ].filter((x): x is string => typeof x === 'string')
  const contagem = new Map<string, number>()
  for (const id of ids) contagem.set(id, (contagem.get(id) ?? 0) + 1)
  for (const [id, n] of contagem) if (n > 1) erros.push(`R1: o identificador "${id}" aparece ${n} vezes`)

  const recursoPorId = new Map(recursos.map((r) => [r.id, r]))
  const atividadePorCodigo = new Map(atividades.map((a) => [a.codigo, a]))
  const questionarioPorId = new Map(questionarios.map((q) => [q.id, q]))
  const habilidades = new Set(habilidadesLista.map((h) => h.id))
  const etapaIds = new Set(etapas.map((e) => e.id))
  const habilidadeOk = (onde: string, hs: unknown) => {
    for (const h of Array.isArray(hs) ? hs : hs === undefined ? [] : [hs]) if (!habilidades.has(h)) erros.push(`R2: ${onde} cita a habilidade "${String(h)}", que não existe`)
  }

  let celular = 0
  for (const e of etapas) {
    const sim = e.simulador as Obj | undefined
    const refs: [string, unknown, Map<unknown, Obj>][] = [
      ['recurso', e.recurso, recursoPorId], ['simulador.recurso', sim?.recurso, recursoPorId],
      ['atividade', e.atividade, atividadePorCodigo], ['questionario', e.questionario, questionarioPorId],
    ]
    for (const [campo, valor, mapa] of refs) if (valor !== undefined && !mapa.has(valor)) erros.push(`R2: a etapa "${String(e.id)}" cita ${campo} "${String(valor)}", que não existe`)
    habilidadeOk(`a etapa "${String(e.id)}"`, e.habilidades)
    for (const v of Object.values((e.variantes as Obj | undefined) ?? {})) {
      const r = (v as Obj | undefined)?.recurso
      if (r !== undefined && !recursoPorId.has(r)) erros.push(`R2: uma variante da etapa "${String(e.id)}" cita o recurso "${String(r)}", que não existe`)
    }
    // R3: o que só existe no laboratório precisa de saída para quem só tem celular.
    const exp = Array.isArray(e.experiencias) ? (e.experiencias as string[]) : []
    const soLaboratorio = exp.length > 0 && !exp.includes('celular') && exp.includes('presencial')
    if (soLaboratorio && ['exercicio', 'simulador', 'codigo', 'desafio'].includes(String(e.tipo)) && !e.alternativa_celular && e.reposicao_no_laboratorio !== true)
      erros.push(`R3: a etapa "${String(e.id)}" (${String(e.tipo)}) só existe no laboratório: falta alternativa_celular ou reposicao_no_laboratorio`)
    // R5: vídeo acessível.
    const video = e.video as Obj | undefined
    if (video && video.legendado !== true && !video.transcricao) erros.push(`R5: o vídeo da etapa "${String(e.id)}" precisa de transcricao ou legendado: true`)
    // R6: peso do que aparece no celular.
    if (!exp.length || exp.includes('celular')) {
      for (const id of new Set([e.recurso, sim?.recurso].filter((x) => x !== undefined))) celular += Number(recursoPorId.get(id)?.bytes ?? 0)
    }
    // Interação (R11, semântica combinada em 22/12): cada modo com os dados de que precisa e uma resposta possível.
    const it = e.interacao as Obj | undefined
    if (it) erros.push(...conferirInteracaoDaEtapa(String(e.id), it, e.recurso === undefined ? undefined : recursoPorId.get(e.recurso)))
  }

  for (const a of atividades) {
    const codigo = String(a.codigo)
    habilidadeOk(`a atividade "${codigo}"`, a.habilidades)
    if (a.avaliativa && a.modalidade === 'online' && !a.instrucoes_celular) erros.push(`R3: a atividade avaliativa online "${codigo}" precisa de instrucoes_celular (ninguém pode depender de computador em casa)`)
    if (a.avaliativa && !etapas.some((e) => e.atividade === a.codigo)) erros.push(`R4: a atividade avaliativa "${codigo}" não aparece em nenhuma etapa`)
    if (a.avaliativa && (a.nota_maxima === undefined || a.categoria === undefined)) erros.push(`R4: a atividade avaliativa "${codigo}" precisa de nota_maxima e categoria`)
    if (!a.avaliativa && a.categoria !== undefined) erros.push(`R4: a atividade "${codigo}" não vale nota, mas tem categoria`)
    if (a.avaliativa && ['diagnostico', 'treino'].includes(String(a.tipo))) erros.push(`R9: "${codigo}" é ${String(a.tipo)} e não pode valer nota`)
    if (a.avaliativa && aula.diagnostica === true) erros.push(`R9: aula diagnóstica não pode ter atividade que vale nota ("${codigo}")`)
  }

  for (const q of questionarios) {
    const qid = String(q.id)
    const questoes = lista(q.questoes)
    for (const [i, x] of questoes.entries()) {
      habilidadeOk(`a questão ${i + 1} do questionário "${qid}"`, x.habilidade)
      const alt = Array.isArray(x.alternativas) ? x.alternativas : []
      if (typeof x.correta !== 'number' || x.correta < 0 || x.correta >= alt.length) erros.push(`R8: a questão ${i + 1} do questionário "${qid}" marca como certa uma alternativa que não existe`)
      if (Array.isArray(x.explicacoes) && x.explicacoes.length > alt.length) erros.push(`R8: a questão ${i + 1} do questionário "${qid}" tem mais explicações que alternativas`)
      if (x.recurso !== undefined && !recursoPorId.has(x.recurso)) erros.push(`R2: a questão ${i + 1} do questionário "${qid}" cita o recurso "${String(x.recurso)}", que não existe`)
    }
    const conta = q.conta_nota === true || q.proposito === 'avaliacao'
    if (q.proposito === 'avaliacao' && q.conta_nota !== true) erros.push(`R4: o questionário "${qid}" é de avaliação: marque conta_nota: true`)
    if (q.conta_nota === true && q.proposito !== 'avaliacao') erros.push(`R4: o questionário "${qid}" conta nota, mas o propósito não é avaliacao`)
    if (conta) {
      const a = atividadePorCodigo.get(q.atividade)
      if (!a) erros.push(`R4: o questionário "${qid}" vale nota e precisa de "atividade" com o código de uma atividade da aula`)
      else if (!a.avaliativa) erros.push(`R4: o questionário "${qid}" vale nota, mas a atividade "${String(q.atividade)}" não é avaliativa`)
      else if (a.correcao !== 'automatica') erros.push(`R4: a atividade "${String(q.atividade)}" recebe a nota do questionário: use correcao: "automatica"`)
    } else if (q.atividade !== undefined && !atividadePorCodigo.has(q.atividade)) erros.push(`R2: o questionário "${qid}" cita a atividade "${String(q.atividade)}", que não existe`)
  }

  for (const c of lista(aula.cronograma)) if (c.etapa !== undefined && !etapaIds.has(c.etapa)) erros.push(`R2: o cronograma cita a etapa "${String(c.etapa)}", que não existe`)
  for (const r of recursos) {
    if (r.tipo === 'imagem' && !r.decorativa && !r.alt) erros.push(`R5: a imagem "${String(r.id)}" precisa de alt (ou decorativa: true)`)
    if (r.tipo === 'imagem' && Number(r.bytes) > LIMITE.imagem) erros.push(`R6: a imagem "${String(r.id)}" passa de 300 KB`)
    if (r.tipo === 'simulador' && Number(r.bytes) > LIMITE.simulador) erros.push(`R6: o simulador "${String(r.id)}" passa de 1,5 MB`)
  }
  if (celular > LIMITE.celular) erros.push(`R6: o que aparece no celular soma ${(celular / 1024).toFixed(0)} KB (limite: 1 MB)`)

  // R10: só Markdown simples. Exemplos de código (etapa.codigo) podem ter HTML: é o assunto da aula.
  const textos: string[] = []
  const coletar = (x: unknown, campo = '') => {
    if (campo === 'codigo') return
    if (typeof x === 'string') textos.push(x)
    else if (Array.isArray(x)) x.forEach((y) => coletar(y))
    else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) coletar(v, k)
  }
  coletar(aula)
  if (textos.some((t) => TAG_HTML.test(t))) erros.push('R10: há HTML no texto; use só Markdown')
  if (textos.some((t) => LINK_INSEGURO.test(t))) erros.push('R10: há link que não é https')
  // R10 do servidor (interno.conferir_aula_v2): estas tags são recusadas no arquivo inteiro, inclusive nos exemplos de código.
  if (TAG_PROIBIDA.test(JSON.stringify(aula))) erros.push('R10: o banco recusa script, iframe, style, object e embed em qualquer lugar, até no exemplo de código (no CSS, use um arquivo separado)')
  return [...new Set(erros)]
}

/** Uma aula ou um lote { formato: 'tech-solidario/aulas@2', aulas: [...] }. */
/** R11: escolha, verdadeiro_falso, ordenar, associar, tocar_na_imagem, escrever, completar e digitar (treino corrigido no aparelho, sem nota). */
function conferirInteracaoDaEtapa(etapa: string, it: Obj, recurso: Obj | undefined): string[] {
  const erros: string[] = []
  const onde = `a interação da etapa "${etapa}"`
  const itens = Array.isArray(it.itens) ? (it.itens as unknown[]) : []
  const r = it.resposta
  switch (it.modo) {
    case 'escolha':
      if (itens.length < 2) erros.push(`R11: ${onde} (escolha) precisa de pelo menos 2 itens`)
      if (r !== undefined && (typeof r !== 'number' || !Number.isInteger(r) || r < 0 || r >= itens.length)) erros.push(`R11: ${onde} tem resposta fora dos itens`)
      break
    case 'verdadeiro_falso':
      if (r !== undefined && typeof r !== 'boolean') erros.push(`R11: ${onde} (verdadeiro_falso) precisa de resposta true ou false`)
      break
    case 'ordenar': {
      if (itens.length < 2) erros.push(`R11: ${onde} (ordenar) precisa de pelo menos 2 itens`)
      const ok = Array.isArray(r) && r.length === itens.length && new Set(r).size === r.length && r.every((x) => Number.isInteger(x) && x >= 0 && x < itens.length)
      if (r !== undefined && !ok) erros.push(`R11: ${onde} (ordenar) precisa de resposta com todos os índices dos itens, sem repetir`)
      break
    }
    case 'associar': {
      const pares = Array.isArray(it.pares) ? (it.pares as unknown[][]) : []
      if (pares.length < 2 || pares.length > 6) erros.push(`R11: ${onde} (associar) precisa de 2 a 6 pares`)
      const vazio = pares.some((p) => !Array.isArray(p) || p.length !== 2 || p.some((x) => typeof x !== 'string' || !x.trim()))
      if (vazio) erros.push(`R11: ${onde} (associar) tem par vazio`)
      for (const lado of [0, 1]) if (new Set(pares.map((p) => String(p?.[lado]).trim().toLowerCase())).size !== pares.length) erros.push(`R11: ${onde} (associar) repete um texto na ${lado ? 'segunda' : 'primeira'} coluna`)
      if (r !== undefined) erros.push(`R11: ${onde} (associar) não usa "resposta": os pares já são as respostas`)
      break
    }
    case 'tocar_na_imagem': {
      if (!recurso || recurso.tipo !== 'imagem') erros.push(`R11: ${onde} (tocar_na_imagem) precisa que a etapa cite um recurso do tipo imagem`)
      const a = r as Obj | undefined
      const ok = !!a && typeof a === 'object' && [a.x, a.y, a.raio].every((n) => typeof n === 'number' && Number.isFinite(n))
        && (a.x as number) >= 0 && (a.x as number) <= 100 && (a.y as number) >= 0 && (a.y as number) <= 100 && (a.raio as number) > 0 && (a.raio as number) <= 100
      if (!ok) erros.push(`R11: ${onde} (tocar_na_imagem) precisa de resposta {x, y, raio} em %: x e y de 0 a 100, raio maior que 0 e até 100`)
      break
    }
    case 'escrever': {
      const m = it.minimo
      if (m !== undefined && (typeof m !== 'number' || !Number.isInteger(m) || m < 1 || m > 2000)) erros.push(`R11: ${onde} (escrever) tem mínimo fora de 1 a 2000 letras`)
      if (r !== undefined) erros.push(`R11: ${onde} (escrever) não usa "resposta": escrita livre não tem gabarito (use "modelo" e "palavras")`)
      const palavras = it.palavras
      if (palavras !== undefined && (!Array.isArray(palavras) || palavras.some((p) => typeof p !== 'string' || !p.trim()))) erros.push(`R11: ${onde} (escrever) tem palavra vazia`)
      break
    }
    case 'completar': {
      const texto = typeof it.texto === 'string' ? it.texto : ''
      const lacunas = texto.split(/_{3,}/).length - 1
      if (lacunas < 1) erros.push(`R11: ${onde} (completar) precisa de "texto" com pelo menos uma lacuna ___`)
      const lista = Array.isArray(r) ? (r as unknown[]) : null
      const vazia = (x: unknown) => typeof x !== 'string' || !x.trim()
      if (!lista || lista.length !== lacunas) erros.push(`R11: ${onde} (completar) precisa de uma resposta para cada lacuna (${lacunas})`)
      else if (lista.some((x) => (Array.isArray(x) ? !x.length || x.some(vazia) : vazia(x)))) erros.push(`R11: ${onde} (completar) tem resposta vazia`)
      break
    }
    case 'digitar':
      if (typeof it.modelo !== 'string' || !it.modelo.trim()) erros.push(`R11: ${onde} (digitar) precisa de "modelo", o texto a digitar`)
      if (r !== undefined) erros.push(`R11: ${onde} (digitar) não usa "resposta": o modelo já é a resposta`)
      break
  }
  return erros
}

export function aulasDoArquivo(dados: unknown): Obj[] {
  if (dados && typeof dados === 'object' && Array.isArray((dados as Obj).aulas)) return (dados as { aulas: Obj[] }).aulas
  return [dados as Obj]
}
