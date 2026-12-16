import { useEffect, useState } from 'react'
import { Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Keycap } from '@/components/brand'
import { AppHeading, Choice, Panel, ProgressBar, SelectField } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { courses } from '@/data/courses'
import { fronts, launch, type Group } from '@/data/tracking'
import { cn } from '@/lib/utils'

const views = ['Frentes do projeto', 'Produção das aulas', 'Antes das aulas'] as const
const stages = ['A fazer', 'Em produção', 'Pronta'] as const
type Saved = Record<string, string>

/** Andamento salvo no próprio navegador: nesta fase não há banco de dados. */
function useSaved(key: string) {
  const [data, setData] = useState<Saved>(() => {
    try { return JSON.parse(localStorage.getItem(key) ?? '{}') as Saved } catch { return {} }
  })
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(data)) } catch { /* sem armazenamento, vale só nesta visita */ }
  }, [key, data])
  return [data, setData] as const
}

const taskId = (g: Group, i: number) => `${g.id}.${i}`
const lessonId = (slug: string, i: number) => `${slug}.${i}`

function TaskGroups({ groups, done, toggle, pending }: { groups: Group[]; done: Saved; toggle: (id: string) => void; pending: boolean }) {
  return (
    <ul className="grid gap-5 md:grid-cols-2">
      {groups.map((g) => {
        const n = g.tasks.filter((_, i) => done[taskId(g, i)]).length
        const all = n === g.tasks.length
        return (
          <li key={g.id}>
            <Panel title={g.title} className="h-full" action={<span className={cn('font-bold tabular-nums', all && 'text-green-strong')}>{n} de {g.tasks.length}</span>}>
              <ProgressBar value={Math.round((n / g.tasks.length) * 100)} label={`Andamento de ${g.title}`} className="mb-3 h-2" tone={all ? 'bg-green' : 'bg-brand'} />
              {pending && all ? <p className="py-2 text-muted-foreground">Nada pendente.</p> : (
                <ul>
                  {g.tasks.map((t, i) => {
                    const id = taskId(g, i)
                    if (pending && done[id]) return null
                    return (
                      <li key={id}>
                        <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg py-1.5 hover:bg-muted">
                          <input type="checkbox" checked={!!done[id]} onChange={() => toggle(id)} className="size-5 shrink-0 accent-green" />
                          <span className={cn(done[id] && 'text-muted-foreground line-through')}>{t}</span>
                        </label>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Panel>
          </li>
        )
      })}
    </ul>
  )
}

export function Tracking() {
  const [view, setView] = useState<(typeof views)[number]>('Frentes do projeto')
  const [tasks, setTasks] = useSaved('ts2027.tarefas')
  const [lessons, setLessons] = useSaved('ts2027.aulas')
  const [pending, setPending] = useState(false)
  const [short, setShort] = useState(courses[0].short)

  const isLessons = view === 'Produção das aulas'
  const groups = view === 'Antes das aulas' ? launch : fronts
  const ids = isLessons
    ? courses.flatMap((c) => c.weeks.map((_, i) => lessonId(c.slug, i)))
    : groups.flatMap((g) => g.tasks.map((_, i) => taskId(g, i)))
  const done = ids.filter((id) => (isLessons ? lessons[id] === 'Pronta' : tasks[id])).length
  const doing = isLessons ? ids.filter((id) => lessons[id] === 'Em produção').length : 0
  const course = courses.find((c) => c.short === short) ?? courses[0]
  const ready = course.weeks.filter((_, i) => lessons[lessonId(course.slug, i)] === 'Pronta').length

  const toggle = (id: string) => setTasks((t) => {
    const next = { ...t }
    if (next[id]) delete next[id]
    else next[id] = 'feita'
    return next
  })

  const copy = async () => {
    const lines = isLessons
      ? courses.flatMap((c) => [`\n## ${c.title}`, ...c.weeks.map(([l, d], i) => {
          const st = lessons[lessonId(c.slug, i)] ?? 'A fazer'
          return `- [${st === 'Pronta' ? 'x' : ' '}] Semana ${i + 1}: ${l} (entrega: ${d}). ${st}`
        })])
      : groups.flatMap((g) => [`\n## ${g.title}`, ...g.tasks.map((t, i) => `- [${tasks[taskId(g, i)] ? 'x' : ' '}] ${t}`)])
    try {
      await navigator.clipboard.writeText(`# Tech Solidário 2027: ${view}\n${done} de ${ids.length} concluídas\n${lines.join('\n')}`)
      toast('Lista copiada', { description: 'Cole onde precisar, por exemplo no ChatGPT.' })
    } catch {
      toast('Não foi possível copiar', { description: 'O navegador bloqueou o acesso à área de transferência.' })
    }
  }

  const clear = () => {
    const before = isLessons ? lessons : tasks
    const set = isLessons ? setLessons : setTasks
    set(Object.fromEntries(Object.entries(before).filter(([id]) => !ids.includes(id))))
    toast('Marcações apagadas', { action: { label: 'Desfazer', onClick: () => set(before) } })
  }

  return (
    <>
      <AppHeading title="Acompanhamento" lead="O andamento real do projeto. As marcações ficam salvas só neste navegador." action={<Button variant="outline" onClick={copy}><Copy aria-hidden="true" />Copiar lista</Button>} />
      <Choice label="O que acompanhar" options={views} value={view} onChange={setView} />

      <section className="mt-5 rounded-xl bg-navy p-5 text-white md:p-6" aria-label="Resumo">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <p className="flex items-end gap-3" aria-live="polite">
            <span className="num text-[2.75rem]">{done}</span>
            <span className="pb-0.5 text-lg">de {ids.length} {isLessons ? 'aulas prontas' : 'tarefas concluídas'}{doing > 0 && `, ${doing} em produção`}</span>
          </p>
          {!isLessons && (
            <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
              <input type="checkbox" checked={pending} onChange={(e) => setPending(e.target.checked)} className="size-5 accent-brand" />Mostrar só o que falta
            </label>
          )}
        </div>
        <ProgressBar value={Math.round((done / ids.length) * 100)} label="Andamento geral" className="mt-4" track="bg-white/25" tone="bg-white" />
      </section>

      <div className="mt-6">
        {isLessons ? (
          <>
            <p className="mb-5 max-w-3xl text-muted-foreground">O conteúdo é escrito no ChatGPT. Comece pelas semanas 1 a 4 de cada curso, que precisam estar prontas na abertura das turmas.</p>
            <Choice label="Curso" options={courses.map((c) => c.short)} value={short} onChange={setShort} className="mb-5" />
            <Panel title={course.title} note={`Projeto final: ${course.project.title}`} action={<span className="font-bold tabular-nums">{ready} de {course.weeks.length}</span>}>
              <ol className="divide-y">
                {course.weeks.map(([l, d], i) => {
                  const id = lessonId(course.slug, i)
                  const st = lessons[id] ?? 'A fazer'
                  return (
                    <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3">
                      <Keycap size="sm" tone={st === 'Pronta' ? 'green' : st === 'Em produção' ? 'brand' : 'off'}>{i + 1}</Keycap>
                      <div className="min-w-0 flex-1 basis-56">
                        <p className="font-semibold">{l}</p>
                        <p className="text-[0.9375rem] text-muted-foreground">Entrega: {d}</p>
                      </div>
                      <SelectField hideLabel label={`Situação da semana ${i + 1}: ${l}`} options={[...stages]} value={st} onChange={(e) => { const v = e.target.value; setLessons((s) => ({ ...s, [id]: v })) }} className="w-44 max-sm:w-full" />
                    </li>
                  )
                })}
              </ol>
            </Panel>
          </>
        ) : <TaskGroups groups={groups} done={tasks} toggle={toggle} pending={pending} />}
      </div>
      <Button variant="ghost" className="mt-6" onClick={clear} disabled={!ids.some((id) => (isLessons ? lessons[id] : tasks[id]))}>Limpar marcações desta lista</Button>
    </>
  )
}
