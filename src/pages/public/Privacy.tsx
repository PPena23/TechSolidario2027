import type { ReactNode } from 'react'
import { Mail, MessageCircle } from 'lucide-react'
import { PageHero } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { MIN_AGE } from '@/data/courses'
import { contact } from '@/data/site'
import { producao } from '@/lib/modo'

/**
 * Texto aprovado pela coordenação em 16/12/2026. Ao mudar, atualize a data e POLICY_VERSION. Os prazos repetem as regras de supabase/migrations (dados_vencidos):
 * ao mudar um, mude o outro. Pendências em docs/fase-2-producao.md.
 */
const LAW_URL = 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm'
const ANPD_URL = 'https://www.gov.br/anpd/pt-br'

const data: [what: string, why: string][] = [
  ['Nome e idade', 'Fazer a matrícula, conferir a idade mínima e emitir o certificado.'],
  ['Telefone com WhatsApp', 'Confirmar a vaga e avisar sobre as aulas.'],
  ['Endereço, bairro e cidade', 'Completar o cadastro e saber quais bairros o projeto atende.'],
  ['Gmail', 'Entrar no portal do aluno. O projeto não recebe a sua senha do Google.'],
  ['Foto (opcional)', 'Identificar quem estuda no perfil e na lista da turma. Ela não aparece no site nem nas redes sociais.'],
  ['Nome do responsável', 'Registrar quem autorizou, quando o aluno tem menos de 18 anos.'],
  ['Experiência com computador', 'Preparar as aulas para o nível da turma.'],
  ['Presença, atividades e notas', 'Acompanhar o aprendizado e calcular as horas do certificado.'],
]

const keep: [what: string, time: string][] = [
  ['Inscrição sem matrícula concluída, inclusive lista de espera', 'Apagada 90 dias depois do início da turma.'],
  ['Telefone, endereço, Gmail e foto de quem estudou', 'Apagados 6 meses depois do fim do curso. Depois disso, o certificado é pedido pelos nossos contatos.'],
  ['Nome, curso, presença e atividades', 'Guardados por 5 anos depois do fim do curso, para emitir outra via do certificado.'],
]

const services: [who: string, what: string][] = [
  ['Supabase', 'guarda o cadastro e as fotos, em área fechada.'],
  ['Google', 'confirma a sua conta na entrada do portal e exibe os vídeos das aulas pelo YouTube.'],
  ['Cloudflare', 'confere se quem envia a inscrição é uma pessoa, e não um robô. Para isso, recebe dados técnicos do seu aparelho, como o IP.'],
  ['Hostinger', 'hospeda o site e mantém registros técnicos de acesso, como data e endereço de internet (IP).'],
]

const rights = [
  'Saber se temos dados seus e receber uma cópia.',
  'Corrigir o que estiver errado ou desatualizado.',
  'Pedir que apaguem os seus dados.',
  'Retirar a autorização que você deu.',
  'Saber com quem os dados foram compartilhados.',
]

function Block({ title, children }: { title: string; children: ReactNode }) {
  return <section className="mt-14 first:mt-0"><h2 className="t-title">{title}</h2><div className="mt-5 space-y-4 text-lg">{children}</div></section>
}

function Rows({ items }: { items: [string, string][] }) {
  return (
    <dl className="space-y-3">
      {items.map(([a, b]) => (
        <div key={a} className="grid gap-x-8 gap-y-1 rounded-xl bg-ground p-5 sm:grid-cols-[1fr_1.4fr] md:p-6">
          <dt className="font-bold">{a}</dt><dd className="text-muted-foreground">{b}</dd>
        </div>
      ))}
    </dl>
  )
}

const link = 'font-semibold text-brand-strong underline underline-offset-4'

