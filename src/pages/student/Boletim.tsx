import { useEffect, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, CheckCircle2, CircleDashed, LogOut, Printer } from 'lucide-react'
import { Logo } from '@/components/brand'
import { Button } from '@/components/ui/button'
import { courses } from '@/data/courses'
import { supabase } from '@/lib/conta'
import { categoriaTexto, dia, diaHora, entregaTexto, estadoCor, estadoTexto, nota, pct, presencaTexto, tipoTexto, type Estado, type Presenca, type SituacaoEntrega } from '@/lib/pedagogico'

/** O boletim privado do aluno: tudo vem calculado do banco (`boletim`), nada é somado aqui. */
type Criterio = { minimo?: number; valor?: number | null; ok: boolean }
type Boletim = {
  turma: { ciclo: string; horario: string | null; inicio: string; fim: string } | null
  presencas: { encontro: number; data: string; situacao: Presenca | null; solicitada_em: string | null; registrada_em: string | null; reposicao: boolean | null; observacao: string | null }[]
  frequencia: { presentes: number; realizados: number; total: number; acumulada: number | null; final: number | null }
  atividades: { id: string; aula: number; titulo: string; modalidade: string; tipo: string; obrigatoria: boolean; avaliativa: boolean; categoria: string | null; peso: number; nota_maxima: number | null; prazo: string | null; situacao: SituacaoEntrega; nota: number | null; nota_recuperacao: number | null; tentativas: number; entregue_em: string | null }[]
  categorias: Record<string, { peso: number; media: number | null }>
  media_parcial: number | null
  media_final: number | null
  avaliacoes_sem_correcao: number
  pendentes: { aula: number; titulo: string; prazo: string | null }[]
  recuperacoes: { aula: number; titulo: string; motivo: 'ausencia' | 'atividade' }[]
  progresso: { concluidas: number; total: number; aulas: { aula_id: string; numero: number; titulo: string; data: string | null; estado: Estado }[] }
  projeto: string
  certificacao: { situacao: 'apto' | 'em_andamento' | 'nao_apto'; frequencia: Criterio; entregas: Criterio; aproveitamento: Criterio; projeto: Criterio }
}

const projetoTexto: Record<string, string> = {
  sem_projeto: 'O projeto final ainda não foi cadastrado.', pendente: 'Projeto final ainda não entregue.', entregue: 'Projeto entregue, falta apresentar.',
  apresentado: 'Projeto apresentado, aguardando a nota.', apresentado_e_corrigido: 'Projeto entregue, apresentado e corrigido.', nao_entregue: 'Projeto não entregue.',
}
const certTexto = { apto: 'Apto ao certificado', em_andamento: 'Curso em andamento', nao_apto: 'Ainda não atingiu os critérios' }

function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return <section className="min-w-0 rounded-xl bg-white p-6 md:p-8"><h2 className="t-heading">{titulo}</h2><div className="mt-5">{children}</div></section>
}

