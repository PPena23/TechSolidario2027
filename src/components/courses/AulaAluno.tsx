import { useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { AlertTriangle, ArrowLeft, ArrowRight, ArrowUp, Check, Clock, List, Lock } from 'lucide-react'
import { Panel } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Markdown } from '@/lib/markdown'
import {
  categoriaTexto, dia, diaHora, entregaTexto, erroDoBanco, estadoCor, estadoTexto, hojeSP, maisDias, nota, presencaTexto, tipoTexto,
  type Atividade, type Entrega, type Estado, type Presenca,
} from '@/lib/pedagogico'
import { cn } from '@/lib/utils'

export type AulaTela = {
  numero: number; titulo: string; subtitulo?: string | null; duracao_presencial?: number | string | null; duracao_online?: number | string | null
  conteudo?: string | null; entrega?: string | null; desafio?: string | null; dicionario?: string | null; encerramento?: string | null
  youtube_id?: string | null; material_url?: string | null
}
export type PerguntaTela = { enunciado: string; alternativas: string[]; conta_nota: boolean; correta?: number }
type Item = { id: string; numero: number; titulo: string; estado?: Estado }
/** O que o banco diz sobre esta aula para o aluno. Sem isso (prévia da equipe) a tela simula. */
export type Situacao = { estado: Estado; data: string | null; presenca: Presenca | null; solicitada_em: string | null; concluida_em: string | null }
export type Correcao = { acertos: number; total: number; nota?: number | null; nota_maxima?: number | null; tentativas_restantes?: number | null }
export type Acoes = {
  confirmarPresenca: () => Promise<void>
  concluir: () => Promise<void>
  entregar: (atividade: string, resposta: string) => Promise<void>
  corrigir: (respostas: number[]) => Promise<Correcao>
}

const tem = (s?: string | null) => !!s && !!s.trim()
const ValeNota = ({ max }: { max?: number | null }) => (
  <span className="inline-flex items-center rounded-full bg-brand-strong px-3 py-1 text-sm font-bold text-white">Vale nota{max ? ` · até ${nota(max)}` : ''}</span>
)
const Etiqueta = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span className={cn('inline-flex items-center rounded-full bg-muted px-3 py-1 text-sm font-semibold', className)}>{children}</span>
)
export const EstadoAula = ({ estado }: { estado: Estado }) => <Etiqueta className={estadoCor[estado]}>{estadoTexto[estado]}</Etiqueta>

/**
 * A tela de aula do portal do aluno. A mesma serve para a prévia da equipe
 * (sem `acoes`: simula e conhece a resposta certa) e para o aluno (tudo gravado e corrigido no banco).
 */
