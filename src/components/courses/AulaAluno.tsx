import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Check } from 'lucide-react'
import { Panel } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Markdown } from '@/lib/markdown'
import { cn } from '@/lib/utils'

export type AulaTela = {
  numero: number; titulo: string; subtitulo?: string | null; duracao_presencial?: number | string | null; duracao_online?: number | string | null
  conteudo?: string | null; entrega?: string | null; desafio?: string | null; dicionario?: string | null; encerramento?: string | null
  youtube_id?: string | null; material_url?: string | null
}
export type PerguntaTela = { enunciado: string; alternativas: string[]; conta_nota: boolean; correta?: number }
type Item = { id: string; numero: number; titulo: string }

const tem = (s?: string | null) => !!s && !!s.trim()

/**
 * A tela de aula do portal do aluno. A mesma serve para a prévia da equipe
 * (que conhece a resposta certa) e para o aluno (que recebe a correção do banco).
 */
export function AulaAluno({ aula, perguntas, aulas, cursoTitulo, foto, voltar, linkAula, corrigir }: {
  aula: AulaTela; perguntas: PerguntaTela[]; aulas: Item[]; cursoTitulo: string; foto?: string; voltar?: ReactNode
  linkAula?: (a: Item) => string; corrigir?: (respostas: number[]) => Promise<{ acertos: number; total: number }>
}) {
  const [resp, setResp] = useState<Record<number, number>>({})
  const [resultado, setResultado] = useState<{ acertos: number; total: number } | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [feita, setFeita] = useState(false)
  const conferido = !!resultado && perguntas.every((q) => q.correta !== undefined)
  const dur = [aula.duracao_presencial && `${aula.duracao_presencial} min na sala`, aula.duracao_online && `${aula.duracao_online} min online`].filter(Boolean).join(' · ')
  const bloco = (titulo: string, texto?: string | null) => tem(texto) && <Panel title={titulo} className="mt-6"><Markdown texto={texto!} className="-mt-4" /></Panel>
  const atual = aulas.findIndex((a) => a.numero === aula.numero)

  async function conferir() {
    setErro('')
    if (Object.keys(resp).length < perguntas.length) { setErro('Responda todas as perguntas antes de conferir.'); return }
    const respostas = perguntas.map((_, i) => resp[i])
    if (corrigir) {
      setEnviando(true)
      try { setResultado(await corrigir(respostas)) } catch { setErro('Não conseguimos corrigir agora. Tente de novo em instantes.') }
      setEnviando(false)
    } else {
      const contam = perguntas.filter((q) => q.conta_nota)
      setResultado({ acertos: perguntas.filter((q, i) => q.conta_nota && respostas[i] === q.correta).length, total: contam.length })
    }
  }

  return (
    <div className="text-[1.0625rem]">
      <header className="mb-7">
        {voltar && <div className="mb-3">{voltar}</div>}
        <h1 className="text-3xl md:text-4xl">{aula.titulo}</h1>
        <p className="mt-2 text-lg text-muted-foreground">Aula {aula.numero}. {cursoTitulo}.{tem(aula.subtitulo) ? ` ${aula.subtitulo}.` : ''}</p>
        {dur && <p className="mt-1 text-muted-foreground">{dur}</p>}
      </header>
      <div className="grid items-start gap-6 xl:grid-cols-[2.1fr_1fr]">
        <div className="min-w-0">
          <div className="relative aspect-video overflow-hidden rounded-xl bg-navy">
            {aula.youtube_id ? <iframe className="size-full" src={`https://www.youtube-nocookie.com/embed/${aula.youtube_id}`} title={`Vídeo da aula ${aula.numero}`} allowFullScreen />
              : <>{foto && <img src={foto} alt="" className="size-full object-cover opacity-45" />}<span className="absolute inset-0 flex items-center justify-center p-6 text-center text-xl font-bold text-white">Esta aula não tem vídeo</span></>}
          </div>
          <div className="mt-5 flex flex-col gap-3 rounded-xl border bg-white p-4 sm:flex-row sm:items-center sm:justify-between md:p-5">
            {feita ? <p className="flex items-center gap-3 text-lg font-bold text-green"><Check strokeWidth={3} aria-hidden="true" />Aula feita. Muito bem!</p> : <p className="text-lg font-semibold">Terminou a aula?</p>}
            {!feita && <Button size="lg" type="button" onClick={() => setFeita(true)}><Check aria-hidden="true" />Marcar como feita</Button>}
          </div>
          {tem(aula.conteudo) && <Panel title="Conteúdo da aula" className="mt-6"><Markdown texto={aula.conteudo!} className="-mt-4" /></Panel>}
          {bloco('Atividade prática', aula.entrega)}
          {bloco('Desafio extra', aula.desafio)}
          {bloco('Dicionário digital', aula.dicionario)}
          {perguntas.length > 0 && (
            <Panel title="Questionário" className="mt-6">
              <ol className="space-y-6">{perguntas.map((q, i) => (
                <li key={i}><fieldset><legend className="text-lg font-semibold">{i + 1}. {q.enunciado}{!q.conta_nota && <span className="font-normal text-muted-foreground"> (não vale nota)</span>}</legend>
                  <div className="mt-2 space-y-2">{q.alternativas.map((a, j) => (
                    <label key={j} className={cn('flex min-h-12 items-center gap-3 rounded-lg border bg-white p-3', conferido && j === q.correta && 'border-emerald-600 bg-emerald-50', conferido && resp[i] === j && j !== q.correta && 'border-destructive bg-red-50')}>
                      <input type="radio" name={`p${i}`} checked={resp[i] === j} onChange={() => { setResp({ ...resp, [i]: j }); setResultado(null) }} className="size-5" />{a}
                    </label>))}</div></fieldset></li>))}
              </ol>
              <div className="mt-5 flex flex-wrap items-center gap-4">
                <Button type="button" size="lg" onClick={conferir} disabled={enviando}>{enviando ? 'Corrigindo…' : 'Conferir respostas'}</Button>
                {resultado && <p aria-live="polite" className="text-lg font-semibold">{resultado.total ? `${resultado.acertos} de ${resultado.total} certas` : 'Respostas enviadas. Este questionário não vale nota.'}</p>}
                {erro && <p role="alert" className="text-destructive">{erro}</p>}
              </div>
            </Panel>
          )}
          {bloco('Encerramento', aula.encerramento)}
        </div>
        <div className="space-y-6">
          <Panel title="Material desta aula">
            {aula.material_url ? <a href={aula.material_url} target="_blank" rel="noreferrer" className="font-semibold text-brand-strong underline underline-offset-4">Abrir o material</a> : <p className="text-muted-foreground">Esta aula não tem material para baixar.</p>}
          </Panel>
          <Panel title="Aulas do curso">
            <ol className="-mx-2">{aulas.map((a, i) => {
              const cls = cn('flex min-h-12 items-center gap-3 rounded-lg px-3 py-2 leading-snug', i === atual ? 'bg-brand-tint font-bold' : linkAula && 'hover:bg-muted')
              const conteudo = <><span className="w-6 shrink-0 tabular-nums">{a.numero}</span>{i === atual ? aula.titulo : a.titulo}</>
              return <li key={a.id}>{linkAula && i !== atual ? <Link to={linkAula(a)} className={cls}>{conteudo}</Link> : <span className={cls} aria-current={i === atual ? 'page' : undefined}>{conteudo}</span>}</li>
            })}</ol>
          </Panel>
        </div>
      </div>
    </div>
  )
}
