import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, ArrowRight, CalendarDays, Check, ClipboardCheck, ExternalLink, Monitor, MonitorPlay, RefreshCw, Users } from 'lucide-react'
import { QuadroTelao } from '@/components/aulas/QuadroTelao'
import { Panel } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { courses } from '@/data/courses'
import { slidesTelao, type SlideTelao } from '@/lib/aulas/leitor'
import { Markdown } from '@/lib/markdown'
import { dia, diaHora, estadoTexto, hojeSP, nota, type Estado } from '@/lib/pedagogico'
import {
  canalTelao, aulaProfessor, aulasDoEncontro, atividadesPresenciais, chamada, entregasDe, erroDoProfessor, minhasTurmas, progressoTurma,
  registrarEntrega, registrarPresenca, situacoesPara, urlRecurso,
  type AtividadePresencial, type AulaDoEncontro, type AulaProfessor, type EntregaRegistrada, type LinhaChamada, type LinhaProgresso,
  type MensagemTelao, type SituacaoRegistro, type Turma,
} from '@/lib/professor'
import { cn } from '@/lib/utils'

/* A12: área do professor para conduzir o encontro. Os dados vêm só das funções do servidor que conferem
   se a pessoa leciona na turma. Nada aqui é projetado, a não ser o que a janela do telão recebe. */

const nomeCurso = (id: string) => courses.find((c) => c.slug === id)?.title ?? id
const Erro = ({ texto }: { texto: string }) => <p role="alert" className="mt-3 rounded-lg border border-erro bg-erro-tint p-3 text-erro">{texto}</p>

function useTurmas() {
  const [turmas, setTurmas] = useState<Turma[] | null>(null)
  const [erro, setErro] = useState('')
  useEffect(() => { minhasTurmas().then(setTurmas, (e) => setErro(erroDoProfessor(e))) }, [])
  return { turmas, erro }
}

/** Próximo encontro: o de hoje ou o primeiro que ainda vai acontecer. */
const proximo = (t: Turma, hoje: string) => t.encontros.find((e) => e.data >= hoje)

/* ---------- Painel inicial ---------- */

export function Conduzir() {
  const { turmas, erro } = useTurmas()
  const hoje = hojeSP()
  const prox = useMemo(() => (turmas ?? []).map((t) => ({ t, e: proximo(t, hoje) })).filter((x) => x.e).sort((a, b) => a.e!.data.localeCompare(b.e!.data))[0], [turmas, hoje])
  return (
    <>
      <h1 className="text-3xl md:text-4xl">Conduzir aulas</h1>
      <p className="mt-1 text-lg text-muted-foreground">Chamada, telão, atividades da sala e progresso das suas turmas.</p>
      {erro && <Erro texto={erro} />}
      {!turmas && !erro && <p role="status" className="mt-6 text-muted-foreground">Carregando suas turmas…</p>}
      {turmas && turmas.length === 0 && <p className="mt-6 text-lg">Nenhuma turma ligada a você. A coordenação define quem leciona em cada turma.</p>}
      {prox && (
        <section className="on-dark mt-6 rounded-xl bg-navy p-6 text-white md:p-8" aria-labelledby="proxima">
          <p className="text-sm font-bold tracking-wider text-on-navy uppercase">{prox.e!.data === hoje ? 'Hoje' : dia(prox.e!.data)} · Encontro {String(prox.e!.numero).padStart(2, '0')}</p>
          <h2 id="proxima" className="mt-1 text-2xl md:text-3xl">{nomeCurso(prox.t.curso)}</h2>
          {prox.t.horario && <p className="mt-1 text-on-navy">{prox.t.horario}</p>}
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild variant="light" size="lg"><Link to={`/admin/conduzir/${prox.t.turma_id}/encontro/${prox.e!.encontro_id}`}><ClipboardCheck aria-hidden="true" />Abrir encontro</Link></Button>
            <Button asChild variant="ghost-dark" size="lg"><Link to={`/admin/conduzir/${prox.t.turma_id}/progresso`}><Users aria-hidden="true" />Progresso da turma</Link></Button>
          </div>
        </section>
      )}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {(turmas ?? []).map((t) => (
          <Panel key={t.turma_id} title={nomeCurso(t.curso)} note={[t.ciclo, t.horario].filter(Boolean).join(' · ')} action={<Button asChild variant="outline" size="sm"><Link to={`/admin/conduzir/${t.turma_id}/progresso`}>Progresso</Link></Button>}>
            {t.encontros.length === 0 ? <p className="text-muted-foreground">Esta turma ainda não tem encontros no calendário.</p> : (
              <ol className="-mx-2">{t.encontros.map((e) => (
                <li key={e.encontro_id}><Link to={`/admin/conduzir/${t.turma_id}/encontro/${e.encontro_id}`} className={cn('flex min-h-12 items-center gap-3 rounded-lg px-3 py-2 hover:bg-muted', e.data === hoje && 'bg-info-tint font-bold')}>
                  <CalendarDays className="size-5 shrink-0 text-info" aria-hidden="true" /><span className="w-24 tabular-nums">{dia(e.data)}</span><span className="flex-1">Encontro {e.numero}</span>{e.data === hoje && <span className="text-sm">Hoje</span>}
                </Link></li>))}</ol>
            )}
          </Panel>
        ))}
      </div>
    </>
  )
}

