/**
 * Prévia local das aulas (só no computador, sem banco).
 * Lê os arquivos aprovados de conteudo/aulas, separa a parte pública como o servidor faz (interno.separar_aula)
 * e mostra no mesmo componente do portal (LeitorEtapas). As ações do aluno ficam só na memória da página.
 */
import { useMemo, useState } from 'react'

import { MemoryRouter } from 'react-router'
import './previa.css'
import { Logo } from '@/components/brand'
import { LeitorEtapas, type AcoesLeitor, type DadosEstudo, type RespostaQuestionario, type SituacaoAula } from '@/components/aulas/LeitorEtapas'
import type { AulaPublica } from '@/lib/aulas/leitor'
import { hojeSP, type Atividade, type Entrega } from '@/lib/pedagogico'

type Obj = Record<string, unknown>
type Questao = { enunciado: string; alternativas: string[]; correta: number; explicacoes?: string[] }
type Questionario = { id: string; conta_nota?: boolean; tentativas?: number; mostrar_explicacao?: string; questoes: Questao[] }
type AtividadeJson = {
  codigo: string; titulo: string; instrucoes: string; modalidade: 'presencial' | 'online'; tipo: string; obrigatoria: boolean
  avaliativa: boolean; nota_maxima?: number; categoria?: string; criterios?: string; correcao?: 'automatica' | 'manual'; permite_recuperacao?: boolean
}
type AulaJson = Obj & {
  chave: string; curso: string; numero: number; titulo: string; versao_conteudo: string
  etapas: Obj[]; questionarios?: Questionario[]; atividades?: AtividadeJson[]; recursos?: { id: string; tipo: string; arquivo: string }[]
}

const CURSOS: [string, string][] = [
  ['informatica-do-zero', 'Informática do Zero'],
  ['programacao-do-zero', 'Programação do Zero'],
  ['criacao-de-sites', 'Criação de Sites'],
  ['aplicativos-ia-e-automacao', 'Aplicativos, IA e Automação'],
]

const arquivos = import.meta.glob<AulaJson>('../../conteudo/aulas/*/*.json', { eager: true, import: 'default' })
const imagens = import.meta.glob<string>('../../conteudo/aulas/*/*.{svg,png,jpg,jpeg,webp}', { eager: true, query: '?url', import: 'default' })

const aulas = Object.values(arquivos).sort((a, b) => a.chave.localeCompare(b.chave))
const doCurso = (curso: string) => aulas.filter((a) => a.curso === curso)

/** Mesma separação do servidor: tira notas do professor, cronograma, notas da revisão e o gabarito. */
function publica(a: AulaJson): AulaPublica {
  const { notas_da_revisao: _n, cronograma: _c, autores: _a, ...resto } = a
  return {
    ...resto,
    etapas: a.etapas.map(({ professor: _p, ...e }) => e),
    questionarios: (a.questionarios ?? []).map((q) => ({ ...q, questoes: q.questoes.map(({ correta: _x, explicacoes: _y, ...x }) => x) })),
  } as unknown as AulaPublica
}

function atividades(a: AulaJson): Atividade[] {
  return (a.atividades ?? []).map((x, i) => ({
    id: x.codigo, codigo: x.codigo, ordem: i + 1, titulo: x.titulo, instrucoes: x.instrucoes ?? null,
    modalidade: x.modalidade, tipo: x.tipo, obrigatoria: x.obrigatoria, avaliativa: x.avaliativa,
    nota_maxima: x.nota_maxima ?? null, categoria: x.categoria ?? null, peso: 1, criterios: x.criterios ?? null,
    prazo_dias: null, tentativas: 1, correcao: x.correcao ?? (x.avaliativa ? 'manual' : 'automatica'), permite_recuperacao: x.permite_recuperacao ?? false,
  }))
}

const situacaoInicial = (): SituacaoAula => ({ estado: 'disponivel', data: hojeSP(), presenca: null, solicitada_em: null, concluida_em: null })

