import { useState, type ReactNode } from 'react'
import { ArrowDown, MessageCircle } from 'lucide-react'
import { Field } from '@/components/shared'
import { cn } from '@/lib/utils'

/** Um exemplo para mexer em cada curso. Tudo acontece na tela, nada é enviado. */
const num = (v: string) => Math.min(Math.max(Number(v) || 0, 0), 999999)
const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

function Stage({ controls, children }: { controls: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-6 rounded-xl bg-ground p-5 md:p-8 lg:grid-cols-[1fr_1.5fr] lg:gap-10">
      <div className="grid content-start gap-5">{controls}</div>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

const Value = ({ children }: { children: ReactNode }) => <span className="font-bold text-[#ffc27a]">{children}</span>

function ProgramDemo() {
  const [name, setName] = useState('Maria')
  const [total, setTotal] = useState('90')
  const [people, setPeople] = useState('4')
  const safe = name.replace(/["\\{}]/g, '')
  const t = num(total)
  const p = Math.max(1, Math.floor(num(people)))
  return (
    <Stage controls={<>
      <Field label="Seu nome" name="demo-nome" maxLength={20} value={name} onChange={(e) => setName(e.target.value)} />
      <Field label="Valor da festa, em reais" name="demo-valor" type="number" inputMode="numeric" min={0} value={total} onChange={(e) => setTotal(e.target.value)} />
      <Field label="Quantas pessoas vão dividir" name="demo-pessoas" type="number" inputMode="numeric" min={1} value={people} onChange={(e) => setPeople(e.target.value)} />
    </>}>
      <div className="overflow-hidden rounded-xl bg-navy text-white">
        <p className="bg-navy-soft px-5 py-3 font-semibold">festa.py, em Python</p>
        <pre className="p-5 text-[0.9375rem] leading-8 whitespace-pre-wrap [overflow-wrap:anywhere] md:text-lg md:leading-9"><code>nome = <Value>"{safe}"</Value>{'\n'}valor = <Value>{t}</Value>{'\n'}pessoas = <Value>{p}</Value>{'\n'}parte = valor / pessoas{'\n'}print(f"Oi, {'{nome}'}! Cada um paga R$ {'{parte:.2f}'}")</code></pre>
        <div className="bg-white p-5 text-navy">
          <p className="text-muted-foreground">O que aparece na tela</p>
          <p className="mt-1 text-xl font-bold [overflow-wrap:anywhere]" aria-live="polite">Oi, {safe}! Cada um paga R$ {(t / p).toFixed(2)}</p>
        </div>
      </div>
    </Stage>
  )
}

const siteColors = [
  { name: 'Azul', hex: '#0072a8' },
  { name: 'Verde', hex: '#15803d' },
  { name: 'Laranja', hex: '#96500a' },
  { name: 'Azul-escuro', hex: '#0f2942' },
]
function SiteDemo() {
  const [name, setName] = useState('Doces da Rosa')
  const [line, setLine] = useState('Bolos e tortas feitos em casa')
  const [color, setColor] = useState(siteColors[2])
  return (
    <Stage controls={<>
      <Field label="Nome do site" name="demo-site" maxLength={28} value={name} onChange={(e) => setName(e.target.value)} />
      <Field label="Uma frase sobre ele" name="demo-frase" maxLength={60} value={line} onChange={(e) => setLine(e.target.value)} />
      <fieldset>
        <legend className="mb-2 font-semibold">Cor principal</legend>
        <div className="flex flex-wrap gap-2">
          {siteColors.map((c) => (
            <label key={c.hex} className={cn('flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border bg-white px-3 font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand', color === c ? 'border-navy ring-1 ring-navy' : 'border-input')}>
              <input type="radio" name="demo-cor" checked={color === c} onChange={() => setColor(c)} className="sr-only" />
              <span className="size-5 rounded" style={{ background: c.hex }} />{c.name}
            </label>
          ))}
        </div>
      </fieldset>
    </>}>
      <div className="overflow-hidden rounded-xl border bg-white">
        <p className="bg-secondary px-5 py-3 text-[0.9375rem]">Prévia do seu site</p>
        <div className="px-6 py-10 text-white transition-colors md:px-9 md:py-12" style={{ background: color.hex }}>
          <p className="text-3xl leading-tight font-extrabold [font-stretch:85%] [overflow-wrap:anywhere] md:text-5xl">{name || 'Nome do site'}</p>
          <p className="mt-3 text-lg [overflow-wrap:anywhere]">{line}</p>
          <span className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-4 font-bold" style={{ color: color.hex }}><MessageCircle className="size-5" aria-hidden="true" />Fazer um pedido</span>
        </div>
        <div className="bg-navy p-5 text-white">
          <p className="text-on-navy">O código que faz isso</p>
          <pre className="mt-2 leading-7 whitespace-pre-wrap [overflow-wrap:anywhere]"><code>{'<h1>'}<Value>{name}</Value>{'</h1>'}{'\n'}{'<p>'}<Value>{line}</Value>{'</p>'}{'\n\n'}header {'{'} background: <Value>{color.hex}</Value>; {'}'}</code></pre>
        </div>
      </div>
    </Stage>
  )
}

function SheetDemo() {
  const [rows, setRows] = useState([['Luz', '120'], ['Água', '65'], ['Mercado', '480']])
  const total = rows.reduce((s, r) => s + num(r[1]), 0)
  const cell = 'border border-input px-3 py-2.5'
  return (
    <div className="grid gap-6 rounded-xl bg-ground p-5 md:p-8 lg:grid-cols-[1.5fr_1fr] lg:items-center lg:gap-12">
      <table className="w-full border-collapse bg-white text-lg">
        <caption className="sr-only">Planilha de despesas do mês</caption>
        <thead><tr className="bg-secondary"><td className={cn(cell, 'w-12')} /><th scope="col" className={cell}>A</th><th scope="col" className={cell}>B</th></tr></thead>
        <tbody>
          <tr><th scope="row" className={cn(cell, 'bg-secondary')}>1</th><td className={cn(cell, 'font-bold')}>Despesa</td><td className={cn(cell, 'text-right font-bold')}>Valor em reais</td></tr>
          {rows.map(([n, v], i) => (
            <tr key={n}>
              <th scope="row" className={cn(cell, 'bg-secondary')}>{i + 2}</th><td className={cell}>{n}</td>
              <td className="border border-input p-0"><input aria-label={`Valor de ${n}, em reais`} type="number" inputMode="numeric" min={0} value={v} onChange={(e) => setRows(rows.map((r, j) => j === i ? [r[0], e.target.value] : r))} className="h-12 w-full min-w-0 bg-brand-tint px-3 text-right text-lg font-semibold tabular-nums" /></td>
            </tr>
          ))}
          <tr className="bg-green text-white"><th scope="row" className={cell}>5</th><td className={cn(cell, 'font-bold')}>Total</td><td className={cn(cell, 'text-right font-bold tabular-nums')}>{total.toLocaleString('pt-BR')}</td></tr>
        </tbody>
      </table>
      <div>
        <p className="text-muted-foreground">O que está escrito na célula B5</p>
        <p className="mt-1 text-2xl font-bold">=SOMA(B2:B4)</p>
        <p className="mt-6 text-muted-foreground">As despesas do mês somam</p>
        <p className="num mt-1 text-5xl text-green [overflow-wrap:anywhere]" aria-live="polite">{brl(total)}</p>
      </div>
    </div>
  )
}

function AutomationDemo() {
  const [name, setName] = useState('João')
  const [order, setOrder] = useState('2 bolos de cenoura')
  const [day, setDay] = useState('sexta-feira')
  const step = 'rounded-xl bg-white p-5'
  return (
    <Stage controls={<>
      <p className="text-xl font-bold">1. A pessoa preenche o formulário</p>
      <Field label="Nome" name="demo-cliente" maxLength={24} value={name} onChange={(e) => setName(e.target.value)} />
      <Field label="Encomenda" name="demo-encomenda" maxLength={40} value={order} onChange={(e) => setOrder(e.target.value)} />
      <Field label="Para quando" name="demo-dia" maxLength={24} value={day} onChange={(e) => setDay(e.target.value)} />
    </>}>
      <div className={step}>
        <p className="text-xl font-bold">2. A planilha recebe a linha</p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-3">
          {[['Nome', name], ['Encomenda', order], ['Entrega', day]].map(([k, v]) => <div key={k} className="min-w-0 rounded-lg bg-orange-tint p-3"><dt className="text-[0.9375rem]">{k}</dt><dd className="min-h-7 font-semibold [overflow-wrap:anywhere]">{v}</dd></div>)}
        </dl>
      </div>
      <ArrowDown className="mx-auto my-2 size-7 text-orange-strong" aria-hidden="true" />
      <div className={step}>
        <p className="text-xl font-bold">3. A resposta fica pronta</p>
        <p className="mt-4 max-w-md rounded-xl bg-green-tint p-4 text-lg [overflow-wrap:anywhere]" aria-live="polite">Oi, {name || 'tudo bem'}! Recebemos sua encomenda: {order || 'a combinar'}. A entrega está marcada para {day || 'um dia a combinar'}.</p>
      </div>
    </Stage>
  )
}

const demos: Record<string, () => ReactNode> = {
  'programacao-do-zero': ProgramDemo,
  'criacao-de-sites': SiteDemo,
  'informatica-do-zero': SheetDemo,
  'aplicativos-ia-e-automacao': AutomationDemo,
}
export function CourseDemo({ slug }: { slug: string }) {
  const Demo = demos[slug]
  return <Demo />
}

/* ---------- Como o projeto final pode ficar ---------- */

const Line = ({ w }: { w: string }) => <span className="block h-2.5 rounded-sm bg-secondary" style={{ width: w }} />
const paper = 'rounded-lg bg-white p-4 text-navy'

const previews: Record<string, ReactNode> = {
  'programacao-do-zero': (
    <div className="rounded-xl bg-[#081a2b] p-6 text-lg leading-9 md:p-8">
      <p className="text-xl font-bold">Minha biblioteca</p>
      <p className="mt-3">1. Cadastrar livro</p><p>2. Ver todos os livros</p><p>3. Procurar pelo nome</p>
      <p className="mt-4 text-on-navy">Escolha uma opção: <b className="text-white">3</b></p><p className="text-on-navy">Nome do livro: <b className="text-white">Dom Casmurro</b></p>
      <p className="mt-4 rounded-lg bg-brand-strong px-4 py-2 font-semibold">Encontrado: estante 2, prateleira 4.</p>
    </div>
  ),
  'criacao-de-sites': (
    <div className="overflow-hidden rounded-xl bg-white text-navy">
      <div className="flex items-center justify-between gap-4 px-5 py-4"><b className="text-xl">Ateliê da Lia</b><span className="text-[0.9375rem]">Serviços, Contato</span></div>
      <div className="bg-teal-strong px-5 py-9 text-white"><p className="text-3xl leading-tight font-extrabold [font-stretch:85%]">Sua roupa do jeito que você gosta</p><p className="mt-2 text-lg">Costura e consertos em Serra Azul</p></div>
      <div className="grid grid-cols-3 gap-3 p-5">{['Barra', 'Zíper', 'Ajuste'].map((s) => <div key={s} className="rounded-lg bg-teal-tint p-3 pt-10 font-bold">{s}</div>)}</div>
    </div>
  ),
  'informatica-do-zero': (
    <div className="grid grid-cols-2 gap-3 md:gap-4">
      <div className={paper}><p className="mb-4 font-bold">Currículo</p><div className="space-y-2.5"><Line w="70%" /><Line w="100%" /><Line w="90%" /><Line w="50%" /></div></div>
      <div className={paper}><p className="mb-4 font-bold">Pastas</p><ul className="space-y-1.5">{['Documentos', 'Fotos', 'Contas'].map((f) => <li key={f} className="rounded bg-orange-tint px-3 py-1">{f}</li>)}</ul></div>
      <div className={paper}><p className="mb-4 font-bold">Despesas</p><dl className="space-y-1">{[['Luz', '120'], ['Água', '65'], ['Total', '185']].map(([k, v]) => <div key={k} className={cn('flex justify-between rounded px-2 py-0.5', k === 'Total' && 'bg-green font-bold text-white')}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>
      <div className="flex min-h-36 flex-col justify-end rounded-lg bg-brand-strong p-4"><p className="text-xl leading-tight font-bold">Quem sou eu</p><p>Apresentação pessoal</p></div>
    </div>
  ),
  'aplicativos-ia-e-automacao': (
    <div className="mx-auto max-w-xs rounded-[2rem] bg-[#081a2b] p-3">
      <div className="rounded-[1.4rem] bg-white p-5 text-navy">
        <p className="text-xl font-bold">Eventos do bairro</p>
        <ul className="mt-4 space-y-3">{[['Sáb', 'Mutirão da praça', '12 voluntários'], ['Dom', 'Almoço beneficente', '40 convites'], ['Qua', 'Reunião de pais', 'Às 19h']].map(([d, t, s]) => <li key={t} className="flex items-center gap-3 rounded-lg bg-ground p-3"><span className="rounded-md bg-orange-strong px-2 py-1.5 font-bold text-white">{d}</span><span><b className="block leading-tight">{t}</b>{s}</span></li>)}</ul>
        <p className="mt-4 rounded-lg bg-orange-strong py-3 text-center font-bold text-white">Novo evento</p>
      </div>
    </div>
  ),
}
export function ProjectPreview({ slug, title }: { slug: string; title: string }) {
  return (
    <figure>
      <div role="img" aria-label={`Ilustração de como pode ficar o projeto: ${title}`}>{previews[slug]}</div>
      <figcaption className="mt-4 text-on-navy">Ilustração de como o projeto final da turma pode ficar.</figcaption>
    </figure>
  )
}
