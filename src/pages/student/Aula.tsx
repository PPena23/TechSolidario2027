import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { LogOut } from 'lucide-react'
import { Logo } from '@/components/brand'
import { AulaAluno, type AulaTela, type PerguntaTela } from '@/components/courses/AulaAluno'
import { Button } from '@/components/ui/button'
import { courses } from '@/data/courses'
import { supabase } from '@/lib/conta'

type Dados = { aula: AulaTela & { id: string; curso_id: string }; perguntas: PerguntaTela[]; aulas: { id: string; numero: number; titulo: string }[] }

/** Uma aula publicada, lida do banco. O banco só entrega aulas publicadas do curso em que a pessoa está matriculada. */
export function StudentLesson() {
  const { id } = useParams()
  const [dados, setDados] = useState<Dados | null>(null)
  const [falhou, setFalhou] = useState(false)
  useEffect(() => {
    if (!id) return
    setDados(null); setFalhou(false)
    void (async () => {
      const a = await supabase!.from('aulas').select('id, curso_id, numero, titulo, subtitulo, duracao_presencial, duracao_online, conteudo, entrega, desafio, dicionario, encerramento, youtube_id, material_url').eq('id', id).eq('publicada', true).maybeSingle()
      if (a.error || !a.data) { setFalhou(true); return }
      const [q, lista] = await Promise.all([
        supabase!.from('questoes').select('enunciado, alternativas, conta_nota').eq('aula_id', id).order('ordem'),
        supabase!.from('aulas').select('id, numero, titulo').eq('curso_id', a.data.curso_id).eq('publicada', true).order('numero'),
      ])
      if (q.error || lista.error) { setFalhou(true); return }
      setDados({ aula: a.data, perguntas: q.data as PerguntaTela[], aulas: lista.data })
      window.scrollTo(0, 0)
    })().catch(() => setFalhou(true))
  }, [id])

  const curso = courses.find((c) => c.slug === dados?.aula.curso_id)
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
            aula={dados.aula} perguntas={dados.perguntas} aulas={dados.aulas} cursoTitulo={curso?.title ?? 'Curso'} foto={curso?.photo}
            voltar={<Link to="/aluno" className="font-semibold text-brand-strong underline underline-offset-4">← Voltar para o início</Link>}
            linkAula={(a) => `/aluno/aula/${a.id}`}
            listaAulas="/aluno"
            corrigir={async (respostas) => {
              const { data, error } = await supabase!.rpc('corrigir_questionario', { p_aula: dados.aula.id, p_respostas: respostas })
              if (error) throw error
              return data as { acertos: number; total: number }
            }}
          />
        )}
      </main>
    </div>
  )
}
