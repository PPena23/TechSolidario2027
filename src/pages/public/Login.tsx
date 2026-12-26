import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { ExternalLink, MessageCircle } from 'lucide-react'
import { DemoNote } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { contact, GOOGLE_RECOVERY_URL } from '@/data/site'
import { authLive, entrarComGoogle, sair, useConta } from '@/lib/conta'

/** Marca oficial do Google, nas cores dele. */
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-6 shrink-0" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}

function GoogleButton({ trocar, children }: { trocar?: boolean; children: string }) {
  const [indo, setIndo] = useState(false)
  const [falhou, setFalhou] = useState(false)
  const navigate = useNavigate()
  const ir = async () => {
    if (!authLive) { navigate('/aluno'); return }
    setIndo(true); setFalhou(false)
    try {
      if (trocar) await sair()
      await entrarComGoogle(trocar)
    } catch { setIndo(false); setFalhou(true) }
  }
  return (
    <div>
      <Button type="button" size="lg" variant="outline" disabled={indo} onClick={() => void ir()} className="h-14 w-full justify-center gap-3 bg-white text-lg sm:w-auto sm:px-8">
        <GoogleMark />{indo ? 'Abrindo o Google…' : children}
      </Button>
      {falhou && <p role="alert" className="mt-3 font-semibold text-destructive">Não foi possível abrir o Google. Confira a internet e tente de novo.</p>}
    </div>
  )
}

export function Login() {
  const conta = useConta()
  const [erroGoogle] = useState(() => new URLSearchParams(window.location.search).get('error_description') ?? new URLSearchParams(window.location.hash.slice(1)).get('error_description'))
  useEffect(() => { if (erroGoogle) window.history.replaceState(null, '', '/entrar') }, [erroGoogle])

  if (conta.estado === 'dentro' && (conta.papel || conta.aluno)) {
    const volta = sessionStorage.getItem('volta')
    sessionStorage.removeItem('volta')
    const destino = volta && ((volta.startsWith('/admin') && conta.papel) || (volta.startsWith('/aluno') && conta.aluno)) ? volta : conta.papel ? '/admin' : '/aluno'
    return <Navigate to={destino} replace />
  }

  return (
    <section className="py-16 md:py-24">
      <div className="wrap grid gap-12 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
        <div className="min-w-0">
          <h1 className="t-display">Entrar no portal</h1>
          {conta.estado === 'carregando' ? (
            <p role="status" className="t-lead mt-6 text-muted-foreground">Conferindo seu acesso…</p>
          ) : conta.estado === 'dentro' ? (
            <div className="mt-8 rounded-xl bg-orange-tint p-6 text-lg md:p-8">
              <h2 className="t-heading">Não encontramos uma inscrição com esta conta</h2>
              <p className="mt-3">Você entrou como <strong className="break-all">{conta.email}</strong>. O portal abre com o mesmo Gmail informado na inscrição.</p>
              <p className="mt-3">Se você criou o Gmail depois da inscrição, a equipe registra o endereço na acolhida da primeira aula. Até lá, fale com a gente pelo WhatsApp ou veja <Link to="/perdi-o-acesso" className="font-semibold underline underline-offset-4">o que fazer quando perde o acesso</Link>.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <GoogleButton trocar>Entrar com outra conta</GoogleButton>
                <Button asChild size="lg" className="h-14"><Link to="/#inscricao">Fazer inscrição</Link></Button>
              </div>
            </div>
          ) : (
            <>
              <p className="t-lead mt-6 max-w-[36rem] text-muted-foreground">Use o Gmail informado na inscrição. Você não cria senha no site: quem confere a conta é o Google.</p>
              {conta.estado === 'erro' && <p role="alert" className="mt-6 text-lg font-semibold text-destructive">Não conseguimos conferir seu acesso agora. Tente de novo em alguns minutos.</p>}
              {erroGoogle && <p role="alert" className="mt-6 text-lg font-semibold text-destructive">O Google não concluiu a entrada. Tente de novo.</p>}
              <div className="mt-8"><GoogleButton>Entrar com Google</GoogleButton></div>
              {!authLive && <DemoNote className="mt-5">Demonstração: o botão abre o portal de exemplo sem pedir conta</DemoNote>}
              <div className="mt-8 max-w-[36rem] rounded-xl border border-l-[6px] border-l-action bg-white p-5 md:p-6">
                <h2 className="text-xl">Esqueceu a senha?</h2>
                <p className="mt-2 text-lg text-muted-foreground">A senha é a do seu Gmail, e quem recupera é o Google. A equipe do projeto nunca pede sua senha.</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
                  <a href={GOOGLE_RECOVERY_URL} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 font-semibold text-brand-strong underline underline-offset-4">Recuperar a senha no Google <ExternalLink className="size-4" aria-hidden="true" /></a>
                  <Link to="/perdi-o-acesso" className="inline-flex min-h-11 items-center font-semibold text-brand-strong underline underline-offset-4">Perdi o acesso</Link>
                </div>
              </div>
            </>
          )}
        </div>
        <div className="space-y-5 self-start">
          <div className="rounded-xl bg-ground p-7">
            <h2 className="t-heading">Ainda não tem Gmail?</h2>
            <p className="mt-3 text-lg">É de graça e leva poucos minutos. Também dá para criar com a equipe na primeira aula.</p>
            <Button asChild variant="outline" className="mt-5"><Link to="/criar-gmail">Ver como criar</Link></Button>
          </div>
          <div className="rounded-xl bg-ground p-7">
            <h2 className="t-heading">Precisa de ajuda?</h2>
            <p className="mt-3 text-lg">A equipe responde pelo WhatsApp.</p>
            <Button asChild variant="outline" className="mt-5"><a href={contact.whatsappUrl} target="_blank" rel="noreferrer"><MessageCircle aria-hidden="true" />{contact.whatsapp}</a></Button>
          </div>
        </div>
      </div>
    </section>
  )
}

/** Encerra a sessão e volta ao início. */
export function Logout() {
  const [pronto, setPronto] = useState(false)
  useEffect(() => { sair().finally(() => setPronto(true)) }, [])
  return pronto ? <Navigate to="/" replace /> : <p role="status" className="p-10 text-lg text-muted-foreground">Saindo…</p>
}