export function Privacy() {
  return (
    <>
      <PageHero title="Política de privacidade" lead="Quais dados o Tech Solidário pede, para que servem, por quanto tempo ficam guardados e como pedir para apagar." />
      <section className="py-16 md:py-24">
        <div className="wrap grid gap-14 lg:grid-cols-[1.7fr_1fr] lg:gap-20">
          <div className="min-w-0">
            <div className="mb-14 rounded-xl bg-orange-tint p-6 text-lg md:p-7">
              <p className="font-bold">Versão de 16 de dezembro de 2026</p>
              <p className="mt-2">{producao ? 'Esta política vale para as inscrições feitas pelo site e para o acesso ao portal do aluno.' : 'Esta política passa a valer quando as inscrições pelo site começarem a ser gravadas. Hoje o formulário é uma demonstração e não guarda nem envia seus dados.'}</p>
            </div>

            <Block title="Dados que pedimos">
              <Rows items={data} />
              <p>Não pedimos CPF, RG, dados de banco ou de cartão. Não vendemos seus dados nem os usamos para propaganda de outras empresas.</p>
              <p>Os formulários de contato, de parceria e de apoio não guardam nada no site: eles montam uma mensagem e abrem o WhatsApp do projeto, e você decide se envia.</p>
            </Block>

            <Block title="Crianças e adolescentes">
              <div className="rounded-xl bg-brand-tint p-6 md:p-7">
                <p className="font-bold">Quem tem menos de 18 anos só participa com a autorização da mãe, do pai ou do responsável legal.</p>
                <p className="mt-3">Os cursos aceitam alunos a partir de {MIN_AGE} anos. O responsável informa o próprio nome e autoriza na inscrição. Guardamos o nome, a data e a versão deste texto. A equipe pode ligar para confirmar.</p>
                <p className="mt-3">O responsável pode ver, corrigir ou pedir para apagar os dados a qualquer momento.</p>
              </div>
            </Block>

            <Block title="Fotos e vídeos">
              <p>A foto da inscrição é opcional e serve só para o cadastro. Quem não envia tem a mesma vaga e as mesmas aulas. Para publicar foto ou vídeo em que um aluno apareça, pedimos outra autorização, separada. Dizer não a essa publicação não tira a vaga de ninguém.</p>
            </Block>

            <Block title="Quem pode ver">
              <ul className="list-disc space-y-3 pl-6">
                <li>O aluno vê os próprios dados.</li>
                <li>O professor vê os dados dos alunos das suas turmas.</li>
                <li>A coordenação vê todos os cadastros. O sistema registra quem fez cada alteração.</li>
              </ul>
              <p>Também usamos serviços de outras empresas para o sistema funcionar:</p>
              <ul className="list-disc space-y-3 pl-6">{services.map(([a, b]) => <li key={a}><strong>{a}</strong> {b}</li>)}</ul>
              <p>Essas empresas podem guardar ou processar dados em servidores fora do Brasil. Fora isso, só entregamos dados quando a lei ou a Justiça obriga.</p>
              <p>Seguir o projeto no YouTube e no Instagram é opcional, e não guardamos quem segue. Essas redes têm regras próprias de privacidade.</p>
            </Block>

            <Block title="Por quanto tempo guardamos"><Rows items={keep} /></Block>

            <Block title="Seus direitos">
              <p>Pela <a href={LAW_URL} target="_blank" rel="noreferrer" className={link}>Lei Geral de Proteção de Dados</a>, você pode:</p>
              <ul className="list-disc space-y-3 pl-6">{rights.map((r) => <li key={r}>{r}</li>)}</ul>
              <p>Peça por WhatsApp ou e-mail. Vamos confirmar que o pedido é seu e responder em até 15 dias. Se apagarmos os dados durante o curso, a matrícula é encerrada, porque não há como acompanhar as aulas sem eles.</p>
              <p>Se a resposta não resolver, você pode reclamar na <a href={ANPD_URL} target="_blank" rel="noreferrer" className={link}>Autoridade Nacional de Proteção de Dados</a>.</p>
            </Block>

            <Block title="O que fica no seu aparelho">
              <p>O site guarda no seu navegador o tamanho de letra que você escolheu. Quando o portal do aluno entrar no ar, ele também vai guardar o acesso da sua conta, para você não precisar entrar toda vez. Não usamos cookies de propaganda.</p>
            </Block>

            <Block title="Mudanças neste texto">
              <p>Se algo importante mudar, avisamos os alunos e os responsáveis pelo WhatsApp e atualizamos a data desta página. Se o uso dos dados mudar, pedimos uma nova autorização.</p>
            </Block>
          </div>

          <div className="space-y-5 self-start lg:sticky lg:top-28">
            <div className="rounded-xl bg-navy p-7 text-white">
              <h2 className="t-heading">Fale sobre seus dados</h2>
              <p className="mt-4 text-lg text-on-navy">Para ver, corrigir ou apagar seus dados, escreva para a equipe.</p>
              <div className="mt-6 flex flex-col items-start gap-3">
                <Button asChild variant="light"><a href={contact.whatsappUrl} target="_blank" rel="noreferrer"><MessageCircle aria-hidden="true" />{contact.whatsapp}</a></Button>
                <a href={`mailto:${contact.email}?subject=Meus%20dados`} className="inline-flex min-h-11 items-center gap-3 font-semibold break-all underline underline-offset-4"><Mail className="size-5 shrink-0" aria-hidden="true" />{contact.email}</a>
              </div>
            </div>
            <div className="rounded-xl bg-ground p-7">
              <h2 className="t-heading">Quem responde pelos dados</h2>
              <p className="mt-4 text-lg">Pedro Pena, da coordenação do Tech Solidário. Os pedidos chegam pelos contatos acima.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