export function StudentReport() {
  const { curso = '' } = useParams()
  const titulo = courses.find((c) => c.slug === curso)?.title ?? 'Curso'
  const [b, setB] = useState<Boletim | null>(null)
  const [falhou, setFalhou] = useState(false)
  useEffect(() => {
    void supabase!.rpc('boletim', { p_curso: curso }).then(({ data, error }) => (error || !data ? setFalhou(true) : setB(data as Boletim)))
  }, [curso])

  const criterios = b && [
    ['Frequência de pelo menos 75%', b.certificacao.frequencia.ok, pct(b.certificacao.frequencia.valor)],
    ['Pelo menos 70% das atividades obrigatórias entregues', b.certificacao.entregas.ok, pct(b.certificacao.entregas.valor)],
    ['Média final de pelo menos 7', b.certificacao.aproveitamento.ok, nota(b.certificacao.aproveitamento.valor) || 'sem média ainda'],
    ['Projeto final entregue e apresentado', b.certificacao.projeto.ok, ''],
  ] as const
  // Mostra só as partes da nota que existem no curso (a participação vem da frequência). O servidor faz a mesma conta:
  // categoria sem atividade que vale nota fica fora da média e o peso das outras é redistribuído. Aqui só se mostra o peso.
  // O projeto final entra sempre (regra de 2027: projeto 60% + presença 40%): ele fica na última aula, que só é
  // publicada no fim, e sem isto o aluno veria "presença 100%" durante o curso.
  const emVigor = b ? Object.entries(b.categorias).filter(([k]) => k === 'participacao' || k === 'projeto' || b.atividades.some((a) => a.avaliativa && a.categoria === k)) : []
  const pesoEmVigor = emVigor.reduce((s, [, c]) => s + c.peso, 0) || 1

  return (
    <div className="min-h-dvh bg-ground">
      <header className="border-b bg-white print:hidden">
        <div className="wrap flex h-[4.5rem] items-center justify-between gap-4">
          <Logo label="Tech Solidário, ir para o site" />
          <Button asChild variant="outline" size="sm"><Link to="/sair"><LogOut aria-hidden="true" /> Sair</Link></Button>
        </div>
      </header>
      <main id="conteudo" className="wrap py-10 md:py-16">
        <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
          <Link to="/aluno" className="inline-flex min-h-11 items-center gap-2 font-semibold text-brand-strong underline underline-offset-4"><ArrowLeft className="size-4" aria-hidden="true" /> Minha área</Link>
          {b && <Button variant="outline" size="sm" onClick={() => window.print()}><Printer aria-hidden="true" /> Imprimir</Button>}
        </div>
        <h1 className="t-display mt-6">Boletim de {titulo}</h1>
        {falhou ? (
          <p role="alert" className="mt-8 text-lg font-semibold text-destructive">Não conseguimos abrir o boletim agora. Tente de novo em alguns minutos.</p>
        ) : !b ? (
          <p role="status" className="mt-8 text-lg text-muted-foreground">Abrindo o boletim…</p>
        ) : (
          <div className="mt-8 grid min-w-0 gap-6">
            {b.turma && <p className="text-lg text-muted-foreground">Turma de {dia(b.turma.inicio)} a {dia(b.turma.fim)}{b.turma.horario ? `, ${b.turma.horario}` : ''}. Só você e a equipe do curso veem este boletim.</p>}

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-white p-6"><p className="text-muted-foreground">Média até agora</p><p className="mt-1 text-4xl font-bold">{nota(b.media_parcial) || '—'}</p><p className="mt-1 text-sm text-muted-foreground">{b.avaliacoes_sem_correcao > 0 ? `${b.avaliacoes_sem_correcao} avaliação(ões) aguardando correção, que não contam como zero.` : 'Só com as notas já corrigidas.'}</p></div>
              <div className="rounded-xl bg-white p-6"><p className="text-muted-foreground">Frequência</p><p className="mt-1 text-4xl font-bold">{pct(b.frequencia.acumulada) || '—'}</p><p className="mt-1 text-sm text-muted-foreground">{b.frequencia.presentes} de {b.frequencia.realizados} encontros realizados ({b.frequencia.total} no total).</p></div>
              <div className="rounded-xl bg-white p-6"><p className="text-muted-foreground">Aulas concluídas</p><p className="mt-1 text-4xl font-bold">{b.progresso.concluidas} de {b.progresso.total}</p><p className="mt-1 text-sm text-muted-foreground">{b.media_final !== null ? `Média final: ${nota(b.media_final)}` : 'A média final sai com todas as notas.'}</p></div>
            </div>

            {(b.recuperacoes.length > 0 || b.pendentes.length > 0) && (
              <Bloco titulo="O que falta fazer">
                <ul className="grid gap-2 text-lg">
                  {b.recuperacoes.map((r) => <li key={`r${r.aula}`} className="rounded-lg bg-red-50 p-3"><strong>Aula {r.aula}, {r.titulo}:</strong> {r.motivo === 'ausencia' ? 'falta a fazer reposição. Combine com o professor.' : 'atividade em recuperação.'}</li>)}
                  {b.pendentes.map((p, i) => <li key={`p${i}`} className="rounded-lg bg-amber-50 p-3"><strong>Aula {p.aula}:</strong> entregar “{p.titulo}”{p.prazo ? ` até ${dia(p.prazo)}` : ''}.</li>)}
                </ul>
              </Bloco>
            )}

            <Bloco titulo="Notas por categoria">
              <ul className="grid gap-3 sm:grid-cols-2">
                {emVigor.map(([k, c]) => <li key={k} className="flex items-baseline justify-between gap-3 rounded-lg bg-ground p-4"><span className="font-semibold">{categoriaTexto[k] ?? k} <span className="font-normal text-muted-foreground">({Math.round((100 * c.peso) / pesoEmVigor)}%)</span></span><span className="text-xl font-bold">{c.media !== null ? nota(c.media) : 'sem nota'}</span></li>)}
              </ul>
              <p className="mt-3 text-muted-foreground">Só aparecem as partes que valem nota neste curso; a porcentagem é o quanto cada uma pesa na média final. Os exercícios e os treinos que não valem nota servem para praticar.</p>
            </Bloco>

            <Bloco titulo="Atividades e avaliações">
              {b.atividades.length === 0 ? <p className="text-lg text-muted-foreground">As atividades aparecem aqui conforme as aulas são liberadas.</p> : (
                <div className="overflow-x-auto"><table className="w-full min-w-[40rem] text-left">
                  <thead><tr className="text-muted-foreground"><th className="py-2 pr-3 font-semibold">Aula</th><th className="py-2 pr-3 font-semibold">Atividade</th><th className="py-2 pr-3 font-semibold">Vale nota</th><th className="py-2 pr-3 font-semibold">Situação</th><th className="py-2 font-semibold">Nota</th></tr></thead>
                  <tbody>{b.atividades.map((a) => (
                    <tr key={a.id} className="border-t align-top">
                      <td className="py-3 pr-3">{a.aula}</td>
                      <td className="py-3 pr-3"><span className="font-semibold">{a.titulo}</span><br /><span className="text-sm text-muted-foreground">{tipoTexto[a.tipo] ?? a.tipo}, {a.modalidade}{a.obrigatoria ? ', obrigatória' : ''}{a.prazo ? `, prazo ${dia(a.prazo)}` : ''}</span></td>
                      <td className="py-3 pr-3">{a.avaliativa ? `Sim, até ${nota(a.nota_maxima)}` : 'Não'}</td>
                      <td className="py-3 pr-3">{entregaTexto[a.situacao]}{a.entregue_em ? <span className="block text-sm text-muted-foreground">{diaHora(a.entregue_em)}</span> : null}</td>
                      <td className="py-3 font-semibold">{a.nota !== null ? nota(a.nota) : a.avaliativa && a.situacao === 'entregue' ? 'aguardando' : '—'}{a.nota_recuperacao !== null ? <span className="block text-sm font-normal">recuperação: {nota(a.nota_recuperacao)}</span> : null}</td>
                    </tr>))}</tbody>
                </table></div>
              )}
            </Bloco>

            <Bloco titulo="Presenças">
              <div className="overflow-x-auto"><table className="w-full min-w-[34rem] text-left">
                <thead><tr className="text-muted-foreground"><th className="py-2 pr-3 font-semibold">Encontro</th><th className="py-2 pr-3 font-semibold">Data</th><th className="py-2 pr-3 font-semibold">Situação</th><th className="py-2 font-semibold">Registro</th></tr></thead>
                <tbody>{b.presencas.map((p) => (
                  <tr key={p.encontro} className="border-t align-top">
                    <td className="py-3 pr-3">{p.encontro}</td>
                    <td className="py-3 pr-3">{dia(p.data)}</td>
                    <td className="py-3 pr-3">{p.situacao ? presencaTexto[p.situacao] : 'Sem registro'}{p.reposicao ? ' (reposição)' : ''}</td>
                    <td className="py-3 text-sm">{p.solicitada_em && <span className="block">Você confirmou em {diaHora(p.solicitada_em)}</span>}{p.registrada_em && p.situacao !== 'solicitada' && <span className="block text-muted-foreground">Registrado pela equipe em {diaHora(p.registrada_em)}</span>}{p.observacao && <span className="block text-muted-foreground">{p.observacao}</span>}</td>
                  </tr>))}</tbody>
              </table></div>
            </Bloco>

            <Bloco titulo="Aulas">
              <ul className="grid gap-2">{b.progresso.aulas.map((a) => (
                <li key={a.aula_id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-ground px-4 py-3">
                  {a.estado === 'bloqueada' ? <span><span className="text-muted-foreground">Aula {a.numero}</span> {a.titulo}</span> : <Link to={`/aluno/aula/${a.aula_id}`} className="font-semibold underline-offset-4 hover:underline"><span className="font-normal text-muted-foreground">Aula {a.numero}</span> {a.titulo}</Link>}
                  <span className={`rounded-full px-3 py-1 text-sm font-semibold ${estadoCor[a.estado]}`}>{estadoTexto[a.estado]}</span>
                </li>))}</ul>
            </Bloco>

            <Bloco titulo="Certificado">
              <p className="text-xl font-bold">{certTexto[b.certificacao.situacao]}</p>
              <p className="mt-1 text-lg text-muted-foreground">{projetoTexto[b.projeto] ?? b.projeto}</p>
              <ul className="mt-4 grid gap-2 text-lg">{criterios!.map(([t, ok, v]) => (
                <li key={t} className="flex items-start gap-3">{ok ? <CheckCircle2 className="mt-1 size-5 shrink-0 text-emerald-700" aria-label="Cumprido" /> : <CircleDashed className="mt-1 size-5 shrink-0 text-muted-foreground" aria-label="Ainda não" />}<span>{t}{v ? <span className="text-muted-foreground"> (agora: {v})</span> : null}</span></li>))}</ul>
            </Bloco>
          </div>
        )}
      </main>
    </div>
  )
}
