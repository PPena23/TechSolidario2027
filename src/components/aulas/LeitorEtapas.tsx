import { Fragment, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Popover } from 'radix-ui'
import {
  ALargeSmall, AlertTriangle, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CalendarCheck, Check, CircleDot, Eye, FileText, Hand,
  Keyboard, Laptop, List, ListOrdered, Lock, PencilLine, RotateCcw, Smartphone, Volume2, VolumeX,
} from 'lucide-react'
import { Keycap } from '@/components/brand'
import { Contraste, TextSize } from '@/components/shared/TextSize'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Markdown } from '@/lib/markdown'
import {
  acertouArea, contagem, conferirInteracao, ehArea, erroDoLeitor, etapasDoAluno, indiceInicial, letrasCertas, minimoEscrita,
  normalizar, palavrasUsadas, pedacosDaFrase, respostasDasLacunas, tipoEtapaTexto, ultimaLiberada,
  type AulaPublica, type EtapaAluno, type Interacao, type ProgressoEtapa, type QuestionarioPublico,
} from '@/lib/aulas/leitor'
import {
  categoriaTexto, dia, diaHora, entregaTexto, estadoTexto, hojeSP, maisDias, nota, presencaTexto, tipoTexto,
  type Atividade, type Entrega, type Estado, type Presenca,
} from '@/lib/pedagogico'
import { cn } from '@/lib/utils'

/* A11: leitor de aula em etapas, mobile first. Tudo o que é gravado passa pelo servidor;
   a tela só diz "salvo" depois da resposta dele. As práticas são treino: corrigidas no aparelho, sem nota. */

export type DadosEstudo = {
  aula_id: string; curso: string; numero: number; versao: number
  conteudo: AulaPublica
  recursos: { recurso: string; tipo: string; caminho: string }[]
  progresso: ProgressoEtapa[]
  ultima_etapa: string | null
}
export type RespostaQuestionario = {
  acertos: number; total: number; nota: number | null; tentativas_restantes: number | null
  questoes: { certa: boolean; explicacao: string | null }[] | null
}
export type SituacaoAula = { estado: Estado; data: string | null; presenca: Presenca | null; solicitada_em: string | null; concluida_em: string | null }
export type AcoesLeitor = {
  marcarEtapa: (etapa: string, concluida: boolean) => Promise<void>
  confirmarPresenca: () => Promise<void>
  concluirAula: () => Promise<void>
  responder: (questionario: string, respostas: number[]) => Promise<RespostaQuestionario>
  entregar: (atividade: string, resposta: string) => Promise<void>
  urlRecurso: (caminho: string) => Promise<string>
}
type AtividadeConteudo = { codigo: string; instrucoes_celular?: string; formato_entrega?: string[] }
type Exp = 'celular' | 'presencial'

const KEY_EXP = 'ts-experiencia'
const lerLocal = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const guardarLocal = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* navegação privada */ } }
/** Computador: tela larga e mouse. Sem escolha salva, ele abre "Na sala, no computador"; o celular abre "Em casa, no celular". */
const ehComputador = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function'
  && window.matchMedia('(min-width: 1024px) and (pointer: fine)').matches
const expSalva = (): Exp => {
  const salva = lerLocal(KEY_EXP)
  if (salva === 'presencial' || salva === 'celular') return salva
  return ehComputador() ? 'presencial' : 'celular'
}
const semMovimento = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
const doisDigitos = (n: number) => String(n).padStart(2, '0')

const Selo = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span className={cn('inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-sm font-semibold', className)}>{children}</span>
)
const ValeNota = ({ max }: { max?: number | null }) => <Selo className="bg-info text-white">Vale nota{max ? ` · até ${nota(max)}` : ''}</Selo>
const Aviso = ({ tom, icone, children, className }: { tom: 'info' | 'atencao' | 'sucesso' | 'erro'; icone?: ReactNode; children: ReactNode; className?: string }) => (
  <div className={cn('mt-5 flex gap-3 rounded-xl border p-4', {
    info: 'border-info bg-info-tint', atencao: 'border-atencao bg-atencao-tint', sucesso: 'border-sucesso bg-sucesso-tint', erro: 'border-erro bg-erro-tint',
  }[tom], className)}>{icone}<div className="min-w-0">{children}</div></div>
)

/** Tira a marcação Markdown para a leitura em voz alta. */
const textoPuro = (s: string) => s.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_#>`]/g, '').replace(/^\s*[-\d.)]+\s+/gm, '')

/** Leitura em voz alta pela voz do próprio aparelho (doc 11). Some se não houver voz em português. */
function Ouvir({ texto }: { texto: string }) {
  const [falando, setFalando] = useState(false)
  const pode = typeof window !== 'undefined' && 'speechSynthesis' in window
  useEffect(() => () => { if (pode) speechSynthesis.cancel() }, [pode])
  if (!pode || !texto.trim()) return null
  const alternar = () => {
    if (falando) { speechSynthesis.cancel(); setFalando(false); return }
    const fala = new SpeechSynthesisUtterance(textoPuro(texto))
    fala.lang = 'pt-BR'
    const voz = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith('pt'))
    if (voz) fala.voice = voz
    fala.onend = () => setFalando(false)
    fala.onerror = () => setFalando(false)
    speechSynthesis.cancel(); speechSynthesis.speak(fala); setFalando(true)
  }
  return (
    <Button type="button" variant="outline" size="sm" onClick={alternar} aria-pressed={falando} className="shrink-0">
      {falando ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}{falando ? 'Parar' : 'Ouvir'}
    </Button>
  )
}

/**
 * Imagem do bucket privado: a URL assinada vale 1 hora e não é guardada no aparelho.
 * Com `toque` (tocar_na_imagem), a imagem aceita um toque e mostra se acertou a área; a alternativa em texto fica ao lado.
 */