/* ---------- Chamada ---------- */

const presencaRotulo: Record<string, string> = { solicitada: 'Pediu presença', validada: 'Presente', ausente: 'Falta', justificada: 'Justificada' }

function Chamada({ encontro }: { encontro: string }) {
  const [lista, setLista] = useState<LinhaChamada[] | null>(null)
  const [erro, setErro] = useState('')
  const [linha, setLinha] = useState<Record<string, { ocupado?: boolean; erro?: string; ok?: string }>>({})
  const [filtro, setFiltro] = useState<'todos' | 'conferir'>('todos')
  const carregar = useCallback(() => chamada(encontro).then((l) => { setLista(l); setErro('') }, (e) => setErro(erroDoProfessor(e))), [encontro])
  useEffect(() => { void carregar() }, [carregar])
  async function marcar(u: LinhaChamada, situacao: 'validada' | 'ausente' | 'justificada', reposicao = false) {
    if (linha[u.user_id]?.ocupado) return // evita clique duplo e gravações cruzadas na mesma linha
    setLinha((x) => ({ ...x, [u.user_id]: { ocupado: true } }))
    try {
      const r = await registrarPresenca(encontro, u.user_id, situacao, reposicao)
      // O horário do pedido do aluno é mantido pelo servidor; a tela só mostra o que voltou dele.
      setLista((l) => l?.map((x) => (x.user_id === u.user_id ? { ...x, situacao: r.situacao, registrada_em: r.registrada_em, solicitada_em: r.solicitada_em, reposicao } : x)) ?? null)
      setLinha((x) => ({ ...x, [u.user_id]: { ok: `Salvo: ${presencaRotulo[r.situacao]}` } }))
    } catch (e) { setLinha((x) => ({ ...x, [u.user_id]: { erro: erroDoProfessor(e) } })) }
  }
  if (erro) return <Erro texto={erro} />
  if (!lista) return <p role="status" className="text-muted-foreground">Carregando a chamada…</p>
  const conta = (s: string | null) => lista.filter((x) => x.situacao === s).length
  const mostrar = filtro === 'conferir' ? lista.filter((x) => !x.situacao || x.situacao === 'solicitada') : lista
  return (
    <section aria-label="Chamada">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[['Presentes', conta('validada')], ['Pediram presença', conta('solicitada')], ['Sem registro', conta(null)], ['Falta ou justificada', conta('ausente') + conta('justificada')]].map(([t, n]) => (
          <div key={t} className="rounded-lg border bg-white p-3"><dt className="text-sm text-muted-foreground">{t}</dt><dd className="text-2xl font-bold tabular-nums">{n}</dd></div>))}
      </dl>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button size="sm" variant={filtro === 'todos' ? 'navy' : 'outline'} aria-pressed={filtro === 'todos'} onClick={() => setFiltro('todos')}>Todos ({lista.length})</Button>
        <Button size="sm" variant={filtro === 'conferir' ? 'navy' : 'outline'} aria-pressed={filtro === 'conferir'} onClick={() => setFiltro('conferir')}>A conferir ({conta('solicitada') + conta(null)})</Button>
        <Button size="sm" variant="ghost" onClick={() => void carregar()}><RefreshCw aria-hidden="true" />Atualizar</Button>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">A Aula 00 e a Aula 01 do primeiro encontro têm uma chamada só. O horário do pedido do aluno nunca é alterado.</p>
      {lista.length === 0 ? <p className="mt-4">Nenhum aluno matriculado nesta turma.</p> : (
        <ul className="mt-4 divide-y rounded-xl border bg-white">{mostrar.map((u) => {
          const st = linha[u.user_id]
          return (
            <li key={u.user_id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{u.nome}</p>
                <p className="text-sm text-muted-foreground">{u.situacao ? presencaRotulo[u.situacao] : 'Sem registro'}{u.solicitada_em && ` · pediu em ${diaHora(u.solicitada_em)}`}{u.reposicao && ' · reposição'}</p>
                <p aria-live="polite" className="text-sm">{st?.ok && <span className="font-semibold text-sucesso"><Check className="mr-1 inline size-4" aria-hidden="true" />{st.ok}</span>}{st?.erro && <span role="alert" className="font-semibold text-erro">{st.erro}</span>}</p>
              </div>
              <div className="flex flex-wrap gap-2" role="group" aria-label={`Presença de ${u.nome}`}>
                {([['validada', 'Presente'], ['ausente', 'Falta'], ['justificada', 'Justificada']] as const).map(([s, t]) => (
                  <Button key={s} size="sm" variant={u.situacao === s ? 'navy' : 'outline'} aria-pressed={u.situacao === s} disabled={st?.ocupado} onClick={() => void marcar(u, s)}>{t}</Button>))}
                <Button size="sm" variant="ghost" disabled={st?.ocupado} onClick={() => void marcar(u, 'validada', true)} title="Presença em horário de reposição">Reposição</Button>
              </div>
            </li>)
        })}</ul>
      )}
    </section>
  )
}

