import { lazy, Suspense, useEffect, type ComponentType } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router'
import { Toaster } from '@/components/ui/sonner'
import { Guard } from '@/components/shared/Guard'
import { authLive } from '@/lib/conta'
import PublicLayout from '@/layouts/PublicLayout'

/** Cada área é um pacote separado: quem visita o portal não baixa o painel. */
const from = <M extends Record<string, unknown>>(load: () => Promise<M>, name: keyof M) =>
  lazy(async () => ({ default: (await load())[name] as ComponentType }))

const pub = () => import('@/pages/public')
const stu = () => import('@/pages/student')
const adm = () => import('@/pages/admin')
const StudentEnrolment = lazy(async () => ({ default: (await import('@/pages/student/Inscricao')).StudentEnrolment }))
const StudentLayout = lazy(() => import('@/layouts/StudentLayout'))
const AdminLayout = lazy(() => import('@/layouts/AdminLayout'))

const P = {
  Home: from(pub, 'Home'), Project: from(pub, 'Project'), Courses: from(pub, 'Courses'), CourseDetail: from(pub, 'CourseDetail'), Impact: from(pub, 'Impact'),
  Sponsor: from(pub, 'Sponsor'), Partners: from(pub, 'Partners'), Transparency: from(pub, 'Transparency'), News: from(pub, 'News'), Article: from(pub, 'Article'),
  Contact: from(pub, 'Contact'), GmailGuide: from(pub, 'GmailGuide'), Privacy: from(pub, 'Privacy'), Login: from(pub, 'Login'), Logout: from(pub, 'Logout'), DesignSystem: from(() => import('@/pages/public/DesignSystem'), 'DesignSystem'), NotFound: from(pub, 'NotFound'),
}
const S = {
  Dashboard: from(stu, 'Dashboard'), MyCourses: from(stu, 'MyCourses'), Course: from(stu, 'Course'), Classroom: from(stu, 'Classroom'), Activities: from(stu, 'Activities'),
  Materials: from(stu, 'Materials'), Progress: from(stu, 'Progress'), Certificates: from(stu, 'Certificates'), Profile: from(stu, 'Profile'),
}
const A = {
  Dashboard: from(adm, 'Dashboard'), Indicators: from(adm, 'Indicators'), Courses: from(adm, 'Courses'), Classes: from(adm, 'Classes'), Students: from(adm, 'Students'), Applications: from(adm, 'Applications'),
  Partners: from(adm, 'Partners'), Campaign: from(adm, 'Campaign'), Transparency: from(adm, 'Transparency'), News: from(adm, 'News'), Settings: from(adm, 'Settings'), Tracking: from(() => import('@/pages/admin/Tracking'), 'Tracking'),
  Inscricoes: from(() => import('@/pages/admin/Inscricoes'), 'Inscricoes'), Visao: from(() => import('@/pages/admin/Visao'), 'Visao'),
}

/** A cada troca de página: volta ao topo, atualiza o título e leva o foco ao conteúdo. */
function RouteEffects() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
    const t = setTimeout(() => {
      const h = document.querySelector('h1')?.textContent
      document.title = h && pathname !== '/' ? `${h} | Tech Solidário` : 'Tech Solidário | Educação e inclusão digital em Serra Azul'
    }, 350)
    return () => clearTimeout(t)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <RouteEffects />
      <Suspense fallback={<p className="p-10 text-muted-foreground" role="status">Carregando…</p>}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<P.Home />} />
            <Route path="sobre" element={<P.Project />} />
            <Route path="cursos" element={<P.Courses />} />
            <Route path="cursos/:slug" element={<P.CourseDetail />} />
            <Route path="impacto" element={<P.Impact />} />
            <Route path="apadrinhe-um-computador" element={<P.Sponsor />} />
            <Route path="parceiros" element={<P.Partners />} />
            <Route path="transparencia" element={<P.Transparency />} />
            <Route path="noticias" element={<P.News />} />
            <Route path="noticias/:slug" element={<P.Article />} />
            <Route path="contato" element={<P.Contact />} />
            <Route path="criar-gmail" element={<P.GmailGuide />} />
            <Route path="privacidade" element={<P.Privacy />} />
            <Route path="entrar" element={<P.Login />} />
            <Route path="sair" element={<P.Logout />} />
            <Route path="projeto" element={<Navigate to="/sobre" replace />} />
            <Route path="apadrinhe" element={<Navigate to="/apadrinhe-um-computador" replace />} />
            <Route path="design-system" element={<P.DesignSystem />} />
            <Route path="*" element={<P.NotFound />} />
          </Route>
          {/* Com a entrada real, o aluno vê só a própria inscrição até o portal completo ler o banco. */}
          {authLive && <Route path="aluno/*" element={<Guard need="aluno"><StudentEnrolment /></Guard>} />}
          {!authLive && <Route path="aluno" element={<StudentLayout />}>
            <Route index element={<S.Dashboard />} />
            <Route path="cursos" element={<S.MyCourses />} />
            <Route path="cursos/:slug" element={<S.Course />} />
            <Route path="cursos/:slug/aula/:n" element={<S.Classroom />} />
            <Route path="atividades" element={<S.Activities />} />
            <Route path="materiais" element={<S.Materials />} />
            <Route path="progresso" element={<S.Progress />} />
            <Route path="certificados" element={<S.Certificates />} />
            <Route path="perfil" element={<S.Profile />} />
          </Route>}
          {/* Na versão real o painel só mostra o que vem do banco; as telas de exemplo ficam para a demonstração. */}
          {authLive && <Route path="admin" element={<Guard need="equipe"><AdminLayout /></Guard>}>
            <Route index element={<A.Visao />} />
            <Route path="inscricoes" element={<A.Inscricoes />} />
            <Route path="acompanhamento" element={<A.Tracking />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Route>}
          {!authLive && <Route path="admin" element={<Guard need="equipe"><AdminLayout /></Guard>}>
            <Route index element={<A.Dashboard />} />
            <Route path="acompanhamento" element={<A.Tracking />} />
            <Route path="indicadores" element={<A.Indicators />} />
            <Route path="cursos" element={<A.Courses />} />
            <Route path="turmas" element={<A.Classes />} />
            <Route path="estudantes" element={<A.Students />} />
            <Route path="inscricoes" element={<A.Applications />} />
            <Route path="parceiros" element={<A.Partners />} />
            <Route path="campanha" element={<A.Campaign />} />
            <Route path="transparencia" element={<A.Transparency />} />
            <Route path="noticias" element={<A.News />} />
            <Route path="configuracoes" element={<A.Settings />} />
          </Route>}
        </Routes>
      </Suspense>
      <Toaster position="top-center" />
    </BrowserRouter>
  )
}