function Imagem({ id, aula, recursos, urlRecurso, toque }: {
  id: string; aula: AulaPublica; recursos: DadosEstudo['recursos']; urlRecurso: AcoesLeitor['urlRecurso']
  toque?: { i: Interacao; alternativa?: string; onCerto: () => void }
}) {
  const meta = aula.recursos?.find((r) => r.id === id)
  const caminho = recursos.find((r) => r.recurso === id)?.caminho
  const [url, setUrl] = useState<string | null>(null)
  const [falhou, setFalhou] = useState(false)
  const [marca, setMarca] = useState<{ x: number; y: number; certo: boolean } | null>(null)
  useEffect(() => {
    if (!caminho) return
    let vivo = true
    urlRecurso(caminho).then((u) => { if (vivo) setUrl(u) }, () => { if (vivo) setFalhou(true) })
    return () => { vivo = false }
  }, [caminho, urlRecurso])
  if (!meta || meta.tipo !== 'imagem') return null
  if (!caminho || falhou) return <Aviso tom="atencao" icone={<AlertTriangle className="mt-0.5 size-5 shrink-0 text-atencao" aria-hidden="true" />}><p>A imagem não carregou.{meta.alt ? ` Ela mostra: ${meta.alt}` : ''}</p></Aviso>
  const alvo = toque && ehArea(toque.i.resposta) ? toque.i.resposta : null
  function tocou(ev: MouseEvent<HTMLImageElement>) {
    if (!alvo) return
    // Limites reais da imagem desenhada (w-full, sem object-fit): o toque é relativo a ela.
    const r = ev.currentTarget.getBoundingClientRect()
    const x = ev.clientX - r.left, y = ev.clientY - r.top
    const certo = acertouArea(x, y, r.width, r.height, alvo)
    setMarca({ x: (x / r.width) * 100, y: (y / r.height) * 100, certo })
    if (certo) toque?.onCerto()
  }
  return (
    <figure className={cn('mt-6', toque && 'rounded-xl bg-brand-tint p-4 md:p-5')}>
      {toque && <p className="mb-3 text-lg font-semibold"><Hand className="mr-2 inline size-5 text-brand-strong" aria-hidden="true" />{toque.i.enunciado} <span className="text-sm font-normal text-muted-foreground">Treino sem nota: toque na imagem.</span></p>}
      {url ? (
        <div className="relative">
          <img src={url} alt={meta.decorativa ? '' : meta.alt ?? ''} className={cn('w-full rounded-xl border bg-white', alvo && 'cursor-crosshair')} loading="lazy" onError={() => setFalhou(true)} onClick={alvo ? tocou : undefined} />
          {marca && <span aria-hidden="true" className={cn('pointer-events-none absolute size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-4', marca.certo ? 'border-sucesso' : 'border-atencao')} style={{ left: `${marca.x}%`, top: `${marca.y}%` }} />}
        </div>
      ) : <div className="aspect-video w-full animate-pulse rounded-xl bg-muted" role="status" aria-label="Carregando a imagem" />}
      {toque && <div aria-live="polite">
        {marca?.certo === true && <Aviso tom="sucesso" icone={<Check className="mt-0.5 size-5 shrink-0 text-sucesso" aria-hidden="true" />}><p className="font-semibold">Certo!</p>{toque.i.feedback_certo && <p>{toque.i.feedback_certo}</p>}</Aviso>}
        {marca?.certo === false && <Aviso tom="atencao" icone={<CircleDot className="mt-0.5 size-5 shrink-0 text-atencao" aria-hidden="true" />}><p className="font-semibold">Ainda não. Toque de novo.</p>{toque.i.feedback_errado && <p>{toque.i.feedback_errado}</p>}</Aviso>}
      </div>}
      {toque?.alternativa && <details className="mt-2"><summary className="min-h-11 cursor-pointer py-2 font-semibold text-info">Fazer sem tocar na imagem</summary><Markdown texto={toque.alternativa} /></details>}
      {meta.descricao_longa && <details className="mt-2"><summary className="min-h-11 cursor-pointer py-2 font-semibold text-info">Descrição da imagem</summary><Markdown texto={meta.descricao_longa} /></details>}
      {meta.credito && <figcaption className="mt-1 text-sm text-muted-foreground">{meta.credito}</figcaption>}
    </figure>
  )
}

/** Vídeo só carrega quando a pessoa toca (economia de dados). */
function Video({ v, titulo }: { v: NonNullable<EtapaAluno['video']>; titulo: string }) {
  const [aberto, setAberto] = useState(false)
  const qs = new URLSearchParams({ rel: '0', ...(v.inicio ? { start: String(v.inicio) } : {}), ...(v.fim ? { end: String(v.fim) } : {}), ...(aberto ? { autoplay: '1' } : {}) })
  return (
    <div className="mt-6">
      <div className="aspect-video overflow-hidden rounded-xl bg-navy">
        {aberto ? <iframe className="size-full" src={`https://www.youtube-nocookie.com/embed/${v.youtube}?${qs}`} title={`Vídeo: ${titulo}`} allow="autoplay; fullscreen" allowFullScreen />
          : <button type="button" onClick={() => setAberto(true)} className="flex size-full flex-col items-center justify-center gap-2 text-white"><span className="text-xl font-bold">Assistir ao vídeo</span><span className="text-on-navy">Usa internet. Toque para carregar.</span></button>}
      </div>
      {!v.legendado && <p className="mt-2 text-sm text-muted-foreground">Este vídeo não tem legenda. Use a transcrição abaixo.</p>}
      {v.transcricao && <details className="mt-2"><summary className="min-h-11 cursor-pointer py-2 font-semibold text-info">Transcrição</summary><Markdown texto={v.transcricao} /></details>}
    </div>
  )
}

const comoFazer: Record<Interacao['modo'], string> = {
  escolha: 'Escolha uma opção e confira.',
  verdadeiro_falso: 'Verdadeiro ou falso?',
  ordenar: 'Use as setas para pôr na ordem certa.',
  associar: 'Ligue cada item ao seu par.',
  tocar_na_imagem: 'Toque no lugar certo da imagem.',
  escrever: 'Escreva com as suas palavras. Aqui não existe resposta errada.',
  completar: 'Escreva a palavra que falta em cada espaço. Acento e letra maiúscula não contam.',
  digitar: 'Digite exatamente o texto abaixo. Aqui os acentos e a pontuação contam.',
}

/** Primeira ordem do "ordenar": a dos itens, menos quando ela já é a resposta (aí gira um passo). */
function ordemInicial(i: Interacao) {
  const base = (i.itens ?? []).map((_, k) => k)
  const certa = Array.isArray(i.resposta) && i.resposta.length === base.length && i.resposta.every((x, k) => x === base[k])
  return certa && base.length > 1 ? [...base.slice(1), base[0]] : base
}

