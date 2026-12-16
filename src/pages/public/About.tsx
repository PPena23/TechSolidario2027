import { Link } from 'react-router'
import { BeforeAfter } from './Home'
import { PageHero, Photo, Reveal, SectionTitle } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { history, indicators, thanks } from '@/data/site'

const principles = [
  { title: 'De graça, do começo ao fim', text: 'Sem mensalidade, matrícula ou boleto. O computador e a internet são da sala.' },
  { title: 'A partir de 10 anos', text: 'Para quem já sabe ler e escrever: crianças, jovens, adultos e idosos. Há lugar para quem nunca ligou um computador.' },
  { title: 'No seu ritmo', text: 'Cursos livres, sem prova de entrada. Se precisar repetir uma aula, repita.' },
]

export function Project() {
  return (
    <>
      <PageHero title="Aprender tecnologia muda a vida" lead="O Tech Solidário é um projeto de educação e inclusão digital que nasceu em Serra Azul e ensina de graça, na Casa da Cultura." photo="/img/sala/sala-2025.webp" alt="Sala de informática do projeto, com fileiras de computadores e estantes da biblioteca ao fundo" />

      <section className="py-20 md:py-28">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
          <h2 className="t-title">Como a gente ensina</h2>
          <dl className="space-y-9">
            {principles.map((p, i) => (
              <Reveal key={p.title} delay={i * 70}>
                <dt className="text-2xl font-bold [font-stretch:88%]">{p.title}</dt>
                <dd className="mt-2 max-w-xl text-lg text-muted-foreground">{p.text}</dd>
              </Reveal>
            ))}
          </dl>
        </div>
      </section>

      <section className="bg-ground py-20 md:py-28">
        <div className="wrap grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-20">
          <Reveal><BeforeAfter /></Reveal>
          <Reveal delay={80}>
            <h2 className="t-title">Começou com 200 horas de faculdade</h2>
            <div className="mt-6 space-y-4 text-lg">
              <p>Pedro Pena, morador de Serra Azul e aluno da Univesp, precisava cumprir 200 horas de atividades da graduação. Em vez de só completar a carga, quis ensinar na própria cidade o que já sabia.</p>
              <p>Procurou a Casa da Cultura e encontrou uma sala de informática parada. A Prefeitura abriu a porta, e a tarefa virou um projeto da cidade inteira.</p>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="py-20 md:py-28">
        <div className="wrap">
          <SectionTitle title="A história da sala" />
          <ol className="space-y-14">
            {history.map((h, i) => (
              <Reveal as="li" key={h.when} className="grid gap-6 md:grid-cols-[1fr_1.3fr] md:items-center md:gap-14">
                <Photo src={h.photo} alt={h.alt} className={i % 2 ? 'aspect-[3/2] md:order-last' : 'aspect-[3/2]'} />
                <div>
                  <p className="text-lg font-semibold text-brand-strong">{h.when}</p>
                  <h3 className="mt-1 text-[1.75rem]">{h.title}</h3>
                  <p className="mt-4 max-w-xl text-lg text-muted-foreground">{h.text}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="on-dark bg-navy py-20 text-white md:py-28">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
          <div>
            <h2 className="t-title">A cidade ligou o projeto</h2>
            <p className="t-lead mt-5 text-on-navy">Muita gente trabalhou para a sala existir. Obrigado.</p>
          </div>
          <dl className="grid gap-x-10 gap-y-9 sm:grid-cols-2">
            {thanks.map((t) => (
              <div key={t.who}><dt className="text-xl font-bold">{t.who}</dt><dd className="mt-2 text-on-navy">{t.why}</dd></div>
            ))}
          </dl>
        </div>
      </section>
    </>
  )
}

const fronts = [
  { title: 'Laboratório de informática', state: 'Em funcionamento', text: 'Doze computadores recuperados por voluntários, em uma sala reformada ao lado da biblioteca.', photo: '/img/sala/bancada-2025.webp', alt: 'Bancada com computadores, teclados e mouses enfileirados na sala do projeto' },
  { title: 'Recuperação de equipamentos', state: 'Realizado em 2024', text: 'Gabinetes parados nas escolas municipais foram recolhidos, abertos e testados.', photo: '/img/sala/gabinete.webp', alt: 'Gabinete de computador com manchas na tampa' },
  { title: 'Videoaulas abertas', state: 'Planejado', text: 'Gravar os mesmos cursos para quem não consegue ir até a sala. Depende de câmera, luz e microfone.', photo: '/img/referencia/video.webp', alt: 'Caderno de roteiro, claquete e câmera sobre a mesa', reference: true },
]

export function Impact() {
  return (
    <>
      <PageHero title="O que o projeto já fez e o que vem agora" lead="Separamos o que já aconteceu do que ainda é meta. Assim você sabe exatamente onde o seu apoio entra." />
      <section className="py-20 md:py-28">
        <div className="wrap grid gap-5 lg:grid-cols-2">
          <Reveal className="rounded-xl bg-green-tint p-7 md:p-10">
            <h2 className="t-heading">Já realizado</h2>
            <dl className="mt-8 grid gap-8 sm:grid-cols-2">
              <div><dd className="num text-[5.5rem] text-green-strong">{indicators.reached.value}</dd><dt className="mt-3 text-lg font-semibold">estudantes alcançados</dt></div>
              <div><dd className="num text-[5.5rem] text-green-strong">12</dd><dt className="mt-3 text-lg font-semibold">computadores recuperados em 2024</dt></div>
            </dl>
          </Reveal>
          <Reveal delay={80} className="rounded-xl bg-ground p-7 md:p-10">
            <h2 className="t-heading">Planejado para o novo ciclo</h2>
            <dl className="mt-8 grid gap-8 sm:grid-cols-2">
              <div><dd className="num text-[5.5rem]">{indicators.computers.value}</dd><dt className="mt-3 text-lg font-semibold">computadores novos no laboratório</dt></div>
              <div><dd className="num text-[5.5rem]">{indicators.courses.value}</dd><dt className="mt-3 text-lg font-semibold">cursos gratuitos previstos</dt></div>
            </dl>
          </Reveal>
        </div>
      </section>
      <section className="bg-ground py-20 md:py-28">
        <div className="wrap">
          <SectionTitle title="Frentes de trabalho" />
          <div className="space-y-6">
            {fronts.map((f) => (
              <Reveal key={f.title} className="grid overflow-hidden rounded-xl bg-white md:grid-cols-[1fr_1.4fr]">
                <Photo src={f.photo} alt={f.alt} reference={f.reference} className="aspect-[16/9] rounded-none md:aspect-auto md:h-72" />
                <div className="flex flex-col justify-center p-7 md:p-12">
                  <h3 className="text-[1.75rem]">{f.title}</h3>
                  <p className="mt-2 font-semibold text-brand-strong">{f.state}</p>
                  <p className="mt-4 max-w-lg text-lg text-muted-foreground">{f.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      <section className="py-20 md:py-24">
        <div className="wrap flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl"><h2 className="t-title">O próximo passo são 13 computadores</h2><p className="t-lead mt-4 text-muted-foreground">As máquinas recuperadas são antigas. A renovação do laboratório é a prioridade do novo ciclo.</p></div>
          <Button asChild size="lg"><Link to="/apadrinhe-um-computador">Conheça a campanha</Link></Button>
        </div>
      </section>
    </>
  )
}
