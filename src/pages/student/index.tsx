import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, ArrowRight, Award, Check, Clock, Download, FileText, MonitorPlay, Play, Printer, Table2 } from 'lucide-react'
import { Keycap, Logo } from '@/components/brand'
import { Columns } from '@/components/charts'
import { EnrolmentCard } from '@/components/courses'
import { AppHeading, Choice, demoToast, DemoNote, Empty, Field, LessonKeys, Panel, PanelLink, ProgressBar } from '@/components/shared'
import { TextSize } from '@/components/shared/TextSize'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { achievements, activities, certificates, enrolments, learningLog, materials, pct, points, pointsHistory, ranking, student, weeklyMinutes, type Achievement, type Activity } from '@/data/student'
import { cn } from '@/lib/utils'

const main = enrolments[0]
const lessonUrl = (slug: string, n: number) => `/aluno/cursos/${slug}/aula/${n}`

/* ---------- Peças ---------- */

function ActivityRow({ a }: { a: Activity }) {
  const done = a.when === 'feito'
  return (
    <li className="@container rounded-xl border bg-white p-5"><div className="flex flex-col gap-4 @lg:flex-row @lg:items-center">
      <span className={cn('flex size-12 shrink-0 items-center justify-center rounded-lg @max-lg:hidden', done ? 'bg-green text-white' : 'bg-brand-tint text-brand-deep')} aria-hidden="true">{done ? <Check strokeWidth={3} /> : <FileText />}</span>
      <div className="min-w-0 flex-1">
        <h3 className="text-[1.1875rem] leading-snug">{a.title}</h3>
        {!done && <p className="mt-1">{a.how}</p>}
        <p className="mt-1.5 text-muted-foreground">{a.course}. {a.due}{!done && `. Leva ${a.minutes} minutos`}</p>
      </div>
      {done ? <p className="shrink-0 font-semibold text-green">+{a.points} pontos</p> : <Button variant={a.when === 'hoje' ? 'default' : 'outline'} className="shrink-0" onClick={() => demoToast('A atividade abriria aqui')}>Fazer agora</Button>}
    </div></li>
  )
}

const matIcon: Record<string, typeof FileText> = { PDF: FileText, 'Vídeo': MonitorPlay, Planilha: Table2 }
function MaterialRow({ m }: { m: (typeof materials)[number] }) {
  const Icon = matIcon[m.type]
  return (
    <li className="flex items-center gap-4 py-4">
      <Icon className="size-8 shrink-0 text-brand-strong" strokeWidth={1.75} aria-hidden="true" />
      <div className="min-w-0 flex-1"><p className="leading-snug font-semibold">{m.title}</p><p className="text-muted-foreground">{m.type}, {m.size}</p></div>
      <Button variant="outline" size="sm" className="max-sm:size-11 max-sm:px-0" onClick={() => demoToast(`Abriria: ${m.title}`)} aria-label={`${m.type === 'Vídeo' ? 'Assistir' : 'Baixar'}: ${m.title}`}>
        {m.type === 'Vídeo' ? <Play aria-hidden="true" /> : <Download aria-hidden="true" />}<span className="max-sm:hidden">{m.type === 'Vídeo' ? 'Assistir' : 'Baixar'}</span>
      </Button>
    </li>
  )
}

function AchievementKey({ a, detail }: { a: Achievement; detail?: boolean }) {
  return (
    <li className={cn('flex gap-4', detail ? 'items-center rounded-xl border bg-white p-5' : 'flex-col items-center text-center')}>
      <Keycap tone={a.date ? a.tone : 'off'} size="lg" className={detail ? 'min-w-24' : 'min-w-22'}>{a.keyLabel}</Keycap>
      <div>
        <p className={cn('leading-snug font-semibold', detail && 'text-lg font-bold')}>{a.title}</p>
        {detail && <><p>{a.how}</p><p className={cn('mt-1 text-[0.9375rem]', a.date ? 'font-semibold text-green-strong' : 'text-muted-foreground')}>{a.date ? `Conquistada em ${a.date}` : 'Ainda não conquistada'}</p></>}
      </div>
    </li>
  )
}

/* ---------- Início ---------- */