/** Prática de treino: corrigida no aparelho, nunca vale nota. Depois de dois erros, a pessoa pode ver a resposta. */
function Pratica({ i, chave, feita, onCerto }: { i: Interacao; chave: string; feita: boolean; onCerto: () => void }) {
  const id = useId()
  const chaveEscrita = `ts-escrita:${chave}`
  const [resp, setResp] = useState<unknown>(null)
  const [ordem, setOrdem] = useState<number[]>(() => ordemInicial(i))
  const [pares, setPares] = useState<number[]>(() => (i.pares ?? []).map(() => -1))
  const pedacos = useMemo(() => (i.modo === 'completar' && i.texto ? pedacosDaFrase(i.texto) : []), [i])
  const [lacunas, setLacunas] = useState<string[]>(() => pedacos.slice(1).map(() => ''))
  const [texto, setTexto] = useState(() => (i.modo === 'escrever' ? lerLocal(chaveEscrita) ?? '' : ''))
  const [certo, setCerto] = useState<boolean | null | undefined>(undefined)
  const [erros, setErros] = useState(0)
  const [revelou, setRevelou] = useState(false)
  const direita = useMemo(() => (i.pares ?? []).map((p, k) => ({ k, t: p[1] })).sort((a, b) => a.t.localeCompare(b.t, 'pt-BR')), [i.pares])
  const aceitas = useMemo(() => respostasDasLacunas(i), [i])

  function resultado(r: boolean | null) {
    setCerto(r)
    if (r) onCerto()
    else if (r === false) setErros((e) => e + 1)
  }
  const valor = () => (i.modo === 'ordenar' ? ordem : i.modo === 'associar' ? pares : i.modo === 'completar' ? lacunas : i.modo === 'escrever' || i.modo === 'digitar' ? texto : resp)
  const conferir = () => resultado(conferirInteracao(i, valor()))
  const mudou = () => setCerto(undefined)
  const mover = (k: number, d: -1 | 1) => { const n = [...ordem]; const j = k + d; if (j < 0 || j >= n.length) return; [n[k], n[j]] = [n[j], n[k]]; setOrdem(n); mudou() }

  const temResposta = ['escolha', 'verdadeiro_falso', 'ordenar', 'associar', 'completar'].includes(i.modo)
  const Icone = i.modo === 'digitar' ? Keyboard : i.modo === 'escrever' || i.modo === 'completar' ? PencilLine : Hand
  const minimo = minimoEscrita(i)
  const letras = texto.trim().length
  const usadas = i.modo === 'escrever' && certo ? palavrasUsadas(i, texto) : null
  const modelo = i.modelo ?? ''
  const okDigitado = i.modo === 'digitar' ? letrasCertas(modelo, texto) : 0
  const errouLetra = i.modo === 'digitar' && texto.length > okDigitado

  return (
    <section className="mt-6 rounded-xl bg-brand-tint p-4 md:p-5" aria-labelledby={`${id}-t`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h3 id={`${id}-t`} className="flex items-center gap-2 text-xl font-bold">
          <span className="flex size-9 items-center justify-center rounded-lg bg-brand-strong text-white"><Icone className="size-5" aria-hidden="true" /></span>Sua vez
        </h3>
        <span className="text-sm text-brand-deep">Treino sem nota. Tente quantas vezes quiser.</span>
        {feita && <span className="ml-auto inline-flex items-center gap-1 text-sm font-semibold text-sucesso"><Check className="size-4" aria-hidden="true" />Feita</span>}
      </div>
      <p id={`${id}-e`} className="mt-3 text-lg font-semibold">{i.enunciado}</p>
      <p className="text-[0.9375rem] text-brand-deep">{comoFazer[i.modo]}</p>

      {i.modo === 'escolha' && <div role="radiogroup" aria-labelledby={`${id}-e`} className="mt-3 space-y-2">{(i.itens ?? []).map((t, k) => (
        <label key={k} className={cn('flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-2 bg-white p-3 transition-colors', resp === k ? 'border-brand-strong' : 'border-transparent hover:border-input')}>
          <input type="radio" name={`${id}-r`} className="size-5 accent-brand-strong" checked={resp === k} onChange={() => { setResp(k); mudou() }} />{t}</label>))}</div>}

      {i.modo === 'verdadeiro_falso' && <div className="mt-3 grid grid-cols-2 gap-3">{([true, false] as const).map((v) => (
        <Button key={String(v)} type="button" size="lg" variant={resp === v ? 'navy' : 'outline'} aria-pressed={resp === v} onClick={() => { setResp(v); mudou() }}>{v ? 'Verdadeiro' : 'Falso'}</Button>))}</div>}

      {i.modo === 'ordenar' && <ol className="mt-3 space-y-2">{ordem.map((k, pos) => (
        <li key={k} className="flex min-h-12 items-center gap-2 rounded-xl bg-white p-2 pl-3"><span className="w-6 font-bold tabular-nums text-brand-strong">{pos + 1}.</span><span className="flex-1">{i.itens?.[k]}</span>
          <Button type="button" size="icon-sm" variant="outline" aria-label={`Subir: ${i.itens?.[k]}`} disabled={pos === 0} onClick={() => mover(pos, -1)}><ArrowUp aria-hidden="true" /></Button>
          <Button type="button" size="icon-sm" variant="outline" aria-label={`Descer: ${i.itens?.[k]}`} disabled={pos === ordem.length - 1} onClick={() => mover(pos, 1)}><ArrowDown aria-hidden="true" /></Button></li>))}</ol>}

      {i.modo === 'associar' && <div className="mt-3 space-y-3">{(i.pares ?? []).map((p, k) => (
        <label key={k} className="grid gap-1 rounded-xl bg-white p-3 sm:grid-cols-2 sm:items-center sm:gap-3"><span className="font-semibold">{p[0]}</span>
          <select className="min-h-12 rounded-lg border bg-white px-3" value={pares[k]} onChange={(e) => { const n = [...pares]; n[k] = Number(e.target.value); setPares(n); mudou() }}>
            <option value={-1}>Escolha…</option>{direita.map((d) => <option key={d.k} value={d.k}>{d.t}</option>)}
          </select></label>))}</div>}

      {i.modo === 'tocar_na_imagem' && <p className="mt-3">Esta prática é feita tocando na imagem, na sala. Observe a imagem acima e aponte para o professor.</p>}

      {i.modo === 'completar' && (
        <p className="mt-3 rounded-xl bg-white p-4 text-lg leading-[2.75] whitespace-pre-wrap">{pedacos.map((p, k) => {
          const marca = certo !== undefined && aceitas ? (aceitas[k]?.includes(normalizar(lacunas[k] ?? '')) ? 'certa' : 'errada') : null
          return (
            <Fragment key={k}>{p}{k < pedacos.length - 1 && (
              <input aria-label={`Espaço ${k + 1} de ${pedacos.length - 1}`} value={lacunas[k] ?? ''} autoComplete="off" autoCapitalize="off" spellCheck={false}
                onChange={(e) => { const n = [...lacunas]; n[k] = e.target.value; setLacunas(n); mudou() }}
                onKeyDown={(e) => { if (e.key === 'Enter') conferir() }}
                className={cn('mx-1 inline-block min-h-11 w-36 max-w-full rounded-lg border-2 bg-ground px-2 align-middle text-base leading-normal outline-none focus-visible:border-brand-strong',
                  marca === 'certa' ? 'border-sucesso bg-sucesso-tint' : marca === 'errada' ? 'border-atencao bg-atencao-tint' : 'border-input')} />
            )}</Fragment>)
        })}</p>
      )}

      {i.modo === 'escrever' && <>
        <textarea aria-labelledby={`${id}-e`} rows={5} maxLength={2000} value={texto} placeholder="Escreva aqui…"
          onChange={(e) => { setTexto(e.target.value); guardarLocal(chaveEscrita, e.target.value); mudou() }}
          className="mt-3 w-full rounded-xl border-2 border-input bg-white p-3 text-base leading-relaxed outline-none focus-visible:border-brand-strong" />
        <div className="mt-1 flex items-center gap-3 text-sm">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white" aria-hidden="true"><div className={cn('h-full rounded-full transition-[width] duration-300', letras >= minimo ? 'bg-sucesso' : 'bg-brand')} style={{ width: `${Math.min(100, (letras / minimo) * 100)}%` }} /></div>
          <span className="tabular-nums text-brand-deep">{letras >= minimo ? 'Pronto para conferir' : `${letras} de ${minimo} letras`}</span>
        </div>
        <p className="mt-1 text-sm text-brand-deep">Fica guardado só neste aparelho.</p>
      </>}

      {i.modo === 'digitar' && <>
        <p className="mt-3 rounded-xl bg-navy p-4 font-mono text-lg leading-relaxed break-words whitespace-pre-wrap text-on-navy">
          <span className="text-white underline decoration-[#61aee2] decoration-2 underline-offset-4">{modelo.slice(0, okDigitado)}</span>
          {okDigitado < modelo.length && <span className={cn('rounded-sm px-px text-white', errouLetra ? 'bg-erro' : 'bg-brand-strong')}>{modelo[okDigitado] === ' ' ? '\u00a0' : modelo[okDigitado]}</span>}
          <span>{modelo.slice(okDigitado + 1)}</span>
        </p>
        <textarea aria-labelledby={`${id}-e`} rows={2} value={texto} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false}
          onChange={(e) => { const v = e.target.value; setTexto(v); if (conferirInteracao(i, v) === true) { if (certo !== true) resultado(true) } else mudou() }}
          className="mt-3 w-full rounded-xl border-2 border-input bg-white p-3 font-mono text-base outline-none focus-visible:border-brand-strong" />
        <p className="mt-1 text-sm text-brand-deep" aria-live="polite">{errouLetra ? 'Confira a letra marcada em vermelho e apague o que passou dela.' : `${okDigitado} de ${modelo.length} letras certas`}</p>
      </>}

      {i.modo !== 'tocar_na_imagem' && i.modo !== 'digitar' && (
        <div className="mt-4 flex flex-wrap gap-3">
          <Button type="button" size="lg" onClick={conferir}><Check aria-hidden="true" />{i.modo === 'escrever' ? 'Pronto, conferir' : 'Conferir'}</Button>
          {i.modo === 'associar' && <Button type="button" variant="outline" size="lg" onClick={() => { setPares((i.pares ?? []).map(() => -1)); mudou() }}><RotateCcw aria-hidden="true" />Recomeçar</Button>}
          {temResposta && erros >= 2 && !revelou && certo !== true && <Button type="button" variant="outline" size="lg" onClick={() => setRevelou(true)}><Eye aria-hidden="true" />Ver a resposta</Button>}
        </div>
      )}
      {i.modo === 'associar' && certo === false && <p className="mt-2">{pares.filter((p, k) => p === k).length} de {pares.length} pares certos.</p>}
      {i.modo === 'completar' && certo === false && aceitas && <p className="mt-2">Os espaços em laranja ainda não estão certos.</p>}

      <div aria-live="polite">
        {certo === true && i.modo === 'escrever' && <Aviso tom="sucesso" icone={<Check className="mt-0.5 size-5 shrink-0 text-sucesso" aria-hidden="true" />}>
          <p className="font-semibold">Muito bem! Você escreveu {letras} letras.</p>
          {usadas && usadas.usadas.length > 0 && <p className="mt-1">Você usou: {usadas.usadas.map((p) => <span key={p} className="mr-1.5 inline-block rounded-md bg-white px-2 font-semibold text-sucesso">{p}</span>)}</p>}
          {usadas && usadas.faltam.length > 0 && <p className="mt-1">Dá para falar também de: {usadas.faltam.join(', ')}.</p>}
          {i.feedback_certo && <p className="mt-1">{i.feedback_certo}</p>}
        </Aviso>}
        {certo === true && i.modo !== 'escrever' && <Aviso tom="sucesso" icone={<Check className="mt-0.5 size-5 shrink-0 text-sucesso" aria-hidden="true" />}><p className="font-semibold">{i.modo === 'digitar' ? 'Digitado sem erro!' : 'Certo!'}</p>{i.feedback_certo && <p>{i.feedback_certo}</p>}</Aviso>}
        {certo === false && i.modo === 'escrever' && <Aviso tom="atencao" icone={<PencilLine className="mt-0.5 size-5 shrink-0 text-atencao" aria-hidden="true" />}><p className="font-semibold">Escreva um pouco mais: faltam {minimo - letras} letras.</p><p>Conte do seu jeito, como se explicasse para um amigo.</p></Aviso>}
        {certo === false && i.modo !== 'escrever' && <Aviso tom="atencao" icone={<CircleDot className="mt-0.5 size-5 shrink-0 text-atencao" aria-hidden="true" />}><p className="font-semibold">Ainda não.</p>{i.feedback_errado && <p>{i.feedback_errado}</p>}</Aviso>}
        {certo === null && (i.feedback_certo || i.feedback_errado) && <Aviso tom="info"><p>{i.feedback_certo ?? i.feedback_errado}</p></Aviso>}
      </div>
      {revelou && <Aviso tom="info" icone={<Eye className="mt-0.5 size-5 shrink-0 text-info" aria-hidden="true" />}><p className="font-semibold">A resposta</p><Revelar i={i} /></Aviso>}
      {i.modo === 'escrever' && certo === true && modelo && <details className="mt-3"><summary className="min-h-11 cursor-pointer py-2 font-semibold text-info">Ver uma resposta de exemplo</summary><p className="rounded-xl bg-white p-3">{modelo}</p></details>}
    </section>
  )
}