/* ---------- Atividades da sala ---------- */

function RegistroAtividade({ a, alunos, entregas, aoSalvar }: { a: AtividadePresencial; alunos: LinhaChamada[]; entregas: EntregaRegistrada[]; aoSalvar: () => void }) {
  const opcoes = situacoesPara(a)
  const [form, setForm] = useState<Record<string, { situacao: SituacaoRegistro; nota: string; obs: string }>>({})
  const [st, setSt] = useState<Record<string, { ocupado?: boolean; ok?: string; erro?: string }>>({})
  const valor = (u: string) => form[u] ?? { situacao: (entregas.find((e) => e.user_id === u)?.situacao === 'entregue' ? (a.avaliativa ? 'aguardando_correcao' : 'realizada') : 'pendente') as SituacaoRegistro, nota: '', obs: '' }
  async function salvar(u: LinhaChamada) {
    const f = valor(u.user_id)
    const comNota = opcoes.find((o) => o.v === f.situacao)?.nota
    let n: number | null = null
    if (comNota) {
      n = Number(f.nota.replace(',', '.'))
      if (!f.nota.trim() || !Number.isFinite(n) || n < 0 || (a.nota_maxima !== null && n > a.nota_maxima)) { setSt((x) => ({ ...x, [u.user_id]: { erro: `Informe uma nota de 0 a ${nota(a.nota_maxima ?? 10)}.` } })); return }
    }
    if (st[u.user_id]?.ocupado) return
    setSt((x) => ({ ...x, [u.user_id]: { ocupado: true } }))
    try {
      const r = await registrarEntrega(a.id, u.user_id, f.situacao, n, f.obs)
      setSt((x) => ({ ...x, [u.user_id]: { ok: `Salvo às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}${r.nota !== null ? ` · nota ${nota(r.nota)}` : ''}` } }))
      aoSalvar()
    } catch (e) { setSt((x) => ({ ...x, [u.user_id]: { erro: erroDoProfessor(e) } })) }
  }
  return (
    <Panel title={a.titulo} as="h3" note={[a.avaliativa ? `Vale nota · até ${nota(a.nota_maxima)}` : 'Não vale nota: sem campo de nota', a.obrigatoria ? 'Obrigatória' : 'Opcional', a.permite_recuperacao && 'Tem recuperação'].filter(Boolean).join(' · ')}>
      {a.criterios && <details className="-mt-2 mb-3"><summary className="min-h-11 cursor-pointer py-2 font-semibold text-info">Critérios</summary><Markdown texto={a.criterios} /></details>}
      <ul className="divide-y">{alunos.map((u) => {
        const f = valor(u.user_id)
        const atual = entregas.find((e) => e.user_id === u.user_id)
        const comNota = opcoes.find((o) => o.v === f.situacao)?.nota
        const s = st[u.user_id]
        return (
          <li key={u.user_id} className="py-3">
            <p className="font-semibold">{u.nome} <span className="font-normal text-muted-foreground">· hoje: {atual ? atual.situacao.replace('_', ' ') : 'sem registro'}{atual?.nota !== null && atual?.nota !== undefined ? ` (${nota(atual.nota)})` : ''}</span></p>
            <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_7rem_1fr_auto] sm:items-end">
              <label className="grid gap-1 text-sm font-semibold">Situação
                <select className="min-h-11 rounded-lg border bg-white px-3 text-base font-normal" value={f.situacao} onChange={(e) => setForm((x) => ({ ...x, [u.user_id]: { ...f, situacao: e.target.value as SituacaoRegistro } }))}>
                  {opcoes.map((o) => <option key={o.v} value={o.v}>{o.t}</option>)}
                </select></label>
              {comNota ? <label className="grid gap-1 text-sm font-semibold">Nota (0 a {nota(a.nota_maxima ?? 10)})
                <input inputMode="decimal" className="min-h-11 rounded-lg border bg-white px-3 text-base font-normal" value={f.nota} onChange={(e) => setForm((x) => ({ ...x, [u.user_id]: { ...f, nota: e.target.value } }))} /></label> : <span className="max-sm:hidden" />}
              <label className="grid gap-1 text-sm font-semibold">Observação (só a equipe vê)
                <input className="min-h-11 rounded-lg border bg-white px-3 text-base font-normal" maxLength={500} value={f.obs} onChange={(e) => setForm((x) => ({ ...x, [u.user_id]: { ...f, obs: e.target.value } }))} /></label>
              <Button type="button" onClick={() => void salvar(u)} disabled={s?.ocupado}>{s?.ocupado ? 'Salvando…' : 'Salvar'}</Button>
            </div>
            <p aria-live="polite" className="mt-1 text-sm">{s?.ok && <span className="font-semibold text-sucesso"><Check className="mr-1 inline size-4" aria-hidden="true" />{s.ok}</span>}{s?.erro && <span role="alert" className="font-semibold text-erro">{s.erro}</span>}</p>
          </li>)
      })}</ul>
    </Panel>
  )
}

