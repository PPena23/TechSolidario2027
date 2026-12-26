import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Download, MessageCircle, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { AppHeading, Choice, Empty, Field, Stat, Status } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { courses } from '@/data/courses'
import { cn } from '@/lib/utils'
import { mensagensReais } from '@/lib/ambiente'
import { curso, faltaAvisar, gmailValido, linkWhatsApp, mudarSituacao, quando, rotulo, salvarGmail, telefone, ultimaVista, usePainel, type Inscricao, type Situacao, type Turma } from '@/lib/painel'

const filtros = ['Todas', 'Falta avisar', 'Desistências'] as const
type Filtro = (typeof filtros)[number]
const TODOS = 'Todos os cursos'
const ocupa = (i: Inscricao) => i.situacao === 'reservada' || i.situacao === 'matriculada'

export function Lugares({ n, de }: { n: number; de: number }) {
  return (
    <span className="inline-flex items-center gap-3">
      <span className="flex gap-[2px]" aria-hidden="true">{Array.from({ length: de }, (_, i) => <span key={i} className={cn('h-4 w-[6px] rounded-[2px]', i < n ? 'bg-brand' : 'bg-[#d3dce4]')} />)}</span>
      <span className="tabular-nums">{n} de {de}</span>
    </span>
  )
}

function Foto({ i }: { i: Inscricao }) {
  const iniciais = i.estudante.nome.trim().split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase()
  if (i.foto) return <img src={i.foto} alt={`Foto de ${i.estudante.nome}`} className="size-20 shrink-0 rounded-lg bg-secondary object-cover" />
  return <span className="flex size-20 shrink-0 items-center justify-center rounded-lg bg-secondary text-xl font-bold text-navy" aria-hidden="true">{iniciais}</span>
}

/** Ação que muda a inscrição no banco e depois atualiza a lista. */
function useAcao() {
  const painel = usePainel()!
  const [ocupado, setOcupado] = useState<string | null>(null)
  const rodar = async (id: string, trabalho: () => Promise<string | void>) => {
    setOcupado(id)
    try {
      const ok = await trabalho()
      await painel.recarregar()
      if (ok) toast.success(ok)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não conseguimos salvar.')
    } finally {
      setOcupado(null)
    }
  }
  return { ocupado, rodar }
}