/** Mostra a resposta de uma prática fechada (só depois de dois erros). */
function Revelar({ i }: { i: Interacao }) {
  const r = i.resposta
  if (i.modo === 'escolha' && typeof r === 'number') return <p>{i.itens?.[r]}</p>
  if (i.modo === 'verdadeiro_falso' && typeof r === 'boolean') return <p>{r ? 'Verdadeiro' : 'Falso'}</p>
  if (i.modo === 'ordenar' && Array.isArray(r)) return <ol className="list-decimal pl-5">{r.map((k) => <li key={String(k)}>{i.itens?.[k as number]}</li>)}</ol>
  if (i.modo === 'associar') return <ul className="list-disc pl-5">{(i.pares ?? []).map(([a, b]) => <li key={a}>{a}: {b}</li>)}</ul>
  if (i.modo === 'completar' && Array.isArray(r)) return <p>{r.map((x) => (Array.isArray(x) ? x[0] : x)).join(' · ')}</p>
  return <p>Peça ajuda ao professor.</p>
}

const propositoTexto = { diagnostico: 'Diagnóstico sem nota', revisao: 'Revisão sem nota', avaliacao: 'Avaliação' }

/** Questionário corrigido no servidor. O aparelho nunca recebe a resposta certa. */
function Questionario({ q, atividade, entrega, responder }: { q: QuestionarioPublico; atividade?: Atividade; entrega?: Entrega; responder: AcoesLeitor['responder'] }) {
  const [resp, setResp] = useState<Record<number, number>>({})
  const [res, setRes] = useState<RespostaQuestionario | null>(null)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const enviando = useRef(false)
  const valeNota = !!q.conta_nota
  const restantes = res?.tentativas_restantes ?? (valeNota && atividade ? atividade.tentativas - (entrega?.tentativas ?? 0) : null)
  const esgotado = restantes !== null && restantes <= 0
  async function enviar() {
    if (enviando.current) return
    if (Object.keys(resp).length < q.questoes.length) { setErro('Responda todas as perguntas antes de enviar.'); return }
    enviando.current = true; setOcupado(true); setErro('')
    try { setRes(await responder(q.id, q.questoes.map((_, k) => resp[k]))) } catch (e) { setErro(erroDoLeitor(e)) }
    enviando.current = false; setOcupado(false)
  }
  return (
    <section className="mt-6 rounded-xl border bg-white p-4" aria-label="Questionário">
      <div className="flex flex-wrap items-center gap-2">
        {valeNota ? <ValeNota max={atividade?.nota_maxima} /> : <Selo>{propositoTexto[q.proposito] ?? 'Sem nota'}</Selo>}
        {restantes !== null && <span className="text-sm text-muted-foreground">{esgotado ? 'Sem tentativas restantes' : restantes === 1 ? 'Última tentativa' : `${restantes} tentativas`}</span>}
      </div>
      <ol className="mt-4 space-y-6">{q.questoes.map((x, k) => {
        const fb = res?.questoes?.[k]
        return (
          <li key={k}><fieldset><legend className="text-lg font-semibold">{k + 1}. {x.enunciado}</legend>
            <div className="mt-2 space-y-2">{x.alternativas.map((a, j) => (
              <label key={j} className={cn('flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border bg-white p-3', fb && resp[k] === j && (fb.certa ? 'border-sucesso bg-sucesso-tint' : 'border-atencao bg-atencao-tint'))}>
                <input type="radio" name={`${q.id}-${k}`} className="size-5 accent-brand-strong" checked={resp[k] === j} disabled={ocupado} onChange={() => { setResp({ ...resp, [k]: j }); setRes(null) }} />{a}
              </label>))}</div>
            {fb && <p className={cn('mt-2 flex gap-2 font-semibold', fb.certa ? 'text-sucesso' : 'text-atencao')}>{fb.certa ? <Check className="mt-0.5 size-5 shrink-0" aria-hidden="true" /> : <CircleDot className="mt-0.5 size-5 shrink-0" aria-hidden="true" />}<span>{fb.certa ? 'Certa.' : 'Ainda não.'}{fb.explicacao && <span className="font-normal text-foreground"> {fb.explicacao}</span>}</span></p>}
          </fieldset></li>)
      })}</ol>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <Button type="button" size="lg" onClick={enviar} disabled={ocupado || esgotado}>{ocupado ? 'Enviando…' : res ? 'Enviar de novo' : 'Enviar respostas'}</Button>
        <div aria-live="polite">
          {res && <p className="text-lg font-semibold">{res.acertos} de {res.total} certas{res.nota !== null && res.nota !== undefined ? ` · Nota ${nota(res.nota)}${atividade?.nota_maxima ? ` de ${nota(atividade.nota_maxima)}` : ''}` : ''}</p>}
          {erro && <p role="alert" className="text-erro">{erro}</p>}
        </div>
      </div>
      {q.mostrar_explicacao === 'nunca' && <p className="mt-3 text-sm text-muted-foreground">Neste questionário as explicações aparecem depois, com o professor.</p>}
    </section>
  )
}

