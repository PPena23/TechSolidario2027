// Gera a versão de leitura (Markdown) das aulas: node scripts/aulas/gerar-leitura.mjs conteudo
// Só lê conteudo/aulas e conteudo/roteiros; escreve em conteudo/leitura
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const raiz = process.argv[2]
const cursos = [
  ['informatica-do-zero', 'Informática do Zero', 'quarta-feira'],
  ['programacao-do-zero', 'Programação do Zero', 'segunda-feira'],
  ['criacao-de-sites', 'Criação de Sites', 'terça-feira'],
  ['aplicativos-ia-e-automacao', 'Aplicativos, IA e Automação', 'quinta-feira'],
]
const L = ['A', 'B', 'C', 'D', 'E', 'F']
const cit = t => String(t).trim().split('\n').map(l => l ? '> ' + l : '>').join('\n')
const sn = b => (b ? 'sim' : 'não')
const tipos = { abertura: 'Abertura', explicacao: 'Explicação', exercicio: 'Exercício', revisao: 'Revisão', questionario: 'Questionário', atividade: 'Atividade', encerramento: 'Encerramento', desafio: 'Desafio', codigo: 'Código', imagem: 'Imagem' }
const exps = { telao: 'telão', presencial: 'sala', celular: 'celular', online: 'online' }

function interacao(i) {
  const o = [`**Interação (${i.modo.replace('_', ' ')}):** ${i.enunciado}`, '']
  if (i.modo === 'escolha') i.itens.forEach((t, k) => o.push(`- ${k === i.resposta ? '✅' : '▫️'} ${t}`))
  else if (i.modo === 'ordenar') {
    o.push('Itens como aparecem: ' + i.itens.map((t, k) => `${L[k]}) ${t}`).join(' · '))
    o.push('', 'Ordem certa: ' + i.resposta.map(k => i.itens[k]).join(' → '))
  } else if (i.modo === 'associar') i.pares.forEach(([a, b]) => o.push(`- ${a} ↔ ${b}`))
  else if (i.modo === 'verdadeiro_falso') o.push(`Resposta certa: **${i.resposta ? 'verdadeiro' : 'falso'}**`)
  else if (i.modo === 'tocar_na_imagem') o.push(`Área certa: x ${i.resposta.x}%, y ${i.resposta.y}%, raio ${i.resposta.raio}%`)
  else if (i.modo === 'escrever') o.push(`Mínimo: ${i.minimo ?? 20} letras${i.palavras?.length ? ` · palavras sugeridas: ${i.palavras.join(', ')}` : ''}`, '', `Exemplo: ${i.modelo ?? '(sem exemplo)'}`)
  else if (i.modo === 'completar') o.push(`Frase: ${i.texto}`, '', 'Respostas: ' + i.resposta.map(r => (Array.isArray(r) ? r.join(' / ') : r)).join(' · '))
  else if (i.modo === 'digitar') o.push(`Texto a digitar: ${i.modelo}`)
  o.push('', `- Se acertar: ${i.feedback_certo ?? '(padrão)'}`, `- Se errar: ${i.feedback_errado ?? '(padrão)'}`)
  return o.join('\n')
}

