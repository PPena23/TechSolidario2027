import { Check } from 'lucide-react'
import { alreadyHave, GOAL, items, money, percent, raised } from '@/data/campaign'
import { cn } from '@/lib/utils'
import { DemoNote, ProgressBar } from '.'
import { producao } from '@/lib/modo'

/** Barra da campanha. O selo de dado fictício faz parte do componente. */
export function CampaignMeter({ dark, className }: { dark?: boolean; className?: string }) {
  if (producao) return (
    <div className={className}>
      <p className={cn('block', dark ? 'text-white' : 'text-muted-foreground')}>Meta inicial de referência</p>
      <p className="num mt-1.5 text-[2.75rem] md:text-[3.5rem]">{money(GOAL)}</p>
      <p className="mt-4 text-lg font-semibold">A arrecadação ainda não começou. Quando abrir, o valor recebido aparece aqui, com a prestação de contas.</p>
    </div>
  )
  return (
    <div className={className}>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <p>
          <span className={cn('block', dark ? 'text-white' : 'text-muted-foreground')}>Arrecadado (exemplo)</span>
          <span className="num mt-1.5 block text-[2.75rem] md:text-[3.5rem]">{money(raised)}</span>
        </p>
        <p className="sm:text-right">
          <span className={cn('block', dark ? 'text-white' : 'text-muted-foreground')}>Meta inicial de referência</span>
          <span className="num mt-1.5 block text-[1.75rem]">{money(GOAL)}</span>
        </p>
      </div>
      <ProgressBar value={percent} label="Progresso demonstrativo da campanha" className="mt-5 h-5" tone={dark ? 'bg-white' : 'bg-brand'} track={dark ? 'bg-white/25' : undefined} />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold">{percent}% da meta neste exemplo</p>
        <DemoNote dark={dark}>Arrecadação fictícia de protótipo</DemoNote>
      </div>
    </div>
  )
}

/** O que falta na sala, item por item. A soma fecha com a meta. */
export function NeedsList() {
  return (
    <ul className="divide-y rounded-xl bg-white px-5 md:px-8">
      {items.map((i) => {
        const full = i.funded === i.qty
        return (
          <li key={i.name} className="grid gap-x-8 gap-y-3 py-6 md:grid-cols-[1.4fr_1fr_8rem] md:items-center">
            <div>
              <h3 className="text-xl">{i.qty > 1 && <span className="tabular-nums">{i.qty} × </span>}{i.name}</h3>
              <p className="mt-1 text-muted-foreground">{i.detail}</p>
            </div>
            <div>
              <ProgressBar value={Math.round((i.funded / i.qty) * 100)} label={`${i.name}: ${i.funded} de ${i.qty}`} tone={full ? 'bg-green' : 'bg-brand'} />
              <p className="mt-2 flex items-center gap-1.5 text-[0.9375rem]">
                {full && <Check className="size-4 text-green" strokeWidth={3} aria-hidden="true" />}
                {producao ? `${i.qty} ${i.qty === 1 ? 'item' : 'unidades'}` : full ? 'Completo no exemplo' : `${i.funded} de ${i.qty} no exemplo`}
              </p>
            </div>
            <p className="text-lg font-bold tabular-nums md:text-right">{money(i.qty * i.unit)}</p>
          </li>
        )
      })}
      <li className="py-6"><h3 className="text-xl">A sala já tem</h3><p className="mt-1 text-muted-foreground">{alreadyHave}. Esses itens não entram na conta.</p></li>
      <li className="flex items-baseline justify-between py-6 text-xl font-bold"><span>Total</span><span className="tabular-nums">{money(GOAL)}</span></li>
    </ul>
  )
}