/** A atividade da etapa, com o estado vindo do banco. Entrega em análise não é zero. */
function AtividadeCartao({ x, conteudo, entrega, exp, data, entregar }: { x: Atividade; conteudo?: AtividadeConteudo; entrega?: Entrega; exp: Exp; data: string | null; entregar: AcoesLeitor['entregar'] }) {
  const [texto, setTexto] = useState('')
  const [estado, setEstado] = useState<'' | 'enviando' | 'ok'>('')
  const [erro, setErro] = useState('')
  const sit = entrega?.situacao ?? 'pendente'
  const restam = x.tentativas - (entrega?.tentativas ?? 0)
  const podeEntregar = x.modalidade === 'online' && x.correcao === 'manual' && restam > 0 && sit !== 'corrigida' && sit !== 'recuperada'
  const instrucoes = exp === 'celular' && conteudo?.instrucoes_celular ? conteudo.instrucoes_celular : x.instrucoes
  async function enviar() {
    if (estado === 'enviando') return
    if (!texto.trim()) { setErro('Escreva sua resposta antes de entregar.'); return }
    setEstado('enviando'); setErro('')
    try { await entregar(x.id, texto); setTexto(''); setEstado('ok') } catch (e) { setErro(erroDoLeitor(e)); setEstado('') }
  }
  return (
    <section className="mt-6 rounded-xl border bg-white p-4" aria-label={`Atividade: ${x.titulo}`}>
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="mr-auto text-lg font-bold">{x.titulo}</h3>
        {x.avaliativa ? <ValeNota max={x.nota_maxima} /> : <Selo>Não vale nota</Selo>}
      </div>
      <p className="mt-1 text-[0.9375rem] text-muted-foreground">
        {[tipoTexto[x.tipo] ?? x.tipo, x.modalidade === 'online' ? 'Online' : 'Na sala', x.obrigatoria ? 'Obrigatória' : 'Opcional',
          x.avaliativa && x.categoria && categoriaTexto[x.categoria], x.prazo_dias !== null && data && `Prazo: ${dia(maisDias(data, x.prazo_dias))}`,
          x.permite_recuperacao && 'Tem recuperação'].filter(Boolean).join(' · ')}
      </p>
      {instrucoes && <Markdown texto={instrucoes} className="mt-2" />}
      {x.criterios && <details className="mt-2"><summary className="min-h-11 cursor-pointer py-2 font-semibold text-info">Como será avaliada</summary><Markdown texto={x.criterios} /></details>}
      <p className="mt-3 font-semibold">
        {entregaTexto[sit]}
        {entrega?.nota !== null && entrega?.nota !== undefined && x.avaliativa && `: ${nota(entrega.nota)}${x.nota_maxima ? ` de ${nota(x.nota_maxima)}` : ''}`}
        {entrega?.nota_recuperacao !== null && entrega?.nota_recuperacao !== undefined && ` (recuperação: ${nota(entrega.nota_recuperacao)})`}
      </p>
      {x.modalidade === 'presencial' && <p className="text-muted-foreground">Feita no encontro. O professor registra aqui depois.</p>}
      {x.correcao === 'automatica' && <p className="text-muted-foreground">Responda no questionário desta aula. A correção é automática.</p>}
      {podeEntregar && (
        <div className="mt-3">
          <label className="font-semibold" htmlFor={`resp-${x.id}`}>Sua resposta ou o link do seu trabalho</label>
          <textarea id={`resp-${x.id}`} rows={4} maxLength={5000} value={texto} onChange={(e) => { setTexto(e.target.value); setEstado('') }} className="mt-1 w-full rounded-xl border-2 border-input bg-white p-3 text-base outline-none focus-visible:border-brand-strong" />
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Button type="button" onClick={enviar} disabled={estado === 'enviando'}>{estado === 'enviando' ? 'Enviando…' : 'Entregar'}</Button>
            <span className="text-muted-foreground">{restam === 1 ? 'Última tentativa' : `${restam} tentativas`}</span>
          </div>
          <div aria-live="polite">
            {estado === 'ok' && <p className="mt-2 flex items-center gap-2 font-semibold text-sucesso"><Check className="size-5" aria-hidden="true" />Entrega recebida pelo servidor.</p>}
            {erro && <p role="alert" className="mt-2 text-erro">{erro}</p>}
          </div>
        </div>
      )}
    </section>
  )
}

/** Onde a pessoa estuda: muda as etapas (no celular, as versões para quem não tem computador). */
function OndeEstudo({ exp, trocar, rotulos = false }: { exp: Exp; trocar: (n: Exp) => void; rotulos?: boolean }) {
  const opcoes = [['celular', 'Em casa, no celular', 'Celular', 'No celular', Smartphone], ['presencial', 'Na sala, no computador', 'Sala', 'Na sala', Laptop]] as const
  return (
    <div role="group" aria-label="Onde você está estudando?" className={cn('flex rounded-xl bg-ground p-0.5', rotulos && 'w-full [&>button]:flex-1')}>
      {opcoes.map(([v, nome, curto, medio, I]) => (
        <button key={v} type="button" aria-pressed={exp === v} aria-label={nome} title={nome} onClick={() => trocar(v)}
          className={cn('flex h-11 min-w-11 items-center justify-center gap-2 rounded-[0.625rem] px-2.5 font-semibold transition-colors xl:px-3',
            exp === v ? 'bg-navy text-white shadow-sm' : 'text-muted-foreground hover:text-foreground')}>
          <I className="size-5" aria-hidden="true" /><span className={rotulos ? undefined : 'hidden xl:inline'}>{rotulos ? medio : curto}</span>
        </button>
      ))}
    </div>
  )
}

/** Ajustes de leitura numa janelinha presa ao cabeçalho: texto, contraste e, no celular, onde a pessoa estuda. */
function FerramentasTexto({ onde }: { onde: ReactNode }) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button type="button" variant="outline" className="h-11 min-w-11 px-2.5 xl:px-3" aria-label="Ajustes de leitura: tamanho do texto e contraste">
          <ALargeSmall className="size-5" aria-hidden="true" /><span className="hidden xl:inline">Texto</span>
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={8} collisionPadding={12}
          className="z-50 w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl bg-white p-4 shadow-[0_12px_32px_-8px_rgb(15_41_66/0.28)] outline-none">
          <div className="mb-4 sm:hidden">
            <p className="mb-1.5 text-sm font-semibold text-navy">Onde você está estudando?</p>
            {onde}
          </div>
          <TextSize />
          <Contraste className="mt-3" />
          <Popover.Arrow className="fill-white" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

type SituacaoEtapa = 'concluida' | 'vista' | 'nova'

