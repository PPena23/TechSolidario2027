import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Download, MoreHorizontal, Pencil, Plus } from 'lucide-react'
import { Keycap, LabStatus } from '@/components/brand'
import { Bars, Columns, Trend } from '@/components/charts'
import { AppHeading, Choice, demoToast, Field, Panel, PanelLink, ProgressBar, SelectField, Stat, Status, TextField } from '@/components/shared'
import { CampaignMeter } from '@/components/shared/Campaign'
import { DataTable } from '@/components/shared/DataTable'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import { documents, SEATS } from '@/data/admin'
import { GOAL, items, money, UNITS } from '@/data/campaign'
import { authLive } from '@/lib/conta'
import { useDados } from '@/lib/dadosAdmin'
import { EditarAulas } from './EditarAulas'
import { StudentFields } from '@/components/courses/StudentFields'
import { CLASS_LIMIT, CLASS_MIN, CLASS_TIME, courses } from '@/data/courses'
import { contact, news, partners } from '@/data/site'
import { cn } from '@/lib/utils'

/* ---------- Peças ---------- */

/** Na versão real, o que ainda não grava no banco avisa isso em vez de fingir que salvou. */
const acao = (what: string) => (authLive ? toast('Ainda não disponível', { description: 'Esta ação ainda não grava no banco. Nada foi alterado.' }) : demoToast(what))
const pct = (v: number | null) => (v === null ? '—' : `${v}%`)
const semAulas = <p className="text-muted-foreground">Ainda não há registros: a presença aparece aqui quando as aulas começarem e a chamada for feita.</p>

function NewDialog({ label, title, children }: { label: string; title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Plus aria-hidden="true" />{label}</Button></DialogTrigger>
      <DialogContent className="max-h-[90dvh] gap-0 overflow-y-auto p-6 sm:max-w-xl md:p-7">
        <DialogTitle className="text-2xl">{title}</DialogTitle>
        <DialogDescription className="mt-1 text-base">{authLive ? 'Este cadastro ainda não grava no banco.' : 'Protótipo: ao salvar, nada é gravado.'}</DialogDescription>
        <form className="mt-6 grid gap-5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); setOpen(false); acao('Cadastro salvo no exemplo') }}>
          {children}
          <div className="flex justify-end gap-3 sm:col-span-2"><Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button><Button>Salvar</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function RowMenu({ name, actions, handlers }: { name: string; actions: string[]; handlers?: Record<string, () => void> }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`Ações para ${name}`}><MoreHorizontal aria-hidden="true" /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">{actions.map((a) => <DropdownMenuItem key={a} className="min-h-10 px-3 text-[0.9375rem]" onSelect={() => (handlers?.[a] ? handlers[a]() : acao(`${a}: ${name}`))}>{a}</DropdownMenuItem>)}</DropdownMenuContent>
    </DropdownMenu>
  )
}

const Export = () => <Button variant="outline" onClick={() => acao('A planilha seria baixada')}><Download aria-hidden="true" />Exportar</Button>

function Seats({ n }: { n: number }) {
  return (
    <span className="inline-flex items-center gap-3">
      <span className="flex gap-0.5" aria-hidden="true">{Array.from({ length: CLASS_LIMIT }, (_, i) => <span key={i} className={cn('h-4 w-1.5 rounded-xs', i < n ? 'bg-brand' : 'bg-[#d3dce4]')} />)}</span>
      <span className="w-16 text-right tabular-nums">{n} de {CLASS_LIMIT}</span>
    </span>
  )
}

/** Enquanto os números do banco não chegam, não mostra zeros que parecem verdade. */
function EsperandoDados({ estado }: { estado: 'carregando' | 'erro' }) {
  return estado === 'carregando'
    ? <p role="status" className="py-10 text-lg text-muted-foreground">Carregando os dados do painel…</p>
    : <p role="alert" className="py-10 text-lg">Não conseguimos carregar os dados. Confira a internet e recarregue a página.</p>
}

const KpiRow = ({ children }: { children: ReactNode }) => <dl className="grid grid-cols-2 gap-x-6 gap-y-7 rounded-xl border bg-white p-5 md:p-6 lg:grid-cols-4">{children}</dl>

