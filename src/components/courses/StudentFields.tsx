import { useState } from 'react'
import { Link } from 'react-router'
import { Field, PhotoField } from '@/components/shared'
import { GOOGLE_MIN_AGE, MIN_AGE } from '@/data/courses'
import { cn } from '@/lib/utils'

const gmailOptions = [
  { value: 'tenho', label: 'Já tenho um Gmail' },
  { value: 'criar', label: 'Ainda não tenho' },
] as const

/** Dados da matrícula. Só a foto é opcional. É o mesmo conjunto na inscrição do site e no painel. */
export function StudentFields({ onAge }: { onAge?: (age: number) => void }) {
  const [age, setAge] = useState(0)
  const [gmail, setGmail] = useState<'tenho' | 'criar'>('tenho')
  const minor = age >= MIN_AGE && age < 18
  const child = minor && age < GOOGLE_MIN_AGE
  return (
    <>
      <Field label="Nome completo de quem vai estudar" name="nome" autoComplete="name" required className="sm:col-span-2" />
      <Field label="Telefone com WhatsApp e DDD" name="tel" type="tel" inputMode="tel" autoComplete="tel" required placeholder="(16) 90000-0000" />
      <Field label={`Idade (a partir de ${MIN_AGE} anos)`} name="idade" type="number" inputMode="numeric" min={MIN_AGE} max={110} required onChange={(e) => { const n = Number(e.target.value); setAge(n); onAge?.(n) }} />
      {minor && <Field label="Nome do responsável" hint="Quem tem menos de 18 anos precisa da autorização do responsável." name="responsavel" required className="sm:col-span-2" />}
      <Field label="Endereço" hint="Rua, número e complemento." name="endereco" autoComplete="street-address" required className="sm:col-span-2" />
      <Field label="Bairro" name="bairro" autoComplete="address-level3" required />
      <Field label="Cidade" name="cidade" autoComplete="address-level2" required />

      <fieldset className="min-w-0 sm:col-span-2">
        <legend className="mb-1.5 font-semibold">Gmail de quem vai estudar</legend>
        <p className="mb-3 text-[0.9375rem] text-muted-foreground">É obrigatório para entrar no sistema das aulas. Pode ser um que você já usa.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {gmailOptions.map((o) => (
            <label key={o.value} className={cn('flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-4 font-semibold', gmail === o.value ? 'border-brand-strong bg-brand-tint' : 'border-input bg-white')}>
              <input type="radio" name="tem-gmail" value={o.value} checked={gmail === o.value} onChange={() => setGmail(o.value)} className="size-5 accent-brand-strong" />
              {o.label}
            </label>
          ))}
        </div>
        {gmail === 'tenho' ? (
          <Field label="Seu Gmail" name="gmail" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" required pattern="[^@\s]+@[gG][mM][aA][iI][lL]\.[cC][oO][mM]" title="Use um endereço que termine em @gmail.com" placeholder="nome@gmail.com" className="mt-4" />
        ) : (
          <p className="mt-4 rounded-lg bg-brand-tint p-4">
            Sua vaga fica reservada. A matrícula é concluída quando você tiver o Gmail. Crie em casa com o nosso <Link to="/criar-gmail" target="_blank" className="font-semibold text-brand-strong underline underline-offset-4">passo a passo (abre em outra aba)</Link> ou com a equipe, na acolhida da primeira aula.
          </p>
        )}
        {child && <p className="mt-3 font-semibold">Com menos de {GOOGLE_MIN_AGE} anos, a conta do Google precisa ser criada pelo responsável.</p>}
      </fieldset>
      <PhotoField className="sm:col-span-2" />
    </>
  )
}
