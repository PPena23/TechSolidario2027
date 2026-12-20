import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Bold, Check, Eye, FileUp, Heading2, Image, Italic, List, ListOrdered, MessageSquareQuote, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Field, Panel, TextField } from '@/components/shared'
import { courses } from '@/data/courses'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { supabase } from '@/lib/conta'
import { Markdown } from '@/lib/markdown'
import { cn } from '@/lib/utils'

const CAMPOS = 'id, curso_id, numero, titulo, subtitulo, slug, duracao_presencial, duracao_online, conteudo, entrega, desafio, dicionario, encerramento, youtube_id, material_url, publicada'
type Aula = {
  id: string; curso_id: string; numero: number; titulo: string; subtitulo: string | null; slug: string | null
  duracao_presencial: number | null; duracao_online: number | null; conteudo: string | null; entrega: string | null
  desafio: string | null; dicionario: string | null; encerramento: string | null; youtube_id: string | null; material_url: string | null; publicada: boolean
}
type Questao = { enunciado: string; alternativas: string[]; correta: number; conta_nota: boolean }
type Edicao = Omit<Aula, 'youtube_id' | 'duracao_presencial' | 'duracao_online'> & { video: string; duracao_presencial: string; duracao_online: string }

/** Aceita o link do YouTube em qualquer formato comum, ou só o código de 11 letras. */
function codigoYoutube(v: string): string | null {
  const s = v.trim()
  if (!s) return ''
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s
  const m = s.match(/(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live)\/)([A-Za-z0-9_-]{11})/)
  return m ? m[1] : null
}
const slugDe = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const paraEdicao = (a: Aula): Edicao => ({ ...a, video: a.youtube_id ? `https://youtu.be/${a.youtube_id}` : '', duracao_presencial: a.duracao_presencial?.toString() ?? '', duracao_online: a.duracao_online?.toString() ?? '' })
const vazio = (s: string | null | undefined) => (s ?? '').trim() || null
const minutos = (s: string) => (s.trim() ? Number(s) : null)

/** Confere uma edição antes de gravar. Devolve os erros por campo. */
function conferir(e: Edicao, outras: Aula[], questoes: Questao[]) {
  const erros: Record<string, string> = {}
  if (!e.titulo.trim()) erros.titulo = 'Dê um título à aula.'
  else if (outras.some((a) => a.titulo.trim().toLowerCase() === e.titulo.trim().toLowerCase())) erros.titulo = 'Já existe uma aula com esse título neste curso.'
  if (e.slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.slug)) erros.slug = 'Use só letras minúsculas, números e hífen. Exemplo: conhecendo-o-computador'
  else if (e.slug && outras.some((a) => a.slug === e.slug)) erros.slug = 'Outra aula deste curso já usa esse endereço.'
  for (const k of ['duracao_presencial', 'duracao_online'] as const) {
    const n = minutos(e[k]); if (n !== null && (!Number.isInteger(n) || n < 0 || n > 600)) erros[k] = 'Informe os minutos, de 0 a 600.'
  }
  if (codigoYoutube(e.video) === null) erros.video = 'Não reconheci esse link. Cole o endereço do vídeo como aparece no YouTube.'
  if (e.material_url && !/^https:\/\//.test(e.material_url)) erros.material = 'O link precisa começar com https://'
  questoes.forEach((q, i) => {
    if (!q.enunciado.trim() || q.alternativas.filter((x) => x.trim()).length < 2 || !q.alternativas[q.correta]?.trim()) erros[`q${i}`] = 'Escreva a pergunta, pelo menos duas alternativas e marque a certa.'
  })
  return erros
}

