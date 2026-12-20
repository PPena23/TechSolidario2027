import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { BookOpenCheck, CalendarCheck, Lock, LogOut, MessageCircle } from 'lucide-react'
import { Logo } from '@/components/brand'
import { Button } from '@/components/ui/button'
import { courses, firstClass } from '@/data/courses'
import { contact } from '@/data/site'
import { supabase } from '@/lib/conta'
import { dia, estadoCor, estadoTexto, hojeSP, type ProgressoAula } from '@/lib/pedagogico'

/**
 * O que o aluno vê enquanto o portal completo não fica pronto: as próprias inscrições,
 * lidas do banco. Nada de dados de exemplo.
 */
type Linha = { situacao: string; turma_id: string; chamada_em: string | null }
type Dados = { nome: string; inscricoes: (Linha & { curso?: (typeof courses)[number] })[]; progresso: Record<string, ProgressoAula[]> }

const situacao: Record<string, string> = {
  reservada: 'Vaga reservada. A equipe confirma a matrícula pelo WhatsApp.',
  matriculada: 'Matrícula confirmada.',
  espera: 'Lista de espera. Chamamos pelo WhatsApp se abrir uma vaga.',
  cancelada: 'Inscrição cancelada.',
  concluida: 'Curso concluído.',
}

export function StudentEnrolment() {
  const [dados, setDados] = useState<Dados | null>(null)
  const [falhou, setFalhou] = useState(false)
  useEffect(() => {
    void (async () => {
      const [pessoa, inscricoes, vagas] = await Promise.all([
        supabase!.from('estudantes').select('nome').maybeSingle(),
        supabase!.from('inscricoes').select('situacao, turma_id, chamada_em').order('criado_em'),
        supabase!.from('vagas').select('turma_id, curso_id'),
      ])
      if (pessoa.error || inscricoes.error || vagas.error || !pessoa.data) { setFalhou(true); return }
      const cursoDa = new Map((vagas.data ?? []).map((v) => [v.turma_id, courses.find((c) => c.slug === v.curso_id)]))
      const lista = (inscricoes.data as Linha[]).map((i) => ({ ...i, curso: cursoDa.get(i.turma_id) }))
      const ativos = [...new Set(lista.filter((i) => i.curso && (i.situacao === 'matriculada' || i.situacao === 'concluida')).map((i) => i.curso!.slug))]
      const prog = await Promise.all(ativos.map((c) => supabase!.rpc('meu_progresso', { p_curso: c })))
      const progresso: Record<string, ProgressoAula[]> = {}
      ativos.forEach((c, k) => { progresso[c] = (prog[k].data as ProgressoAula[] | null) ?? [] })
      setDados({ nome: pessoa.data.nome, inscricoes: lista, progresso })
    })().catch(() => setFalhou(true))
  }, [])

  return (
    <div className="min-h-dvh bg-ground">
      <header className="border-b bg-white">
        <div className="wrap flex h-[4.5rem] items-center justify-between gap-4">
          <Link to="/" aria-label="Tech Solidário, ir para o site"><Logo /></Link>
          <Button asChild variant="outline" size="sm"><Link to="/sair"><LogOut aria-hidden="true" /> Sair</Link></Button>
        </div>
      </header>
      <main id="conteudo" className="wrap py-12 md:py-20">
        {falhou ? (
          <p role="alert" className="text-lg font-semibold text-destructive">Não conseguimos abrir sua inscrição agora. Tente de novo em alguns minutos ou fale com a equipe pelo WhatsApp.</p>
        ) : !dados ? (
          <p role="status" className="text-lg text-muted-foreground">Abrindo sua inscrição…</p>
        ) : (
          <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr] lg:gap-20">
            <div className="min-w-0">
              <h1 className="t-display">Olá, {dados.nome.split(' ')[0]}</h1>
              <p className="t-lead mt-5 text-muted-foreground">Aqui você acompanha sua inscrição. As aulas, os vídeos e as atividades aparecem neste portal a partir da primeira aula.</p>
              {(() => { const hoje = hojeSP(); const aula = Object.values(dados.progresso).flat().find((a) => a.data === hoje && a.estado !== 'bloqueada' && !a.presenca); return aula ? (<Link to={`/aluno/aula/${aula.aula_id}`} className="mt-8 flex items-center gap-4 rounded-xl bg-brand-strong p-5 text-lg font-semibold text-white hover:opacity-95"><CalendarCheck className="size-7 shrink-0" aria-hidden="true" /><span>Hoje tem encontro: Aula {aula.numero}, {aula.titulo}. Abra a aula e confirme sua presença.</span></Link>) : null })()}
              <ul className="mt-10 space-y-4">
                {dados.inscricoes.map((i) => (
                  <li key={i.turma_id} className="rounded-xl bg-white p-6 md:p-8">
                    <h2 className="t-heading">{i.curso?.title ?? 'Curso'}</h2>
                    {i.curso && <p className="mt-2 text-lg">{i.curso.day}, {i.curso.time}, na {contact.place}. Primeira aula em {firstClass[i.curso.dayShort]}.</p>}
                    <p className="mt-4 rounded-lg bg-brand-tint p-4 text-lg font-semibold">{situacao[i.situacao] ?? i.situacao}</p>
                    {i.curso && (i.situacao === 'matriculada' || i.situacao === 'concluida') && (() => { const lista = dados.progresso[i.curso!.slug] ?? []; const feitas = lista.filter((a) => a.estado === 'concluida').length; return (<div className="mt-6">{lista.length > 0 ? (<><div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="text-lg font-bold">Suas aulas</h3><p className="text-muted-foreground">{feitas} de {lista.length} concluídas</p></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-ground" role="progressbar" aria-label="Aulas concluídas" aria-valuemin={0} aria-valuemax={lista.length} aria-valuenow={feitas}><div className="h-full bg-brand" style={{ width: `${(100 * feitas) / lista.length}%` }} /></div><ul className="mt-4 grid gap-2">{lista.map((a) => { const corpo = (<><span className="min-w-0 flex-1"><span className="text-muted-foreground">Aula {a.numero}</span> {a.titulo}{a.data && <span className="block text-sm font-normal text-muted-foreground">Encontro de {dia(a.data)}</span>}</span><span className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold ${estadoCor[a.estado]}`}>{a.estado === 'bloqueada' && <Lock className="mr-1 inline size-3.5" aria-hidden="true" />}{estadoTexto[a.estado]}</span></>); return <li key={a.aula_id}>{a.estado === 'bloqueada' ? <div className="flex min-h-12 items-center gap-3 rounded-lg bg-ground px-4 py-2 font-semibold opacity-75">{corpo}</div> : <Link to={`/aluno/aula/${a.aula_id}`} className="flex min-h-12 items-center gap-3 rounded-lg bg-ground px-4 py-2 font-semibold hover:bg-brand-tint">{corpo}</Link>}</li> })}</ul></>) : <p className="text-muted-foreground">As aulas aparecem aqui assim que a equipe liberar.</p>}<Button asChild className="mt-5"><Link to={`/aluno/boletim/${i.curso!.slug}`}><BookOpenCheck aria-hidden="true" /> Ver boletim</Link></Button></div>) })()}
                    {i.curso && <Link to={`/cursos/${i.curso.slug}#ementa`} className="mt-4 inline-flex min-h-11 items-center font-semibold text-brand-strong underline underline-offset-4">Ver o que você vai aprender</Link>}
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-5 self-start">
              <div className="rounded-xl bg-white p-7">
                <h2 className="t-heading">Na primeira aula</h2>
                <p className="mt-3 text-lg">Ela começa com a acolhida: a equipe mostra como usar este portal e tira as suas dúvidas. Chegue às {courses[0].time.split(' ')[0]}.</p>
              </div>
              <div className="rounded-xl bg-white p-7">
                <h2 className="t-heading">Precisa mudar algo?</h2>
                <p className="mt-3 text-lg">Para corrigir um dado ou cancelar a inscrição, fale com a equipe.</p>
                <Button asChild variant="outline" className="mt-5"><a href={contact.whatsappUrl} target="_blank" rel="noreferrer"><MessageCircle aria-hidden="true" />{contact.whatsapp}</a></Button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
