import { useEffect, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Field, TextField } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { supabase } from '@/lib/conta'
import { cn } from '@/lib/utils'

type Aula = { id: string; numero: number; titulo: string; entrega: string | null; youtube_id: string | null; material_url: string | null; publicada: boolean }

/** Aceita o link do YouTube em qualquer formato comum, ou só o código de 11 letras. */
function codigoYoutube(v: string): string | null {
  const s = v.trim()
  if (!s) return ''
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s
  const m = s.match(/(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live)\/)([A-Za-z0-9_-]{11})/)
  return m ? m[1] : null
}

/** Editor das aulas de um curso: lê e grava a tabela aulas do banco. */
export function EditarAulas({ curso, titulo, open, onOpenChange }: { curso: string; titulo: string; open: boolean; onOpenChange: (v: boolean) => void }) {
  const [aulas, setAulas] = useState<Aula[] | null>(null)
  const [erroCarga, setErroCarga] = useState(false)
  const [atual, setAtual] = useState(1)
  const [salvando, setSalvando] = useState(false)
  const [erros, setErros] = useState<{ video?: string; material?: string }>({})

  useEffect(() => {
    if (!open || !supabase) return
    let vivo = true
    setAulas(null); setErroCarga(false); setAtual(1); setErros({})
    supabase.from('aulas').select('id, numero, titulo, entrega, youtube_id, material_url, publicada').eq('curso_id', curso).order('numero').then(({ data, error }) => {
      if (!vivo) return
      if (error) setErroCarga(true)
      else setAulas(data as Aula[])
    })
    return () => { vivo = false }
  }, [open, curso])

  const aula = aulas?.find((a) => a.numero === atual)

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!aula || !supabase) return
    const f = new FormData(e.currentTarget)
    const tituloNovo = String(f.get('titulo') ?? '').trim()
    const video = codigoYoutube(String(f.get('video') ?? ''))
    const material = String(f.get('material') ?? '').trim()
    const novosErros: typeof erros = {}
    if (video === null) novosErros.video = 'Não reconheci esse link. Cole o endereço do vídeo como aparece no YouTube.'
    if (material && !/^https:\/\//.test(material)) novosErros.material = 'O link precisa começar com https://'
    setErros(novosErros)
    if (Object.keys(novosErros).length || !tituloNovo) return
    const mudanca = { titulo: tituloNovo, entrega: String(f.get('entrega') ?? '').trim() || null, youtube_id: video || null, material_url: material || null, publicada: f.get('publicada') === 'on' }
    setSalvando(true)
    const { data, error } = await supabase.from('aulas').update(mudanca).eq('id', aula.id).select('id')
    setSalvando(false)
    if (error || !data?.length) {
      toast.error('A aula não foi salva', { description: error?.message ?? 'Sua conta não tem permissão para alterar aulas.' })
      return
    }
    setAulas((lista) => lista?.map((a) => (a.id === aula.id ? { ...a, ...mudanca } : a)) ?? null)
    toast.success(`Aula ${aula.numero} salva`)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] gap-0 overflow-y-auto p-6 sm:max-w-2xl md:p-7">
        <DialogTitle className="text-2xl">Aulas de {titulo}</DialogTitle>
        <DialogDescription className="mt-1 text-base">Escolha a aula, altere o que precisar e salve. Os alunos só veem a aula quando ela estiver publicada.</DialogDescription>
        {erroCarga && <p role="alert" className="mt-6 text-destructive">Não foi possível carregar as aulas. Confira a conexão e abra de novo.</p>}
        {!aulas && !erroCarga && <p className="mt-6 text-muted-foreground">Carregando as aulas…</p>}
        {aulas && !aulas.length && <p className="mt-6 text-muted-foreground">Este curso ainda não tem aulas cadastradas.</p>}
        {aulas && aula && (
          <>
            <nav aria-label="Escolher aula" className="mt-6 grid grid-cols-6 gap-2 sm:grid-cols-12">
              {aulas.map((a) => (
                <button key={a.id} type="button" onClick={() => { setAtual(a.numero); setErros({}) }} aria-current={a.numero === atual ? 'true' : undefined} aria-label={`Aula ${a.numero}: ${a.titulo}${a.publicada ? ', publicada' : ''}`}
                  className={cn('relative h-11 rounded-lg border text-base font-semibold tabular-nums transition-colors', a.numero === atual ? 'border-brand bg-brand text-white' : 'bg-white hover:bg-muted')}>
                  {a.numero}
                  {a.publicada && <span aria-hidden="true" className={cn('absolute top-1 right-1 size-2 rounded-full', a.numero === atual ? 'bg-white' : 'bg-emerald-600')} />}
                </button>
              ))}
            </nav>
            <p className="mt-2 text-[0.9375rem] text-muted-foreground">O ponto verde marca as aulas publicadas.</p>
            <form key={aula.id + String(aula.publicada) + aula.titulo} onSubmit={salvar} className="mt-6 grid gap-5" noValidate>
              <h3 className="text-xl">Aula {aula.numero}</h3>
              <Field label="Título da aula" name="titulo" defaultValue={aula.titulo} required maxLength={120} />
              <TextField label="O que o aluno entrega" name="entrega" defaultValue={aula.entrega ?? ''} hint="A tarefa ou o resultado esperado ao fim da aula." maxLength={1000} />
              <div>
                <Field label="Vídeo no YouTube" name="video" defaultValue={aula.youtube_id ? `https://youtu.be/${aula.youtube_id}` : ''} hint="Cole o link do vídeo. Pode deixar vazio." inputMode="url" aria-invalid={erros.video ? true : undefined} />
                {erros.video && <p role="alert" className="mt-1.5 text-[0.9375rem] text-destructive">{erros.video}</p>}
              </div>
              <div>
                <Field label="Link do material" name="material" type="url" defaultValue={aula.material_url ?? ''} hint="Apostila, slides ou pasta no Google Drive. Pode deixar vazio." inputMode="url" aria-invalid={erros.material ? true : undefined} />
                {erros.material && <p role="alert" className="mt-1.5 text-[0.9375rem] text-destructive">{erros.material}</p>}
              </div>
              <label className="flex items-center justify-between gap-4 rounded-lg border bg-white p-4">
                <span><span className="block font-semibold">Publicada</span><span className="text-[0.9375rem] text-muted-foreground">Liberada para os alunos da turma.</span></span>
                <Switch name="publicada" defaultChecked={aula.publicada} />
              </label>
              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Fechar</Button>
                <Button disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar aula'}</Button>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
