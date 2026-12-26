import { useState, type ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import { Keycap, LabCampaign, LabStatus } from '@/components/brand'
import { Bars, Columns, Trend } from '@/components/charts'
import { CourseCard, EnrolmentCard } from '@/components/courses'
import { Choice, demoToast, DemoNote, Field, LessonKeys, PageHero, Panel, ProgressBar, SelectField, Stat, Status, TextField } from '@/components/shared'
import { CampaignMeter } from '@/components/shared/Campaign'
import { Button } from '@/components/ui/button'
import { ages, applicationsByWeek, attendanceByWeek, desks } from '@/data/admin'
import { courses } from '@/data/courses'
import { enrolments } from '@/data/student'

const colors = [
  { name: 'Azul principal', hex: '#0092D6', use: 'Áreas, ícones, gráficos e números grandes', dark: true },
  { name: 'Azul profundo', hex: '#0F2942', use: 'Texto, aberturas, rodapé e painel', dark: true },
  { name: 'Verde', hex: '#15803D', use: 'Concluído, confirmado, em dia', dark: true },
  { name: 'Verde-água', hex: '#0D9488', use: 'Cursos e conquistas', dark: true },
  { name: 'Laranja', hex: '#D97706', use: 'Atenção, segunda série de gráficos', dark: true },
  { name: 'Cinza de fundo', hex: '#F3F5F7', use: 'Fundo das áreas logadas e seções' },
  { name: 'Branco', hex: '#FFFFFF', use: 'Fundo do portal e superfícies' },
]
const derived = [
  { name: 'Azul de ação', hex: '#0072A8', use: 'Botões e links: contraste AA com branco' },
  { name: 'Borda da tecla', hex: '#00557F', use: 'Base dos botões azuis' },
  { name: 'Verde-água escuro', hex: '#0B6F67', use: 'Texto e teclas verde-água' },
  { name: 'Laranja escuro', hex: '#96500A', use: 'Texto e teclas laranja' },
]

function Block({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className="border-t py-14 md:py-20">
      <div className="wrap grid gap-8 lg:grid-cols-[1fr_2.6fr] lg:gap-16">
        <div><h2 className="t-heading">{title}</h2><p className="mt-3 text-muted-foreground">{text}</p></div>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  )
}

export function DesignSystem() {
  const [c, setC] = useState<'Dia' | 'Semana' | 'Mês'>('Semana')
  return (
    <>
      <PageHero title="Uma tecla, três experiências" lead="O logotipo do Tech Solidário é uma tecla. Dela vem todo o sistema: botões que afundam, aulas que viram teclas apertadas, conquistas que são teclas de verdade." />
      <Block title="Cores" text="As sete cores oficiais e quatro variações escuras, criadas para o texto ter contraste de leitura.">
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {colors.map((k) => <li key={k.hex} className={`flex min-h-44 flex-col justify-between rounded-xl p-5 ${k.dark ? 'text-white' : 'border text-navy'}`} style={{ background: k.hex }}><span className="text-xl font-bold">{k.name}</span><span className="rounded-md bg-white px-2.5 py-1.5 text-sm text-navy"><strong>{k.hex}</strong><br />{k.use}</span></li>)}
        </ul>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">{derived.map((k) => <li key={k.hex} className="flex items-center gap-4"><span className="size-14 shrink-0 rounded-lg" style={{ background: k.hex }} /><span><strong>{k.name}</strong> {k.hex}<br /><span className="text-muted-foreground">{k.use}</span></span></li>)}</ul>
      </Block>
      <Block title="Tipografia" text="Manrope variável. Títulos em peso 800 com letras um pouco mais juntas; texto em peso 500, com l, I e 1 bem diferentes.">
        <div className="space-y-8">
          <p className="t-display font-bold [font-stretch:88%]">Título de abertura</p>
          <p className="t-title font-bold [font-stretch:88%]">Título de seção</p>
          <p className="t-heading font-bold [font-stretch:88%]">Título de bloco</p>
          <p className="t-lead">Texto de apoio: explica em uma frase o que a pessoa encontra aqui.</p>
          <p>Texto corrido, 16 px no portal e 17 px no portal do aluno. A pessoa pode aumentar a letra em dois níveis.</p>
          <p className="num text-7xl">0123456789</p>
        </div>
      </Block>
      <Block title="Botões" text="Toda ação importante parece uma tecla e afunda ao toque. Altura mínima de 44 px.">
        <div className="flex flex-wrap items-center gap-4">
          <Button size="lg">Ação principal <ArrowRight aria-hidden="true" /></Button><Button>Padrão</Button><Button variant="navy">Azul profundo</Button><Button variant="outline">Contorno</Button><Button variant="secondary">Secundário</Button><Button variant="destructive">Excluir</Button><Button variant="link">Link</Button><Button disabled>Indisponível</Button>
        </div>
        <div className="mt-8"><Choice label="Período" options={['Dia', 'Semana', 'Mês'] as const} value={c} onChange={setC} /></div>
      </Block>
      <Block title="Teclas" text="Dias da semana, conquistas e progresso usam a mesma peça.">
        <div className="flex flex-wrap items-end gap-4"><Keycap size="lg">Enter</Keycap><Keycap size="lg" tone="teal">Ctrl C</Keycap><Keycap size="lg" tone="orange">@</Keycap><Keycap size="lg" tone="green">Esc</Keycap><Keycap size="lg" tone="off">F1</Keycap><Keycap>Seg</Keycap><Keycap size="sm">1</Keycap></div>
        <div className="mt-8"><LessonKeys total={12} done={6} label="Exemplo de progresso em teclas" /></div>
        <ProgressBar value={50} label="Exemplo de barra" className="mt-8" />
      </Block>
      <Block title="A sala" text="As 13 bancadas aparecem na campanha, acendendo, e no painel, mostrando o uso.">
        <div className="on-dark rounded-xl bg-brand-strong p-6 [--off:#00466a] [--screen:var(--navy)] md:p-8"><LabCampaign lit={5} total={13} unitPrice="R$ 3.000" /></div>
        <Panel className="mt-5 max-w-2xl" title="Sala hoje" as="h3"><LabStatus desks={desks} /></Panel>
      </Block>
      <Block title="Indicadores e situação" text="Cor nunca vem sozinha: sempre há uma palavra. Todo valor fictício leva o selo.">
        <dl className="grid gap-8 sm:grid-cols-3"><Stat label="Matriculados" value="37" hint="de 48 vagas" /><Stat label="Presença média" value="82%" hint="nas 4 turmas" /><Stat label="Lista de espera" value="9" hint="em 2 turmas" /></dl>
        <div className="mt-8 flex flex-wrap gap-2.5">{['Em dia', 'Nova', 'Em análise', 'Atenção', 'Formada', 'Após a campanha'].map((s) => <Status key={s}>{s}</Status>)}</div>
        <div className="mt-8"><DemoNote /></div>
        <CampaignMeter className="mt-10" />
      </Block>
      <Block title="Gráficos" text="Uma cor para a série principal, valores escritos e tabela equivalente em cada um. A dupla azul e laranja foi validada para daltonismo.">
        <div className="grid gap-5 xl:grid-cols-2">
          <Panel title="Inscrições por semana" as="h3"><Columns data={applicationsByWeek} unit="inscrições" summary="Exemplo de colunas" /></Panel>
          <Panel title="Presença" as="h3"><Trend data={attendanceByWeek} unit="%" domain={[60, 100]} target={75} targetLabel="Mínimo: 75%" summary="Exemplo de linha" /></Panel>
          <Panel title="Faixa de idade" as="h3"><Bars data={ages} /></Panel>
        </div>
      </Block>
      <Block title="Formulários" text="Rótulo sempre visível, campo alto e letra de 16 px para o celular não dar zoom.">
        <form className="grid gap-5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); demoToast() }}>
          <Field label="Seu nome" name="n" /><SelectField label="Assunto" name="a" options={['Quero fazer um curso', 'Quero apoiar']} /><TextField label="Mensagem" name="m" hint="Escreva do seu jeito." className="sm:col-span-2" /><Button className="justify-self-start">Testar aviso</Button>
        </form>
      </Block>
      <Block title="Cursos" text="Cartão do portal público e cartão de curso em andamento.">
        <div className="grid gap-6 rounded-xl bg-ground p-5 md:p-8 xl:grid-cols-2"><CourseCard course={courses[0]} /><EnrolmentCard e={enrolments[0]} /></div>
      </Block>
    </>
  )
}
