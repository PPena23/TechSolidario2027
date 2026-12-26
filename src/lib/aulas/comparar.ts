/**
 * Funções puras do importador (sem banco nem navegador): separar a parte pública da parte da equipe
 * e comparar uma aula nova com a versão guardada. Testadas em supabase/tests/pedagogico.test.mjs
 * contra a separação feita pelo servidor (interno.separar_aula).
 */
export type Obj = Record<string, unknown>
export type Diferenca = { parte: string; item: string; mudanca: 'nova' | 'removida' | 'alterada' }
export type Anterior = { versao_id: string; versao: number; situacao: string; conteudo: Obj; professor: Obj; cronograma: unknown[]; gabaritos: unknown[] }

/** Mesma separação que o servidor faz (interno.separar_aula), para comparar com a versão guardada. */
export function separar(aula: Obj) {
  const etapas = (aula.etapas as Obj[] | undefined) ?? []
  const questionarios = (aula.questionarios as Obj[] | undefined) ?? []
  const publico: Obj = { ...aula }
  delete publico.notas_da_revisao; delete publico.cronograma; delete publico.autores
  publico.etapas = etapas.map(({ professor: _p, ...resto }) => resto)
  if (aula.questionarios) publico.questionarios = questionarios.map((q) => ({ ...q, questoes: ((q.questoes as Obj[]) ?? []).map(({ correta: _c, explicacoes: _e, ...resto }) => resto) }))
  const professor = Object.fromEntries(etapas.filter((e) => e.professor).map((e) => [e.id, e.professor]))
  const gabaritos = questionarios.flatMap((q) => ((q.questoes as Obj[]) ?? []).map((x, i) => ({ questionario: q.id, questao: i, correta: x.correta, explicacoes: x.explicacoes ?? [] })))
  return { publico, professor, cronograma: (aula.cronograma as unknown[]) ?? [], gabaritos }
}

/** JSON com as chaves em ordem: o banco (jsonb) não guarda a ordem dos campos. */
export const estavel = (x: unknown): string => JSON.stringify(x, (_k, v: unknown) =>
  v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v as Obj).sort(([a], [b]) => a.localeCompare(b))) : v)

function porChave(parte: string, campo: string, novos: Obj[], antigos: Obj[], saida: Diferenca[]) {
  const antes = new Map(antigos.map((x) => [String(x[campo]), x]))
  const depois = new Map(novos.map((x) => [String(x[campo]), x]))
  for (const [k, v] of depois) {
    if (!antes.has(k)) saida.push({ parte, item: k, mudanca: 'nova' })
    else if (estavel(v) !== estavel(antes.get(k))) saida.push({ parte, item: k, mudanca: 'alterada' })
  }
  for (const k of antes.keys()) if (!depois.has(k)) saida.push({ parte, item: k, mudanca: 'removida' })
  const ordemNova = [...depois.keys()].filter((k) => antes.has(k)), ordemVelha = [...antes.keys()].filter((k) => depois.has(k))
  if (ordemNova.join() !== ordemVelha.join()) saida.push({ parte, item: 'ordem', mudanca: 'alterada' })
}

/** O que muda em relação à versão guardada (rascunho ou publicada). */
export function compararAulas(nova: Obj, anterior: Anterior): Diferenca[] {
  const n = separar(nova), a = anterior.conteudo
  const saida: Diferenca[] = []
  const lista = (o: Obj, k: string) => ((o[k] as Obj[] | undefined) ?? [])
  porChave('Etapas', 'id', lista(n.publico, 'etapas'), lista(a, 'etapas'), saida)
  porChave('Atividades', 'codigo', lista(n.publico, 'atividades'), lista(a, 'atividades'), saida)
  porChave('Questionários', 'id', lista(n.publico, 'questionarios'), lista(a, 'questionarios'), saida)
  porChave('Recursos', 'id', lista(n.publico, 'recursos'), lista(a, 'recursos'), saida)
  for (const campo of ['titulo', 'subtitulo', 'encontro', 'duracao_presencial', 'duracao_online', 'obrigatoria', 'diagnostica', 'exige_presenca', 'objetivos', 'habilidades', 'dicionario', 'encerramento', 'versao_conteudo'])
    if (estavel(n.publico[campo]) !== estavel(a[campo])) saida.push({ parte: 'Dados da aula', item: campo, mudanca: 'alterada' })
  if (estavel(n.professor) !== estavel(anterior.professor ?? {})) saida.push({ parte: 'Só da equipe', item: 'notas do professor', mudanca: 'alterada' })
  if (estavel(n.cronograma) !== estavel(anterior.cronograma ?? [])) saida.push({ parte: 'Só da equipe', item: 'cronograma', mudanca: 'alterada' })
  if (estavel(n.gabaritos) !== estavel(anterior.gabaritos ?? [])) saida.push({ parte: 'Só da equipe', item: 'gabarito e explicações', mudanca: 'alterada' })
  return saida
}

