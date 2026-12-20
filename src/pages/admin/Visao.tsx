import { Link } from 'react-router'
import { RefreshCw } from 'lucide-react'
import { AppHeading, Empty, Panel, PanelLink, Stat, Status } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { curso, faltaAvisar, quando, rotulo, usePainel, type Inscricao } from '@/lib/painel'
import { Lugares } from './Inscricoes'

const ocupa = (i: Inscricao) => i.situacao === 'reservada' || i.situacao === 'matriculada'
const dataCurta = (iso: string) => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`))

/** Painel da coordenação com os números do banco: nada aqui é exemplo. */
export function Visao() {
  const painel = usePainel()!
  const { estado, turmas, inscricoes, em } = painel

  if (estado === 'carregando') return <p role="status" className="py-10 text-lg text-muted-foreground">Buscando os números…</p>
  if (estado === 'erro') return (
    <>
      <AppHeading title="Painel" />
      <Empty title="Não conseguimos buscar os números" text="Confira a internet e tente de novo. Se continuar, saia e entre de novo com a conta da coordenação." />
      <Button className="mt-5" onClick={() => void painel.recarregar()}><RefreshCw aria-hidden="true" />Tentar de novo</Button>
    </>
  )

  const ativas = inscricoes.filter((i) => i.situacao !== 'cancelada')
  const ocupadas = inscricoes.filter(ocupa).length
  const confirmadas = inscricoes.filter((i) => i.situacao === 'matriculada').length
  const espera = inscricoes.filter((i) => i.situacao === 'espera').length
  const desistencias = inscricoes.length - ativas.length
  const vagas = turmas.reduce((s, t) => s + t.vagas, 0)
  const recentes = [...ativas].sort((a, b) => b.criado_em.localeCompare(a.criado_em)).slice(0, 6)
  const ordem = [...turmas].sort((a, b) => a.inicio.localeCompare(b.inicio))

  return (
    <>
      <AppHeading
        title="Painel"
        lead={painel.pendentes ? `${painel.pendentes} ${painel.pendentes === 1 ? 'pessoa espera' : 'pessoas esperam'} a mensagem de vocês.` : ativas.length ? 'Todo mundo já recebeu mensagem.' : 'Ainda não chegou nenhuma inscrição.'}
        action={<Button asChild><Link to="/admin/inscricoes">Responder inscrições</Link></Button>}
      />

      <dl className="grid grid-cols-2 gap-x-6 gap-y-7 rounded-xl border bg-white p-5 md:p-6 lg:grid-cols-4">
        <Stat label="Inscrições" value={ativas.length} hint={desistencias ? `e ${desistencias} ${desistencias === 1 ? 'desistência' : 'desistências'}` : 'sem desistências'} />
        <Stat label="Vagas ocupadas" value={ocupadas} hint={`de ${vagas} nas ${turmas.length} turmas`} />
        <Stat label="Matrículas confirmadas" value={confirmadas} hint={ocupadas > confirmadas ? `${ocupadas - confirmadas} ainda com vaga reservada` : undefined} />
        <Stat label="Lista de espera" value={espera} hint={em ? `Atualizado às ${em.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : undefined} />
      </dl>

      <div className="mt-6 grid gap-6 xl:grid-cols-[3fr_2fr]">
        <Panel title="Vagas por turma" note="Cada turma tem até 12 alunos. Quem passa disso entra na lista de espera.">
          <ul className="divide-y">
            {ordem.map((t) => {
              const daTurma = inscricoes.filter((i) => i.turma.id === t.id)
              const n = daTurma.filter(ocupa).length
              const fila = daTurma.filter((i) => i.situacao === 'espera').length
              const falta = daTurma.filter((i) => faltaAvisar(painel, i)).length
              const c = curso(t.curso_id)
              return (
                <li key={t.id} className="grid gap-x-6 gap-y-2 py-4 first:pt-0 last:pb-0 sm:grid-cols-[1fr_auto] sm:items-center">
                  <div className="min-w-0">
                    <p className="font-bold">{c?.short ?? t.curso_id}</p>
                    <p className="text-[0.9375rem] text-muted-foreground">{t.horario}. Começa em {dataCurta(t.inicio)}.</p>
                    {(fila > 0 || falta > 0) && (
                      <p className="mt-1 text-[0.9375rem]">
                        {fila > 0 && `${fila} na lista de espera`}
                        {fila > 0 && falta > 0 && '. '}
                        {falta > 0 && <span className="font-semibold text-brand-strong">{falta} {falta === 1 ? 'espera' : 'esperam'} mensagem</span>}
                      </p>
                    )}
                  </div>
                  <Lugares n={n} de={t.vagas} />
                </li>
              )
            })}
          </ul>
        </Panel>

        <Panel title="Inscrições mais recentes" action={<PanelLink to="/admin/inscricoes">Ver todas</PanelLink>}>
          {!recentes.length ? <p className="text-muted-foreground">Quando alguém se inscrever pelo site, a pessoa aparece aqui.</p> : (
            <ul className="divide-y">
              {recentes.map((i) => (
                <li key={i.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="font-semibold">{i.estudante.nome}, {i.estudante.idade} anos</p>
                    <p className="text-[0.9375rem] text-muted-foreground">{curso(i.turma.curso_id)?.short ?? i.turma.curso_id}. {quando(i.criado_em)}</p>
                  </div>
                  <Status>{i.situacao === 'espera' ? `Lista de espera, ${i.posicao}º` : rotulo(i)}</Status>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  )
}