/** A trilha das etapas: cada etapa é uma tecla. Concluída fica verde; a atual, azul; as próximas, fechadas. */
function Trilha({ etapas, idx, liberada, situacao, praticas, acabou, onIr }: {
  etapas: EtapaAluno[]; idx: number; liberada: number; situacao: (id: string) => SituacaoEtapa
  praticas: Set<string>; acabou: string | null; onIr: (k: number) => void
}) {
  return (
    <ol className="relative">{etapas.map((e, k) => {
      const s = situacao(e.id)
      const fechada = k > liberada
      const atual = k === idx
      const tom = s === 'concluida' ? 'green' : atual ? 'brand' : fechada ? 'off' : 'ink'
      const temPratica = !!e.interacao
      return (
        <li key={e.id} className={cn('relative', k < etapas.length - 1 && 'before:absolute before:top-11 before:bottom-[-0.375rem] before:left-[1.4375rem] before:w-0.5', s === 'concluida' ? 'before:bg-sucesso' : 'before:bg-border')}>
          <button type="button" onClick={() => onIr(k)} disabled={fechada} aria-current={atual ? 'step' : undefined}
            className={cn('relative flex min-h-14 w-full items-center gap-3 rounded-xl px-1.5 py-1.5 text-left transition-colors',
              atual ? 'bg-brand-tint' : fechada ? 'cursor-not-allowed' : 'hover:bg-muted')}>
            <Keycap size="sm" tone={tom} className={cn('w-9 text-[0.9375rem] tabular-nums', tom === 'ink' && 'bg-white text-navy [--key-edge:var(--border)]', acabou === e.id && 'tecla-acende')}>
              {s === 'concluida' ? <Check className="size-4" aria-hidden="true" /> : fechada ? <Lock className="size-3.5" aria-hidden="true" /> : k + 1}
            </Keycap>
            <span className="min-w-0 flex-1">
              <span className={cn('block leading-snug', atual ? 'font-bold text-navy' : fechada ? 'text-muted-foreground' : 'font-semibold')}>{e.titulo}</span>
              <span className="block text-sm text-muted-foreground">
                {e.rotulo ?? tipoEtapaTexto[e.tipo] ?? e.tipo}{e.opcional && ' · opcional'}
                {temPratica && (praticas.has(e.id) ? <span className="font-semibold text-sucesso"> · prática feita</span> : ' · tem prática')}
              </span>
            </span>
            <span className="sr-only">{s === 'concluida' ? 'Concluída.' : fechada ? 'Fechada: conclua as etapas anteriores.' : s === 'vista' ? 'Vista.' : ''}</span>
          </button>
        </li>)
    })}</ol>
  )
}

/** O fim da aula: as teclas de AULA FEITA acendem uma a uma (paradas, para quem pediu menos movimento). */
function AulaFeita() {
  const linha = (palavra: string, tom: 'brand' | 'green', atraso: number) => (
    <span className="flex justify-center gap-1">{palavra.split('').map((l, k) => (
      <span key={k} className="power-on" style={{ '--d': `${atraso + k * 80}ms` } as CSSProperties}><Keycap tone={tom} className="h-12 min-w-11 text-lg sm:h-14 sm:min-w-14">{l}</Keycap></span>
    ))}</span>
  )
  return <p aria-hidden="true" className="flex flex-col gap-1.5 py-2">{linha('AULA', 'brand', 0)}{linha('FEITA', 'green', 360)}</p>
}

