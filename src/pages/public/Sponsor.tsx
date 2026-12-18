import { useState } from 'react'
import { Building2, MessageCircle, UserRound, UsersRound } from 'lucide-react'
import { LabCampaign } from '@/components/brand'
import { DemoNote, Field, Photo, Reveal, SectionTitle, SelectField, TextField } from '@/components/shared'
import { CampaignMeter, NeedsList } from '@/components/shared/Campaign'
import { Button } from '@/components/ui/button'
import { GOAL, money, STATION, UNITS, unitsFunded } from '@/data/campaign'
import { contact } from '@/data/site'
import { producao } from '@/lib/modo'
import { sendByWhatsApp } from '@/lib/whatsapp'
import { cn } from '@/lib/utils'

const ways = [
  { id: 'Uma pessoa', icon: UserRound, title: 'Uma pessoa', text: 'Doe um equipamento novo ou em bom estado, como monitor, memória ou fonte, ou contribua com uma parte.', ask: 'Uma peça ou um monitor' },
  { id: 'Um grupo', icon: UsersRound, title: 'Um grupo', text: 'Família, turma, igreja ou time: junte as pessoas e apadrinhem uma máquina juntos.', ask: 'Uma estação completa' },
  { id: 'Uma empresa', icon: Building2, title: 'Uma empresa', text: 'Assuma uma ou mais estações, doe componentes ou ofereça apoio técnico.', ask: 'Uma estação completa' },
]

export function Sponsor() {
  const [who, setWho] = useState(ways[2])
  return (
    <>
      <section className="on-dark bg-brand-strong text-white [--off:#00466a] [--screen:var(--navy)]">
        <div className="wrap py-12 md:py-16">
          <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr] lg:items-end lg:gap-16">
            <h1 className="t-display">13 computadores. Mais oportunidades. Um futuro conectado.</h1>
            <div>
              <p className="t-lead">Ajude a renovar o laboratório onde Serra Azul aprende tecnologia de graça.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild size="lg" variant="light"><a href="#apoiar">Quero apadrinhar</a></Button>
                <Button asChild size="lg" variant="ghost-dark"><a href="#equipamentos">Ver o que falta</a></Button>
              </div>
            </div>
          </div>
          <LabCampaign lit={unitsFunded} total={UNITS} unitPrice={money(STATION)} className="mt-12 lg:mt-14" />
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:items-center lg:gap-20">
          <div>
            <h2 className="t-title">Quanto falta</h2>
            <p className="t-lead mt-4 text-muted-foreground">A meta de {money(GOAL)} é uma referência inicial, sujeita às cotações finais.{producao ? '' : ' O valor arrecadado abaixo é só um exemplo de como a página vai funcionar.'}</p>
          </div>
          <CampaignMeter />
        </div>
      </section>

      <section className="pb-20 md:pb-28">
        <div className="wrap grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:gap-20">
          <Reveal className="grid grid-cols-[1.5fr_1fr] gap-4">
            <Photo src="/img/sala/manutencao.webp" alt="Gabinete aberto sobre a bancada durante o conserto dos computadores" caption="Julho de 2024" className="aspect-[4/5]" />
            <Photo src="/img/sala/gabinete.webp" alt="Gabinete antigo com manchas na tampa" caption="Antes do conserto" className="aspect-[4/5] self-end" />
          </Reveal>
          <Reveal delay={80}>
            <h2 className="t-title">Por que trocar as máquinas</h2>
            <div className="mt-6 space-y-4 text-lg">
              <p>Os computadores da sala vieram de equipamentos parados, consertados por voluntários. Foi o que permitiu começar.</p>
              <p>Eles são antigos e precisam ser renovados para acompanhar os cursos de programação, sites e inteligência artificial.</p>
              <p className="font-semibold">Com 13 máquinas iguais, cada uma das 12 pessoas da turma tem a sua. A 13ª fica de apoio e pode ser usada por quem precisar.</p>
            </div>
          </Reveal>
        </div>
      </section>

      <section id="equipamentos" className="bg-ground py-20 md:py-28">
        <div className="wrap">
          <SectionTitle title="O que o laboratório precisa" lead="Preços de referência levantados em dezembro de 2026, sem valor de cotação. O orçamento definitivo será publicado na página de transparência." action={producao ? undefined : <DemoNote>Apoios fictícios de protótipo</DemoNote>} />
          <Reveal><NeedsList /></Reveal>
        </div>
      </section>

      <section id="apoiar" className="py-20 md:py-28">
        <div className="wrap">
          <SectionTitle title="Como você quer apoiar?" lead="Escolha quem vai apoiar e conte para a gente. Nesta fase não recebemos nenhum pagamento pelo site." />
          <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr] lg:gap-14">
            <div role="group" aria-label="Quem vai apoiar" className="space-y-3">
              {ways.map((w) => (
                <button key={w.id} type="button" aria-pressed={who === w} onClick={() => setWho(w)} className={cn('key flex w-full items-start gap-5 rounded-xl p-6 text-left [--key-depth:4px]', who === w ? 'bg-navy text-white [--key-edge:var(--brand)]' : 'bg-ground [--key-edge:#d8e0e7] hover:bg-brand-tint')}>
                  <w.icon className="mt-0.5 size-8 shrink-0" aria-hidden="true" />
                  <span><span className="block text-xl font-bold [font-stretch:88%]">{w.title}</span><span className={cn('mt-1.5 block', who === w ? 'text-on-navy' : 'text-muted-foreground')}>{w.text}</span></span>
                </button>
              ))}
            </div>
            <form className="grid gap-5 rounded-xl bg-ground p-6 sm:grid-cols-2 md:p-8" onSubmit={(e) => { e.preventDefault(); sendByWhatsApp(e.currentTarget, `Olá! Quero apoiar a campanha Apadrinhe um Computador (${who.id.toLowerCase()}).`) }}>
              <Field label={who.id === 'Uma empresa' ? 'Nome da empresa' : 'Seu nome'} name="nome" required className="sm:col-span-2" />
              <Field label="WhatsApp com DDD" name="tel" type="tel" inputMode="tel" autoComplete="tel" required placeholder="(16) 90000-0000" />
              <SelectField key={who.id} label="O que você quer apadrinhar?" name="item" defaultValue={who.ask} options={['Uma estação completa', 'Mais de uma estação', 'Uma peça ou um monitor', 'Uma parte do valor', 'Apoio técnico', 'Quero conversar primeiro']} />
              <TextField label="Recado (opcional)" name="recado" className="sm:col-span-2" />
              <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
                <Button size="lg"><MessageCircle aria-hidden="true" />Enviar pelo WhatsApp</Button>
                <p className="text-muted-foreground">Abrimos o WhatsApp do projeto com a sua mensagem. Nenhum pagamento é feito pelo site.</p>
              </div>
            </form>
          </div>
        </div>
      </section>

      <section className="on-dark bg-navy py-16 text-white md:py-24">
        <div className="wrap flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between lg:gap-16">
          <div className="max-w-2xl">
            <h2 className="t-title">Sua empresa na sala de aula</h2>
            <p className="t-lead mt-4 text-on-navy">Empresas que apadrinham entram na página de parceiros e acompanham a prestação de contas de cada item. Vamos conversar?</p>
          </div>
          <Button asChild size="lg" variant="light"><a href={contact.whatsappUrl} target="_blank" rel="noreferrer"><MessageCircle aria-hidden="true" /> Falar pelo WhatsApp</a></Button>
        </div>
      </section>
    </>
  )
}