function AtividadesSala({ encontro, aulas }: { encontro: string; aulas: AulaDoEncontro[] }) {
  const [dados, setDados] = useState<{ atividades: AtividadePresencial[]; alunos: LinhaChamada[]; entregas: EntregaRegistrada[] } | null>(null)
  const [erro, setErro] = useState('')
  const carregar = useCallback(() => Promise.all([atividadesPresenciais(aulas.map((x) => x.id)), chamada(encontro)])
    .then(async ([atividades, alunos]) => ({ atividades, alunos, entregas: await entregasDe(atividades.map((x) => x.id)) }))
    .then(setDados, (e) => setErro(erroDoProfessor(e))), [aulas, encontro])
  useEffect(() => { void carregar() }, [carregar])
  if (erro) return <Erro texto={erro} />
  if (!dados) return <p role="status" className="text-muted-foreground">Carregando as atividades…</p>
  if (!dados.atividades.length) return <p>As aulas deste encontro não têm atividade feita na sala.</p>
  return <div className="space-y-6">{dados.atividades.map((a) => <RegistroAtividade key={a.id} a={a} alunos={dados.alunos} entregas={dados.entregas.filter((e) => e.atividade_id === a.id)} aoSalvar={() => void carregar()} />)}</div>
}

/* ---------- Telão: janela de controle ---------- */