function aula(curso, nomeCurso, arq) {
  const j = JSON.parse(readFileSync(join(raiz, 'aulas', curso, arq), 'utf8'))
  const nomeEtapa = Object.fromEntries(j.etapas.map(e => [e.id, e.titulo]))
  const ativ = Object.fromEntries(j.atividades.map(a => [a.codigo, a]))
  const o = []
  o.push(`# ${String(j.numero).padStart(2, '0')}. ${j.titulo}`, '')
  o.push(`**${j.subtitulo}** · ${nomeCurso}`, '')
  o.push('> Versão de leitura gerada a partir do arquivo aprovado. Não edite aqui: anote as correções em `docs/16-REVISAO-HUMANA.md`.', '')
  o.push('| Campo | Valor |', '|---|---|')
  o.push(`| Chave | \`${j.chave}\` |`, `| Versão | ${j.versao_conteudo} |`, `| Encontro | ${j.encontro} |`)
  o.push(`| Duração | ${j.duracao_presencial} min na sala, ${j.duracao_online} min online |`)
  o.push(`| Obrigatória | ${sn(j.obrigatoria)} |`, `| Diagnóstica | ${sn(j.diagnostica)} |`, `| Exige presença | ${sn(j.exige_presenca)} |`)
  const vale = j.atividades.filter(a => a.avaliativa)
  o.push(`| Vale nota | ${vale.length ? vale.map(a => `${a.titulo} (${a.nota_maxima ?? '?'} pontos)`).join('; ') : 'nada nesta aula'} |`, '')
  o.push('**Revisão:** [ ] aprovada · [ ] precisa de ajuste', '')
  if (j.notas_da_revisao) o.push('<details><summary>Notas da produção</summary>', '', j.notas_da_revisao, '', '</details>', '')
  o.push('## Objetivos', '', ...j.objetivos.map(t => `- ${t}`), '')
  o.push('**Habilidades:** ' + j.habilidades.map(h => h.nome).join('; '), '')
  o.push('## Cronograma', '', '| Início | Minutos | Etapa |', '|---|---|---|')
  for (const c of j.cronograma) o.push(`| ${c.inicio} | ${c.minutos} | ${nomeEtapa[c.etapa] ?? c.etapa} |`)
  o.push('')
  o.push('## Etapas', '')
  j.etapas.forEach((e, n) => {
    const marcas = [tipos[e.tipo] ?? e.tipo]
    if (e.rotulo) marcas.push(e.rotulo)
    if (e.opcional) marcas.push('opcional')
    if (e.experiencias?.length) marcas.push('para: ' + e.experiencias.map(x => exps[x] ?? x).join(', '))
    if (e.professor?.minutos) marcas.push(`${e.professor.minutos} min`)
    o.push(`### ${n + 1}. ${e.titulo}`, '', `*${marcas.join(' · ')}*`, '')
    if (e.texto) o.push(e.texto, '')
    if (e.texto_falado) o.push(`**Texto falado:** ${e.texto_falado}`, '')
    if (e.dica) o.push(`**Dica:** ${e.dica}`, '')
    if (e.recurso) {
      const r = (j.recursos || []).find(x => x.id === e.recurso)
      if (r) o.push(`![${r.alt}](../../aulas/${curso}/${r.arquivo})`, '', `*Imagem \`${r.arquivo}\`. Texto alternativo: ${r.alt}*`, '')
      if (r?.descricao_longa) o.push(`Descrição longa: ${r.descricao_longa}`, '')
    }
    if (e.codigo) {
      o.push('```' + (e.codigo.linguagem || ''), e.codigo.exemplo.replace(/\n$/, ''), '```', '')
      if (e.codigo.resultado_esperado) o.push('Resultado esperado:', '', '```', e.codigo.resultado_esperado.replace(/\n$/, ''), '```', '')
      o.push(`*Executável no navegador: ${sn(e.codigo.executavel)}*`, '')
    }
    if (e.interacao) o.push(interacao(e.interacao), '')
    if (e.atividade) {
      const a = ativ[e.atividade]
      o.push(`➡️ **Atividade:** ${a ? a.titulo : e.atividade}${a?.avaliativa ? ' — **VALE NOTA**' : ''} (detalhes abaixo)`, '')
    }
    if (e.questionario) o.push(`➡️ **Questionário:** ${e.questionario} (perguntas abaixo)`, '')
    if (e.variantes?.telao) {
      o.push('**Telão:**', '', cit(e.variantes.telao.texto), '')
      if (e.variantes.telao.texto_falado) o.push(`*Falado no telão:* ${e.variantes.telao.texto_falado}`, '')
    }
    if (e.variantes?.celular) o.push('**No celular:**', '', cit(e.variantes.celular.texto), '')
    if (e.alternativa_celular) o.push(`**Sem computador:** ${e.alternativa_celular.texto}`, '')
    if (e.reposicao_no_laboratorio) o.push('*Pode ser reposta no laboratório.*', '')
    if (e.professor) {
      const p = ['**Para o professor:**']
      if (e.professor.notas) p.push(`- ${e.professor.notas}`)
      if (e.professor.pergunta_para_turma) p.push(`- Pergunta para a turma: ${e.professor.pergunta_para_turma}`)
      if (e.professor.sinal_de_dificuldade) p.push(`- Sinal de dificuldade: ${e.professor.sinal_de_dificuldade}`)
      o.push(p.join('\n'), '')
    }
  })
  o.push('## Atividades', '')
  for (const a of j.atividades) {
    o.push(`### ${a.titulo}${a.avaliativa ? ' — VALE NOTA' : ''}`, '')
    const f = [`código \`${a.codigo}\``, a.tipo, a.modalidade, a.obrigatoria ? 'obrigatória' : 'opcional']
    if (a.avaliativa) f.push(`até ${a.nota_maxima} pontos`, `correção ${a.correcao ?? '?'}`)
    if (a.permite_recuperacao) f.push('com recuperação')
    if (a.reposicao_no_laboratorio) f.push('reposição no laboratório')
    o.push(`*${f.join(' · ')}*`, '', a.instrucoes, '')
    if (a.instrucoes_celular) o.push(`**Pelo celular:** ${a.instrucoes_celular}`, '')
    if (a.criterios) o.push('**Critérios:**', '', a.criterios, '')
    if (a.formato_entrega) o.push(`**Formato de entrega:** ${a.formato_entrega.join(', ').replace(/_/g, ' ')}`, '')
  }
  o.push('## Questionários', '')
  for (const q of j.questionarios) {
    o.push(`### ${q.id}`, '', `*${q.proposito} · ${q.conta_nota ? 'VALE NOTA' : 'sem nota'} · ${q.tentativas ?? '?'} tentativa(s) · explicação: ${String(q.mostrar_explicacao).replace(/_/g, ' ')}*`, '')
    q.questoes.forEach((p, n) => {
      o.push(`**${n + 1}. ${p.enunciado}**`, '')
      p.alternativas.forEach((t, k) => o.push(`- ${k === p.correta ? '✅' : '▫️'} ${L[k]}) ${t}  `, `  *${p.explicacoes?.[k] ?? ''}*`))
      o.push('')
    })
  }
  if (j.dicionario?.length) o.push('## Dicionário', '', ...j.dicionario.map(d => `- **${d.termo}:** ${d.definicao}`), '')
  if (j.encerramento) o.push('## Encerramento', '', j.encerramento, '')
  const rot = join(raiz, 'roteiros', curso, arq.replace('.json', '.md'))
  o.push('---', '', existsSync(rot) ? `Roteiro de vídeo: [${arq.replace('.json', '.md')}](../../roteiros/${curso}/${arq.replace('.json', '.md')})` : 'Sem roteiro de vídeo.', '')
  return { j, md: o.join('\n') }
}

