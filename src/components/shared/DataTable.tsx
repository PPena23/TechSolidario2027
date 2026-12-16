import { useMemo, useState, type ReactNode } from 'react'
import { Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Empty, SelectField } from '.'

export type Column<T> = { head: string; cell: (row: T) => ReactNode; right?: boolean; main?: boolean }

/**
 * Tabela do painel. No computador é uma tabela; no celular cada linha vira um
 * cartão com os mesmos campos, sem rolagem lateral.
 */
export function DataTable<T extends { id: string }>({ rows, columns, search, filter, caption, searchLabel = 'Buscar' }: {
  rows: T[]
  columns: Column<T>[]
  caption: string
  search?: (row: T) => string
  searchLabel?: string
  filter?: { label: string; all?: string; get: (row: T) => string }
}) {
  const [q, setQ] = useState('')
  const all = filter?.all ?? 'Todas as situações'
  const [f, setF] = useState(all)
  const options = useMemo(() => (filter ? [all, ...new Set(rows.map(filter.get))] : []), [rows, filter, all])
  const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  const shown = rows.filter((r) => (!search || norm(search(r)).includes(norm(q))) && (!filter || f === all || filter.get(r) === f))

  return (
    <div>
      {(search || filter) && (
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          {search && (
            <label className="relative block flex-1 sm:max-w-xs">
              <span className="sr-only">{searchLabel}</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input type="search" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={searchLabel} className="pl-10.5" />
            </label>
          )}
          {filter && <SelectField label={filter.label} hideLabel options={options} value={f} onChange={(e) => setF(e.target.value)} className="sm:w-56" />}
          <p className="text-[0.9375rem] text-muted-foreground sm:ml-auto" aria-live="polite">{shown.length} de {rows.length} na tela</p>
        </div>
      )}
      {shown.length === 0 ? (
        <Empty title="Nada encontrado" text="Tente outro nome ou limpe o filtro." />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-xl border bg-white md:block">
            <Table className="text-[0.9375rem]">
              <caption className="sr-only">{caption}</caption>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  {columns.map((c) => <TableHead key={c.head} className={cn('h-12 px-4 font-semibold text-muted-foreground', c.right && 'text-right')}>{c.head}</TableHead>)}
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((r) => (
                  <TableRow key={r.id}>
                    {columns.map((c) => <TableCell key={c.head} className={cn('h-15 px-4', c.right && 'text-right tabular-nums', c.main && 'font-semibold')}>{c.cell(r)}</TableCell>)}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <ul className="space-y-3 md:hidden">
            {shown.map((r) => (
              <li key={r.id} className="rounded-xl border bg-white p-4">
                {columns.filter((c) => c.main).map((c) => <div key={c.head} className="mb-3 text-[1.0625rem] font-bold">{c.cell(r)}</div>)}
                <dl className="space-y-2 text-[0.9375rem]">
                  {columns.filter((c) => !c.main).map((c) => (
                    <div key={c.head} className="flex items-center justify-between gap-4">
                      <dt className="text-muted-foreground">{c.head}</dt>
                      <dd className="text-right">{c.cell(r)}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
