import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { assinar, buscar, CHAVE_AVISOS, CHAVE_VISTO, chaveAviso, Contexto, curso, ESPERA_ENTRE_BUSCAS, lerAvisos, precisaAviso, rotulo, type Assinada, type Estado, type Inscricao, type Painel } from '@/lib/painel'

/** Busca as inscrições ao abrir o painel e a cada minuto, e avisa quando chega alguém. */
export function PainelProvider({ ativo, children }: { ativo: boolean; children: ReactNode }) {
  if (!ativo) return children
  return <Provedor>{children}</Provedor>
}

function Provedor({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const [dados, setDados] = useState<Estado>({ estado: 'carregando', turmas: [], inscricoes: [] })
  const [avisos, setAvisos] = useState(lerAvisos)
  const fotos = useRef(new Map<string, Assinada>())
  const conhecidas = useRef<Set<string> | null>(null)
  const emCurso = useRef<Promise<void> | null>(null)

  const recarregar = useCallback(() => {
    if (emCurso.current) return emCurso.current
    const vez = (async () => {
      try {
        const { turmas, inscricoes } = await buscar()
        await assinar([...new Set(inscricoes.map((i) => i.estudante.foto_caminho).filter((c): c is string => !!c))], fotos.current).catch(() => undefined)
        const lista = inscricoes.map((i) => ({ ...i, foto: i.estudante.foto_caminho ? fotos.current.get(i.estudante.foto_caminho)?.url : undefined }))
        const antes = conhecidas.current
        if (antes) {
          const chegaram = lista.filter((i) => !antes.has(i.id))
          if (chegaram.length) {
            const n = chegaram[0]
            toast.success(chegaram.length === 1 ? `Nova inscrição: ${n.estudante.nome}` : `${chegaram.length} inscrições novas`, {
              description: chegaram.length === 1 ? `${curso(n.turma.curso_id)?.short}. ${rotulo(n)}.` : 'Abra a página de inscrições para avisar cada pessoa.',
              action: { label: 'Ver', onClick: () => navigate('/admin/inscricoes') },
              duration: 15_000,
            })
          }
        } else {
          const desde = localStorage.getItem(CHAVE_VISTO)
          const novas = desde ? lista.filter((i) => i.criado_em > desde).length : 0
          if (novas) toast.success(novas === 1 ? 'Chegou 1 inscrição desde a sua última visita' : `Chegaram ${novas} inscrições desde a sua última visita`, { action: { label: 'Ver', onClick: () => navigate('/admin/inscricoes') }, duration: 15_000 })
        }
        conhecidas.current = new Set(lista.map((i) => i.id))
        setDados({ estado: 'pronto', turmas, inscricoes: lista, em: new Date() })
      } catch {
        setDados((d) => ({ ...d, estado: d.estado === 'pronto' ? 'pronto' : 'erro' }))
      } finally {
        emCurso.current = null
      }
    })()
    emCurso.current = vez
    return vez
  }, [navigate])

  useEffect(() => {
    void recarregar()
    const relogio = setInterval(() => { if (document.visibilityState === 'visible') void recarregar() }, ESPERA_ENTRE_BUSCAS)
    const voltou = () => { if (document.visibilityState === 'visible') void recarregar() }
    document.addEventListener('visibilitychange', voltou)
    return () => { clearInterval(relogio); document.removeEventListener('visibilitychange', voltou) }
  }, [recarregar])

  const valor = useMemo<Painel>(() => {
    const avisadoEm = (i: Inscricao) => avisos[chaveAviso(i)]
    return {
      ...dados,
      recarregar,
      avisadoEm,
      marcarAvisado: (i) => setAvisos((a) => {
        const novo = { ...a, [chaveAviso(i)]: new Date().toISOString() }
        try { localStorage.setItem(CHAVE_AVISOS, JSON.stringify(novo)) } catch { /* vale só nesta visita */ }
        return novo
      }),
      pendentes: dados.inscricoes.filter((i) => precisaAviso(i) && !avisadoEm(i)).length,
      marcarVisto: () => {
        const ultima = dados.inscricoes.map((i) => i.criado_em).sort().at(-1)
        if (ultima) try { localStorage.setItem(CHAVE_VISTO, ultima) } catch { /* sem armazenamento */ }
      },
    }
  }, [dados, avisos, recarregar])

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