const indice = ['# Versão de leitura das aulas', '', 'Gerada a partir de `conteudo/aulas/` (arquivos aprovados) para a revisão humana. Não edite estes arquivos: anote as correções em `docs/16-REVISAO-HUMANA.md`. Para gerar de novo, peça ao Claude.', '', '✅ marca a resposta certa nas perguntas e interações.', '']
let total = 0
for (const [curso, nome, dia] of cursos) {
  const pasta = join(raiz, 'leitura', curso)
  mkdirSync(pasta, { recursive: true })
  indice.push(`## ${nome} (${dia})`, '')
  for (const arq of readdirSync(join(raiz, 'aulas', curso)).filter(f => f.endsWith('.json')).sort()) {
    const { j, md } = aula(curso, nome, arq)
    const nomeMd = arq.replace('.json', '.md')
    writeFileSync(join(pasta, nomeMd), md)
    indice.push(`- [${String(j.numero).padStart(2, '0')}. ${j.titulo}](${curso}/${nomeMd}) · versão ${j.versao_conteudo}${j.atividades.some(a => a.avaliativa) ? ' · **vale nota**' : ''}`)
    total++
  }
  indice.push('')
}
writeFileSync(join(raiz, 'leitura', 'LEIA-ME.md'), indice.join('\n'))
console.log('aulas geradas:', total)
