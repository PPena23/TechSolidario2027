import type { ReactNode } from 'react'
import { Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export type Point = { label: string; value: number }
type Fmt = (n: number) => string
const plain: Fmt = (n) => n.toLocaleString('pt-BR')
const axis = { tick: { fill: '#4a5d70', fontSize: 13 }, tickLine: false, axisLine: false } as const

function Tip({ active, payload, label, format, unit }: { active?: boolean; payload?: readonly { value?: unknown }[]; label?: ReactNode; format: Fmt; unit: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg bg-navy px-3 py-2 text-sm text-white shadow-lg">
      <p className="text-on-navy">{label}</p>
      <p className="font-bold">{format(Number(payload[0].value))} {unit}</p>
    </div>
  )
}

/** Todo gráfico tem resumo falado e a tabela equivalente. */
function Frame({ data, summary, format, children, unit }: { data: Point[]; summary: string; format: Fmt; unit: string; children: ReactNode }) {
  return (
    <figure>
      <div role="img" aria-label={summary} className="h-60">{children}</div>
      <details className="mt-3 text-[0.9375rem]">
        <summary className="inline-flex min-h-9 cursor-pointer items-center font-semibold text-brand-strong underline underline-offset-4">Ver em tabela</summary>
        <table className="mt-2 w-full max-w-xs">
          <tbody>
            {data.map((d) => (
              <tr key={d.label} className="border-b last:border-0">
                <th scope="row" className="py-1.5 text-left font-normal text-muted-foreground">{d.label}</th>
                <td className="py-1.5 text-right font-semibold tabular-nums">{format(d.value)} {unit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}

export function Columns({ data, summary, unit = '', format = plain, highlightLast }: { data: Point[]; summary: string; unit?: string; format?: Fmt; highlightLast?: boolean }) {
  return (
    <Frame data={data} summary={summary} format={format} unit={unit}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 4, left: 4, bottom: 0 }} accessibilityLayer={false}>
          <XAxis dataKey="label" {...axis} interval="equidistantPreserveStart" minTickGap={6} />
          <Tooltip cursor={{ fill: '#f3f5f7' }} content={(p) => <Tip active={p.active} payload={p.payload} label={p.label} format={format} unit={unit} />} />
          <Bar dataKey="value" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={30} animationDuration={700}>
            <LabelList dataKey="value" position="top" fill="#0f2942" fontSize={13} fontWeight={700} formatter={(v) => (highlightLast ? '' : format(Number(v)))} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Frame>
  )
}

export function Trend({ data, summary, unit = '', format = plain, domain, target, targetLabel, step, ticks }: { data: Point[]; summary: string; unit?: string; format?: Fmt; domain: [number, number]; target?: number; targetLabel?: string; step?: boolean; ticks?: number[] }) {
  const last = data.length - 1
  return (
    <Frame data={data} summary={summary} format={format} unit={unit}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 24, right: 26, left: 0, bottom: 0 }} accessibilityLayer={false}>
          <CartesianGrid vertical={false} stroke="#e3e9ee" />
          <XAxis dataKey="label" {...axis} padding={{ left: 12, right: 12 }} />
          <YAxis {...axis} domain={domain} ticks={ticks} tickCount={4} width={format === plain ? 36 : 68} tickFormatter={format} />
          {target !== undefined && <ReferenceLine y={target} stroke="#0f2942" strokeWidth={1.5} strokeDasharray="5 5" label={{ value: targetLabel, position: 'insideTopLeft', fill: '#0f2942', fontSize: 13, fontWeight: 700 }} />}
          <Tooltip cursor={{ stroke: '#8496a8' }} content={(p) => <Tip active={p.active} payload={p.payload} label={p.label} format={format} unit={unit} />} />
          <Line
            dataKey="value"
            type={step ? 'stepAfter' : 'linear'}
            stroke="var(--chart-1)"
            strokeWidth={2.5}
            animationDuration={700}
            activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }}
            dot={(p) => (p.index === last ? <circle key={p.index} cx={p.cx} cy={p.cy} r={5.5} fill="var(--chart-1)" stroke="#fff" strokeWidth={2} /> : <g key={p.index} />)}
          >
            <LabelList content={(p) => (p.index === last ? <text x={Number(p.x) + 4} y={Number(p.y) - 13} textAnchor="end" fill="#0f2942" fontSize={14} fontWeight={800}>{format(Number(p.value))}{unit === '%' ? '%' : ''}</text> : null)} />
          </Line>
        </LineChart>
      </ResponsiveContainer>
    </Frame>
  )
}

/** Barras horizontais com valor escrito: legíveis sem eixo nem legenda. */
export function Bars({ data, max, unit = '' }: { data: (Point & { note?: string })[]; max?: number; unit?: string }) {
  const top = max ?? Math.max(...data.map((d) => d.value))
  return (
    <ul className="space-y-4">
      {data.map((d) => (
        <li key={d.label}>
          <div className="mb-1.5 flex items-baseline justify-between gap-4">
            <span>{d.label}</span>
            <span className="font-bold tabular-nums">{plain(d.value)}{unit}{d.note && <span className="ml-1 font-normal text-muted-foreground">{d.note}</span>}</span>
          </div>
          <div className="h-2.5 rounded-[3px] bg-secondary" aria-hidden="true">
            <div className="grow-x h-full rounded-[3px] bg-brand" style={{ width: `${(d.value / top) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}