function Ficha({ i, nova, livres, acao, pedirGmail, pedirDesistencia }: {
  i: Inscricao; nova: boolean; livres: number; acao: ReturnType<typeof useAcao>
  pedirGmail: (i: Inscricao) => void; pedirDesistencia: (i: Inscricao) => void
}) {
  const painel = usePainel()!
  const e = i.estudante
  const avisado = painel.avisadoEm(i)
  const falta = faltaAvisar(painel, i)
  const ocupado = acao.ocupado === i.id
  const confirmar = () => e.gmail ? acao.rodar(i.id, async () => { await mudarSituacao(i.id, 'matriculada'); return `Matrícula de ${e.nome} confirmada.` }) : pedirGmail(i)
  const chamar = () => acao.rodar(i.id, async () => { await mudarSituacao(i.id, 'reservada'); return `${e.nome} ficou com a vaga. Avise pelo WhatsApp.` })
  const reativar = () => acao.rodar(i.id, async () => {
    try { await mudarSituacao(i.id, 'reservada'); return `${e.nome} voltou para a turma.` } catch {
      await mudarSituacao(i.id, 'espera'); return `A turma está cheia: ${e.nome} voltou para a lista de espera.`
    }
  })
  return (
    <li className={cn('flex gap-4 rounded-xl border bg-white p-4 md:p-5', falta && 'border-brand', i.situacao === 'cancelada' && 'bg-secondary/60')}>
      <Foto i={i} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <div className="min-w-0">
            <h3 className="text-lg leading-snug">{e.nome}{nova && <span className="ml-2 align-middle text-sm font-bold text-brand-strong">Nova</span>}</h3>
            <p className="text-[0.9375rem] text-muted-foreground">{e.idade} anos{e.responsavel && e.idade < 18 ? `. Responsável: ${e.responsavel}` : ''}</p>
          </div>
          <Status>{i.situacao === 'espera' ? `Lista de espera, ${i.posicao}º` : rotulo(i)}</Status>
        </div>
        <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-[0.9375rem] sm:grid-cols-2">
          <div><dt className="inline text-muted-foreground">WhatsApp: </dt><dd className="inline tabular-nums">{telefone(e.telefone) || 'Apagado'}</dd></div>
          <div><dt className="inline text-muted-foreground">Mora em: </dt><dd className="inline">{[e.bairro, e.cidade].filter(Boolean).join(', ') || 'Não informado'}</dd></div>
          <div className="min-w-0"><dt className="inline text-muted-foreground">Gmail: </dt><dd className="inline break-all">{e.gmail ?? 'Ainda não tem'}</dd></div>
          <div><dt className="inline text-muted-foreground">Experiência: </dt><dd className="inline">{e.experiencia ?? 'Não informou'}</dd></div>
          <div className="sm:col-span-2"><dt className="inline text-muted-foreground">Inscrição: </dt><dd className="inline tabular-nums">{quando(i.criado_em)}{i.chamada_em && `. Saiu da espera em ${quando(i.chamada_em)}`}</dd></div>
        </dl>
        {(i.situacao === 'reservada' || i.situacao === 'espera') && (
          <p className={cn('mt-3 text-[0.9375rem] font-semibold', falta ? 'text-brand-strong' : 'text-green-strong')}>
            {falta ? (i.chamada_em ? 'Saiu da lista de espera: falta avisar que abriu a vaga.' : 'Falta mandar a mensagem.') : `Mensagem aberta em ${quando(avisado!)}.`}
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          {e.telefone && i.situacao !== 'cancelada' && (
            <Button asChild size="sm" variant={falta ? 'default' : 'outline'}>
              <a href={linkWhatsApp(i)} target="_blank" rel="noopener noreferrer" onClick={(ev) => { if (!mensagensReais) { ev.preventDefault(); toast.info('Homologação: WhatsApp desligado. Nada foi enviado.') } painel.marcarAvisado(i) }}>
                <MessageCircle aria-hidden="true" />WhatsApp<span className="sr-only"> para {e.nome}</span>
              </a>
            </Button>
          )}
          {i.situacao === 'reservada' && <Button size="sm" variant="outline" disabled={ocupado} onClick={confirmar}>Confirmar matrícula</Button>}
          {i.situacao === 'espera' && livres > 0 && <Button size="sm" variant="outline" disabled={ocupado} onClick={chamar}>Dar a vaga</Button>}
          {(ocupa(i) || i.situacao === 'espera') && <Button size="sm" variant="ghost" disabled={ocupado} onClick={() => pedirDesistencia(i)}>Desistiu</Button>}
          {i.situacao === 'cancelada' && <Button size="sm" variant="outline" disabled={ocupado} onClick={reativar}>Desfazer desistência</Button>}
        </div>
      </div>
    </li>
  )
}

function planilha(lista: Inscricao[]) {
  const col = ['Curso', 'Situação', 'Nome', 'Idade', 'Responsável', 'WhatsApp', 'Bairro', 'Cidade', 'Gmail', 'Experiência', 'Inscrição']
  const cel = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const linhas = lista.map((i) => [curso(i.turma.curso_id)?.short, i.situacao === 'espera' ? `Lista de espera, ${i.posicao}º` : rotulo(i), i.estudante.nome, i.estudante.idade, i.estudante.responsavel, telefone(i.estudante.telefone), i.estudante.bairro, i.estudante.cidade, i.estudante.gmail, i.estudante.experiencia, quando(i.criado_em)].map(cel).join(';'))
  const blob = new Blob([`﻿${[col.map(cel).join(';'), ...linhas].join('\r\n')}`], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `inscricoes-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export function Inscricoes() {
  const painel = usePainel()!
  const acao = useAcao()
  // Na primeira visita, conta como nova só o que chegar com a página aberta.
  const [desde] = useState(() => ultimaVista() ?? new Date().toISOString())
  const [filtro, setFiltro] = useState<Filtro>('Todas')
  const [qual, setQual] = useState(TODOS)
  const [busca, setBusca] = useState('')
  const [gmailDe, setGmailDe] = useState<Inscricao | null>(null)
  const [saiu, setSaiu] = useState<Inscricao | null>(null)
  const { estado, turmas, inscricoes, em, marcarVisto } = painel

  useEffect(() => { if (estado === 'pronto') marcarVisto() }, [estado, inscricoes, marcarVisto])

  const nomes = useMemo(() => [TODOS, ...turmas.map((t) => curso(t.curso_id)?.short ?? t.curso_id)], [turmas])
  const ativas = inscricoes.filter((i) => i.situacao !== 'cancelada')
  const espera = inscricoes.filter((i) => i.situacao === 'espera').length
  const ocupadas = inscricoes.filter(ocupa).length
  const vagas = turmas.reduce((s, t) => s + t.vagas, 0)

  const termo = busca.trim().toLowerCase()
  const passa = (i: Inscricao) =>
    (filtro === 'Desistências' ? i.situacao === 'cancelada' : filtro === 'Falta avisar' ? faltaAvisar(painel, i) : i.situacao !== 'cancelada')
    && (!termo || i.estudante.nome.toLowerCase().includes(termo))
  const mostradas = turmas.filter((t) => qual === TODOS || (curso(t.curso_id)?.short ?? t.curso_id) === qual)

  const desistir = async () => {
    const i = saiu!
    setSaiu(null)
    await acao.rodar(i.id, async () => {
      await mudarSituacao(i.id, 'cancelada')
      return `Desistência de ${i.estudante.nome} registrada.`
    })
  }

  const enviarGmail = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault()
    const i = gmailDe!
    const g = String(new FormData(ev.currentTarget).get('gmail') ?? '')
    if (!gmailValido(g)) { toast.error('Use um endereço que termine em @gmail.com.'); return }
    setGmailDe(null)
    await acao.rodar(i.id, async () => {
      await salvarGmail(i.estudante.id, g)
      await mudarSituacao(i.id, 'matriculada')
      return `Matrícula de ${i.estudante.nome} confirmada.`
    })
  }

  if (estado === 'carregando') return <p role="status" className="py-10 text-lg text-muted-foreground">Buscando as inscrições…</p>
  if (estado === 'erro') return (
    <>
      <AppHeading title="Inscrições" />
      <Empty title="Não conseguimos buscar as inscrições" text="Confira a internet e tente de novo. Se continuar, saia e entre de novo com a conta da coordenação." />
      <Button className="mt-5" onClick={() => void painel.recarregar()}><RefreshCw aria-hidden="true" />Tentar de novo</Button>
    </>
  )

  return (
    <>
      <AppHeading
        title="Inscrições"
        lead={painel.pendentes ? `${painel.pendentes} ${painel.pendentes === 1 ? 'pessoa espera' : 'pessoas esperam'} a mensagem de vocês. A lista se atualiza sozinha a cada minuto.` : 'Todo mundo já recebeu mensagem. A lista se atualiza sozinha a cada minuto.'}
        action={<>
          <Button variant="outline" onClick={() => void painel.recarregar().then(() => toast.success('Lista atualizada.'))}><RefreshCw aria-hidden="true" />Atualizar</Button>
          <Button variant="outline" disabled={!inscricoes.length} onClick={() => planilha(inscricoes)}><Download aria-hidden="true" />Baixar planilha</Button>
        </>}
      />
      <dl className="grid grid-cols-2 gap-x-6 gap-y-7 rounded-xl border bg-white p-5 md:p-6 lg:grid-cols-4">
        <Stat label="Inscrições" value={ativas.length} hint={inscricoes.length > ativas.length ? `e ${inscricoes.length - ativas.length} desistências` : 'sem desistências'} />
        <Stat label="Vagas ocupadas" value={ocupadas} hint={`de ${vagas} nas ${turmas.length} turmas`} />
        <Stat label="Lista de espera" value={espera} />
        <Stat label="Falta avisar" value={painel.pendentes} hint={em ? `Atualizado às ${em.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : undefined} />
      </dl>

      <div className="mt-7 space-y-4">
        <Choice label="Curso" options={nomes} value={qual} onChange={setQual} />
        <div className="flex flex-wrap items-end gap-4">
          <Choice label="Situação" options={filtros} value={filtro} onChange={setFiltro} />
          <Field label="Buscar por nome" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} className="w-full sm:w-72" />
        </div>
      </div>

      {!inscricoes.length ? (
        <div className="mt-8"><Empty title="Nenhuma inscrição ainda" text="Quando alguém se inscrever pelo site, a pessoa aparece aqui e o painel avisa." /></div>
      ) : (
        <div className="mt-8 space-y-12">
          {mostradas.map((t) => <TurmaBloco key={t.id} t={t} todas={inscricoes.filter((i) => i.turma.id === t.id)} passa={passa} desde={desde} acao={acao} pedirGmail={setGmailDe} pedirDesistencia={setSaiu} />)}
        </div>
      )}

      <Dialog open={!!saiu} onOpenChange={(o) => { if (!o) setSaiu(null) }}>
        <DialogContent className="gap-0 p-6 sm:max-w-lg md:p-7">
          <DialogTitle className="text-2xl">Registrar desistência?</DialogTitle>
          <DialogDescription className="mt-2 text-base">
            {saiu && `${saiu.estudante.nome} sai de ${curso(saiu.turma.curso_id)?.short}.`}
            {saiu && saiu.situacao !== 'espera' && ' Se houver alguém na lista de espera, a primeira pessoa fica com a vaga e aparece aqui para receber a mensagem.'}
            {' '}Dá para desfazer depois, se a vaga ainda estiver livre.
          </DialogDescription>
          <div className="mt-6 flex justify-end gap-3">
            <Button variant="outline" onClick={() => setSaiu(null)}>Cancelar</Button>
            <Button onClick={() => void desistir()}>Registrar desistência</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!gmailDe} onOpenChange={(o) => { if (!o) setGmailDe(null) }}>
        <DialogContent className="gap-0 p-6 sm:max-w-lg md:p-7">
          <DialogTitle className="text-2xl">Falta o Gmail</DialogTitle>
          <DialogDescription className="mt-2 text-base">
            A matrícula só fecha com uma conta do Google, que a pessoa usa para entrar no portal do aluno. Se ainda não tem, deixe a vaga reservada e crie a conta com ela no primeiro dia.
          </DialogDescription>
          <form className="mt-6 grid gap-5" onSubmit={(ev) => void enviarGmail(ev)}>
            <Field label={`Gmail de ${gmailDe?.estudante.nome ?? ''}`} name="gmail" type="email" inputMode="email" autoComplete="off" autoCapitalize="none" required placeholder="nome@gmail.com" />
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setGmailDe(null)}>Cancelar</Button>
              <Button>Salvar e confirmar</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}

