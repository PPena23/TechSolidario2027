import type { ReactNode } from 'react'

/** Markdown simples e seguro (sem HTML solto): títulos, listas, destaques, imagens, links, negrito e itálico. */
const seguro = (u: string) => /^https:\/\//.test(u) || u.startsWith('/')

function inline(t: string, k = 0): ReactNode[] {
  const out: ReactNode[] = []
  const re = /(!\[([^\]]*)\]\(([^)\s]+)\))|(\[([^\]]+)\]\(([^)\s]+)\))|(\*\*([^*]+)\*\*)|(\*([^*]+)\*)/
  let rest = t
  while (rest) {
    const m = rest.match(re)
    if (!m || m.index === undefined) { out.push(rest); break }
    if (m.index) out.push(rest.slice(0, m.index))
    const key = `${k}-${out.length}`
    if (m[1]) out.push(seguro(m[3]) ? <img key={key} src={m[3]} alt={m[2]} className="my-4 max-w-full rounded-lg border" loading="lazy" /> : m[2])
    else if (m[4]) out.push(seguro(m[6]) ? <a key={key} href={m[6]} target="_blank" rel="noreferrer" className="font-semibold text-brand-strong underline underline-offset-4">{m[5]}</a> : m[5])
    else if (m[7]) out.push(<strong key={key}>{m[8]}</strong>)
    else if (m[9]) out.push(<em key={key}>{m[10]}</em>)
    rest = rest.slice(m.index + m[0].length)
  }
  return out
}

export function Markdown({ texto, className }: { texto: string; className?: string }) {
  const blocos: ReactNode[] = []
  const linhas = texto.replace(/\r/g, '').split('\n')
  let i = 0
  while (i < linhas.length) {
    const l = linhas[i]
    const k = `b${i}`
    if (!l.trim()) { i++; continue }
    const h = l.match(/^(#{1,4})\s+(.*)/)
    if (h) { const n = Math.min(h[1].length + 1, 4); const T = `h${n}` as 'h2'; blocos.push(<T key={k} className={n === 2 ? 'mt-8 text-2xl' : 'mt-6 text-xl'}>{inline(h[2], i)}</T>); i++; continue }
    if (/^>\s?/.test(l)) {
      const parte: string[] = []
      while (i < linhas.length && /^>\s?/.test(linhas[i])) parte.push(linhas[i++].replace(/^>\s?/, ''))
      blocos.push(<aside key={k} className="mt-5 rounded-lg border-l-4 border-brand bg-brand-tint p-4 text-lg">{inline(parte.join(' '), i)}</aside>)
      continue
    }
    const lista = /^\s*[-*]\s+/.test(l) ? 'ul' : /^\s*\d+[.)]\s+/.test(l) ? 'ol' : null
    if (lista) {
      const itens: string[] = []
      const re = lista === 'ul' ? /^\s*[-*]\s+/ : /^\s*\d+[.)]\s+/
      while (i < linhas.length && re.test(linhas[i])) itens.push(linhas[i++].replace(re, ''))
      const L = lista
      blocos.push(<L key={k} className={`mt-4 space-y-1.5 pl-6 text-lg ${L === 'ul' ? 'list-disc' : 'list-decimal'}`}>{itens.map((t, j) => <li key={j}>{inline(t, i * 100 + j)}</li>)}</L>)
      continue
    }
    const par: string[] = []
    while (i < linhas.length && linhas[i].trim() && !/^(#{1,4}\s|>|\s*[-*]\s|\s*\d+[.)]\s)/.test(linhas[i])) par.push(linhas[i++])
    blocos.push(<p key={k} className="mt-4 text-lg leading-relaxed">{inline(par.join(' '), i)}</p>)
  }
  return <div className={className}>{blocos}</div>
}
