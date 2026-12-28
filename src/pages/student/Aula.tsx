import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { MenuDaConta } from '@/components/shared/MenuDaConta'
import { Logo } from '@/components/brand'
import { AulaAluno, type AulaTela, type Correcao, type PerguntaTela } from '@/components/courses/AulaAluno'
import { LeitorEtapas, type AcoesLeitor, type DadosEstudo, type RespostaQuestionario } from '@/components/aulas/LeitorEtapas'
import { Button } from '@/components/ui/button'
import { courses } from '@/data/courses'
import { supabase } from '@/lib/conta'
import { erroDoLeitor } from '@/lib/aulas/leitor'
import type { Atividade, Entrega, ProgressoAula } from '@/lib/pedagogico'

type Antiga = { aula: AulaTela & { id: string; curso_id: string }; perguntas: PerguntaTela[]; atividades: Atividade[] }
type Carga =
  | { tipo: 'carregando' }
  | { tipo: 'erro'; texto: string; sessao?: boolean }
  | { tipo: 'antiga'; dados: Antiga }
  | { tipo: 'v2'; dados: DadosEstudo; atividades: Atividade[] }

const CAMPOS_ATIVIDADE = 'id, codigo, ordem, titulo, instrucoes, modalidade, tipo, obrigatoria, avaliativa, nota_maxima, categoria, peso, criterios, prazo_dias, tentativas, correcao, permite_recuperacao'

/** URLs assinadas: valem 1 hora e ficam só na memória desta página (nunca no aparelho). */
const urls = new Map<string, { url: string; ate: number }>()
async function urlRecurso(caminho: string) {
  const guardada = urls.get(caminho)
  if (guardada && guardada.ate > Date.now()) return guardada.url
  const { data, error } = await supabase!.storage.from('aulas').createSignedUrl(caminho, 3600)
  if (error || !data) throw error ?? new Error('recurso_indisponivel')
  urls.set(caminho, { url: data.signedUrl, ate: Date.now() + 55 * 60 * 1000 })
  return data.signedUrl
}

/**
 * Uma aula publicada. A ordem é: `aula_estudo` diz se a aula está aberta e em qual formato.
 * Aula v2 abre no leitor em etapas (A11); aula do editor antigo continua no leitor de sempre.
 * Presença, conclusão, entregas e correção passam pelas funções do servidor.
 */