function TurmaBloco({ t, todas, passa, desde, acao, pedirGmail, pedirDesistencia }: {
  t: Turma; todas: Inscricao[]; passa: (i: Inscricao) => boolean; desde: string | null; acao: ReturnType<typeof useAcao>
  pedirGmail: (i: Inscricao) => void; pedirDesistencia: (i: Inscricao) => void
}) {
  const c = courses.find((x) => x.slug === t.curso_id)
  const ocupadas = todas.filter(ocupa).length
  const livres = t.vagas - ocupadas
  const fila = todas.filter((i) => i.situacao === 'espera').length
  const ordem: Record<Situacao, number> = { reservada: 0, matriculada: 1, espera: 2, concluida: 3, cancelada: 4 }
  const lista = todas.filter(passa).sort((a, b) => ordem[a.situacao] - ordem[b.situacao] || a.criado_em.localeCompare(b.criado_em))
  return (
    <section aria-labelledby={`t-${t.id}`}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h2 id={`t-${t.id}`} className="text-xl">{c?.short ?? t.curso_id}</h2>
          <p className="text-muted-foreground">{t.horario}{fila ? `. ${fila} na lista de espera` : ''}</p>
        </div>
        <Lugares n={ocupadas} de={t.vagas} />
      </div>
      {lista.length ? (
        <ul className="grid gap-3 xl:grid-cols-2">
          {lista.map((i) => <Ficha key={i.id} i={i} nova={!!desde && i.criado_em > desde} livres={livres} acao={acao} pedirGmail={pedirGmail} pedirDesistencia={pedirDesistencia} />)}
        </ul>
      ) : <p className="rounded-xl bg-muted px-5 py-6 text-muted-foreground">Nada para mostrar nesta turma com este filtro.</p>}
    </section>
  )
}