type Importada = Partial<Aula> & { titulo: string; questoes: Questao[] }
/** Lê o arquivo JSON de importação: uma aula, uma lista de aulas ou { aulas: [...] }. */
function lerImportacao(texto: string): { aulas: Importada[]; erro?: string } {
  let dado: unknown
  try { dado = JSON.parse(texto) } catch { return { aulas: [], erro: 'O arquivo não é um JSON válido.' } }
  const lista = Array.isArray(dado) ? dado : dado && typeof dado === 'object' && Array.isArray((dado as { aulas?: unknown }).aulas) ? (dado as { aulas: unknown[] }).aulas : [dado]
  const aulas: Importada[] = []
  for (const [i, bruto] of lista.entries()) {
    if (!bruto || typeof bruto !== 'object') return { aulas: [], erro: `Item ${i + 1}: não é uma aula.` }
    const o = bruto as Record<string, unknown>
    const txt = (k: string) => (typeof o[k] === 'string' ? (o[k] as string) : typeof o[k] === 'number' ? String(o[k]) : null)
    const titulo = txt('titulo')?.trim()
    if (!titulo) return { aulas: [], erro: `Item ${i + 1}: falta o título.` }
    const video = codigoYoutube(txt('youtube') ?? txt('video') ?? txt('youtube_id') ?? '')
    if (video === null) return { aulas: [], erro: `Item ${i + 1}: link do YouTube não reconhecido.` }
    const material = txt('material') ?? txt('material_url')
    if (material && !/^https:\/\//.test(material)) return { aulas: [], erro: `Item ${i + 1}: o link do material precisa começar com https://` }
    const questoes: Questao[] = []
    for (const [j, q] of (Array.isArray(o.questoes) ? o.questoes : []).entries()) {
      const r = (q ?? {}) as Record<string, unknown>
      const alt = Array.isArray(r.alternativas) ? r.alternativas.map(String) : []
      const correta = Number(r.correta)
      if (typeof r.enunciado !== 'string' || alt.length < 2 || alt.length > 6 || !Number.isInteger(correta) || correta < 0 || correta >= alt.length) return { aulas: [], erro: `Item ${i + 1}, pergunta ${j + 1}: precisa de enunciado, 2 a 6 alternativas e "correta" com o número da alternativa certa (a primeira é 0).` }
      questoes.push({ enunciado: r.enunciado, alternativas: alt, correta, conta_nota: r.conta_nota !== false })
    }
    const num = o.numero === undefined || o.numero === null ? undefined : Number(o.numero)
    if (num !== undefined && (!Number.isInteger(num) || num < 0 || num > 60)) return { aulas: [], erro: `Item ${i + 1}: o número da aula vai de 0 a 60.` }
    const dur = (k: string) => { const n = o[k] == null || o[k] === '' ? null : Number(o[k]); return n !== null && Number.isInteger(n) && n >= 0 && n <= 600 ? n : null }
    const slug = txt('slug') ?? slugDe(titulo)
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return { aulas: [], erro: `Item ${i + 1}: o slug "${slug}" só pode ter letras minúsculas, números e hífen.` }
    aulas.push({
      numero: num, titulo, subtitulo: txt('subtitulo'), slug, duracao_presencial: dur('duracao_presencial'), duracao_online: dur('duracao_online'),
      conteudo: txt('conteudo'), entrega: txt('atividade') ?? txt('entrega'), desafio: txt('desafio'), dicionario: txt('dicionario'), encerramento: txt('encerramento'),
      youtube_id: video || null, material_url: material, questoes,
    })
  }
  return { aulas }
}

/** Caixa de texto com botões que escrevem o Markdown no lugar do cursor. */
function EditorTexto({ label, hint, value, onChange, linhas = 10 }: { label: string; hint?: string; value: string; onChange: (v: string) => void; linhas?: number }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const id = `ed-${slugDe(label)}`
  const aplicar = (antes: string, depois = '', linha = false) => {
    const t = ref.current; if (!t) return
    const [a, b] = [t.selectionStart, t.selectionEnd]
    const ini = linha ? value.lastIndexOf('\n', a - 1) + 1 : a
    onChange(linha ? value.slice(0, ini) + antes + value.slice(ini) : value.slice(0, a) + antes + value.slice(a, b) + depois + value.slice(b))
    requestAnimationFrame(() => { t.focus(); const p = b + antes.length; t.setSelectionRange(p, p) })
  }
  const imagem = () => {
    const u = window.prompt('Endereço da imagem (começa com https://)')
    if (!u) return
    if (!/^https:\/\//.test(u)) { toast.error('O endereço da imagem precisa começar com https://'); return }
    aplicar(`![${window.prompt('Descreva a imagem em poucas palavras') ?? ''}](${u})`)
  }
  const b = (rotulo: string, icone: ReactNode, fn: () => void) => <Button type="button" variant="ghost" size="icon-sm" aria-label={rotulo} title={rotulo} onClick={fn}>{icone}</Button>
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      {hint && <p className="-mt-1 mb-2 text-[0.9375rem] text-muted-foreground">{hint}</p>}
      <div className="rounded-lg border border-input bg-white focus-within:ring-2 focus-within:ring-ring">
        <div className="flex flex-wrap gap-1 border-b p-1" role="toolbar" aria-label={`Formatar ${label}`}>
          {b('Título', <Heading2 aria-hidden="true" />, () => aplicar('## ', '', true))}
          {b('Negrito', <Bold aria-hidden="true" />, () => aplicar('**', '**'))}
          {b('Itálico', <Italic aria-hidden="true" />, () => aplicar('*', '*'))}
          {b('Lista', <List aria-hidden="true" />, () => aplicar('- ', '', true))}
          {b('Lista numerada', <ListOrdered aria-hidden="true" />, () => aplicar('1. ', '', true))}
          {b('Destaque', <MessageSquareQuote aria-hidden="true" />, () => aplicar('> ', '', true))}
          {b('Imagem', <Image aria-hidden="true" />, imagem)}
        </div>
        <textarea id={id} ref={ref} rows={linhas} value={value} onChange={(e) => onChange(e.target.value)} className="block w-full resize-y rounded-b-lg px-3.5 py-3 text-base outline-none" />
      </div>
    </div>
  )
}

const Erro = ({ msg }: { msg?: string }) => (msg ? <p role="alert" className="mt-1.5 text-[0.9375rem] text-destructive">{msg}</p> : null)

/** A aula como o aluno vai ver: a mesma tela de aula do portal (vídeo, passos, material e lista de aulas). */
function Previa({ e, questoes, aulas, cursoTitulo, foto }: { e: Edicao; questoes: Questao[]; aulas: Aula[]; cursoTitulo: string; foto?: string }) {
  const [resp, setResp] = useState<Record<number, number>>({})
  const [conferido, setConferido] = useState(false)
  const yt = codigoYoutube(e.video)
  const bloco = (titulo: string, texto: string | null) => vazio(texto) && <Panel title={titulo} className="mt-6"><Markdown texto={texto!} className="-mt-4" /></Panel>
  const contam = questoes.filter((q) => q.conta_nota)
  const acertos = questoes.filter((q, i) => q.conta_nota && resp[i] === q.correta).length
  const dur = [e.duracao_presencial && `${e.duracao_presencial} min na sala`, e.duracao_online && `${e.duracao_online} min online`].filter(Boolean).join(' · ')
  return (
    <div className="bg-ground px-4 py-6 text-[1.0625rem] md:px-8 md:py-8">
      <header className="mb-7">
        <p className="mb-3 font-semibold text-brand-strong">← Voltar para o curso</p>
        <h1 className="text-3xl md:text-4xl">{e.titulo}</h1>
        <p className="mt-2 text-lg text-muted-foreground">Aula {e.numero} de {aulas.length}. {cursoTitulo}.{e.subtitulo ? ` ${e.subtitulo}.` : ''}</p>
        {dur && <p className="mt-1 text-muted-foreground">{dur}</p>}
      </header>
      <div className="grid items-start gap-6 xl:grid-cols-[2.1fr_1fr]">
        <div>
          <div className="relative aspect-video overflow-hidden rounded-xl bg-navy">
            {yt ? <iframe className="size-full" src={`https://www.youtube-nocookie.com/embed/${yt}`} title={`Vídeo da aula ${e.numero}`} allowFullScreen />
              : <>{foto && <img src={foto} alt="" className="size-full object-cover opacity-45" />}<span className="absolute inset-0 flex items-center justify-center text-xl font-bold text-white">Esta aula ainda não tem vídeo</span></>}
          </div>
          <div className="mt-5 flex flex-col gap-3 rounded-xl border bg-white p-4 sm:flex-row sm:items-center sm:justify-between md:p-5">
            <p className="text-lg font-semibold">Terminou a aula?</p>
            <Button size="lg" type="button"><Check aria-hidden="true" />Marcar como feita</Button>
          </div>
          {vazio(e.conteudo) && <Panel title="Conteúdo da aula" className="mt-6"><Markdown texto={e.conteudo!} className="-mt-4" /></Panel>}
          {bloco('Atividade prática', e.entrega)}
          {bloco('Desafio extra', e.desafio)}
          {bloco('Dicionário digital', e.dicionario)}
          {questoes.length > 0 && (
            <Panel title="Questionário" className="mt-6">
              <ol className="space-y-6">{questoes.map((q, i) => (
                <li key={i}><fieldset><legend className="text-lg font-semibold">{i + 1}. {q.enunciado}{!q.conta_nota && <span className="font-normal text-muted-foreground"> (não vale nota)</span>}</legend>
                  <div className="mt-2 space-y-2">{q.alternativas.map((a, j) => (
                    <label key={j} className={cn('flex min-h-12 items-center gap-3 rounded-lg border bg-white p-3', conferido && j === q.correta && 'border-emerald-600 bg-emerald-50', conferido && resp[i] === j && j !== q.correta && 'border-destructive bg-red-50')}>
                      <input type="radio" name={`p${i}`} checked={resp[i] === j} onChange={() => { setResp({ ...resp, [i]: j }); setConferido(false) }} className="size-5" />{a}
                    </label>))}</div></fieldset></li>))}
              </ol>
              <div className="mt-5 flex items-center gap-4"><Button type="button" size="lg" onClick={() => setConferido(true)}>Conferir respostas</Button>{conferido && <p aria-live="polite" className="text-lg font-semibold">{acertos} de {contam.length} certas</p>}</div>
            </Panel>
          )}
          {bloco('Encerramento', e.encerramento)}
        </div>
        <div className="space-y-6">
          <Panel title="Material desta aula">
            {e.material_url ? <a href={e.material_url} target="_blank" rel="noreferrer" className="font-semibold text-brand-strong underline underline-offset-4">Abrir o material</a> : <p className="text-muted-foreground">Esta aula não tem material para baixar.</p>}
          </Panel>
          <Panel title="Aulas do curso">
            <ol className="-mx-2">{aulas.map((a) => (
              <li key={a.id} className={cn('flex min-h-12 items-center gap-3 rounded-lg px-3 py-2 leading-snug', a.numero === e.numero && 'bg-brand-tint font-bold')}><span className="w-6 shrink-0 tabular-nums">{a.numero}</span>{a.numero === e.numero ? e.titulo : a.titulo}</li>))}
            </ol>
          </Panel>
        </div>
      </div>
    </div>
  )
}

/** Editor das aulas de um curso: lê e grava as tabelas aulas, questoes e gabaritos do banco. */
export function EditarAulas({ curso, titulo, open, onOpenChange }: { curso: string; titulo: string; open: boolean; onOpenChange: (v: boolean) => void }) {
  const [aulas, setAulas] = useState<Aula[] | null>(null)
  const [erroCarga, setErroCarga] = useState(false)
  const [atual, setAtual] = useState<string | null>(null)
  const [ed, setEd] = useState<Edicao | null>(null)
  const [questoes, setQuestoes] = useState<Questao[]>([])
  const [erros, setErros] = useState<Record<string, string>>({})
  const [ocupado, setOcupado] = useState(false)
  const [previa, setPrevia] = useState(false)
  const [aba, setAba] = useState('dados')
  const arquivo = useRef<HTMLInputElement>(null)

  async function abrir(a: Aula) {
    setAtual(a.id); setEd(paraEdicao(a)); setErros({}); setQuestoes([])
    if (!supabase) return
    const { data } = await supabase.from('questoes').select('id, ordem, enunciado, alternativas, conta_nota, gabaritos(correta)').eq('aula_id', a.id).order('ordem')
    setQuestoes(((data ?? []) as unknown as { enunciado: string; alternativas: string[]; conta_nota: boolean; gabaritos: { correta: number } | null }[])
      .map((q) => ({ enunciado: q.enunciado, alternativas: q.alternativas, conta_nota: q.conta_nota, correta: q.gabaritos?.correta ?? 0 })))
  }
  async function carregar(escolher?: string) {
    if (!supabase) return
    const { data, error } = await supabase.from('aulas').select(CAMPOS).eq('curso_id', curso).order('numero')
    if (error) { setErroCarga(true); return }
    const lista = data as Aula[]
    setAulas(lista)
    const alvo = lista.find((a) => a.id === escolher) ?? lista[0]
    if (alvo) void abrir(alvo)
  }
  useEffect(() => {
    if (!open) return
    setAulas(null); setErroCarga(false); setAba('dados'); setEd(null)
    void carregar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, curso])

  const set = <K extends keyof Edicao>(k: K, v: Edicao[K]) => setEd((e) => (e ? { ...e, [k]: v } : e))
  const aula = aulas?.find((a) => a.id === atual)

  async function gravarQuestoes(aulaId: string, qs: Questao[]) {
    if (!supabase) return 'sem banco'
    const del = await supabase.from('questoes').delete().eq('aula_id', aulaId)
    if (del.error) return del.error.message
    if (!qs.length) return null
    const ins = await supabase.from('questoes').insert(qs.map((q, i) => ({ aula_id: aulaId, ordem: i + 1, enunciado: q.enunciado.trim(), alternativas: q.alternativas, conta_nota: q.conta_nota }))).select('id, ordem')
    if (ins.error) return ins.error.message
    const gab = await supabase.from('gabaritos').insert((ins.data as { id: string; ordem: number }[]).map((r) => ({ questao_id: r.id, correta: qs[r.ordem - 1].correta })))
    return gab.error?.message ?? null
  }

  async function salvar(publicar: boolean) {
    if (!ed || !aula || !supabase || !aulas) return
    const e = conferir(ed, aulas.filter((a) => a.id !== aula.id), questoes)
    setErros(e)
    if (Object.keys(e).length) {
      toast.error('Confira os campos marcados', { description: Object.values(e)[0] })
      setAba(e.titulo || e.slug || e.duracao_presencial || e.duracao_online ? 'dados' : e.video || e.material ? 'conteudo' : 'questionario')
      return
    }
    const limpas = questoes.map((q) => {
      const alt = q.alternativas.map((x) => x.trim()); const certa = alt[q.correta]
      const fica = alt.filter(Boolean); return { ...q, alternativas: fica, correta: Math.max(0, fica.indexOf(certa)) }
    })
    const mudanca = {
      titulo: ed.titulo.trim(), subtitulo: vazio(ed.subtitulo), slug: vazio(ed.slug), duracao_presencial: minutos(ed.duracao_presencial), duracao_online: minutos(ed.duracao_online),
      conteudo: vazio(ed.conteudo), entrega: vazio(ed.entrega), desafio: vazio(ed.desafio), dicionario: vazio(ed.dicionario), encerramento: vazio(ed.encerramento),
      youtube_id: codigoYoutube(ed.video) || null, material_url: vazio(ed.material_url), publicada: publicar, atualizado_em: new Date().toISOString(),
    }
    setOcupado(true)
    const { data, error } = await supabase.from('aulas').update(mudanca).eq('id', aula.id).select('id')
    const erroQ = !error && data?.length ? await gravarQuestoes(aula.id, limpas) : null
    setOcupado(false)
    if (error || !data?.length) { toast.error('A aula não foi salva', { description: error?.message.includes('aulas_slug_unico') ? 'Outra aula deste curso já usa esse endereço.' : error?.message ?? 'Sua conta não tem permissão para alterar aulas.' }); return }
    if (erroQ) toast.error('A aula foi salva, mas o questionário não', { description: erroQ })
    else toast.success(publicar ? `Aula ${aula.numero} salva e publicada` : `Aula ${aula.numero} salva como rascunho`)
    void carregar(aula.id)
  }

  async function novaAula() {
    if (!supabase || !aulas) return
    const numero = Math.max(-1, ...aulas.map((a) => a.numero)) + 1
    if (numero > 60) { toast.error('O curso já tem o número máximo de aulas.'); return }
    setOcupado(true)
    const { data, error } = await supabase.from('aulas').insert({ curso_id: curso, numero, titulo: `Nova aula ${numero}`, publicada: false }).select('id').single()
    setOcupado(false)
    if (error) { toast.error('A aula não foi criada', { description: error.message }); return }
    toast.success(`Aula ${numero} criada como rascunho`)
    void carregar(data.id)
  }

  async function mover(direcao: -1 | 1) {
    if (!supabase || !aulas || !aula) return
    const outra = aulas[aulas.findIndex((a) => a.id === aula.id) + direcao]
    if (!outra) return
    setOcupado(true)
    const { error } = await supabase.from('aulas').upsert([
      { id: aula.id, curso_id: curso, titulo: aula.titulo, numero: outra.numero },
      { id: outra.id, curso_id: curso, titulo: outra.titulo, numero: aula.numero },
    ], { onConflict: 'id' })
    setOcupado(false)
    if (error) { toast.error('A ordem não mudou', { description: error.message }); return }
    toast.success(`"${aula.titulo}" agora é a aula ${outra.numero}`)
    void carregar(aula.id)
  }

  async function importar(file: File) {
    if (!supabase || !aulas) return
    const { aulas: novas, erro } = lerImportacao(await file.text())
    if (erro) { toast.error('Nada foi importado', { description: erro }); return }
    let proximo = Math.max(-1, ...aulas.map((a) => a.numero)) + 1
    const comNumero = novas.map((n) => ({ ...n, numero: n.numero ?? proximo++ }))
    const vistos = new Set<string>()
    for (const n of comNumero) {
      const dup = aulas.some((a) => a.numero === n.numero) ? `a aula ${n.numero} já existe` : aulas.some((a) => a.slug === n.slug) ? `o endereço "${n.slug}" já existe`
        : aulas.some((a) => a.titulo.trim().toLowerCase() === n.titulo.toLowerCase()) ? `já existe a aula "${n.titulo}"` : vistos.has(`n${n.numero}`) || vistos.has(`s${n.slug}`) ? `o arquivo repete a aula ${n.numero}` : ''
      if (dup) { toast.error('Nada foi importado', { description: `Duplicidade: ${dup}. Mude o número no arquivo ou edite a aula que já existe.` }); return }
      vistos.add(`n${n.numero}`); vistos.add(`s${n.slug}`)
    }
    setOcupado(true)
    let feitas = 0, primeira: string | undefined
    for (const n of comNumero) {
      const { questoes: qs, ...campos } = n
      const { data, error } = await supabase.from('aulas').insert({ ...campos, curso_id: curso, publicada: false }).select('id').single()
      if (error) { toast.error(`Parou na aula ${n.numero}`, { description: `${feitas} importadas antes do erro: ${error.message}` }); break }
      primeira ??= data.id
      const eq = await gravarQuestoes(data.id, qs)
      if (eq) toast.error(`Aula ${n.numero}: o questionário não entrou`, { description: eq })
      feitas++
    }
    setOcupado(false)
    if (feitas) toast.success(`${feitas} ${feitas === 1 ? 'aula importada' : 'aulas importadas'} como rascunho`)
    void carregar(primeira)
  }

  const setQ = (i: number, q: Partial<Questao>) => setQuestoes((l) => l.map((x, j) => (j === i ? { ...x, ...q } : x)))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94dvh] gap-0 overflow-y-auto p-6 sm:max-w-4xl md:p-7">
        <DialogTitle className="text-2xl">Aulas de {titulo}</DialogTitle>
        <DialogDescription className="mt-1 text-base">Escolha a aula, altere o que precisar e salve. Os alunos só veem a aula quando ela estiver publicada.</DialogDescription>
        {erroCarga && <p role="alert" className="mt-6 text-destructive">Não foi possível carregar as aulas. Confira a conexão e abra de novo.</p>}
        {!aulas && !erroCarga && <p className="mt-6 text-muted-foreground">Carregando as aulas…</p>}
        {aulas && (
          <>
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <nav aria-label="Escolher aula" className="flex flex-wrap gap-2">
                {aulas.map((a) => (
                  <button key={a.id} type="button" onClick={() => abrir(a)} aria-current={a.id === atual ? 'true' : undefined} aria-label={`Aula ${a.numero}: ${a.titulo}${a.publicada ? ', publicada' : ', rascunho'}`}
                    className={cn('relative h-11 min-w-11 rounded-lg border px-2 text-base font-semibold tabular-nums transition-colors', a.id === atual ? 'border-brand bg-brand text-white' : 'bg-white hover:bg-muted')}>
                    {a.numero}
                    {a.publicada && <span aria-hidden="true" className={cn('absolute top-1 right-1 size-2 rounded-full', a.id === atual ? 'bg-white' : 'bg-emerald-600')} />}
                  </button>
                ))}
              </nav>
              <Button type="button" variant="outline" onClick={novaAula} disabled={ocupado}><Plus aria-hidden="true" />Nova aula</Button>
              <Button type="button" variant="outline" onClick={() => arquivo.current?.click()} disabled={ocupado}><FileUp aria-hidden="true" />Importar JSON</Button>
              <input ref={arquivo} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-label="Arquivo JSON de aulas" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void importar(f) }} />
            </div>
            <p className="mt-2 text-[0.9375rem] text-muted-foreground">O ponto verde marca as aulas publicadas; as outras são rascunho. Aulas importadas entram sempre como rascunho.</p>
          </>
        )}
        {aulas && !aulas.length && <p className="mt-6 text-muted-foreground">Este curso ainda não tem aulas. Use Nova aula ou Importar JSON.</p>}
        {ed && aula && (
          <form onSubmit={(e) => { e.preventDefault(); void salvar(false) }} className="mt-6" noValidate>
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="text-xl">Aula {aula.numero}{aula.numero === 0 && <span className="text-muted-foreground">: acolhida</span>}</h3>
              <span className={cn('rounded-full px-2.5 py-0.5 text-sm font-semibold', aula.publicada ? 'bg-emerald-50 text-emerald-800' : 'bg-muted text-muted-foreground')}>{aula.publicada ? 'Publicada' : 'Rascunho'}</span>
              <span className="ml-auto flex gap-1">
                <Button type="button" variant="ghost" size="sm" onClick={() => mover(-1)} disabled={ocupado || aulas![0].id === aula.id}><ArrowLeft aria-hidden="true" />Antes</Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => mover(1)} disabled={ocupado || aulas![aulas!.length - 1].id === aula.id}>Depois<ArrowRight aria-hidden="true" /></Button>
              </span>
            </div>
            <Tabs value={aba} onValueChange={setAba} className="mt-4">
              <TabsList className="h-auto flex-wrap"><TabsTrigger value="dados">Dados</TabsTrigger><TabsTrigger value="conteudo">Conteúdo</TabsTrigger><TabsTrigger value="atividades">Atividades</TabsTrigger><TabsTrigger value="questionario">Questionário{questoes.length ? ` (${questoes.length})` : ''}</TabsTrigger></TabsList>
              <TabsContent value="dados" className="mt-5 grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2"><Field label="Título da aula" value={ed.titulo} onChange={(e) => set('titulo', e.target.value)} maxLength={120} aria-invalid={erros.titulo ? true : undefined} /><Erro msg={erros.titulo} /></div>
                <Field label="Subtítulo" className="sm:col-span-2" value={ed.subtitulo ?? ''} onChange={(e) => set('subtitulo', e.target.value)} maxLength={200} />
                <div className="sm:col-span-2"><Field label="Slug (endereço da aula)" hint="Letras minúsculas e hífen. Se ficar vazio, é criado a partir do título." value={ed.slug ?? ''} onChange={(e) => set('slug', e.target.value)} onBlur={() => !ed.slug && set('slug', slugDe(ed.titulo))} aria-invalid={erros.slug ? true : undefined} /><Erro msg={erros.slug} /></div>
                <div><Field label="Duração presencial (minutos)" inputMode="numeric" value={ed.duracao_presencial} onChange={(e) => set('duracao_presencial', e.target.value)} aria-invalid={erros.duracao_presencial ? true : undefined} /><Erro msg={erros.duracao_presencial} /></div>
                <div><Field label="Duração online (minutos)" inputMode="numeric" value={ed.duracao_online} onChange={(e) => set('duracao_online', e.target.value)} aria-invalid={erros.duracao_online ? true : undefined} /><Erro msg={erros.duracao_online} /></div>
              </TabsContent>
              <TabsContent value="conteudo" className="mt-5 grid gap-5">
                <EditorTexto label="Conteúdo da aula" hint="Use os botões para títulos, listas, destaques e imagens." value={ed.conteudo ?? ''} onChange={(v) => set('conteudo', v)} linhas={14} />
                <div><Field label="Vídeo no YouTube" hint="Cole o link do vídeo. Pode deixar vazio." value={ed.video} onChange={(e) => set('video', e.target.value)} inputMode="url" aria-invalid={erros.video ? true : undefined} /><Erro msg={erros.video} /></div>
                <div><Field label="Link do material" hint="Apostila, slides ou pasta no Google Drive. Pode deixar vazio." type="url" value={ed.material_url ?? ''} onChange={(e) => set('material_url', e.target.value)} inputMode="url" aria-invalid={erros.material ? true : undefined} /><Erro msg={erros.material} /></div>
              </TabsContent>
              <TabsContent value="atividades" className="mt-5 grid gap-5">
                <EditorTexto label="Atividade prática" hint="A tarefa ou o resultado esperado ao fim da aula." value={ed.entrega ?? ''} onChange={(v) => set('entrega', v)} linhas={6} />
                <EditorTexto label="Desafio extra" hint="Para quem terminar antes. Opcional." value={ed.desafio ?? ''} onChange={(v) => set('desafio', v)} linhas={5} />
                <EditorTexto label="Dicionário digital" hint="Um termo por linha. Exemplo: - **Navegador**: programa que abre sites." value={ed.dicionario ?? ''} onChange={(v) => set('dicionario', v)} linhas={6} />
                <EditorTexto label="Encerramento" hint="O resumo da aula e o que vem na próxima." value={ed.encerramento ?? ''} onChange={(v) => set('encerramento', v)} linhas={5} />
              </TabsContent>
              <TabsContent value="questionario" className="mt-5">
                {!questoes.length && <p className="text-muted-foreground">Esta aula ainda não tem questionário.</p>}
                <ol className="space-y-5">{questoes.map((q, i) => (
                  <li key={i} className="rounded-lg border bg-white p-4">
                    <div className="flex items-start gap-2"><div className="flex-1"><TextField label={`Pergunta ${i + 1}`} value={q.enunciado} onChange={(e) => setQ(i, { enunciado: e.target.value })} className="[&_textarea]:min-h-20" /></div>
                      <Button type="button" variant="ghost" size="icon-sm" className="mt-8" aria-label={`Apagar pergunta ${i + 1}`} onClick={() => setQuestoes((l) => l.filter((_, j) => j !== i))}><Trash2 aria-hidden="true" /></Button></div>
                    <fieldset className="mt-4"><legend className="mb-2 font-semibold">Alternativas: marque a certa</legend>
                      <div className="space-y-2">{q.alternativas.map((a, j) => (
                        <div key={j} className="flex items-center gap-3">
                          <input type="radio" name={`certa${i}`} checked={q.correta === j} onChange={() => setQ(i, { correta: j })} aria-label={`Alternativa ${j + 1} é a certa`} className="size-5" />
                          <input value={a} onChange={(e) => setQ(i, { alternativas: q.alternativas.map((x, k) => (k === j ? e.target.value : x)) })} aria-label={`Alternativa ${j + 1} da pergunta ${i + 1}`} className="h-11 flex-1 rounded-lg border border-input px-3 text-base" />
                          {q.alternativas.length > 2 && <Button type="button" variant="ghost" size="icon-sm" aria-label={`Apagar alternativa ${j + 1}`} onClick={() => setQ(i, { alternativas: q.alternativas.filter((_, k) => k !== j), correta: q.correta > j ? q.correta - 1 : q.correta === j ? 0 : q.correta })}><Trash2 aria-hidden="true" /></Button>}
                        </div>))}</div>
                    </fieldset>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      {q.alternativas.length < 6 ? <Button type="button" variant="ghost" size="sm" onClick={() => setQ(i, { alternativas: [...q.alternativas, ''] })}><Plus aria-hidden="true" />Alternativa</Button> : <span />}
                      <label className="flex items-center gap-3"><Switch checked={!q.conta_nota} onCheckedChange={(v) => setQ(i, { conta_nota: !v })} />Não vale nota</label>
                    </div>
                    <Erro msg={erros[`q${i}`]} />
                  </li>))}</ol>
                <Button type="button" variant="outline" className="mt-4" onClick={() => setQuestoes((l) => [...l, { enunciado: '', alternativas: ['', ''], correta: 0, conta_nota: true }])}><Plus aria-hidden="true" />Nova pergunta</Button>
                <p className="mt-3 text-[0.9375rem] text-muted-foreground">A resposta certa fica guardada só para a equipe. O aluno recebe a correção na hora.</p>
              </TabsContent>
            </Tabs>
            <div className="mt-7 flex flex-wrap justify-end gap-3 border-t pt-5">
              <Button type="button" variant="ghost" onClick={() => setPrevia(true)}><Eye aria-hidden="true" />Ver como aluno</Button>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Fechar</Button>
              <Button type="submit" variant="outline" disabled={ocupado}>{ocupado ? 'Salvando…' : 'Salvar rascunho'}</Button>
              <Button type="button" disabled={ocupado} onClick={() => salvar(true)}>Salvar e publicar</Button>
            </div>
          </form>
        )}
      </DialogContent>
      {ed && (
        <Dialog open={previa} onOpenChange={setPrevia}>
          <DialogContent className="h-dvh max-h-dvh w-screen max-w-none gap-0 overflow-y-auto rounded-none border-0 bg-ground p-0 sm:max-w-none">
            <DialogTitle className="sr-only">Prévia da aula {ed.numero}</DialogTitle>
            <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 bg-navy px-4 py-2.5 text-white md:px-8">
              <DialogDescription className="text-[0.9375rem] text-white">Prévia: é assim que o aluno matriculado vê a aula no portal. Nada foi salvo.</DialogDescription>
              <Button type="button" size="sm" variant="secondary" onClick={() => setPrevia(false)}><ArrowLeft aria-hidden="true" />Voltar ao editor</Button>
            </div>
            <Previa e={ed} questoes={questoes} aulas={aulas ?? []} cursoTitulo={titulo} foto={courses.find((c) => c.slug === curso)?.photo} />
          </DialogContent>
        </Dialog>
      )}
    </Dialog>
  )
}