export function AulaAluno({ aula, perguntas, aulas, cursoTitulo, foto, voltar, linkAula, listaAulas, situacao, atividades = [], entregas = [], acoes }: {
  aula: AulaTela; perguntas: PerguntaTela[]; aulas: Item[]; cursoTitulo: string; foto?: string; voltar?: ReactNode
  linkAula?: (a: Item) => string
  /** Endereço da lista de aulas do aluno (ex.: /aluno). */
  listaAulas?: string
  situacao?: Situacao; atividades?: Atividade[]; entregas?: Entrega[]; acoes?: Acoes
}) {
  const topo = useRef<HTMLDivElement>(null)
  const [resp, setResp] = useState<Record<number, number>>({})
  const [resultado, setResultado] = useState<Correcao | null>(null)
  const [ocupado, setOcupado] = useState('')
  const [erro, setErro] = useState<{ onde: string; texto: string } | null>(null)
  const [simulada, setSimulada] = useState<Situacao>({ estado: 'disponivel', data: null, presenca: null, solicitada_em: null, concluida_em: null })
  const [respostas, setRespostas] = useState<Record<string, string>>({})
  const s = situacao ?? simulada
  const conferido = !!resultado && perguntas.every((q) => q.correta !== undefined)
  const dur = [aula.duracao_presencial && `${aula.duracao_presencial} min na sala`, aula.duracao_online && `${aula.duracao_online} min online`].filter(Boolean).join(' · ')
  const bloco = (titulo: string, texto?: string | null) => tem(texto) && <Panel title={titulo} className="mt-6"><Markdown texto={texto!} className="-mt-4" /></Panel>
  const atual = aulas.findIndex((a) => a.numero === aula.numero)
  const hoje = hojeSP()
  const quiz = atividades.find((x) => x.correcao === 'automatica' && ['questionario', 'prova', 'diagnostico', 'treino'].includes(x.tipo))
  const entregaDe = (id?: string) => entregas.find((e) => e.atividade_id === id)
  const quizEntrega = entregaDe(quiz?.id)
  const quizValeNota = quiz ? quiz.avaliativa : perguntas.some((q) => q.conta_nota)
  const tentativasRestantes = quiz ? quiz.tentativas - (quizEntrega?.tentativas ?? 0) : null

  async function agir(onde: string, f: () => Promise<void>) {
    setErro(null); setOcupado(onde)
    try { await f() } catch (e) { setErro({ onde, texto: erroDoBanco(e) }) }
    setOcupado('')
  }
  const confirmar = () => agir('presenca', async () => {
    if (acoes) await acoes.confirmarPresenca()
    else setSimulada((x) => ({ ...x, presenca: 'solicitada', solicitada_em: new Date().toISOString(), estado: 'em_andamento' }))
  })
  const concluir = () => agir('concluir', async () => {
    if (acoes) await acoes.concluir()
    else setSimulada((x) => ({ ...x, concluida_em: new Date().toISOString(), estado: 'aguardando_avaliacao' }))
  })
  async function conferir() {
    setErro(null)
    if (Object.keys(resp).length < perguntas.length) { setErro({ onde: 'quiz', texto: 'Responda todas as perguntas antes de conferir.' }); return }
    const r = perguntas.map((_, i) => resp[i])
    if (acoes) await agir('quiz', async () => setResultado(await acoes.corrigir(r)))
    else setResultado({ acertos: perguntas.filter((q, i) => q.conta_nota && r[i] === q.correta).length, total: perguntas.filter((q) => q.conta_nota).length })
  }

  const bloqueada = s.estado === 'bloqueada'
  const ant = atual > 0 ? aulas[atual - 1] : undefined
  const prox = atual >= 0 && atual < aulas.length - 1 ? aulas[atual + 1] : undefined

  return (
    <div ref={topo} className="scroll-mt-24 text-[1.0625rem]">
      <header className="mb-7">
        {voltar && <div className="mb-3">{voltar}</div>}
        <div className="flex flex-wrap items-center gap-3"><h1 className="text-3xl md:text-4xl">{aula.titulo}</h1><EstadoAula estado={s.estado} /></div>
        <p className="mt-2 text-lg text-muted-foreground">Aula {aula.numero}. {cursoTitulo}.{tem(aula.subtitulo) ? ` ${aula.subtitulo}.` : ''}</p>
        {(dur || s.data) && <p className="mt-1 text-muted-foreground">{[s.data && `Encontro de ${dia(s.data)}`, dur].filter(Boolean).join(' · ')}</p>}
      </header>
      <div className="grid items-start gap-6 xl:grid-cols-[2.1fr_1fr]">
        <div className="min-w-0">
          {bloqueada ? (
            <Panel title="Esta aula ainda está bloqueada">
              <p className="flex gap-3 text-lg"><Lock className="mt-1 size-5 shrink-0" aria-hidden="true" />
                {s.data && s.data > hoje ? `Ela abre no dia do encontro, ${dia(s.data)}, depois que a aula anterior estiver concluída, aguardando avaliação ou em recuperação.` : 'Ela abre depois que a aula anterior estiver concluída, aguardando avaliação ou em recuperação.'}
              </p>
            </Panel>
          ) : (
            <>
              <div className="relative aspect-video overflow-hidden rounded-xl bg-navy">
                {aula.youtube_id ? <iframe className="size-full" src={`https://www.youtube-nocookie.com/embed/${aula.youtube_id}`} title={`Vídeo da aula ${aula.numero}`} allowFullScreen />
                  : <>{foto && <img src={foto} alt="" className="size-full object-cover opacity-45" />}<span className="absolute inset-0 flex items-center justify-center p-6 text-center text-xl font-bold text-white">Esta aula não tem vídeo</span></>}
              </div>

              <section aria-labelledby="frequencia" className="mt-5 rounded-xl border bg-white p-4 md:p-5">
                <h2 id="frequencia" className="text-[1.1875rem]">Presença e conclusão</h2>
                <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    {!s.presenca && (!s.data || s.data === hoje || !situacao) && <><p className="text-lg font-semibold">Chegou ao encontro?</p><p className="text-muted-foreground">Confirme quando estiver na sala. O professor valida depois.</p></>}
                    {!s.presenca && situacao && s.data && s.data > hoje && <p className="text-muted-foreground">A confirmação de presença abre no dia do encontro, {dia(s.data)}.</p>}
                    {!s.presenca && situacao && s.data && s.data < hoje && <p className="flex gap-2"><AlertTriangle className="mt-1 size-5 shrink-0 text-red-700" aria-hidden="true" />O encontro de {dia(s.data)} passou sem presença registrada. Fale com o professor sobre a reposição.</p>}
                    {s.presenca && <p className="text-lg font-semibold">{presencaTexto[s.presenca]}</p>}
                    {s.solicitada_em && <p className="text-muted-foreground">Você confirmou em {diaHora(s.solicitada_em)}.</p>}
                  </div>
                  {!s.presenca && (!s.data || s.data === hoje || !situacao) && (
                    <Button size="lg" type="button" onClick={confirmar} disabled={!!ocupado}><Check aria-hidden="true" />{ocupado === 'presenca' ? 'Registrando…' : 'Confirmar presença'}</Button>
                  )}
                </div>
                <div className="mt-4 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                  {s.concluida_em
                    ? <p className="flex items-center gap-3 font-semibold text-green"><Check strokeWidth={3} aria-hidden="true" />Você marcou esta aula como feita em {diaHora(s.concluida_em)}.</p>
                    : <><p className="text-lg font-semibold">Terminou a aula?</p><Button size="lg" type="button" variant="outline" onClick={concluir} disabled={!!ocupado}><Check aria-hidden="true" />{ocupado === 'concluir' ? 'Registrando…' : 'Marcar como feita'}</Button></>}
                </div>
                {erro && (erro.onde === 'presenca' || erro.onde === 'concluir') && <p role="alert" className="mt-3 text-destructive">{erro.texto}</p>}
                <p className="mt-3 text-[0.9375rem] text-muted-foreground">A próxima aula abre no dia do encontro dela, depois desta aula concluída, aguardando avaliação ou em recuperação. Falta ou nota baixa não trancam o curso.</p>
              </section>

              {tem(aula.conteudo) && <Panel title="Conteúdo da aula" className="mt-6"><Markdown texto={aula.conteudo!} className="-mt-4" /></Panel>}
              {bloco('Atividade prática', aula.entrega)}
              {bloco('Desafio extra', aula.desafio)}

              {atividades.length > 0 && (
                <Panel title="Atividades e avaliações" className="mt-6">
                  <ul className="-mt-2 space-y-4">{atividades.map((x) => {
                    const e = entregaDe(x.id)
                    const situacaoE = e?.situacao ?? 'pendente'
                    const restam = x.tentativas - (e?.tentativas ?? 0)
                    const podeEntregar = x.modalidade === 'online' && x.correcao === 'manual' && restam > 0 && situacaoE !== 'corrigida' && situacaoE !== 'recuperada'
                    return (
                      <li key={x.id} className="rounded-lg border p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="mr-auto text-lg font-bold">{x.titulo}</h3>
                          {x.avaliativa ? <ValeNota max={x.nota_maxima} /> : <Etiqueta>Não vale nota</Etiqueta>}
                        </div>
                        <p className="mt-1 text-[0.9375rem] text-muted-foreground">
                          {[tipoTexto[x.tipo] ?? x.tipo, x.modalidade === 'online' ? 'Online' : 'Na sala', x.obrigatoria ? 'Obrigatória' : 'Opcional',
                            x.avaliativa && x.categoria && categoriaTexto[x.categoria],
                            x.prazo_dias !== null && s.data && `Prazo: ${dia(maisDias(s.data, x.prazo_dias))}`,
                            x.tentativas > 1 && `${x.tentativas} tentativas`, x.permite_recuperacao && 'Tem recuperação'].filter(Boolean).join(' · ')}
                        </p>
                        {tem(x.instrucoes) && <Markdown texto={x.instrucoes!} className="mt-2" />}
                        {tem(x.criterios) && <details className="mt-2"><summary className="cursor-pointer font-semibold text-brand-strong">Como será corrigida</summary><Markdown texto={x.criterios!} className="mt-2" /></details>}
                        <p className="mt-3 font-semibold">
                          {entregaTexto[situacaoE]}
                          {e?.nota !== null && e?.nota !== undefined && x.avaliativa && `: ${nota(e.nota)} de ${nota(x.nota_maxima)}`}
                          {e?.nota_recuperacao !== null && e?.nota_recuperacao !== undefined && ` (recuperação: ${nota(e.nota_recuperacao)})`}
                        </p>
                        {x.correcao === 'automatica' && <p className="text-muted-foreground">Responda no questionário desta aula. A correção é automática.</p>}
                        {x.modalidade === 'presencial' && <p className="text-muted-foreground">Feita no encontro. O professor lança a nota.</p>}
                        {podeEntregar && acoes && (
                          <div className="mt-3">
                            <label className="font-semibold" htmlFor={`resp-${x.id}`}>Sua resposta ou o link do seu trabalho</label>
                            <textarea id={`resp-${x.id}`} rows={4} maxLength={5000} value={respostas[x.id] ?? ''} onChange={(ev) => setRespostas({ ...respostas, [x.id]: ev.target.value })} className="mt-1 w-full rounded-lg border bg-white p-3 text-base" />
                            <div className="mt-2 flex flex-wrap items-center gap-3">
                              <Button type="button" onClick={() => agir(x.id, async () => { await acoes.entregar(x.id, respostas[x.id] ?? ''); setRespostas({ ...respostas, [x.id]: '' }) })} disabled={!!ocupado}>{ocupado === x.id ? 'Enviando…' : 'Entregar'}</Button>
                              <span className="text-muted-foreground">{restam === 1 ? 'Última tentativa' : `${restam} tentativas`}</span>
                            </div>
                            {erro?.onde === x.id && <p role="alert" className="mt-2 text-destructive">{erro.texto}</p>}
                          </div>
                        )}
                      </li>
                    )
                  })}</ul>
                </Panel>
              )}

              {bloco('Dicionário digital', aula.dicionario)}
              {perguntas.length > 0 && (
                <Panel title={quiz ? quiz.titulo : 'Questionário'} action={quizValeNota ? <ValeNota max={quiz?.nota_maxima} /> : <Etiqueta>Não vale nota</Etiqueta>} className="mt-6"
                  note={quiz && tentativasRestantes !== null ? (tentativasRestantes > 0 ? `${tentativasRestantes === 1 ? 'Você tem 1 tentativa' : `Você tem ${tentativasRestantes} tentativas`}.` : 'Você já usou todas as tentativas.') : undefined}>
                  <ol className="space-y-6">{perguntas.map((q, i) => (
                    <li key={i}><fieldset><legend className="text-lg font-semibold">{i + 1}. {q.enunciado}{!q.conta_nota && quizValeNota && <span className="font-normal text-muted-foreground"> (esta pergunta não vale nota)</span>}</legend>
                      <div className="mt-2 space-y-2">{q.alternativas.map((a, j) => (
                        <label key={j} className={cn('flex min-h-12 items-center gap-3 rounded-lg border bg-white p-3', conferido && j === q.correta && 'border-emerald-600 bg-emerald-50', conferido && resp[i] === j && j !== q.correta && 'border-destructive bg-red-50')}>
                          <input type="radio" name={`p${i}`} checked={resp[i] === j} onChange={() => { setResp({ ...resp, [i]: j }); setResultado(null) }} className="size-5" />{a}
                        </label>))}</div></fieldset></li>))}
                  </ol>
                  <div className="mt-5 flex flex-wrap items-center gap-4">
                    <Button type="button" size="lg" onClick={conferir} disabled={!!ocupado || (tentativasRestantes !== null && tentativasRestantes <= 0 && !!acoes)}>{ocupado === 'quiz' ? 'Corrigindo…' : 'Conferir respostas'}</Button>
                    {resultado && <p aria-live="polite" className="text-lg font-semibold">
                      {resultado.total ? `${resultado.acertos} de ${resultado.total} certas` : 'Respostas enviadas.'}
                      {resultado.nota !== null && resultado.nota !== undefined && ` · Nota ${nota(resultado.nota)} de ${nota(resultado.nota_maxima)}`}
                      {!quizValeNota && ' Este questionário não vale nota.'}
                    </p>}
                    {erro?.onde === 'quiz' && <p role="alert" className="text-destructive">{erro.texto}</p>}
                  </div>
                </Panel>
              )}
              {bloco('Encerramento', aula.encerramento)}
            </>
          )}

          <nav aria-label="Navegação entre aulas" className="mt-8 rounded-xl border bg-white p-4 md:p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              {([[ant, 'ant'], [prox, 'prox']] as const).map(([a, lado]) => {
                const travada = a?.estado === 'bloqueada'
                const corpo = (
                  <>
                    {lado === 'ant' && <ArrowLeft className="size-5 shrink-0" aria-hidden="true" />}
                    <span className={cn('min-w-0 flex-1', lado === 'prox' && 'text-right')}>
                      <span className="block text-[0.9375rem] text-muted-foreground">{lado === 'ant' ? 'Aula anterior' : 'Próxima aula'}{travada && ' · bloqueada'}</span>
                      <span className="block truncate font-semibold">{a ? `${a.numero}. ${a.titulo}` : lado === 'ant' ? 'Esta é a primeira aula' : 'Esta é a última aula'}</span>
                    </span>
                    {lado === 'prox' && (travada ? <Lock className="size-5 shrink-0" aria-hidden="true" /> : <ArrowRight className="size-5 shrink-0" aria-hidden="true" />)}
                  </>
                )
                const cls = cn('flex min-h-16 items-center gap-3 rounded-lg border px-4 py-3', lado === 'prox' && 'sm:col-start-2')
                return a && linkAula && !travada
                  ? <Link key={lado} to={linkAula(a)} rel={lado === 'ant' ? 'prev' : 'next'} className={cn(cls, 'transition-colors hover:border-brand hover:bg-brand-tint')}>{corpo}</Link>
                  : <div key={lado} className={cn(cls, 'text-muted-foreground opacity-70')} aria-disabled="true">{corpo}</div>
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-3">
              {listaAulas && <Button asChild variant="outline"><Link to={listaAulas}><List aria-hidden="true" />Todas as aulas</Link></Button>}
              <Button type="button" variant="outline" onClick={() => topo.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })}><ArrowUp aria-hidden="true" />Voltar ao topo</Button>
            </div>
          </nav>
        </div>
        <div className="space-y-6">
          {!bloqueada && <Panel title="Material desta aula">
            {aula.material_url ? <a href={aula.material_url} target="_blank" rel="noreferrer" className="font-semibold text-brand-strong underline underline-offset-4">Abrir o material</a> : <p className="text-muted-foreground">Esta aula não tem material para baixar.</p>}
          </Panel>}
          <Panel title="Aulas do curso">
            <ol className="-mx-2">{aulas.map((a, i) => {
              const travada = a.estado === 'bloqueada' && i !== atual
              const cls = cn('flex min-h-12 items-center gap-3 rounded-lg px-3 py-2 leading-snug', i === atual ? 'bg-brand-tint font-bold' : travada ? 'text-muted-foreground' : linkAula && 'hover:bg-muted')
              const icone = a.estado === 'concluida' ? <Check className="ml-auto size-4 shrink-0 text-green" aria-label="Concluída" />
                : a.estado === 'bloqueada' ? <Lock className="ml-auto size-4 shrink-0" aria-label="Bloqueada" />
                : a.estado === 'recuperacao_pendente' ? <AlertTriangle className="ml-auto size-4 shrink-0 text-red-700" aria-label="Recuperação pendente" />
                : a.estado === 'aguardando_avaliacao' ? <Clock className="ml-auto size-4 shrink-0" aria-label="Aguardando avaliação" /> : null
              const conteudo = <><span className="w-6 shrink-0 tabular-nums">{a.numero}</span><span className="min-w-0">{i === atual ? aula.titulo : a.titulo}</span>{icone}</>
              return <li key={a.id}>{linkAula && i !== atual && !travada ? <Link to={linkAula(a)} className={cls}>{conteudo}</Link> : <span className={cls} aria-current={i === atual ? 'page' : undefined}>{conteudo}</span>}</li>
            })}</ol>
          </Panel>
        </div>
      </div>
    </div>
  )
}