/* ---------- Painel ---------- */

export function Dashboard() {
  const d = useDados()
  if (d.real && d.estado !== 'pronto') return <EsperandoDados estado={d.estado} />
  const fresh = d.real ? d.applications.slice(0, 3) : d.applications.filter((a) => a.status === 'Nova')
  return (
    <>
      <AppHeading title="Painel" lead={d.real ? `${d.reviewing} ${d.reviewing === 1 ? 'pessoa espera' : 'pessoas esperam'} a mensagem de vocês e ${d.waitingTotal} ${d.waitingTotal === 1 ? 'está' : 'estão'} na lista de espera.` : `${d.reviewing} inscrições aguardam resposta e ${d.waitingTotal} pessoas estão na lista de espera.`} action={<Button asChild><Link to="/admin/inscricoes">Responder inscrições</Link></Button>} />
      <KpiRow>
        <Stat label={d.real ? 'Vagas ocupadas' : 'Matriculados'} value={d.active} hint={`de ${d.seatsTotal} vagas nas 4 turmas`} />
        <Stat label="Inscrições no ciclo" value={d.totalApplications} hint={d.desde} />
        <Stat label="Presença média" value={pct(d.avgAttendance)} hint={d.avgAttendance === null ? 'aparece quando as aulas começarem' : 'mínimo esperado: 75%'} />
        <Stat label="Campanha" value={`${d.campanha.percent}%`} hint={`${money(d.campanha.raised)} de ${money(GOAL)}`} />
      </KpiRow>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <Panel title={d.real ? 'Sala' : 'Sala hoje'} note={d.sala} action={<PanelLink to="/admin/turmas">Ver turmas</PanelLink>}><LabStatus desks={d.desks} /></Panel>
        <Panel title="Inscrições novas" action={<PanelLink to="/admin/inscricoes">Ver todas</PanelLink>}>
          {!fresh.length && <p className="text-muted-foreground">Nenhuma inscrição ainda.</p>}
          <ul className="divide-y">{fresh.map((a) => <li key={a.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"><div className="min-w-0 flex-1"><p className="font-semibold">{a.name}, {a.age} anos</p><p className="text-[0.9375rem] text-muted-foreground">{a.course}. {a.level}.</p></div>{d.real ? <Button asChild size="sm" variant="outline"><Link to="/admin/inscricoes">Abrir<span className="sr-only"> inscrição de {a.name}</span></Link></Button> : <Button size="sm" variant="outline" onClick={() => acao(`Inscrição de ${a.name} aberta`)}>Abrir</Button>}</li>)}</ul>
        </Panel>
        <Panel title="Inscrições por semana" note={`${d.totalApplications} ${d.desde}`}>{d.applicationsByWeek.length ? <Columns data={d.applicationsByWeek} unit="inscrições" summary={`Inscrições por semana: ${d.applicationsByWeek.map((w) => `semana de ${w.label}, ${w.value}`).join('; ')}.`} /> : <p className="text-muted-foreground">Nenhuma inscrição ainda.</p>}</Panel>
        <Panel title="Vagas por turma" note={`Mínimo de ${CLASS_MIN}, limite de ${CLASS_LIMIT}`}>
          <ul className="space-y-5">{d.turmas.map((t) => <li key={t.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5"><span><span className="block font-semibold">{t.course}</span><span className="text-[0.9375rem] text-muted-foreground">{t.day}{t.waiting > 0 && `, ${t.waiting} em espera`}</span></span><Seats n={t.enrolled} /></li>)}</ul>
        </Panel>
      </div>
    </>
  )
}

export function Indicators() {
  const d = useDados()
  if (d.real && d.estado !== 'pronto') return <EsperandoDados estado={d.estado} />
  const funnel = d.real
    ? [{ label: 'Inscrições recebidas', value: d.totalApplications }, { label: 'Com vaga', value: d.active }, { label: 'Esperam mensagem', value: d.reviewing }, { label: 'Lista de espera', value: d.waitingTotal }]
    : [{ label: 'Inscrições recebidas', value: d.totalApplications }, { label: 'Matriculados', value: d.active }, { label: 'Em análise', value: d.reviewing }, { label: 'Lista de espera', value: d.waitingTotal }]
  return (
    <>
      <AppHeading title="Indicadores" lead={d.real ? `${d.totalApplications} inscrições até agora. A presença entra aqui quando as aulas começarem.` : 'A presença caiu para 79% na quarta semana e voltou a subir.'} action={<Export />} />
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Presença por semana" note="Média das 4 turmas">{!d.attendanceByWeek.length ? semAulas : <Trend data={d.attendanceByWeek} unit="%" domain={[60, 100]} target={75} targetLabel="Mínimo: 75%" summary="Presença média por semana: 91, 89, 86, 79, 84 e 83 por cento. O mínimo esperado é 75." />}</Panel>
        <Panel title="Inscrições por semana">{d.applicationsByWeek.length ? <Columns data={d.applicationsByWeek} unit="inscrições" summary={`Inscrições por semana: ${d.applicationsByWeek.map((w) => `semana de ${w.label}, ${w.value}`).join('; ')}.`} /> : <p className="text-muted-foreground">Nenhuma inscrição ainda.</p>}</Panel>
        <Panel title="Faixa de idade" note={d.real ? 'Pessoas inscritas' : `${d.active} pessoas matriculadas`}><Bars data={d.ages} /></Panel>
        <Panel title="Caminho das inscrições"><Bars data={funnel} /></Panel>
        <Panel title="Presença por curso" className="xl:col-span-2">{d.real ? semAulas : <Bars max={100} unit="%" data={d.turmas.map((t) => ({ label: t.course, value: t.attendance ?? 0 }))} />}</Panel>
      </div>
    </>
  )
}

/* ---------- Ensino ---------- */

export function Courses() {
  const d = useDados()
  const [editando, setEditando] = useState<string | null>(null)
  if (d.real && d.estado !== 'pronto') return <EsperandoDados estado={d.estado} />
  const editar = (slug: string) => (authLive ? setEditando(slug) : acao('O editor do curso abriria aqui'))
  const cursoEditado = courses.find((c) => c.slug === editando)
  return (
    <>
      <AppHeading title="Cursos" lead="Os quatro cursos previstos para o novo ciclo." action={<NewDialog label="Novo curso" title="Novo curso"><Field label="Nome do curso" name="nome" required className="sm:col-span-2" /><SelectField label="Dia" name="dia" options={['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado']} /><Field label="Horário" name="hora" defaultValue={CLASS_TIME} /><TextField label="Descrição" name="desc" className="sm:col-span-2" /></NewDialog>} />
      <ul className="grid gap-5 lg:grid-cols-2">
        {courses.map((c, i) => (
          <li key={c.slug} className="flex flex-col rounded-xl border bg-white p-5 md:p-6">
            <div className="flex items-start gap-4"><Keycap tone={c.tone}>{c.dayShort}</Keycap><div className="flex-1"><h2 className="text-xl">{c.title}</h2><p className="mt-1 text-muted-foreground">{c.time}. {c.lessons.length} aulas.</p></div><RowMenu name={c.short} actions={['Editar aulas', 'Duplicar curso', 'Arquivar']} handlers={{ 'Editar aulas': () => editar(c.slug) }} /></div>
            <dl className="mt-5 grid grid-cols-3 gap-4"><Stat label={d.real ? 'Com vaga' : 'Matriculados'} value={d.turmas[i].enrolled} /><Stat label="Em espera" value={d.turmas[i].waiting} /><Stat label="Presença" value={pct(d.turmas[i].attendance)} /></dl>
            <div className="mt-6 flex gap-3"><Button variant="outline" size="sm" onClick={() => editar(c.slug)}><Pencil aria-hidden="true" />Editar aulas<span className="sr-only"> de {c.title}</span></Button><Button asChild variant="ghost" size="sm"><Link to={`/cursos/${c.slug}`}>Ver no portal</Link></Button></div>
          </li>
        ))}
      </ul>
      {cursoEditado && <EditarAulas curso={cursoEditado.slug} titulo={cursoEditado.title} open onOpenChange={(v) => !v && setEditando(null)} />}
    </>
  )
}

export function Classes() {
  const d = useDados()
  if (d.real && d.estado !== 'pronto') return <EsperandoDados estado={d.estado} />
  return (
    <>
      <AppHeading title="Turmas" lead={`A turma começa com ${CLASS_MIN} inscritos e fecha com ${CLASS_LIMIT}. A sala tem ${SEATS} computadores: o último fica de apoio e pode ser usado por quem precisar.`} action={<NewDialog label="Nova turma" title="Nova turma"><SelectField label="Curso" name="curso" options={courses.map((c) => c.short)} className="sm:col-span-2" /><Field label="Início das aulas" name="inicio" type="date" /><Field label="Vagas" name="lugares" type="number" inputMode="numeric" max={CLASS_LIMIT} defaultValue={CLASS_LIMIT} /></NewDialog>} />
      <DataTable rows={d.turmas} caption="Turmas do ciclo" filter={{ label: 'Situação', get: (t) => t.status }} search={(t) => `${t.course} ${t.day}`} searchLabel="Buscar turma" columns={[
        { head: 'Curso', main: true, cell: (t) => t.course }, { head: 'Dia', cell: (t) => t.day }, { head: 'Vagas ocupadas', cell: (t) => <Seats n={t.enrolled} /> }, { head: 'Espera', right: true, cell: (t) => t.waiting }, { head: 'Presença', right: true, cell: (t) => pct(t.attendance) }, { head: 'Professor', cell: (t) => <span className="text-muted-foreground">{t.teacher}</span> }, { head: 'Situação', cell: (t) => <Status>{t.status}</Status> }, { head: 'Ações', right: true, cell: (t) => <RowMenu name={t.course} actions={['Fazer chamada', 'Ver estudantes', 'Editar turma']} /> },
      ]} />
      <section className="mt-10">
        <h2 className="mb-4 text-xl">Semana na sala</h2>
        <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {d.turmas.map((t, i) => <li key={t.id} className="rounded-xl border bg-white p-5"><Keycap tone={courses[i].tone} size="sm">{courses[i].dayShort}</Keycap><p className="mt-4 text-lg leading-snug font-bold">{t.course}</p><p className="text-muted-foreground">{t.time}</p></li>)}
          <li className="rounded-xl bg-secondary p-5"><Keycap tone="off" size="sm">Sex</Keycap><p className="mt-4 text-lg font-bold">Sem aula</p><p className="text-muted-foreground">Sala livre para manutenção</p></li>
        </ol>
      </section>
    </>
  )
}

export function Students() {
  const d = useDados()
  if (d.real && d.estado !== 'pronto') return <EsperandoDados estado={d.estado} />
  const care = d.students.filter((s) => s.status === 'Atenção').length
  return (
    <>
      <AppHeading title="Estudantes" lead={d.real ? `${d.students.length} ${d.students.length === 1 ? 'pessoa com vaga' : 'pessoas com vaga'} nas turmas. Presença e progresso aparecem quando as aulas começarem.` : `${care} pessoas desta amostra faltaram mais do que o esperado. Vale uma ligação.`} action={<><Export /><NewDialog label="Novo estudante" title="Novo estudante"><StudentFields /><SelectField label="Curso" name="curso" options={courses.map((c) => c.short)} className="sm:col-span-2" /></NewDialog></>} />
      <DataTable rows={d.students} caption="Estudantes" search={(s) => `${s.name} ${s.course}`} searchLabel="Buscar por nome ou curso" filter={{ label: 'Situação', get: (s) => s.status }} columns={[
        { head: 'Nome', main: true, cell: (s) => s.name }, { head: 'Idade', right: true, cell: (s) => s.age }, { head: 'Curso', cell: (s) => s.course }, { head: 'Presença', right: true, cell: (s) => pct(s.attendance) },
        { head: 'Progresso', cell: (s) => s.progress === null ? '—' : <span className="flex items-center gap-3"><ProgressBar value={s.progress} label={`Progresso de ${s.name}`} className="h-2 w-24" /><span className="tabular-nums">{s.progress}%</span></span> },
        { head: 'Situação', cell: (s) => <Status>{s.status}</Status> }, { head: 'Ações', right: true, cell: (s) => <RowMenu name={s.name} actions={['Ver ficha', 'Enviar mensagem', 'Trocar de turma']} /> },
      ]} />
      {!d.real && <p className="mt-4 text-muted-foreground">Amostra de {d.students.length} entre {d.active} matriculados do exemplo.</p>}
    </>
  )
}

export function Applications() {
  const d = useDados()
  if (d.real && d.estado !== 'pronto') return <EsperandoDados estado={d.estado} />
  return (
    <>
      <AppHeading title="Inscrições" lead="As mais novas primeiro. Quando a turma fecha com 12 pessoas, quem chega vai para a lista de espera." action={<Export />} />
      <KpiRow><Stat label="Recebidas" value={d.totalApplications} /><Stat label="Matriculadas" value={d.active} /><Stat label="Aguardando resposta" value={d.reviewing} /><Stat label="Lista de espera" value={d.waitingTotal} /></KpiRow>
      <div className="mt-6">
        <DataTable rows={d.applications} caption="Inscrições recentes" search={(a) => `${a.name} ${a.course}`} searchLabel="Buscar por nome ou curso" filter={{ label: 'Situação', get: (a) => a.status }} columns={[
          { head: 'Nome', main: true, cell: (a) => a.name }, { head: 'Idade', right: true, cell: (a) => a.age }, { head: 'Curso', cell: (a) => a.course }, { head: 'Experiência', cell: (a) => a.level }, { head: 'Gmail', cell: (a) => a.gmail ? 'Informado' : 'Criar na acolhida' }, { head: 'Recebida em', cell: (a) => <span className="tabular-nums">{a.date}</span> }, { head: 'Situação', cell: (a) => <Status>{a.status}</Status> }, { head: 'Ações', right: true, cell: (a) => <RowMenu name={a.name} actions={['Aprovar matrícula', 'Pôr na lista de espera', 'Enviar mensagem']} /> },
        ]} />
      </div>
    </>
  )
}

/* ---------- Apoio ---------- */

export function Partners() {
  return (
    <>
      <AppHeading title="Empresas parceiras" lead="Lista publicada hoje no site do projeto. Aqui a equipe atualiza nomes, logotipos e contatos." action={<NewDialog label="Nova empresa" title="Nova empresa parceira"><Field label="Nome da empresa" name="nome" required className="sm:col-span-2" /><Field label="Ramo" name="ramo" /><Field label="Cidade" name="cidade" /><SelectField label="Situação do contato" name="situacao" options={['Prospectada', 'Primeiro contato feito', 'Proposta enviada', 'Aguardando retorno', 'Em negociação', 'Parceira confirmada', 'Sem interesse']} className="sm:col-span-2" /><Field label="Logotipo" name="logo" type="file" accept="image/*" hint="PNG ou JPG, até 2 MB." className="sm:col-span-2" /></NewDialog>} />
      <DataTable rows={partners.map((p) => ({ ...p, id: p.name }))} caption="Empresas parceiras" search={(p) => `${p.name} ${p.city} ${p.field}`} searchLabel="Buscar empresa" filter={{ label: 'Cidade', all: 'Todas as cidades', get: (p) => p.city }} columns={[
        { head: 'Empresa', main: true, cell: (p) => <span className="flex items-center gap-4"><img src={`/img/parceiros/${p.img}.webp`} alt="" className="h-11 w-14 rounded-md border object-cover" />{p.name}</span> }, { head: 'Ramo', cell: (p) => p.field }, { head: 'Cidade', cell: (p) => p.city }, { head: 'No portal', cell: () => <Status>Publicada</Status> }, { head: 'Ações', right: true, cell: (p) => <RowMenu name={p.name} actions={['Editar', 'Trocar logotipo', 'Ocultar do portal']} /> },
      ]} />
    </>
  )
}

export function Campaign() {
  const d = useDados()
  if (d.real && d.estado !== 'pronto') return <EsperandoDados estado={d.estado} />
  const c = d.campanha
  return (
    <>
      <AppHeading title="Apadrinhe um Computador" lead={d.real ? `Faltam ${UNITS - c.unitsFunded} estações e ${money(GOAL - c.raised)} para a meta. Nenhum apoio foi registrado ainda.` : `Faltam ${UNITS - c.unitsFunded} estações e ${money(GOAL - c.raised)} para a meta, neste exemplo.`} action={<Button asChild variant="outline"><Link to="/apadrinhe-um-computador">Ver página pública</Link></Button>} />
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Andamento"><CampaignMeter /></Panel>
        <Panel title="Arrecadação acumulada">{!c.weekly.length ? <p className="text-muted-foreground">A arrecadação ainda não começou. Cada apoio confirmado entra aqui.</p> : <Trend step data={c.weekly} format={money} domain={[0, GOAL]} ticks={[0, 16000, 32000, 48000]} target={GOAL} targetLabel={`Meta: ${money(GOAL)}`} summary={`Arrecadação acumulada de exemplo em 8 semanas, de ${money(c.weekly[0].value)} a ${money(c.raised)}.`} />}</Panel>
      </div>
      <Tabs defaultValue="apoios" className="mt-8">
        <TabsList className="bg-secondary"><TabsTrigger value="apoios">Apoios</TabsTrigger><TabsTrigger value="itens">Itens da meta</TabsTrigger></TabsList>
        <TabsContent value="apoios" className="mt-4 text-base">
          <DataTable rows={c.pledges} caption="Apoios" filter={{ label: 'Situação', get: (p) => p.status }} search={(p) => `${p.supporter} ${p.gives}`} searchLabel="Buscar apoio" columns={[
            { head: 'Apoiador', main: true, cell: (p) => p.supporter }, { head: 'Tipo', cell: (p) => p.kind }, { head: 'Apoia com', cell: (p) => p.gives }, { head: 'Valor', right: true, cell: (p) => money(p.value) }, { head: 'Data', cell: (p) => <span className="tabular-nums">{p.date}</span> }, { head: 'Situação', cell: (p) => <Status>{p.status}</Status> },
          ]} />
        </TabsContent>
        <TabsContent value="itens" className="mt-4 text-base">
          <DataTable rows={items.map((i) => ({ ...i, id: i.name }))} caption="Itens da meta" columns={[
            { head: 'Item', main: true, cell: (i) => i.name }, { head: 'Quantidade', right: true, cell: (i) => i.qty }, { head: 'Valor unitário', right: true, cell: (i) => money(i.unit) }, { head: 'Total', right: true, cell: (i) => money(i.qty * i.unit) }, { head: 'Apoiados', right: true, cell: (i) => `${i.funded} de ${i.qty}` },
          ]} />
        </TabsContent>
      </Tabs>
    </>
  )
}

/* ---------- Portal ---------- */

export function Transparency() {
  return (
    <>
      <AppHeading title="Transparência" lead="Os documentos da página de transparência e a situação de cada um." action={<NewDialog label="Novo documento" title="Novo documento"><Field label="Título" name="titulo" required className="sm:col-span-2" /><SelectField label="Grupo" name="grupo" options={[...new Set(documents.map((d) => d.group))]} /><Field label="Arquivo" name="arquivo" type="file" accept="application/pdf" hint="PDF, até 10 MB." /></NewDialog>} />
      <DataTable rows={documents.map((d) => ({ ...d, id: d.title }))} caption="Documentos" search={(d) => d.title} searchLabel="Buscar documento" filter={{ label: 'Situação', get: (d) => d.status }} columns={[
        { head: 'Documento', main: true, cell: (d) => <span className="whitespace-normal">{d.title}</span> }, { head: 'Grupo', cell: (d) => d.group }, { head: 'Situação', cell: (d) => <Status>{d.status}</Status> }, { head: 'Ações', right: true, cell: (d) => <RowMenu name={d.title} actions={['Enviar arquivo', 'Editar', 'Publicar no portal']} /> },
      ]} />
    </>
  )
}

export function News() {
  return (
    <>
      <AppHeading title="Notícias" lead="As notícias publicadas no site." action={<NewDialog label="Nova notícia" title="Nova notícia"><Field label="Título" name="titulo" required className="sm:col-span-2" /><SelectField label="Assunto" name="assunto" options={['Laboratório', 'Voluntariado', 'Cursos', 'Campanha']} /><Field label="Foto" name="foto" type="file" accept="image/*" hint="JPG ou PNG, até 5 MB." /><TextField label="Texto" name="texto" className="sm:col-span-2" /></NewDialog>} />
      <ul className="space-y-3">
        {news.map((n) => (
          <li key={n.slug} className="flex flex-col gap-5 rounded-xl border bg-white p-4 sm:flex-row sm:items-center">
            <img src={n.photo} alt="" className="aspect-video w-full rounded-lg object-cover sm:w-48" />
            <div className="flex-1"><h2 className="text-xl">{n.title}</h2><p className="mt-1 text-muted-foreground">{n.summary}</p><p className="mt-2 text-[0.9375rem]">{n.topic}, {n.date}</p></div>
            <div className="flex items-center gap-2"><Button variant="outline" size="sm" onClick={() => acao('O editor abriria aqui')}><Pencil aria-hidden="true" />Editar</Button><Button asChild variant="ghost" size="sm"><Link to={`/noticias/${n.slug}`}>Ver</Link></Button></div>
          </li>
        ))}
      </ul>
    </>
  )
}

const tabs = ['Projeto', 'Gamificação', 'Equipe'] as const
export function Settings() {
  const [tab, setTab] = useState<(typeof tabs)[number]>('Projeto')
  const rules: [string, string, boolean][] = [['Pontos de aprendizagem', 'Somar pontos por aula e atividade.', true], ['Teclas de conquista', 'Mostrar conquistas no portal do aluno.', true], ['Ranking opcional', 'O estudante escolhe se participa. Começa desligado para todos.', true], ['Certificado automático', 'Liberar com 75% de presença, o projeto final entregue e apresentado e nota final de pelo menos 7.', false]]
  return (
    <>
      <AppHeading title="Configurações" />
      <Choice label="Seção" options={tabs} value={tab} onChange={setTab} className="mb-6" />
      <div className="max-w-3xl">
        {tab === 'Projeto' && <Panel title="Dados do projeto" note="Aparecem no rodapé e na página de contato."><form className="grid gap-5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); acao('Configurações salvas no exemplo') }}><Field label="Local das aulas" name="local" defaultValue={contact.place} className="sm:col-span-2" /><Field label="E-mail" name="email" type="email" defaultValue={contact.email} /><Field label="WhatsApp" name="tel" type="tel" defaultValue={contact.whatsapp} /><Field label="Computadores na sala" name="seats" type="number" inputMode="numeric" defaultValue={SEATS} /><Field label="Presença mínima (%)" name="min" type="number" inputMode="numeric" defaultValue={75} /><Button className="sm:justify-self-start">Salvar</Button></form></Panel>}
        {tab === 'Gamificação' && <Panel title="Gamificação" note="Previsão visual. As regras serão definidas na próxima fase."><ul className="divide-y">{rules.map(([t, d, on]) => <li key={t}><label className="flex min-h-18 items-center justify-between gap-6 py-3"><span><span className="block font-semibold">{t}</span><span className="text-muted-foreground">{d}</span></span><Switch defaultChecked={on} aria-label={t} className="scale-125" /></label></li>)}</ul></Panel>}
        {tab === 'Equipe' && <Panel title="Quem acessa o painel" note={authLive ? 'Perfis de acesso. Hoje a coordenação entra com a conta Google cadastrada na equipe.' : 'Perfis sugeridos. O acesso real será criado na próxima fase.'}><dl className="space-y-5">{[['Coordenação', 'Vê e edita tudo.'], ['Professor', 'Vê as próprias turmas, faz chamada e corrige atividades.'], ['Comunicação', 'Edita notícias, parceiros e campanha.'], ['Prestação de contas', 'Publica documentos e confirma apoios.']].map(([t, d]) => <div key={t}><dt className="text-lg font-bold">{t}</dt><dd className="text-muted-foreground">{d}</dd></div>)}</dl></Panel>}
      </div>
    </>
  )
}