export function StudentLesson() {
  const { id } = useParams()
  const [carga, setCarga] = useState<Carga>({ tipo: 'carregando' })
  const [progresso, setProgresso] = useState<ProgressoAula[]>([])
  const [entregas, setEntregas] = useState<Entrega[]>([])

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
    let vivo = true
    void (async () => {
      const est = await supabase!.rpc('aula_estudo', { p_aula: id })
      if (est.error) {
        const texto = erroDoLeitor(est.error)
        if (vivo) setCarga({ tipo: 'erro', texto, sessao: texto.startsWith('Sua sessão') })
        return
      }
      const r = est.data as { formato: 'antigo' | 'v2' } & DadosEstudo
      if (r.formato === 'v2') {
        const at = await supabase!.from('atividades').select(CAMPOS_ATIVIDADE).eq('aula_id', id).order('ordem')
        if (at.error) throw at.error
        const atividades = (at.data ?? []) as Atividade[]
        await atualizar(r.curso, atividades)
        if (vivo) setCarga({ tipo: 'v2', dados: { ...r, progresso: r.progresso ?? [], recursos: r.recursos ?? [] }, atividades })
        return
      }
      // Formato antigo: o mesmo caminho de antes (as políticas novas continuam permitindo estas leituras na aula aberta).
      const a = await supabase!.from('aulas').select('id, curso_id, numero, titulo, subtitulo, duracao_presencial, duracao_online, conteudo, entrega, desafio, dicionario, encerramento, youtube_id, material_url').eq('id', id).eq('publicada', true).maybeSingle()
      if (a.error || !a.data) { if (vivo) setCarga({ tipo: 'erro', texto: 'Esta aula não está disponível para você.' }); return }
      const [q, at] = await Promise.all([
        supabase!.from('questoes').select('enunciado, alternativas, conta_nota').eq('aula_id', id).order('ordem'),
        supabase!.from('atividades').select(CAMPOS_ATIVIDADE).eq('aula_id', id).order('ordem'),
      ])
      if (q.error || at.error) throw q.error ?? at.error
      const atividades = (at.data ?? []) as Atividade[]
      await atualizar(a.data.curso_id, atividades)
      if (vivo) setCarga({ tipo: 'antiga', dados: { aula: a.data, perguntas: q.data as PerguntaTela[], atividades } })
    })().catch((e) => { if (vivo) setCarga({ tipo: 'erro', texto: erroDoLeitor(e) }) })
    return () => { vivo = false }
  }, [id, atualizar])

  const cursoId = carga.tipo === 'v2' ? carga.dados.curso : carga.tipo === 'antiga' ? carga.dados.aula.curso_id : ''
  const aulaId = carga.tipo === 'v2' ? carga.dados.aula_id : carga.tipo === 'antiga' ? carga.dados.aula.id : ''
  const atividades = carga.tipo === 'v2' ? carga.atividades : carga.tipo === 'antiga' ? carga.dados.atividades : []
  const curso = courses.find((c) => c.slug === cursoId)
  const minha = progresso.find((p) => p.aula_id === aulaId)
  const situacao = minha
    ? { estado: minha.estado, data: minha.data, presenca: minha.presenca, solicitada_em: minha.solicitada_em, concluida_em: minha.concluida_em }
    : { estado: 'bloqueada' as const, data: null, presenca: null, solicitada_em: null, concluida_em: null }
  const recarregar = () => atualizar(cursoId, atividades)
  const rpc = async (nome: string, args: Record<string, unknown>) => { const { data, error } = await supabase!.rpc(nome, args); if (error) throw error; return data }

  const acoesV2: AcoesLeitor = {
    marcarEtapa: async (etapa, concluida) => { await rpc('registrar_etapa', { p_aula: aulaId, p_etapa: etapa, p_concluida: concluida }) },
    confirmarPresenca: async () => { await rpc('solicitar_presenca', { p_aula: aulaId }); await recarregar() },
    concluirAula: async () => { await rpc('registrar_progresso', { p_aula: aulaId, p_acao: 'concluir' }); await recarregar() },
    responder: async (questionario, respostas) => { const r = await rpc('responder_questionario', { p_aula: aulaId, p_questionario: questionario, p_respostas: respostas }); await recarregar(); return r as RespostaQuestionario },
    entregar: async (atividade, resposta) => { await rpc('entregar_atividade', { p_atividade: atividade, p_resposta: resposta }); await recarregar() },
    urlRecurso,
  }

  // Aula v2: o leitor tem o próprio cabeçalho (logo, ferramentas e conta) e a trilha de etapas.
  if (carga.tipo === 'v2') return (
    <LeitorEtapas key={carga.dados.aula_id} dados={carga.dados} cursoTitulo={curso?.title ?? 'Curso'} situacao={situacao}
      atividades={carga.atividades} entregas={entregas} linkBoletim={`/aluno/boletim/${cursoId}`} listaAulas="/aluno" acoes={acoesV2}
      marca={<Logo to="/aluno" label="Tech Solidário, voltar para o início do portal" />} conta={<MenuDaConta />} />
  )

  return (
    <div className="min-h-dvh bg-ground">
      <header className="border-b bg-white">
        <div className="wrap flex h-18 items-center justify-between gap-4">
          <Logo label="Tech Solidário, ir para o site" />
          <MenuDaConta />
        </div>
      </header>
      <main id="conteudo" className="wrap py-6 md:py-10">
        {carga.tipo === 'erro' ? (
          <div role="alert">
            <p className="text-lg font-semibold">{carga.texto}</p>
            <p className="mt-2 text-muted-foreground">{carga.sessao ? 'Por segurança, a entrada vence depois de um tempo.' : 'Ela pode ainda não ter sido liberada pela equipe, ou a internet caiu.'}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              {carga.sessao ? <Button asChild><Link to="/entrar">Entrar de novo</Link></Button> : <Button type="button" onClick={() => location.reload()}>Tentar de novo</Button>}
              <Button asChild variant="outline"><Link to="/aluno">Voltar para o início</Link></Button>
            </div>
          </div>
        ) : carga.tipo === 'carregando' ? (
          <p role="status" className="text-lg text-muted-foreground">Abrindo a aula…</p>
        ) : (
          <AulaAluno
            key={carga.dados.aula.id}
            aula={carga.dados.aula} perguntas={carga.dados.perguntas} cursoTitulo={curso?.title ?? 'Curso'} foto={curso?.photo}
            aulas={progresso.map((p) => ({ id: p.aula_id, numero: p.numero, titulo: p.titulo, estado: p.estado }))}
            situacao={situacao}
            atividades={carga.dados.atividades} entregas={entregas}
            voltar={<Link to="/aluno" className="font-semibold text-brand-strong underline underline-offset-4">← Voltar para o início</Link>}
            linkAula={(a) => `/aluno/aula/${a.id}`}
            listaAulas="/aluno"
            acoes={{
              confirmarPresenca: async () => { await rpc('solicitar_presenca', { p_aula: aulaId }); await recarregar() },
              concluir: async () => { await rpc('registrar_progresso', { p_aula: aulaId, p_acao: 'concluir' }); await recarregar() },
              entregar: async (atividade, resposta) => { await rpc('entregar_atividade', { p_atividade: atividade, p_resposta: resposta }); await recarregar() },
              corrigir: async (respostas) => { const d = await rpc('corrigir_questionario', { p_aula: aulaId, p_respostas: respostas }); await recarregar(); return d as Correcao },
            }}
          />
        )}
      </main>
    </div>
  )
}