export function LeitorEtapas({ dados, cursoTitulo, situacao, atividades, entregas, linkBoletim, listaAulas, acoes, marca, conta }: {
  dados: DadosEstudo; cursoTitulo: string; situacao: SituacaoAula; atividades: Atividade[]; entregas: Entrega[]
  linkBoletim: string; listaAulas: string; acoes: AcoesLeitor
  /** Logotipo no cabeçalho (o portal passa o Logo; a prévia pode deixar vazio). */
  marca?: ReactNode
  /** Menu da conta no cabeçalho. */
  conta?: ReactNode
}) {
  const aula = dados.conteudo
  const [exp, setExp] = useState(expSalva)
  const etapas = useMemo(() => etapasDoAluno(aula, exp), [aula, exp])
  const [idx, setIdx] = useState(() => indiceInicial(etapasDoAluno(aula, expSalva()), dados.ultima_etapa))
  const [progresso, setProgresso] = useState<ProgressoEtapa[]>(dados.progresso)
  const [salvo, setSalvo] = useState<{ estado: 'salvando' | 'salvo' | 'erro'; texto: string } | null>(null)
  const [acao, setAcao] = useState<{ onde: string; erro?: string } | null>(null)
  const [menu, setMenu] = useState(false)
  const [acabou, setAcabou] = useState<string | null>(null)
  const chavePraticas = `ts-praticas:${dados.aula_id}`
  const [praticas, setPraticas] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(lerLocal(chavePraticas) ?? '[]') as string[]) } catch { return new Set() }
  })
  const titulo = useRef<HTMLHeadingElement>(null)
  const vistas = useRef(new Set<string>())
  const navegou = useRef(false)
  const c = contagem(etapas, progresso)
  const liberada = ultimaLiberada(etapas, progresso)
  const atual = etapas[Math.min(idx, etapas.length - 1)]
  const hoje = hojeSP()
  const ultima = idx >= etapas.length - 1
  const comPratica = etapas.filter((e) => e.interacao)
  const praticasFeitas = comPratica.filter((e) => praticas.has(e.id)).length

  /** Registra no servidor; só então atualiza a tela. */
  async function registrar(id: string, concluida: boolean) {
    setSalvo({ estado: 'salvando', texto: concluida ? 'Salvando a conclusão…' : 'Salvando onde você parou…' })
    try {
      await acoes.marcarEtapa(id, concluida)
      const agora = new Date().toISOString()
      setProgresso((p) => {
        const resto = p.filter((x) => x.etapa !== id)
        const antes = p.find((x) => x.etapa === id)
        return [...resto, { etapa: id, vista_em: agora, concluida_em: antes?.concluida_em ?? (concluida ? agora : null) }]
      })
      setSalvo({ estado: 'salvo', texto: concluida ? 'Etapa concluída e salva.' : 'Progresso salvo.' })
      return true
    } catch (e) {
      // Não tira a etapa de "vistas": o efeito abaixo roda a cada renderização e repetiria o pedido sem parar
      // enquanto a internet estiver fora. A nova tentativa vem do botão "Tentar de novo" ou de concluir a etapa.
      setSalvo({ estado: 'erro', texto: erroDoLeitor(e) })
      return false
    }
  }
  function marcarVista(id: string) {
    if (vistas.current.has(id)) return
    vistas.current.add(id)
    void registrar(id, false)
  }
  // A etapa aberta conta como vista (uma vez por etapa nesta visita).
  useEffect(() => { if (atual) marcarVista(atual.id) })
  useEffect(() => { if (navegou.current) titulo.current?.focus({ preventScroll: true }) }, [idx])

  /** Vai para outra etapa. As fechadas (depois da primeira não concluída) não abrem, salvo logo depois de concluir. */
  function ir(i: number, recemConcluida = false) {
    if (i < 0 || i >= etapas.length) return
    if (!recemConcluida && i > liberada) return
    navegou.current = true
    setIdx(i)
    setMenu(false)
    window.scrollTo({ top: 0, behavior: semMovimento() ? 'auto' : 'smooth' })
  }
  async function concluirEContinuar() {
    if (!atual || salvo?.estado === 'salvando') return
    const jaEra = c.situacao(atual.id) === 'concluida'
    const ok = jaEra || await registrar(atual.id, true)
    if (ok && !jaEra) setAcabou(atual.id)
    if (ok && !ultima) ir(idx + 1, true)
  }
  function trocarExp(n: Exp) {
    if (n === exp) return
    const id = atual?.id
    const novas = etapasDoAluno(aula, n)
    guardarLocal(KEY_EXP, n)
    setExp(n)
    setIdx(Math.max(0, novas.findIndex((e) => e.id === id)))
  }
  function praticaCerta(id: string) {
    setPraticas((p) => {
      if (p.has(id)) return p
      const n = new Set(p).add(id)
      guardarLocal(chavePraticas, JSON.stringify([...n]))
      return n
    })
  }
  async function agir(onde: string, f: () => Promise<void>) {
    if (acao && !acao.erro) return
    setAcao({ onde })
    try { await f(); setAcao(null) } catch (e) { setAcao({ onde, erro: erroDoLeitor(e) }) }
  }

  const podePedirPresenca = !situacao.presenca && (!situacao.data || situacao.data === hoje)
  const questionario = atual?.questionario ? aula.questionarios?.find((q) => q.id === atual.questionario) : undefined
  const atividadeQ = questionario?.atividade ? atividades.find((a) => a.codigo === questionario.atividade) : undefined
  const atividade = atual?.atividade ? atividades.find((a) => a.codigo === atual.atividade) : undefined
  const atividadeC = (aula as AulaPublica & { atividades?: AtividadeConteudo[] }).atividades?.find((a) => a.codigo === atual?.atividade)
  const entregaDe = (id?: string) => entregas.find((e) => e.atividade_id === id)
  const numeroAula = `Aula ${doisDigitos(aula.numero)}`

  /** Cabeçalho da trilha (lateral no computador, gaveta no celular). */
  const resumo = (
    <div className="px-1.5">
      <Link to={listaAulas} className="inline-flex min-h-11 items-center gap-2 font-semibold text-info"><ArrowLeft className="size-5" aria-hidden="true" />Suas aulas</Link>
      <p className="mt-2 font-bold leading-snug text-navy">{aula.titulo}</p>
      <p className="text-sm text-muted-foreground">{cursoTitulo} · {numeroAula}</p>
      <div className="mt-4 flex items-end justify-between gap-3">
        <p><span className="num text-4xl text-navy">{c.concluidas}</span><span className="text-lg font-bold text-muted-foreground">/{c.total}</span><span className="block text-sm text-muted-foreground">etapas concluídas</span></p>
        {comPratica.length > 0 && <p className="text-right"><span className="num text-2xl text-brand-strong">{praticasFeitas}</span><span className="font-bold text-muted-foreground">/{comPratica.length}</span><span className="block text-sm text-muted-foreground">práticas feitas</span></p>}
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label="Etapas concluídas" aria-valuemin={0} aria-valuemax={c.total} aria-valuenow={c.concluidas}>
        <div className="h-full rounded-full bg-sucesso transition-[width] duration-500" style={{ width: `${c.porcentagem}%` }} />
      </div>
    </div>
  )
  const trilha = <Trilha etapas={etapas} idx={idx} liberada={liberada} situacao={c.situacao} praticas={praticas} acabou={acabou} onIr={(k) => ir(k)} />

  return (
    <div className="min-h-dvh bg-ground text-[1.0625rem]">
      <header className="sticky top-0 z-30 bg-white shadow-[0_1px_0_rgb(15_41_66/0.08),0_6px_16px_-10px_rgb(15_41_66/0.25)]">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-1.5 px-3 sm:gap-3 sm:px-5 lg:h-[4.5rem]">
          {/* O logotipo aparece sempre, também no celular: quem fotografa a tela leva a marca junto. */}
          {marca && <div className="shrink-0 [&_img]:h-6 min-[24rem]:[&_img]:h-7 lg:[&_img]:h-9">{marca}</div>}
          <div className="mx-1 hidden h-9 w-px shrink-0 bg-border md:block" aria-hidden="true" />
          <div className="hidden min-w-0 flex-1 leading-tight md:block">
            <p className="truncate text-[0.8125rem] font-semibold tracking-wide text-brand-strong uppercase">{cursoTitulo} · {numeroAula}</p>
            <p className="truncate font-bold text-navy">{aula.titulo}</p>
          </div>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <Button type="button" variant="outline" className="h-11 gap-1.5 px-2.5 lg:hidden" onClick={() => setMenu(true)} aria-label={`Etapas da aula: etapa ${idx + 1} de ${etapas.length}`}>
              <ListOrdered className="size-5" aria-hidden="true" /><span className="hidden sm:inline">Etapas</span><span className="font-bold tabular-nums">{idx + 1}/{etapas.length}</span>
            </Button>
            <div className="hidden sm:block"><OndeEstudo exp={exp} trocar={trocarExp} /></div>
            <FerramentasTexto onde={<OndeEstudo exp={exp} trocar={trocarExp} rotulos />} />
            {conta}
          </div>
        </div>
        <div className="h-1 bg-brand-tint" aria-hidden="true"><div className="h-full bg-brand transition-[width] duration-500" style={{ width: `${c.porcentagem}%` }} /></div>
      </header>

      <Sheet open={menu} onOpenChange={setMenu}>
        <SheetContent side="left" className="w-[min(24rem,90vw)] gap-0 overflow-y-auto bg-white p-3 pt-4">
          <SheetTitle className="sr-only">Etapas da aula</SheetTitle>
          <SheetDescription className="sr-only">Toque numa etapa aberta para ir até ela.</SheetDescription>
          {resumo}
          <div className="mt-5">{trilha}</div>
        </SheetContent>
      </Sheet>

      <div className="mx-auto grid max-w-7xl lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-10 lg:px-5">
        <aside className="hidden lg:block" aria-label="Etapas da aula">
          <div className="sticky top-[4.75rem] max-h-[calc(100dvh-4.75rem)] overflow-y-auto py-8 pr-1">
            {resumo}
            <div className="mt-6">{trilha}</div>
          </div>
        </aside>

        <main id="conteudo" className="min-w-0 px-3 pt-5 sm:px-5 lg:px-0 lg:pt-8">
          <div className="mx-auto max-w-3xl">
            <h1 className="text-2xl text-balance text-navy md:text-3xl">{aula.titulo}</h1>
            <p className="mt-1 text-muted-foreground">
              {cursoTitulo} · {numeroAula} · <span className="font-semibold text-foreground">{estadoTexto[situacao.estado]}</span>{situacao.data && <> · encontro de {dia(situacao.data)}</>}
            </p>

            <section aria-label="Presença" className="mt-4 flex flex-col gap-3 rounded-xl bg-white p-3 pl-4 sm:flex-row sm:items-center">
              <CalendarCheck className="hidden size-6 shrink-0 text-brand-strong sm:block" aria-hidden="true" />
              {situacao.presenca ? <p className="font-semibold">{presencaTexto[situacao.presenca]}{situacao.solicitada_em && <span className="font-normal text-muted-foreground"> · pedido em {diaHora(situacao.solicitada_em)}</span>}</p>
                : podePedirPresenca ? <><p className="flex-1">Está no encontro? Confirme a sua presença. O professor valida depois.</p><Button type="button" onClick={() => agir('presenca', acoes.confirmarPresenca)} disabled={acao?.onde === 'presenca' && !acao.erro}><Check aria-hidden="true" />{acao?.onde === 'presenca' && !acao.erro ? 'Registrando…' : 'Confirmar presença'}</Button></>
                : situacao.data && situacao.data > hoje ? <p className="text-muted-foreground">A presença abre no dia do encontro, {dia(situacao.data)}.</p>
                : <p className="flex gap-2"><AlertTriangle className="mt-1 size-5 shrink-0 text-atencao" aria-hidden="true" />O encontro passou sem presença registrada. Fale com o professor sobre a reposição.</p>}
              {acao?.onde === 'presenca' && acao.erro && <p role="alert" className="text-erro">{acao.erro}</p>}
            </section>

            {!atual ? <p className="mt-6 text-lg">Esta aula ainda não tem etapas para {exp === 'celular' ? 'o celular' : 'a sala'}.</p> : (
              <article key={`${exp}-${atual.id}`} className="etapa-entra mt-5 rounded-2xl bg-white p-5 shadow-[0_1px_2px_rgb(15_41_66/0.06),0_12px_28px_-16px_rgb(15_41_66/0.22)] md:p-8" aria-labelledby="etapa-titulo">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 id="etapa-titulo" ref={titulo} tabIndex={-1} className="scroll-mt-24 text-2xl text-balance md:text-3xl">{atual.titulo}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">Etapa {idx + 1} de {etapas.length} · {atual.rotulo ?? tipoEtapaTexto[atual.tipo] ?? atual.tipo}{atual.opcional && ' · opcional'}</p>
                  </div>
                  <Ouvir texto={atual.texto_falado ?? atual.texto ?? ''} />
                </div>
                {atual.alternativa && <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><Smartphone className="size-4" aria-hidden="true" />Versão para quem está no celular</p>}
                {atual.soLaboratorio && <Aviso tom="info" icone={<Laptop className="mt-0.5 size-5 shrink-0 text-info" aria-hidden="true" />}><p className="font-semibold">Esta etapa é feita no computador da sala.</p><p>Sem computador em casa? Combine com o professor um horário no laboratório. Você não perde nota.</p></Aviso>}
                {atual.texto && <Markdown texto={atual.texto} className="mt-4 max-w-[68ch] leading-relaxed" />}
                {atual.recurso && <Imagem key={atual.id} id={atual.recurso} aula={aula} recursos={dados.recursos} urlRecurso={acoes.urlRecurso}
                  toque={atual.interacao?.modo === 'tocar_na_imagem' ? { i: atual.interacao, alternativa: atual.alternativa_celular?.texto, onCerto: () => praticaCerta(atual.id) } : undefined} />}
                {atual.video && <Video v={atual.video} titulo={atual.titulo} />}
                {atual.interacao && atual.interacao.modo !== 'tocar_na_imagem' && <Pratica key={`${exp}-${atual.id}`} i={atual.interacao} chave={`${dados.aula_id}:${atual.id}`} feita={praticas.has(atual.id)} onCerto={() => praticaCerta(atual.id)} />}
                {atual.codigo && <figure className="mt-6"><figcaption className="text-sm font-semibold text-muted-foreground">Exemplo em {atual.codigo.linguagem}</figcaption><pre className="mt-1 overflow-x-auto rounded-xl bg-navy p-4 text-sm text-white"><code>{atual.codigo.exemplo}</code></pre>
                  {atual.codigo.resultado_esperado && <details className="mt-2"><summary className="min-h-11 cursor-pointer py-2 font-semibold text-info">Resultado esperado</summary><pre className="overflow-x-auto rounded-xl bg-muted p-3 text-sm whitespace-pre-wrap">{atual.codigo.resultado_esperado}</pre></details>}</figure>}
                {atual.votacao && <Aviso tom="info"><p className="font-semibold">{atual.votacao.pergunta}</p><ul className="mt-2 list-disc pl-5">{atual.votacao.opcoes.map((o) => <li key={o}>{o}</li>)}</ul><p className="mt-2 text-sm">A votação acontece na sala, sem nota e sem nome.</p></Aviso>}
                {atual.simulador && <Aviso tom="info"><p>O simulador desta etapa abre na sala.{atual.simulador.meta ? ` Objetivo: ${atual.simulador.meta}` : ''}</p></Aviso>}
                {questionario && <Questionario key={questionario.id} q={questionario} atividade={atividadeQ} entrega={entregaDe(atividadeQ?.id)} responder={acoes.responder} />}
                {atividade && <AtividadeCartao key={atividade.id} x={atividade} conteudo={atividadeC} entrega={entregaDe(atividade.id)} exp={exp} data={situacao.data} entregar={acoes.entregar} />}
                {atual.dica && <aside className="mt-6 rounded-xl border border-info bg-info-tint p-4"><p className="font-semibold">Dica</p><p>{atual.dica}</p></aside>}

                {ultima && (
                  <section className="mt-8 border-t pt-6 text-center" aria-label="Fim da aula">
                    {situacao.concluida_em ? <>
                      <AulaFeita />
                      <p className="mt-3 flex items-center justify-center gap-2 text-lg font-semibold text-sucesso"><Check aria-hidden="true" />Você marcou esta aula como feita em {diaHora(situacao.concluida_em)}.</p>
                      <p className="mt-1 text-muted-foreground">{c.total} etapas{comPratica.length ? ` e ${praticasFeitas} de ${comPratica.length} práticas` : ''}. A próxima aula aparece em Suas aulas quando for liberada.</p>
                    </> : c.tudo ? <>
                      <p className="text-xl font-bold text-navy">Você chegou ao fim da aula!</p>
                      <p className="mt-1 text-muted-foreground">Marque a aula como feita. A conclusão também depende da presença validada e das entregas obrigatórias.</p>
                      {comPratica.length > praticasFeitas && <p className="mt-1 text-muted-foreground">Ainda dá tempo de fazer {comPratica.length - praticasFeitas === 1 ? 'a prática que ficou' : `as ${comPratica.length - praticasFeitas} práticas que ficaram`} para trás.</p>}
                      <Button type="button" size="lg" className="mt-4" onClick={() => agir('concluir', acoes.concluirAula)} disabled={acao?.onde === 'concluir' && !acao.erro}><Check aria-hidden="true" />{acao?.onde === 'concluir' && !acao.erro ? 'Registrando…' : 'Marcar aula como feita'}</Button>
                    </> : <p className="text-muted-foreground">Faltam {c.total - c.concluidas} etapas para marcar a aula como feita. Abra o menu de etapas para voltar a elas.</p>}
                    {acao?.onde === 'concluir' && acao.erro && <p role="alert" className="mt-2 text-erro">{acao.erro}</p>}
                    <div className="mt-5 flex flex-wrap justify-center gap-3">
                      <Button asChild variant="outline"><Link to={linkBoletim}><FileText aria-hidden="true" />Ver boletim</Link></Button>
                      <Button asChild variant="outline"><Link to={listaAulas}><List aria-hidden="true" />Suas aulas</Link></Button>
                    </div>
                  </section>
                )}
              </article>
            )}

            {atual && <p className="sr-only" aria-live="polite">Etapa {idx + 1} de {etapas.length}: {atual.titulo}</p>}

            {atual && (
              <nav aria-label="Entre etapas" className="pad-safe sticky bottom-0 z-20 -mx-3 mt-6 border-t bg-white sm:-mx-5 lg:mx-0 lg:rounded-t-2xl lg:border-x">
                <div className="flex flex-col gap-1 px-3 py-2 sm:px-5">
                  <p aria-live="polite" className={cn('min-h-5 text-sm', salvo?.estado === 'erro' ? 'font-semibold text-erro' : 'text-muted-foreground')}>
                    {salvo?.estado === 'salvo' && <Check className="mr-1 inline size-4 text-sucesso" aria-hidden="true" />}{salvo?.texto}
                    {salvo?.estado === 'erro' && <button type="button" className="ml-2 min-h-11 underline" onClick={() => void registrar(atual.id, c.situacao(atual.id) === 'concluida')}>Tentar de novo</button>}
                  </p>
                  <div className="grid grid-cols-[auto_1fr] gap-2">
                    <Button type="button" variant="outline" size="lg" onClick={() => ir(idx - 1)} disabled={idx === 0} aria-label="Etapa anterior"><ArrowLeft aria-hidden="true" /><span className="max-sm:sr-only">Anterior</span></Button>
                    {ultima && c.situacao(atual.id) === 'concluida'
                      ? <Button type="button" size="lg" variant="secondary" disabled><Check aria-hidden="true" />Última etapa concluída</Button>
                      : <Button type="button" size="lg" onClick={concluirEContinuar} disabled={salvo?.estado === 'salvando'}>{c.situacao(atual.id) === 'concluida' ? 'Continuar' : ultima ? 'Concluir etapa' : 'Concluir e continuar'}<ArrowRight aria-hidden="true" /></Button>}
                  </div>
                </div>
              </nav>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