function ControleTelao({ aulas, curso, encontro }: { aulas: AulaDoEncontro[]; curso: string; encontro: string }) {
  const [aulaId, setAulaId] = useState(aulas[0]?.id ?? '')
  const [dados, setDados] = useState<AulaProfessor | null>(null)
  const [erro, setErro] = useState('')
  const [i, setI] = useState(0)
  const [imagens, setImagens] = useState<Record<string, string>>({})
  const canal = useRef<BroadcastChannel | null>(null)
  const atualRef = useRef<MensagemTelao | null>(null)
  const palco = useRef<HTMLDivElement>(null)
  const slides: SlideTelao[] = useMemo(() => (dados?.conteudo ? slidesTelao(dados.conteudo) : []), [dados])
  const aula = aulas.find((a) => a.id === aulaId)

  useEffect(() => {
    if (!aulaId) return
    let vivo = true
    aulaProfessor(aulaId).then(async (d) => {
      if (!vivo) return
      setDados(d); setI(0); setErro('')
      // URLs assinadas das imagens do telão (1 hora, só na memória).
      const precisa = new Set((d.conteudo ? slidesTelao(d.conteudo) : []).map((s) => s.recurso).filter(Boolean) as string[])
      const pares = await Promise.all((d.recursos ?? []).filter((r) => precisa.has(r.recurso)).map(async (r) => [r.recurso, await urlRecurso(r.caminho).catch(() => '')] as const))
      if (vivo) setImagens(Object.fromEntries(pares.filter(([, u]) => u)))
    }, (e) => { if (vivo) setErro(erroDoProfessor(e)) })
    return () => { vivo = false }
  }, [aulaId])

  const s = slides[i]
  const meta = s?.recurso ? dados?.conteudo?.recursos?.find((r) => r.id === s.recurso) : undefined
  // Só o que pode ser projetado: nada de notas, cronograma ou gabarito.
  const mensagem: Extract<MensagemTelao, { tipo: 'slide' }> | null = s && aula ? {
    tipo: 'slide', curso: nomeCurso(curso), aula: `Aula ${String(aula.numero).padStart(2, '0')}`, indice: i, total: slides.length, titulo: s.titulo,
    ...(s.texto ? { texto: s.texto } : {}),
    ...(s.recurso && imagens[s.recurso] ? { imagem: { url: imagens[s.recurso], alt: meta?.alt ?? '' } } : {}),
  } : null

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const c = new BroadcastChannel(canalTelao(encontro))
    c.onmessage = (ev: MessageEvent<MensagemTelao>) => { if (ev.data?.tipo === 'pronto' && atualRef.current) c.postMessage(atualRef.current) }
    canal.current = c
    return () => { c.close(); canal.current = null }
  }, [encontro])
  useEffect(() => { atualRef.current = mensagem; if (mensagem) canal.current?.postMessage(mensagem) })

  const notas = s ? dados?.professor?.[s.id] : undefined
  const tempo = s ? dados?.cronograma?.find((c) => c.etapa === s.id) : undefined
  const ir = (n: number) => setI(Math.max(0, Math.min(slides.length - 1, n)))
  const teclas = (e: KeyboardEvent) => {
    if (['ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); ir(i + 1) }
    if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); ir(i - 1) }
  }
  if (!aulas.length) return <p>Este encontro ainda não tem aulas.</p>
  return (
    <section aria-label="Telão">
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 font-semibold">Aula
          <select className="min-h-11 rounded-lg border bg-white px-3 font-normal" value={aulaId} onChange={(e) => setAulaId(e.target.value)}>
            {aulas.map((a) => <option key={a.id} value={a.id}>{String(a.numero).padStart(2, '0')}. {a.titulo}</option>)}
          </select></label>
        <Button type="button" variant="navy" onClick={() => window.open(`/telao?sala=${encodeURIComponent(encontro)}`, canalTelao(encontro), 'popup,width=1280,height=720')} disabled={typeof BroadcastChannel === 'undefined'}><ExternalLink aria-hidden="true" />Abrir telão em outra janela</Button>
        <Button type="button" variant="outline" onClick={() => void palco.current?.requestFullscreen?.()}><MonitorPlay aria-hidden="true" />Apresentar aqui</Button>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">Arraste a janela do telão para o projetor. Ela recebe só o título, o texto e a imagem de cada etapa; as notas abaixo ficam só nesta janela.</p>
      {erro && <Erro texto={erro} />}
      {dados?.formato === 'antigo' && <p className="mt-4">Esta aula ainda está no formato antigo, sem etapas para o telão. Importe a versão v2 em “Importar aulas”.</p>}
      {dados?.formato === 'v2' && !slides.length && <p className="mt-4">Esta aula não tem etapas marcadas para o telão.</p>}
      {s && (
        <div className="mt-4 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
          <div tabIndex={0} onKeyDown={teclas} aria-label="Controle do telão. Use as setas para trocar a etapa." className="rounded-xl">
            <div ref={palco} className="bg-black"><QuadroTelao slide={mensagem} className="rounded-xl" /></div>
            <div className="mt-3 grid grid-cols-[auto_1fr_auto] items-center gap-3">
              <Button type="button" size="lg" variant="outline" onClick={() => ir(i - 1)} disabled={i === 0}><ArrowLeft aria-hidden="true" />Anterior</Button>
              <p className="text-center font-semibold tabular-nums" aria-live="polite">Etapa {i + 1} de {slides.length}: {s.titulo}</p>
              <Button type="button" size="lg" onClick={() => ir(i + 1)} disabled={i === slides.length - 1}>Próxima<ArrowRight aria-hidden="true" /></Button>
            </div>
          </div>
          <Panel title="Só para você" note="Não aparece no telão">
            {tempo && <p className="font-semibold">{tempo.inicio && `${tempo.inicio} · `}{tempo.minutos} min</p>}
            {notas?.minutos && !tempo && <p className="font-semibold">{notas.minutos} min</p>}
            {notas?.notas && <Markdown texto={notas.notas} className="-mt-2" />}
            {notas?.pergunta_para_turma && <p className="mt-3"><strong>Pergunte à turma:</strong> {notas.pergunta_para_turma}</p>}
            {notas?.sinal_de_dificuldade && <p className="mt-3"><strong>Se houver dificuldade:</strong> {notas.sinal_de_dificuldade}</p>}
            {!notas && <p className="text-muted-foreground">Sem notas para esta etapa.</p>}
            {!!dados?.cronograma?.length && <details className="mt-4"><summary className="min-h-11 cursor-pointer py-2 font-semibold text-info">Cronograma do encontro</summary>
              <ol className="space-y-1">{dados.cronograma.map((c, k) => <li key={k} className={cn('flex gap-3', c.etapa === s.id && 'font-bold')}><span className="w-14 tabular-nums">{c.inicio}</span><span className="w-14 tabular-nums">{c.minutos} min</span><span>{slides.find((x) => x.id === c.etapa)?.titulo ?? c.etapa ?? c.atividade}</span></li>)}</ol></details>}
          </Panel>
        </div>
      )}
    </section>
  )
}

