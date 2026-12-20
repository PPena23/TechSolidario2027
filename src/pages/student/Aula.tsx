import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { LogOut } from 'lucide-react'
import { Logo } from '@/components/brand'
import { AulaAluno, type AulaTela, type Correcao, type PerguntaTela } from '@/components/courses/AulaAluno'
import { Button } from '@/components/ui/button'
import { courses } from '@/data/courses'
import { supabase } from '@/lib/conta'
import type { Atividade, Entrega, ProgressoAula } from '@/lib/pedagogico'

type Dados = { aula: AulaTela & { id: string; curso_id: string }; perguntas: PerguntaTela[]; atividades: Atividade[] }

/**
 * Uma aula publicada, lida do banco. Presença, conclusão, entregas e correção passam pelas funções
 * do servidor; o estado de cada aula (bloqueada, disponível...) vem de `meu_progresso`.
 */
export function StudentLesson() {
  const { id } = useParams()
  const [dados, setDados] = useState<Dados | null>(null)
  const [progresso, setProgresso] = useState<ProgressoAula[]>([])
  const [entregas, setEntregas] = useState<Entrega[]>([])
  const [falhou, setFalhou] = useState(false)

  const atualizar = useCallback(async (curso: string, atividades: Atividade[]) => {
    const [p, e] = await Promise.all([
      supabase!.rpc('meu_progresso', { p_curso: curso }),
      atividades.length ? supabase!.from('entregas').select('atividade_id, situacao, nota, nota_recuperacao, tentativas, entregue_em').in('atividade_id', atividades.map((x) => x.id)) : Promise.resolve({ data: [], error: null }),
    ])
    if (p.error || e.error) throw p.error ?? e.error
    setProgresso((p.data ?? []) as ProgressoAula[])
    setEntregas((e.data ?? []) as Entrega[])
  }, [])

  useEffect(() => {
    if (!id) return
    setDados(null); setFalhou(false)
    void (async () => {
      const a = await supabase!.from('aulas').select('id, curso_id, numero, titulo, subtitulo, duracao_presencial, duracao_online, conteudo, entrega, desafio, dicionario, encerramento, youtube_id, material_url').eq('id', id).eq('publicada', true).maybeSingle()
      if (a.error || !a.data) { setFalhou(true); return }
      const [q, at] = await Promise.all([
        supabase!.from('questoes').select('enunciado, alternativas, conta_nota').eq('aula_id', id).order('ordem'),
        supabase!.from('atividades').select('id, codigo, ordem, titulo, instrucoes, modalidade, tipo, obrigatoria, avaliativa, nota_maxima, categoria, peso, criterios, prazo_dias, tentativas, correcao, permite_recuperacao').eq('aula_id', id).order('ordem'),
      ])
      if (q.error || at.error) { setFalhou(true); return }
      const atividades = (at.data ?? []) as Atividade[]
      await atualizar(a.data.curso_id, atividades)
      setDados({ aula: a.data, perguntas: q.data as PerguntaTela[], atividades })
      window.scrollTo(0, 0)
    })().catch(() => setFalhou(true))
  }, [id, atualizar])

  const curso = courses.find((c) => c.slug === dados?.aula.curso_id)
  const minha = progresso.find((p) => p.aula_id === dados?.aula.id)
  const recarregar = () => atualizar(dados!.aula.curso_id, dados!.atividades)
  return (
    <div className="min-h-dvh bg-ground">
      <header className="border-b bg-white">
        <div className="wrap flex h-[4.5rem] items-center justify-between gap-4">
          <Link to="/" aria-label="Tech Solidário, ir para o site"><Logo /></Link>
          <Button asChild variant="outline" size="sm"><Link to="/sair"><LogOut aria-hidden="true" /> Sair</Link></Button>
        </div>
      </header>
      <main id="conteudo" className="wrap py-8 md:py-12">
        {falhou ? (
          <div role="alert"><p className="text-lg font-semibold">Esta aula não está disponível para você.</p><p className="mt-2 text-muted-foreground">Ela pode ainda não ter sido liberada pela equipe.</p><Link to="/aluno" className="mt-4 inline-flex min-h-11 items-center font-semibold text-brand-strong underline underline-offset-4">Voltar para o início</Link></div>
        ) : !dados ? (
          <p role="status" className="text-lg text-muted-foreground">Abrindo a aula…</p>
        ) : (
          <AulaAluno
            key={dados.aula.id}
            aula={dados.aula} perguntas={dados.perguntas} cursoTitulo={curso?.title ?? 'Curso'} foto={curso?.photo}
            aulas={progresso.map((p) => ({ id: p.aula_id, numero: p.numero, titulo: p.titulo, estado: p.estado }))}
            situacao={minha ? { estado: minha.estado, data: minha.data, presenca: minha.presenca, solicitada_em: minha.solicitada_em, concluida_em: minha.concluida_em } : { estado: 'bloqueada', data: null, presenca: null, solicitada_em: null, concluida_em: null }}
            atividades={dados.atividades} entregas={entregas}
            voltar={<Link to="/aluno" className="font-semibold text-brand-strong underline underline-offset-4">← Voltar para o início</Link>}
            linkAula={(a) => `/aluno/aula/${a.id}`}
            listaAulas="/aluno"
            acoes={{
              confirmarPresenca: async () => { const { error } = await supabase!.rpc('solicitar_presenca', { p_aula: dados.aula.id }); if (error) throw error; await recarregar() },
              concluir: async () => { const { error } = await supabase!.rpc('registrar_progresso', { p_aula: dados.aula.id, p_acao: 'concluir' }); if (error) throw error; await recarregar() },
              entregar: async (atividade, resposta) => { const { error } = await supabase!.rpc('entregar_atividade', { p_atividade: atividade, p_resposta: resposta }); if (error) throw error; await recarregar() },
              corrigir: async (respostas) => {
                const { data, error } = await supabase!.rpc('corrigir_questionario', { p_aula: dados.aula.id, p_respostas: respostas })
                if (error) throw error
                await recarregar()
                return data as Correcao
              },
            }}
          />
        )}
      </main>
    </div>
  )
}
