/** PORTAL DO ALUNO: pessoa, datas, atividades e pontos são FICTÍCIOS. */
import { courses, type Course, type Tone } from './courses'

export const student = { name: 'Ana Souza', first: 'Ana', initials: 'AS', email: 'ana@exemplo.com', city: 'Serra Azul, SP', since: 'fevereiro de 2027' }

export type Enrolment = { course: Course; done: number; next: string }
export const enrolments: Enrolment[] = [
  { course: courses[0], done: 6, next: 'Segunda‑feira, 19h30' },
  { course: courses[1], done: 2, next: 'Terça‑feira, 19h30' },
]
export const pct = (e: Enrolment) => Math.round((e.done / e.course.lessons.length) * 100)

export type Activity = { id: string; title: string; course: string; due: string; when: 'hoje' | 'semana' | 'feito'; minutes: number; points: number; kind: 'Exercício' | 'Perguntas' | 'Prática'; how: string }
export const activities: Activity[] = [
  { id: 'a1', title: 'Montar a lista de compras em uma planilha', course: 'Informática com IA', due: 'Hoje, até 21h', when: 'hoje', minutes: 15, points: 20, kind: 'Prática', how: 'Abra a planilha de exemplo, escreva cinco produtos e some os preços.' },
  { id: 'a2', title: 'Responder: o que é uma senha forte?', course: 'Informática com IA', due: 'Sexta-feira', when: 'semana', minutes: 5, points: 10, kind: 'Perguntas', how: 'São cinco perguntas. Você pode tentar quantas vezes quiser.' },
  { id: 'a3', title: 'Tirar três fotos do seu produto', course: 'Marketing Digital', due: 'Terça-feira', when: 'semana', minutes: 20, points: 20, kind: 'Prática', how: 'Use a luz da janela e envie as fotos pelo celular.' },
  { id: 'a4', title: 'Escrever um parágrafo sobre você', course: 'Informática com IA', due: 'Entregue em 1º de março', when: 'feito', minutes: 15, points: 20, kind: 'Exercício', how: 'Atividade concluída.' },
  { id: 'a5', title: 'Enviar um e-mail com anexo', course: 'Informática com IA', due: 'Entregue em 22 de fevereiro', when: 'feito', minutes: 10, points: 15, kind: 'Prática', how: 'Atividade concluída.' },
]

export const materials = [
  { title: 'Apostila: conhecendo o computador', course: 'Informática com IA', type: 'PDF', size: '24 páginas', lesson: 1 },
  { title: 'Apostila: Windows, arquivos e pastas', course: 'Informática com IA', type: 'PDF', size: '18 páginas', lesson: 2 },
  { title: 'Atalhos do teclado para imprimir', course: 'Informática com IA', type: 'PDF', size: '1 página', lesson: 3 },
  { title: 'Como reconhecer um link falso', course: 'Informática com IA', type: 'Vídeo', size: '6 minutos', lesson: 4 },
  { title: 'Planilha de exemplo: lista de compras', course: 'Informática com IA', type: 'Planilha', size: '1 arquivo', lesson: 6 },
  { title: 'Modelo de perfil para pequenos negócios', course: 'Marketing Digital', type: 'PDF', size: '3 páginas', lesson: 2 },
  { title: 'Luz natural: fotos com o celular', course: 'Marketing Digital', type: 'Vídeo', size: '8 minutos', lesson: 3 },
]

/** Conquistas: cada uma é uma tecla de verdade, ligada ao que a pessoa aprendeu. */
export type Achievement = { keyLabel: string; title: string; how: string; date?: string; tone: Tone }
export const achievements: Achievement[] = [
  { keyLabel: 'Enter', title: 'Primeira entrada', how: 'Entrou na plataforma e assistiu à primeira aula.', date: '1º de fevereiro', tone: 'brand' },
  { keyLabel: 'Ctrl C', title: 'Copiar e colar', how: 'Copiou um texto de um lugar para outro.', date: '15 de fevereiro', tone: 'teal' },
  { keyLabel: '@', title: 'Mensagem enviada', how: 'Enviou um e-mail com anexo.', date: '22 de fevereiro', tone: 'orange' },
  { keyLabel: 'Esc', title: 'Escapei do golpe', how: 'Reconheceu três mensagens falsas.', date: '22 de fevereiro', tone: 'green' },
  { keyLabel: '=', title: 'Conta certa', how: 'Some valores em uma planilha.', tone: 'brand' },
  { keyLabel: 'Tab', title: 'Sem tirar a mão', how: 'Preencha um formulário só com o teclado.', tone: 'teal' },
  { keyLabel: '#', title: 'Minha rede', how: 'Publique seu primeiro conteúdo planejado.', tone: 'orange' },
  { keyLabel: 'F1', title: 'Mão amiga', how: 'Ajude um colega a resolver uma dúvida.', tone: 'green' },
]

export const pointsHistory = [
  { label: 'Aulas assistidas', detail: '8 aulas, 10 pontos cada', value: 80 },
  { label: 'Atividades entregues', detail: '2 atividades', value: 35 },
  { label: 'Conquistas', detail: '4 conquistas, 15 pontos cada', value: 60 },
]
export const points = pointsHistory.reduce((s, p) => s + p.value, 0)
console.assert(enrolments.reduce((s, e) => s + e.done, 0) === 8)

export const weeklyMinutes = [
  { label: '1 fev', value: 90 }, { label: '8 fev', value: 120 }, { label: '15 fev', value: 180 },
  { label: '22 fev', value: 150 }, { label: '1 mar', value: 210 }, { label: '8 mar', value: 165 },
]

export const ranking = [
  { pos: 1, name: 'Colega 1', pts: 240 }, { pos: 2, name: 'Colega 2', pts: 210 }, { pos: 3, name: 'Você', pts: points, me: true },
  { pos: 4, name: 'Colega 3', pts: 160 }, { pos: 5, name: 'Colega 4', pts: 145 },
]

export const learningLog = [
  { date: '8 de março', text: 'Assistiu à aula “Planilhas do zero”', course: 'Informática com IA' },
  { date: '2 de março', text: 'Assistiu à aula “Um perfil que explica o que você faz”', course: 'Marketing Digital' },
  { date: '1º de março', text: 'Entregou “Escrever um parágrafo sobre você”', course: 'Informática com IA' },
  { date: '22 de fevereiro', text: 'Ganhou a tecla “Escapei do golpe”', course: 'Conquista' },
  { date: '22 de fevereiro', text: 'Entregou “Enviar um e-mail com anexo”', course: 'Informática com IA' },
]

export const certificates = [
  { title: 'Semana da Digitação', hours: '6 horas', date: 'janeiro de 2027', code: 'MODELO-0001', ready: true, missing: 0 },
  { title: 'Informática Completa com Inteligência Artificial', hours: '18 horas', date: '', code: '', ready: false, missing: 6 },
  { title: 'Marketing Digital com Suas Redes Sociais', hours: '12 horas', date: '', code: '', ready: false, missing: 6 },
]
