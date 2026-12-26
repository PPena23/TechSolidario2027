import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, FileUp, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { AppHeading, Panel } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { courses } from '@/data/courses'
import { supabase, useConta } from '@/lib/conta'
import { importar, lerArquivos, ROTULO_PREVIA, type ArquivoLido, type AulaLida } from '@/lib/aulas/importador'

type Versao = { id: string; versao: number; situacao: string; versao_conteudo: string | null; criada_em: string; publicada_em: string | null }
type AulaComVersoes = { id: string; curso_id: string; numero: number; titulo: string; chave: string; publicada: boolean; aula_versoes: Versao[] }

const SITUACAO: Record<string, string> = { rascunho: 'Rascunho', publicada: 'Publicada', arquivada: 'Arquivada', descartada: 'Descartada' }
const quando = (d: string) => new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
const nomeCurso = (id: string) => courses.find((c) => c.slug === id)?.title ?? id

/** Uma aula do arquivo: erros, prévia, diferenças e o botão de importar. */
function CartaoAula({ lida, arquivo, onImportada }: { lida: AulaLida; arquivo: string; onImportada: () => void }) {
  const [ocupado, setOcupado] = useState(false)
  const [feito, setFeito] = useState<string | null>(null)
  const p = lida.previa
  const pode = !lida.erros.length && p && (p.situacao === 'nova' || p.situacao === 'vincular' || p.situacao === 'nova_versao') && !feito
  async function gravar() {
    setOcupado(true)
    try {
      const r = await importar(lida, arquivo)
      const msg = r.resultado === 'conflito' ? `Parou: ${r.motivo}` : r.resultado === 'sem_mudanca' ? 'Nada mudou.' : `Gravada como rascunho, versão ${r.versao}.`
      setFeito(msg); toast.success(msg); onImportada()
    } catch (e) {
      toast.error('Nada foi gravado', { description: e instanceof Error ? e.message : String(e) })
    } finally { setOcupado(false) }
  }
  return (
    <li className="rounded-xl border bg-white p-5">
      <p className="text-sm text-muted-foreground">{lida.chave}</p>
      <h3 className="text-lg font-bold">{lida.titulo}</h3>
      {lida.erros.length > 0 ? (
        <div role="alert" className="mt-3">
          <p className="flex items-center gap-2 font-semibold text-destructive"><TriangleAlert className="size-5" aria-hidden="true" /> Não pode ser importada ({lida.erros.length} {lida.erros.length === 1 ? 'problema' : 'problemas'})</p>
          <ul className="mt-2 list-disc space-y-1 pl-6 text-[0.9375rem]">{lida.erros.slice(0, 30).map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      ) : p && p.situacao !== 'invalida' && (
        <div className="mt-3 space-y-3">
          <p className="flex items-start gap-2 font-semibold">
            {p.situacao === 'conflito' ? <TriangleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" /> : <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-brand-strong" aria-hidden="true" />}
            <span>{ROTULO_PREVIA[p.situacao]}{p.motivo ? ` Motivo: ${p.motivo}.` : ''}{p.existente?.titulo ? ` Aula existente: "${p.existente.titulo}".` : ''}</span>
          </p>
          <p className="text-[0.9375rem]">
            {(lida.aula.etapas as unknown[]).length} etapas · {((lida.aula.atividades as unknown[]) ?? []).length} atividades · {((lida.aula.questionarios as unknown[]) ?? []).length} questionários · {lida.recursos.length} recursos
          </p>
          {lida.recursos.length > 0 && (
            <ul className="text-[0.9375rem]">{lida.recursos.map((r) => <li key={r.recurso.id}>{r.recurso.arquivo}: {r.estado === 'conferido' ? 'conferido (tamanho e SHA-256)' : 'já está guardado no servidor'}</li>)}</ul>
          )}
          {lida.diferencas && (
            <details className="rounded-lg bg-secondary/60 p-3" open>
              <summary className="cursor-pointer font-semibold">O que muda em relação à versão {p.anterior?.versao} ({SITUACAO[p.anterior?.situacao ?? ''] ?? ''})</summary>
              {lida.diferencas.length === 0 ? <p className="mt-2">Só a forma do arquivo mudou; o conteúdo é o mesmo.</p> : (
                <ul className="mt-2 space-y-1 text-[0.9375rem]">{lida.diferencas.map((d) => <li key={`${d.parte}-${d.item}`}><strong>{d.parte}</strong>: {d.item} ({d.mudanca})</li>)}</ul>
              )}
            </details>
          )}
          {feito ? <p role="status" className="font-semibold text-brand-strong">{feito}</p> : (
            <Button onClick={gravar} disabled={!pode || ocupado}>{ocupado ? 'Gravando…' : 'Importar como rascunho'}</Button>
          )}
        </div>
      )}
    </li>
  )
}

/** Importar aulas no formato v2 e cuidar das versões (publicar e voltar é só com a coordenação). */
export function ImportarAulas() {
  const conta = useConta()
  const coordenacao = conta.estado === 'dentro' && conta.papel === 'coordenacao'
  const [lendo, setLendo] = useState(false)
  const [lidos, setLidos] = useState<ArquivoLido[]>([])
  const [aulas, setAulas] = useState<AulaComVersoes[] | null>(null)

  const carregar = useCallback(() => {
    if (!supabase) return
    void supabase.from('aulas').select('id, curso_id, numero, titulo, chave, publicada, aula_versoes!aula_versoes_aula_id_fkey(id, versao, situacao, versao_conteudo, criada_em, publicada_em)')
      .not('chave', 'is', null).order('curso_id').order('numero')
      .then(({ data, error }) => error ? toast.error('Não foi possível carregar as versões', { description: error.message }) : setAulas(data as AulaComVersoes[]))
  }, [])
  useEffect(carregar, [carregar])

  async function escolher(files: FileList | null) {
    if (!files?.length) return
    setLendo(true)
    try { setLidos(await lerArquivos(Array.from(files))) } catch (e) {
      toast.error('Não consegui ler os arquivos', { description: e instanceof Error ? e.message : String(e) })
    } finally { setLendo(false) }
  }

  async function acao(nome: 'publicar_versao' | 'descartar_rascunho', versao: Versao, aula: AulaComVersoes) {
    const texto = nome === 'publicar_versao'
      ? `Publicar a versão ${versao.versao} de "${aula.titulo}"? Os alunos passam a ver esta versão.`
      : `Descartar o rascunho ${versao.versao} de "${aula.titulo}"? Ele fica no histórico.`
    if (!window.confirm(texto)) return
    const { error } = await supabase!.rpc(nome, { p_versao: versao.id })
    if (error) { toast.error('Não foi feito', { description: error.message.includes('publicar_so_coordenacao') ? 'Só a coordenação publica aulas.' : error.message }); return }
    toast.success(nome === 'publicar_versao' ? `Versão ${versao.versao} publicada` : 'Rascunho descartado')
    carregar()
  }

  if (!supabase) return <AppHeading title="Importar aulas" lead="Disponível só com o banco ligado (fora do modo demonstração)." />
  return (
    <>
      <AppHeading title="Importar aulas (formato v2)" lead="O arquivo é conferido, comparado com o que já existe e gravado como rascunho. Publicar é um passo à parte, só da coordenação." />
      <Panel title="1. Escolha os arquivos">
        <p className="text-[0.9375rem] text-muted-foreground">Escolha o JSON da aula e, junto, as imagens e outros arquivos que ele cita (por exemplo, 01-mesa.svg).</p>
        <label className="mt-4 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border-2 border-dashed px-5 font-semibold focus-within:ring-2 focus-within:ring-ring">
          <FileUp className="size-5" aria-hidden="true" /> {lendo ? 'Conferindo…' : 'Escolher arquivos'}
          <input type="file" multiple accept=".json,.svg,.webp,.png,.jpg,.pdf,.zip,.mp3" className="sr-only" onChange={(e) => { void escolher(e.target.files); e.target.value = '' }} disabled={lendo} />
        </label>
      </Panel>
      {lidos.length > 0 && (
        <Panel title="2. Confira e importe" className="mt-6">
          {lidos.map((a) => (
            <section key={a.nome} className="mt-2 first:mt-0" aria-label={`Arquivo ${a.nome}`}>
              <h3 className="font-semibold">{a.nome}</h3>
              {a.erro ? <p role="alert" className="text-destructive">{a.erro}</p> : (
                <ul className="mt-2 space-y-3">{a.aulas.map((l) => <CartaoAula key={l.chave} lida={l} arquivo={a.nome} onImportada={carregar} />)}</ul>
              )}
            </section>
          ))}
        </Panel>
      )}
      <Panel title="Versões das aulas v2" className="mt-6">
        {!aulas ? <p role="status">Carregando…</p> : aulas.length === 0 ? <p>Nenhuma aula v2 importada ainda.</p> : (
          <ul className="divide-y">
            {aulas.map((a) => (
              <li key={a.id} className="py-4">
                <p className="text-sm text-muted-foreground">{nomeCurso(a.curso_id)} · aula {a.numero} · {a.chave}</p>
                <p className="font-semibold">{a.titulo} {a.publicada && <Badge className="ml-2">Publicada</Badge>}</p>
                <ul className="mt-2 space-y-2">
                  {[...a.aula_versoes].sort((x, y) => y.versao - x.versao).map((v) => (
                    <li key={v.id} className="flex flex-wrap items-center gap-3 text-[0.9375rem]">
                      <span className="min-w-56">Versão {v.versao}{v.versao_conteudo ? ` (autor ${v.versao_conteudo})` : ''}: <strong>{SITUACAO[v.situacao]}</strong>, {quando(v.publicada_em ?? v.criada_em)}</span>
                      {coordenacao && (v.situacao === 'rascunho' || v.situacao === 'arquivada') && (
                        <Button size="sm" variant={v.situacao === 'rascunho' ? 'default' : 'outline'} onClick={() => acao('publicar_versao', v, a)}>
                          {v.situacao === 'rascunho' ? 'Publicar' : 'Voltar para esta versão'}<span className="sr-only"> (versão {v.versao} de {a.titulo})</span>
                        </Button>
                      )}
                      {v.situacao === 'rascunho' && (
                        <Button size="sm" variant="ghost" onClick={() => acao('descartar_rascunho', v, a)}>Descartar<span className="sr-only"> rascunho {v.versao} de {a.titulo}</span></Button>
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  )
}