function Previa({ aula, cursoNome }: { aula: AulaJson; cursoNome: string }) {
  const [situacao, setSituacao] = useState<SituacaoAula>(situacaoInicial)
  const [entregas, setEntregas] = useState<Entrega[]>([])
  const [tentativas, setTentativas] = useState<Record<string, number>>({})
  const dados = useMemo<DadosEstudo>(() => ({
    aula_id: aula.chave, curso: aula.curso, numero: aula.numero, versao: 1, conteudo: publica(aula),
    recursos: (aula.recursos ?? []).map((r) => ({ recurso: r.id, tipo: r.tipo, caminho: `../../conteudo/aulas/${aula.curso}/${r.arquivo}` })),
    progresso: [], ultima_etapa: null,
  }), [aula])
  const lista = useMemo(() => atividades(aula), [aula])

  const acoes: AcoesLeitor = {
    marcarEtapa: async () => {},
    confirmarPresenca: async () => setSituacao((s) => ({ ...s, presenca: 'solicitada', solicitada_em: new Date().toISOString() })),
    concluirAula: async () => setSituacao((s) => ({ ...s, estado: 'concluida', concluida_em: new Date().toISOString() })),
    entregar: async (atividade) => setEntregas((es) => [...es.filter((e) => e.atividade_id !== atividade),
      { atividade_id: atividade, situacao: 'entregue', nota: null, nota_recuperacao: null, tentativas: 1, entregue_em: new Date().toISOString() }]),
    urlRecurso: async (caminho) => {
      const url = imagens[caminho]
      if (!url) throw new Error('imagem não encontrada')
      return url
    },
    responder: async (id, respostas): Promise<RespostaQuestionario> => {
      const q = (aula.questionarios ?? []).find((x) => x.id === id)
      if (!q) throw new Error('questionário não encontrado')
      const feitas = tentativas[id] ?? 0
      setTentativas((t) => ({ ...t, [id]: feitas + 1 }))
      const certas = q.questoes.map((x, i) => respostas[i] === x.correta)
      const mostrar = q.mostrar_explicacao ?? 'depois_de_cada'
      return {
        acertos: certas.filter(Boolean).length, total: q.questoes.length, nota: null,
        tentativas_restantes: q.conta_nota ? (q.tentativas ?? 1) - feitas - 1 : null,
        questoes: mostrar === 'nunca' ? null : q.questoes.map((x, i) => ({
          certa: certas[i], explicacao: respostas[i] == null ? null : x.explicacoes?.[respostas[i]] ?? null,
        })),
      }
    },
  }

  return (
    <>
      {situacao.presenca === 'solicitada' && (
        <p className="wrap my-3 rounded-lg border border-info bg-info-tint p-3">
          Pedido de presença feito.{' '}
          <button type="button" className="min-h-11 font-semibold underline underline-offset-4"
            onClick={() => setSituacao((s) => ({ ...s, presenca: 'validada' }))}>Simular a validação do professor</button>
        </p>
      )}
      <LeitorEtapas dados={dados} cursoTitulo={cursoNome} situacao={situacao} atividades={lista} entregas={entregas}
        linkBoletim="/" listaAulas="/" acoes={acoes} marca={<Logo to="/" label="Tech Solidário" />} />
    </>
  )
}

export function App() {
  const inicial = decodeURIComponent(location.hash.slice(1))
  const [chave, setChave] = useState(aulas.some((a) => a.chave === inicial) ? inicial : aulas[0]?.chave ?? '')
  const [rodada, setRodada] = useState(0)
  const aula = aulas.find((a) => a.chave === chave)
  const curso = aula?.curso ?? CURSOS[0][0]
  const daqui = doCurso(curso)
  const pos = daqui.findIndex((a) => a.chave === chave)
  const ir = (c: string) => { setChave(c); setRodada(0); history.replaceState(null, '', '#' + c); scrollTo(0, 0) }
  const campo = 'min-h-11 max-w-full rounded-md border bg-white px-3 text-base'

  return (
    <div className="min-h-dvh bg-ground">
      <header className="border-b bg-white">
        <div className="wrap flex flex-col gap-3 py-3">
          <p role="note" className="rounded-md border border-atencao bg-atencao-tint px-3 py-2 font-semibold">
            Prévia da coordenação: aqui todas as aulas ficam abertas para revisar. No portal, o aluno só vê a aula seguinte depois de concluir a anterior. Nada do que você fizer aqui é gravado.
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex min-w-0 max-w-full flex-col gap-1 text-sm font-semibold">Curso
              <select className={campo} value={curso} onChange={(e) => ir(doCurso(e.target.value)[0]?.chave ?? '')}>
                {CURSOS.map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
              </select>
            </label>
            <label className="flex min-w-0 max-w-full flex-col gap-1 text-sm font-semibold">Aula
              <select className={campo} value={chave} onChange={(e) => ir(e.target.value)}>
                {daqui.map((a) => <option key={a.chave} value={a.chave}>{String(a.numero).padStart(2, '0')}. {a.titulo}</option>)}
              </select>
            </label>
            <button type="button" className={campo} disabled={pos <= 0} onClick={() => ir(daqui[pos - 1].chave)}>← Anterior</button>
            <button type="button" className={campo} disabled={pos < 0 || pos >= daqui.length - 1} onClick={() => ir(daqui[pos + 1].chave)}>Próxima →</button>
            <button type="button" className={campo} onClick={() => setRodada((r) => r + 1)}>Recomeçar a aula</button>
          </div>
        </div>
      </header>
      <div>
        {aula ? (
          <MemoryRouter>
            <Previa key={`${aula.chave}-${rodada}`} aula={aula} cursoNome={CURSOS.find(([id]) => id === curso)?.[1] ?? curso} />
          </MemoryRouter>
        ) : <p className="wrap py-6">Nenhuma aula encontrada em conteudo/aulas.</p>}
      </div>
    </div>
  )
}


