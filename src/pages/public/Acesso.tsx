import { Link } from 'react-router'
import { ExternalLink, MessageCircle } from 'lucide-react'
import { Keycap } from '@/components/brand'
import { PageHero } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { contact, GOOGLE_RECOVERY_URL } from '@/data/site'

/** Ajuda do Google que explica a recuperação passo a passo. */
const RECOVERY_HELP_URL = 'https://support.google.com/accounts/answer/7682439?hl=pt-BR'

/** O portal não tem senha própria: quem entra é a conta do Google. Cada caso diz quem resolve. */
const casos: { titulo: string; texto: string; quem: 'google' | 'equipe' | 'voce' }[] = [
  {
    titulo: 'Esqueci a senha do Gmail',
    texto: 'Quem recupera a senha é o Google. Abra a página de recuperação, escreva seu Gmail e siga as perguntas. O Google pode mandar um código para o telefone ou o e-mail de recuperação que você cadastrou.',
    quem: 'google',
  },
  {
    titulo: 'Não recebo o código no celular',
    texto: 'Confira se o número cadastrado no Google ainda é seu. Se você trocou de número ou perdeu o celular, na página de recuperação escolha “Tentar de outra forma” e responda o que o Google perguntar.',
    quem: 'google',
  },
  {
    titulo: 'Não lembro qual Gmail usei na inscrição',
    texto: 'Fale com a equipe pelo WhatsApp. Ela confere a sua inscrição e diz qual endereço está registrado. Por segurança, o site não mostra o endereço de ninguém.',
    quem: 'equipe',
  },
  {
    titulo: 'Entrei e o portal disse que não achou minha inscrição',
    texto: 'Você provavelmente entrou com outro Gmail. Saia, entre de novo e escolha o endereço informado na inscrição. Se o celular já entra sozinho numa conta, toque em “Usar outra conta”.',
    quem: 'voce',
  },
  {
    titulo: 'Quero usar outro Gmail no portal',
    texto: 'Fale com a equipe. Ela confere os seus dados antes de trocar o endereço da inscrição. Se preferir, resolva na aula, com o professor.',
    quem: 'equipe',
  },
]

const quemTexto = { google: 'Resolve no Google', equipe: 'Resolve com a equipe', voce: 'Resolve você mesmo' } as const

const cuidados = [
  'A equipe do projeto nunca pede a sua senha nem o código que chega no celular.',
  'Desconfie de mensagens que pedem para “confirmar a conta” por um link.',
  'Recupere a conta só pela página oficial do Google, que começa com accounts.google.com.',
  'Depois de recuperar, cadastre um telefone e um e-mail de recuperação que sejam seus.',
]

export function LostAccess() {
  return (
    <>
      <PageHero title="Perdi o acesso" lead="O portal não tem senha própria: você entra com o Gmail da inscrição. Veja abaixo o que fazer em cada caso.">
        <Button asChild size="lg"><a href={GOOGLE_RECOVERY_URL} target="_blank" rel="noreferrer">Recuperar a senha do Gmail <ExternalLink aria-hidden="true" /></a></Button>
        <Button asChild size="lg" variant="light"><Link to="/entrar">Voltar para entrar</Link></Button>
      </PageHero>
      <section className="py-16 md:py-24">
        <div className="wrap grid gap-14 lg:grid-cols-[1.5fr_1fr] lg:gap-20">
          <div className="min-w-0">
            <h2 className="t-title">O que aconteceu?</h2>
            <ol className="mt-8 space-y-3">
              {casos.map((c, i) => (
                <li key={c.titulo} className="flex gap-5 rounded-xl bg-ground p-5 md:p-6">
                  <Keycap tone="brand" size="sm">{i + 1}</Keycap>
                  <div className="min-w-0">
                    <h3 className="text-xl">{c.titulo}</h3>
                    <p className="mt-1 text-lg text-muted-foreground">{c.texto}</p>
                    <p className="mt-3 text-base font-semibold">{quemTexto[c.quem]}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-6 text-muted-foreground">As telas do Google podem mudar. Na dúvida, veja a <a href={RECOVERY_HELP_URL} target="_blank" rel="noreferrer" className="font-semibold text-brand-strong underline underline-offset-4">ajuda oficial para recuperar a conta</a>.</p>
          </div>
          <div className="space-y-5 self-start">
            <div className="rounded-xl bg-ground p-7">
              <h2 className="t-heading">Cuidado com golpes</h2>
              <ul className="mt-5 list-disc space-y-3 pl-5 text-lg">{cuidados.map((c) => <li key={c}>{c}</li>)}</ul>
            </div>
            <div className="rounded-xl bg-navy p-7 text-white">
              <h2 className="t-heading">Fale com a equipe</h2>
              <p className="mt-4 text-lg text-on-navy">Se nada disso resolver, chame a gente pelo WhatsApp ou procure o professor na aula.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild variant="light"><a href={contact.whatsappUrl} target="_blank" rel="noreferrer"><MessageCircle aria-hidden="true" />{contact.whatsapp}</a></Button>
                <Link to="/criar-gmail" className="inline-flex min-h-11 items-center font-semibold text-white underline underline-offset-4">Ainda não tenho Gmail</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