/* ---------- Página do encontro ---------- */

export function Encontro() {
  const { turma: turmaId, encontro: encontroId } = useParams()
  const { turmas, erro } = useTurmas()
  const turma = turmas?.find((t) => t.turma_id === turmaId)
  const enc = turma?.encontros.find((e) => e.encontro_id === encontroId)
  const [aulas, setAulas] = useState<AulaDoEncontro[] | null>(null)
  const [erroAulas, setErroAulas] = useState('')
  useEffect(() => {
    if (!turma || !enc) return
    aulasDoEncontro(turma.curso, enc.numero).then(setAulas, (e) => setErroAulas(erroDoProfessor(e)))
  }, [turma, enc])
  if (erro) return <Erro texto={erro} />
  if (!turmas) return <p role="status" className="text-muted-foreground">Carregando…</p>
  if (!turma || !enc) return <p>Encontro não encontrado ou fora das suas turmas. <Link className="font-semibold text-info underline" to="/admin/conduzir">Voltar</Link></p>
  return (
    <>
      <Link to="/admin/conduzir" className="inline-flex min-h-11 items-center gap-2 font-semibold text-info"><ArrowLeft className="size-5" aria-hidden="true" />Conduzir aulas</Link>
      <h1 className="mt-1 text-3xl">{nomeCurso(turma.curso)} · Encontro {String(enc.numero).padStart(2, '0')}</h1>
      <p className="mt-1 text-lg text-muted-foreground">{dia(enc.data)}{turma.horario && ` · ${turma.horario}`}{aulas && aulas.length > 0 && ` · ${aulas.map((a) => `Aula ${String(a.numero).padStart(2, '0')}`).join(' + ')}`}</p>
      {erroAulas && <Erro texto={erroAulas} />}
      <Tabs defaultValue="chamada" className="mt-6">
        <TabsList>
          <TabsTrigger value="chamada"><ClipboardCheck aria-hidden="true" />Chamada</TabsTrigger>
          <TabsTrigger value="telao"><Monitor aria-hidden="true" />Telão</TabsTrigger>
          <TabsTrigger value="atividades"><Check aria-hidden="true" />Atividades da sala</TabsTrigger>
        </TabsList>
        <TabsContent value="chamada" className="mt-5"><Chamada encontro={enc.encontro_id} /></TabsContent>
        <TabsContent value="telao" className="mt-5">{aulas ? <ControleTelao aulas={aulas} curso={turma.curso} encontro={enc.encontro_id} /> : <p role="status">Carregando as aulas…</p>}</TabsContent>
        <TabsContent value="atividades" className="mt-5">{aulas ? <AtividadesSala encontro={enc.encontro_id} aulas={aulas} /> : <p role="status">Carregando as aulas…</p>}</TabsContent>
      </Tabs>
    </>
  )
}

