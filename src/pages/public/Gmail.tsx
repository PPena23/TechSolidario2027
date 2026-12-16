import { Link } from 'react-router'
import { ExternalLink, MessageCircle } from 'lucide-react'
import { Keycap } from '@/components/brand'
import { PageHero } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { GOOGLE_MIN_AGE } from '@/data/courses'
import { contact } from '@/data/site'

const CREATE_URL = 'https://accounts.google.com/signup'
const HELP_URL = 'https://support.google.com/accounts/answer/27441?hl=pt-BR'
const FAMILY_URL = 'https://support.google.com/families/answer/7103338?hl=pt-BR'

/** Etapas conferidas na Ajuda do Google em dezembro de 2026. */
const steps: [title: string, text: string][] = [
  ['Abra a página do Google', 'Toque em “Abrir a página do Google”, logo acima. Se aparecer a tela de entrar, toque em “Criar conta” e escolha “Uso pessoal”.'],
  ['Escreva seu nome', 'Use seu nome verdadeiro. É ele que aparece para quem recebe suas mensagens.'],
  ['Informe nascimento e gênero', 'Coloque a data de nascimento correta. O Google usa a idade para proteger a conta.'],
  ['Escolha seu endereço', 'Aceite uma das sugestões ou crie o seu. Prefira algo simples, como nome e sobrenome. Se já existir, junte um número.'],
  ['Crie uma senha', 'Misture letras, números e símbolos. Não use data de nascimento nem telefone.'],
  ['Cadastre um telefone', 'Use um número seu. Ele ajuda a recuperar a conta se você esquecer a senha. O Google pode enviar um código por mensagem.'],
  ['Leia e conclua', 'Confira os dados, leia os termos e siga as instruções até o fim. Anote o endereço completo, com @gmail.com.'],
]

const care = [
  'Anote a senha em um papel e guarde em casa.',
  'Não conte a senha a ninguém. A equipe do projeto nunca vai pedir.',
  'Não passe o código que chega no celular para outra pessoa.',
  'Se usar o celular ou o computador de alguém, saia da conta ao terminar.',
]

export function GmailGuide() {
  return (
    <>
      <PageHero title="Como criar seu Gmail" lead="O Gmail é o e-mail gratuito do Google. Você vai usar o seu para entrar no sistema das aulas.">
        <Button asChild size="lg"><a href={CREATE_URL} target="_blank" rel="noreferrer">Abrir a página do Google <ExternalLink aria-hidden="true" /></a></Button>
      </PageHero>
      <section className="py-16 md:py-24">
        <div className="wrap grid gap-14 lg:grid-cols-[1.5fr_1fr] lg:gap-20">
          <div className="min-w-0">
            <h2 className="t-title">Passo a passo</h2>
            <p className="mt-4 text-lg">Já tem um Gmail? Pode usar o mesmo, não precisa criar outro.</p>
            <ol className="mt-8 space-y-3">
              {steps.map(([t, d], i) => (
                <li key={t} className="flex gap-5 rounded-xl bg-ground p-5 md:p-6">
                  <Keycap tone="brand" size="sm">{i + 1}</Keycap>
                  <div className="min-w-0"><h3 className="text-xl">{t}</h3><p className="mt-1 text-lg text-muted-foreground">{d}</p></div>
                </li>
              ))}
            </ol>
            <p className="mt-6 text-muted-foreground">O Google pode mudar a ordem das telas. Na dúvida, veja a <a href={HELP_URL} target="_blank" rel="noreferrer" className="font-semibold text-brand-strong underline underline-offset-4">ajuda oficial do Google</a>.</p>
          </div>
          <div className="space-y-5 self-start">
            <div className="rounded-xl bg-ground p-7">
              <h2 className="t-heading">Cuide da sua conta</h2>
              <ul className="mt-5 list-disc space-y-3 pl-5 text-lg">{care.map((c) => <li key={c}>{c}</li>)}</ul>
            </div>
            <div className="rounded-xl bg-orange-tint p-7">
              <h2 className="t-heading">Menos de {GOOGLE_MIN_AGE} anos</h2>
              <p className="mt-4 text-lg">O responsável cria a conta: em “Criar conta”, escolha “Criança” e entre com a conta do Google do adulto para autorizar. O Google informa que leva cerca de 15 minutos.</p>
              <a href={FAMILY_URL} target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Ver a ajuda para responsáveis</a>
            </div>
            <div className="rounded-xl bg-navy p-7 text-white">
              <h2 className="t-heading">Prefere fazer com a gente?</h2>
              <p className="mt-4 text-lg text-on-navy">Na acolhida, a primeira aula, a equipe mostra o sistema e ajuda quem ainda não tem Gmail. Leve o celular.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild variant="light"><a href={contact.whatsappUrl} target="_blank" rel="noreferrer"><MessageCircle aria-hidden="true" />Pedir ajuda</a></Button>
                <Link to="/cursos" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Ver os cursos</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