export function Dashboard() {
  const next = main.done + 1
  return (
    <>
      <h1 className="text-[2rem] md:text-[2.5rem]">Olá, {student.first}!</h1>
      <p className="mt-1.5 text-lg text-muted-foreground">Você já fez {main.done} das {main.course.lessons.length} aulas de {main.course.short}.</p>

      <section className="on-dark mt-6 grid overflow-hidden rounded-xl bg-navy text-white md:grid-cols-[1.5fr_1fr]">
        <div className="p-6 md:p-9">
          <h2 className="text-lg font-semibold tracking-normal text-on-navy [font-stretch:100%]">Continue de onde parou</h2>
          <p className="mt-2 text-[1.75rem] leading-tight font-bold [font-stretch:88%] md:text-[2.125rem]">Aula {next}: {main.course.lessons[next - 1]}</p>
          <p className="mt-2 text-on-navy">{main.course.short}</p>
          <Button asChild size="lg" variant="light" className="mt-7 max-sm:w-full"><Link to={lessonUrl(main.course.slug, next)}><Play aria-hidden="true" /> Começar a aula</Link></Button>
        </div>
        <img src={main.course.photo} alt="" className="h-full max-h-80 w-full object-cover max-md:hidden" />
      </section>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[1.75fr_1fr]">
        <div className="space-y-9">
          <section>
            <div className="mb-4 flex items-center justify-between gap-4"><h2 className="text-2xl">Próximas atividades</h2><PanelLink to="/aluno/atividades">Ver todas</PanelLink></div>
            <ul className="space-y-3">{activities.filter((a) => a.when !== 'feito').slice(0, 2).map((a) => <ActivityRow key={a.id} a={a} />)}</ul>
          </section>
          <section>
            <div className="mb-4 flex items-center justify-between gap-4"><h2 className="text-2xl">Meus cursos</h2><PanelLink to="/aluno/cursos">Ver cursos</PanelLink></div>
            <div className="grid gap-4 md:grid-cols-2">{enrolments.map((e) => <EnrolmentCard key={e.course.slug} e={e} />)}</div>
          </section>
          <Panel title="Aulas recentes" action={<PanelLink to="/aluno/progresso">Ver histórico</PanelLink>}>
            <ul className="divide-y">
              {[main.done, main.done - 1, main.done - 2].map((n) => (
                <li key={n} className="flex items-center gap-4 py-3.5 first:pt-0 last:pb-0">
                  <Keycap size="sm" tone="green"><Check className="size-4" strokeWidth={3} aria-hidden="true" /></Keycap>
                  <p className="flex-1 font-semibold">Aula {n}: {main.course.lessons[n - 1]}</p>
                  <PanelLink to={lessonUrl(main.course.slug, n)}>Rever</PanelLink>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Minhas teclas" action={<PanelLink to="/aluno/progresso">Ver todas</PanelLink>} note={`${achievements.filter((a) => a.date).length} de ${achievements.length} conquistadas`}>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-6">{achievements.slice(1, 5).map((a) => <AchievementKey key={a.keyLabel} a={a} />)}</ul>
          </Panel>
          <Panel title="Materiais para estudar" action={<PanelLink to="/aluno/materiais">Ver todos</PanelLink>}>
            <ul className="-my-4 divide-y">{materials.slice(2, 5).map((m) => <MaterialRow key={m.title} m={m} />)}</ul>
          </Panel>
          <Panel title="Certificado" className="bg-green-tint">
            <p>Seu certificado da <strong>{certificates[0].title}</strong> está pronto.</p>
            <Button asChild variant="outline" className="mt-4"><Link to="/aluno/certificados"><Award aria-hidden="true" />Ver certificado</Link></Button>
          </Panel>
        </div>
      </div>
      <DemoNote className="mt-8">Aluna e dados fictícios de protótipo</DemoNote>
    </>
  )
}

/* ---------- Cursos ---------- */

export function MyCourses() {
  return (
    <>
      <AppHeading title="Meus cursos" lead="Toque em um curso para ver as aulas." />
      <h2 className="mb-4 text-2xl">Em andamento</h2>
      <div className="grid gap-5 md:grid-cols-2">{enrolments.map((e) => <EnrolmentCard key={e.course.slug} e={e} />)}</div>
      <section className="mt-12">
        <h2 className="text-2xl">Cursos que você terminou</h2>
        <div className="mt-4 flex flex-col gap-4 rounded-xl border bg-white p-5 sm:flex-row sm:items-center md:p-6">
          <Keycap tone="green"><Check strokeWidth={3} aria-hidden="true" /></Keycap>
          <div className="flex-1"><h3 className="text-xl">{certificates[0].title}</h3><p className="text-muted-foreground">4 aulas, {certificates[0].hours}. Terminado em {certificates[0].date}.</p></div>
          <Button asChild variant="outline"><Link to="/aluno/certificados">Ver certificado</Link></Button>
        </div>
      </section>
    </>
  )
}

export function Course() {
  const { slug } = useParams()
  const e = enrolments.find((x) => x.course.slug === slug) ?? main
  const { course, done } = e
  return (
    <>
      <AppHeading title={course.short} lead={course.summary} back={{ to: '/aluno/cursos', label: 'Meus cursos' }} />
      <section className="rounded-xl border bg-white p-5 md:p-7">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div><p className="text-xl font-bold">{done} de {course.lessons.length} aulas feitas</p><p className="mb-4 text-muted-foreground">Faltam {course.lessons.length - done}. Você está em {pct(e)}% do curso.</p><LessonKeys total={course.lessons.length} done={done} label="Progresso nas aulas" /></div>
          <Button asChild size="lg" className="shrink-0"><Link to={lessonUrl(course.slug, done + 1)}><Play aria-hidden="true" /> Ir para a aula {done + 1}</Link></Button>
        </div>
      </section>
      <div className="mt-8 grid items-start gap-6 xl:grid-cols-[1.75fr_1fr]">
        <section>
          <h2 className="mb-4 text-2xl">Todas as aulas</h2>
          <ol className="space-y-2.5">
            {course.lessons.map((l, i) => {
              const st = i < done ? 'done' : i === done ? 'next' : 'todo'
              return (
                <li key={l}>
                  <Link to={lessonUrl(course.slug, i + 1)} className={cn('flex min-h-18 items-center gap-4 rounded-xl border bg-white px-4 py-3 hover:bg-brand-tint md:px-5', st === 'next' && 'border-2 border-brand bg-brand-tint')}>
                    <Keycap size="sm" tone={st === 'done' ? 'green' : st === 'next' ? 'brand' : 'off'}>{st === 'done' ? <Check className="size-4" strokeWidth={3} aria-hidden="true" /> : i + 1}</Keycap>
                    <span className="flex-1 text-lg leading-snug font-semibold">{l}</span>
                    <span className={cn('shrink-0 text-[0.9375rem]', st === 'next' ? 'font-bold text-brand-deep' : st === 'done' ? 'font-semibold text-green-strong' : 'text-muted-foreground')}>{st === 'done' ? 'Feita' : st === 'next' ? 'Próxima' : 'A fazer'}</span>
                  </Link>
                </li>
              )
            })}
          </ol>
        </section>
        <div className="space-y-6">
          <Panel title="Aula na sala"><p className="text-lg font-semibold">{e.next}</p><p className="text-muted-foreground">Casa da Cultura de Serra Azul</p></Panel>
          <Panel title="Materiais do curso"><ul className="-my-4 divide-y">{materials.filter((m) => m.course === course.short).map((m) => <MaterialRow key={m.title} m={m} />)}</ul></Panel>
        </div>
      </div>
    </>
  )
}

/* ---------- Sala de aula ---------- */

export function Classroom() {
  const { slug, n: raw } = useParams()
  const e = enrolments.find((x) => x.course.slug === slug) ?? main
  const total = e.course.lessons.length
  const n = Math.min(Math.max(Number(raw) || 1, 1), total)
  const [marked, setMarked] = useState<string[]>([])
  const key = `${slug}-${n}`
  const done = n <= e.done || marked.includes(key)
  const title = e.course.lessons[n - 1]
  const steps = ['Assista ao vídeo até o fim.', 'Repita no seu computador o que o professor mostrou.', 'Se travar, volte o vídeo ou toque em Ajuda.']
  return (
    <>
      <AppHeading title={title} lead={`Aula ${n} de ${total}. ${e.course.short}.`} back={{ to: `/aluno/cursos/${e.course.slug}`, label: 'Voltar para o curso' }} />
      <div className="grid items-start gap-6 xl:grid-cols-[2.1fr_1fr]">
        <div>
          <div className="relative aspect-video overflow-hidden rounded-xl bg-navy">
            <img src={e.course.photo} alt="" className="size-full object-cover opacity-45" />
            <button type="button" onClick={() => demoToast('O vídeo da aula tocaria aqui')} className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-white">
              <span className="key flex size-20 items-center justify-center rounded-xl bg-white pb-1 text-brand-strong [--key-depth:6px] [--key-edge:#b9cad9] md:size-24"><Play className="size-10 fill-current" aria-hidden="true" /></span>
              <span className="text-xl font-bold">Assistir à aula</span>
            </button>
          </div>
          <div className="mt-5 flex flex-col gap-3 rounded-xl border bg-white p-4 sm:flex-row sm:items-center sm:justify-between md:p-5">
            {done ? <p className="flex items-center gap-3 text-lg font-bold text-green"><Check strokeWidth={3} aria-hidden="true" />Aula feita. Muito bem!</p> : <p className="text-lg font-semibold">Terminou de assistir?</p>}
            {!done && <Button size="lg" onClick={() => setMarked([...marked, key])}><Check aria-hidden="true" />Marcar como feita</Button>}
          </div>
          <nav aria-label="Entre aulas" className="mt-3 grid grid-cols-2 gap-3">
            {n > 1 ? <Button asChild variant="outline" size="lg" className="px-3"><Link to={lessonUrl(e.course.slug, n - 1)}><ArrowLeft aria-hidden="true" />Anterior</Link></Button> : <span />}
            {n < total && <Button asChild variant={done ? 'default' : 'outline'} size="lg" className="px-3"><Link to={lessonUrl(e.course.slug, n + 1)}>Próxima<ArrowRight aria-hidden="true" /></Link></Button>}
          </nav>
          <Panel title="O que fazer nesta aula" className="mt-6"><ol className="space-y-4">{steps.map((s, i) => <li key={s} className="flex items-center gap-4 text-lg"><Keycap size="sm">{i + 1}</Keycap>{s}</li>)}</ol></Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Material desta aula">
            {materials.some((m) => m.course === e.course.short && m.lesson === n) ? <ul className="-my-4 divide-y">{materials.filter((m) => m.course === e.course.short && m.lesson === n).map((m) => <MaterialRow key={m.title} m={m} />)}</ul> : <p className="text-muted-foreground">Esta aula não tem material para baixar.</p>}
          </Panel>
          <Panel title="Aulas do curso">
            <ol className="-mx-2">
              {e.course.lessons.map((l, i) => <li key={l}><Link to={lessonUrl(e.course.slug, i + 1)} aria-current={i + 1 === n ? 'page' : undefined} className={cn('flex min-h-12 items-center gap-3 rounded-lg px-3 py-2 leading-snug hover:bg-muted', i + 1 === n && 'bg-brand-tint font-bold')}><span className="w-6 shrink-0 tabular-nums">{i < e.done ? <Check className="size-5 text-green" strokeWidth={3} aria-label="Feita" /> : i + 1}</span>{l}</Link></li>)}
            </ol>
          </Panel>
        </div>
      </div>
    </>
  )
}

/* ---------- Atividades ---------- */

export function Activities() {
  const groups = [['hoje', 'Para hoje'], ['semana', 'Nos próximos dias'], ['feito', 'Já entregues']] as const
  return (
    <>
      <AppHeading title="Atividades" lead="Faça com calma. Se errar, é só tentar de novo." />
      <div className="max-w-[56rem] space-y-10">
        {groups.map(([k, t]) => <section key={k}><h2 className="mb-4 text-2xl">{t}</h2><ul className="space-y-3">{activities.filter((a) => a.when === k).map((a) => <ActivityRow key={a.id} a={a} />)}</ul></section>)}
      </div>
    </>
  )
}

/* ---------- Materiais ---------- */

export function Materials() {
  const opts = ['Todos', ...enrolments.map((e) => e.course.short)]
  const [c, setC] = useState('Todos')
  const shown = materials.filter((m) => c === 'Todos' || m.course === c)
  return (
    <>
      <AppHeading title="Materiais" lead="Apostilas, vídeos e planilhas das suas aulas. Pode baixar e imprimir." />
      <Choice label="Escolher curso" options={opts} value={c} onChange={setC} className="mb-5" />
      <div className="max-w-[56rem] rounded-xl border bg-white px-5 md:px-7">{shown.length ? <ul className="divide-y">{shown.map((m) => <MaterialRow key={m.title} m={m} />)}</ul> : <Empty title="Nenhum material ainda" text="Os arquivos aparecem aqui depois de cada aula." />}</div>
    </>
  )
}

/* ---------- Meu progresso ---------- */

export function Progress() {
  const [rank, setRank] = useState(false)
  return (
    <>
      <AppHeading title="Meu progresso" lead="Tudo o que você já aprendeu fica guardado aqui." />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <section className="on-dark rounded-xl bg-brand-strong p-6 text-white md:p-8">
          <h2 className="text-xl">Pontos de aprendizagem</h2>
          <p className="num mt-4 text-[6rem]">{points}</p>
          <dl className="mt-6 space-y-3">{pointsHistory.map((p) => <div key={p.label} className="flex items-baseline justify-between gap-4"><dt><span className="font-semibold">{p.label}</span><br />{p.detail}</dt><dd className="text-xl font-bold tabular-nums">+{p.value}</dd></div>)}</dl>
        </section>
        <Panel title="Tempo de estudo por semana" note="Na sala e em casa, em minutos"><Columns data={weeklyMinutes} unit="minutos" summary={`Minutos de estudo por semana. O maior foi 210 minutos, na semana de 8 de fevereiro.`} /></Panel>
      </div>
      <section className="mt-10">
        <h2 className="text-2xl">Minhas teclas</h2>
        <p className="mt-1 text-muted-foreground">Cada tecla é algo que você aprendeu a fazer no computador.</p>
        <ul className="mt-5 grid gap-3 md:grid-cols-2">{achievements.map((a) => <AchievementKey key={a.keyLabel} a={a} detail />)}</ul>
      </section>
      <div className="mt-10 grid items-start gap-6 lg:grid-cols-2">
        <Panel title="Progresso por curso">
          <ul className="space-y-6">{enrolments.map((e) => <li key={e.course.slug}><div className="mb-2 flex justify-between gap-4"><span className="font-semibold">{e.course.short}</span><span className="font-bold tabular-nums">{pct(e)}%</span></div><ProgressBar value={pct(e)} label={`Progresso em ${e.course.short}`} /></li>)}</ul>
        </Panel>
        <Panel title="Ranking da turma" note="Participar é opcional. Os nomes dos colegas não aparecem." action={<label className="flex min-h-11 items-center gap-3 font-semibold"><Switch checked={rank} onCheckedChange={setRank} aria-label="Participar do ranking" className="scale-125" />{rank ? 'Participando' : 'Não participo'}</label>}>
          {rank ? <ol className="space-y-1.5">{ranking.map((r) => <li key={r.pos} className={cn('flex min-h-12 items-center gap-4 rounded-lg px-4', r.me ? 'bg-brand-tint font-bold' : '')}><span className="w-8 tabular-nums">{r.pos}º</span><span className="flex-1">{r.name}</span><span className="tabular-nums">{r.pts} pontos</span></li>)}</ol> : <p className="rounded-lg bg-muted p-5">Você não está no ranking e ninguém vê seus pontos. Ligue a chave se quiser participar.</p>}
        </Panel>
        <Panel title="Histórico de aprendizado" className="lg:col-span-2">
          <ul className="divide-y">{learningLog.map((l) => <li key={l.text} className="grid gap-x-6 gap-y-0.5 py-4 first:pt-0 last:pb-0 sm:grid-cols-[10rem_1fr_auto]"><span className="text-muted-foreground">{l.date}</span><span className="font-semibold">{l.text}</span><span className="text-muted-foreground">{l.course}</span></li>)}</ul>
        </Panel>
      </div>
    </>
  )
}

/* ---------- Certificados ---------- */

export function Certificates() {
  const [ready, ...rest] = certificates
  return (
    <>
      <AppHeading title="Certificados" lead="Para receber o certificado, venha a pelo menos 75% das aulas, entregue 70% das atividades, apresente o projeto final e tenha aproveitamento de 70%." />
      <div className="grid items-start gap-6 xl:grid-cols-[1.7fr_1fr]">
        <section>
          <div className="relative overflow-hidden rounded-xl border bg-white p-6 sm:p-10 md:p-12">
            <div className="absolute inset-y-0 left-0 w-3 bg-brand" aria-hidden="true" />
            <div className="flex items-start justify-between gap-4"><Logo to="/aluno" label="Tech Solidário" className="h-10 md:h-12" /><span className="rounded-md bg-orange-tint px-3 py-1.5 text-sm font-bold text-orange-strong">Modelo sem validade</span></div>
            <p className="mt-10 text-lg text-muted-foreground">Certificamos que</p>
            <p className="mt-1 text-[2rem] leading-tight font-bold [font-stretch:88%] md:text-[2.75rem]">{student.name}</p>
            <p className="mt-4 max-w-xl text-lg">concluiu o curso livre <strong>{ready.title}</strong>, com carga de {ready.hours}, em {ready.date}.</p>
            <div className="mt-12 flex flex-wrap items-end justify-between gap-6"><p className="w-56 border-t-2 border-navy pt-2 text-[0.9375rem]">Coordenação do projeto</p><p className="text-[0.9375rem] text-muted-foreground">Código {ready.code}</p></div>
          </div>
          <div className="mt-4 flex flex-wrap gap-3"><Button size="lg" onClick={() => demoToast('O certificado seria baixado')}><Download aria-hidden="true" />Baixar</Button><Button size="lg" variant="outline" onClick={() => demoToast('O certificado seria impresso')}><Printer aria-hidden="true" />Imprimir</Button></div>
        </section>
        <Panel title="A caminho">
          <ul className="space-y-6">{rest.map((c) => { const e = enrolments.find((x) => x.course.title === c.title)!; return <li key={c.title}><p className="text-lg font-semibold">{e.course.short}</p><p className="mb-3 text-muted-foreground">Faltam {c.missing} aulas</p><ProgressBar value={pct(e)} label={`Progresso em ${e.course.short}`} /></li> })}</ul>
        </Panel>
      </div>
      <p className="mt-8 max-w-2xl text-muted-foreground">Os cursos são livres. O certificado comprova horas complementares e capacitação pessoal.</p>
    </>
  )
}

/* ---------- Perfil ---------- */

export function Profile() {
  return (
    <>
      <AppHeading title="Meu perfil" lead={`Aluna desde ${student.since}.`} />
      <div className="grid items-start gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Panel title="Seus dados">
          <div className="mb-6 flex items-center gap-5"><img src={student.photo} alt={`Foto de ${student.name}`} width={112} height={112} className="size-28 shrink-0 rounded-full object-cover" /><div><p className="font-semibold">Foto do cadastro</p><p className="text-muted-foreground">É a foto enviada na inscrição. Para tirar ou corrigir, fale com a equipe.</p><DemoNote className="mt-2">Foto de referência</DemoNote></div></div>
          <form className="grid gap-5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); demoToast('Dados salvos no exemplo') }}>
            <Field label="Nome" name="nome" autoComplete="name" defaultValue={student.name} className="sm:col-span-2" /><Field label="Gmail" name="email" type="email" autoComplete="email" defaultValue={student.email} /><Field label="Cidade" name="cidade" defaultValue={student.city} />
            <Button size="lg" className="sm:justify-self-start">Salvar</Button>
          </form>
        </Panel>
        <div className="space-y-6">
          <Panel title="Deixe do seu jeito"><TextSize className="flex-wrap" /></Panel>
          <Panel title="Avisos"><ul className="space-y-2">{['Lembrar da aula pelo WhatsApp', 'Avisar sobre novas atividades', 'Avisar quando ganhar uma tecla'].map((t, i) => <li key={t}><label className="flex min-h-12 items-center justify-between gap-4"><span>{t}</span><Switch defaultChecked={i < 2} aria-label={t} className="scale-125" /></label></li>)}</ul></Panel>
          <Panel title="Resumo"><p className="flex items-center gap-3"><Clock className="size-5 text-brand-strong" aria-hidden="true" />{enrolments.length} cursos em andamento e {points} pontos</p></Panel>
        </div>
      </div>
    </>
  )
}