/* ---------- Progresso da turma ---------- */

const estadoCurto: Record<Estado, string> = { bloqueada: 'Bloq.', disponivel: 'Disp.', em_andamento: 'Andam.', aguardando_avaliacao: 'Aval.', concluida: 'Feita', recuperacao_pendente: 'Recup.' }
const estadoClasse: Record<Estado, string> = {
  bloqueada: 'text-muted-foreground', disponivel: 'bg-info-tint text-info', em_andamento: 'bg-atencao-tint text-atencao',
  aguardando_avaliacao: 'bg-info-tint text-info', concluida: 'bg-sucesso-tint text-sucesso', recuperacao_pendente: 'bg-erro-tint text-erro font-bold',
}

export function ProgressoDaTurma() {
  const { turma: turmaId } = useParams()
  const { turmas, erro } = useTurmas()
  const turma = turmas?.find((t) => t.turma_id === turmaId)
  const [linhas, setLinhas] = useState<LinhaProgresso[] | null>(null)
  const [erroP, setErroP] = useState('')
  useEffect(() => { if (turmaId) progressoTurma(turmaId).then(setLinhas, (e) => setErroP(erroDoProfessor(e))) }, [turmaId])
  const aulas = useMemo(() => {
    const m = new Map<string, number>()
    for (const l of linhas ?? []) for (const a of l.aulas) m.set(a.aula_id, a.numero)
    return [...m.entries()].sort((a, b) => a[1] - b[1])
  }, [linhas])
  if (erro || erroP) return <Erro texto={erro || erroP} />
  if (!linhas || !turmas) return <p role="status" className="text-muted-foreground">Carregando o progresso…</p>
  const apoio = linhas.filter((l) => l.aulas.some((a) => a.estado === 'recuperacao_pendente'))
  return (
    <>
      <Link to="/admin/conduzir" className="inline-flex min-h-11 items-center gap-2 font-semibold text-info"><ArrowLeft className="size-5" aria-hidden="true" />Conduzir aulas</Link>
      <h1 className="mt-1 text-3xl">Progresso da turma{turma && ` · ${nomeCurso(turma.curso)}`}</h1>
      <p className="mt-1 text-muted-foreground">Estado de cada aula para cada aluno, como o servidor calcula. Só a equipe da turma vê.</p>
      <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border bg-white p-3"><dt className="text-sm text-muted-foreground">Alunos</dt><dd className="text-2xl font-bold">{linhas.length}</dd></div>
        <div className="rounded-lg border bg-white p-3"><dt className="text-sm text-muted-foreground">Com recuperação pendente</dt><dd className="text-2xl font-bold">{apoio.length}</dd></div>
        {aulas.slice(0, 2).map(([id, n]) => <div key={id} className="rounded-lg border bg-white p-3"><dt className="text-sm text-muted-foreground">Aula {String(n).padStart(2, '0')} feita</dt><dd className="text-2xl font-bold tabular-nums">{linhas.filter((l) => l.aulas.find((a) => a.aula_id === id)?.estado === 'concluida').length}/{linhas.length}</dd></div>)}
      </dl>
      {linhas.length === 0 ? <p className="mt-6">Nenhum aluno matriculado.</p> : (
        <div className="mt-6 overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Estado das aulas por aluno</caption>
            <thead><tr className="border-b"><th scope="col" className="sticky left-0 bg-white p-3">Aluno</th>{aulas.map(([id, n]) => <th key={id} scope="col" className="p-3 text-center tabular-nums">Aula {String(n).padStart(2, '0')}</th>)}</tr></thead>
            <tbody>{linhas.map((l) => (
              <tr key={l.user_id} className="border-b last:border-0">
                <th scope="row" className="sticky left-0 bg-white p-3 font-semibold">{l.nome}</th>
                {aulas.map(([id]) => { const e = l.aulas.find((a) => a.aula_id === id)?.estado; return <td key={id} className="p-1.5 text-center">{e ? <span className={cn('inline-block min-w-14 rounded-md px-2 py-1', estadoClasse[e])} title={estadoTexto[e]}>{estadoCurto[e]}<span className="sr-only"> ({estadoTexto[e]})</span></span> : '—'}</td> })}
              </tr>))}</tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-sm text-muted-foreground">Legenda: {Object.entries(estadoCurto).map(([k, v]) => `${v} = ${estadoTexto[k as Estado]}`).join(' · ')}.</p>
    </>
  )
}
