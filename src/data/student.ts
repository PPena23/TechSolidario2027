/** PORTAL DO ALUNO: pessoa, datas, atividades e pontos são FICTÍCIOS. */
import { CLASS_START, courseBySlug, type Course, type Tone } from './courses'

export const student = { name: 'Ana Souza', first: 'Ana', photo: '/img/referencia/perfil-exemplo.webp', email: 'exemplo@gmail.com', city: 'Serra Azul, SP', since: 'janeiro de 2027' }

export type Enrolment = { course: Course; done: number; next: string }
export const enrolments: Enrolment[] = [
  { course: courseBySlug('informatica-do-zero')!, done: 6, next: `Quarta‑feira, ${CLASS_START}` },
  { course: courseBySlug('aplicativos-ia-e-automacao')!, done: 2, next: `Quinta‑feira, ${CLASS_START}` },
]
export const pct = (e: Enrolment) => Math.round((e.done / e.course.lessons.length) * 100)

export type Activity = { id: string; title: string; course: string; due: string; when: 'hoje' | 'semana' | 'feito'; minutes: number; points: number; kind: 'Exercício' | 'Perguntas' | 'Prática'; how: string }
export const activities: Activity[] = [
  { id: 'a1', title: 'Separar as informações do seu currículo', course: 'Informática do Zero', due: 'Hoje, até 21h', when: 'hoje', minutes: 15, points: 20, kind: 'Prática', how: 'Anote seus cursos, trabalhos e contatos. Vamos usar na próxima aula.' },
  { id: 'a2', title: 'Responder: o que é uma senha forte?', course: 'Informática do Zero', due: 'Sexta-feira', when: 'semana', minutes: 5, points: 10, kind: 'Perguntas', how: 'São cinco perguntas. Você pode tentar quantas vezes quiser.' },
  { id: 'a3', title: 'Desenhar três telas do seu aplicativo', course: 'Aplicativos, IA e Automação', due: 'Quinta-feira', when: 'semana', minutes: 20, points: 20, kind: 'Prática', how: 'Use papel e lápis. Depois, envie uma foto pelo celular.' },
  { id: 'a4', title: 'Escrever um parágrafo sobre você', course: 'Informática do Zero', due: 'Entregue em 3 de fevereiro', when: 'feito', minutes: 15, points: 20, kind: 'Exercício', how: 'Atividade concluída.' },
  { id: 'a5', title: 'Enviar um e-mail com anexo', course: 'Informática do Zero', due: 'Entregue em 17 de fevereiro', when: 'feito', minutes: 10, points: 15, kind: 'Prática', how: 'Atividade concluída.' },
]

export const materials = [
  { title: 'Apostila: conhecendo o computador', course: 'Informática do Zero', type: 'PDF', size: '24 páginas', lesson: 1 },
  { title: 'Apostila: arquivos e pastas', course: 'Informática do Zero', type: 'PDF', size: '18 páginas', lesson: 4 },
  { title: 'Atalhos do teclado para imprimir', course: 'Informática do Zero', type: 'PDF', size: '1 página', lesson: 2 },
  { title: 'Como reconhecer um link falso', course: 'Informática do Zero', type: 'Vídeo', size: '6 minutos', lesson: 11 },
  { title: 'Planilha de exemplo: despesas da casa', course: 'Informática do Zero', type: 'Planilha', size: '1 arquivo', lesson: 9 },
  { title: 'O que a IA erra: confira sempre', course: 'Aplicativos, IA e Automação', type: 'PDF', size: '3 páginas', lesson: 7 },
  { title: 'Como fazer um bom pedido à IA', course: 'Aplicativos, IA e Automação', type: 'Vídeo', size: '8 minutos', lesson: 8 },
]

/** Conquistas: cada uma é uma tecla de verdade, ligada ao que a pessoa aprendeu. */
export type Achievement = { keyLabel: string; title: string; how: string; date?: string; tone: Tone }
export const achievements: Achievement[] = [
  { keyLabel: 'Enter', title: 'Primeira entrada', how: 'Entrou na plataforma e assistiu à primeira aula.', date: '13 de janeiro', tone: 'brand' },
  { keyLabel: 'Ctrl C', title: 'Copiar e colar', how: 'Copiou um texto de um lugar para outro.', date: '20 de janeiro', tone: 'teal' },
  { keyLabel: '@', title: 'Mensagem enviada', how: 'Enviou um e-mail com anexo.', date: '17 de fevereiro', tone: 'orange' },
  { keyLabel: 'Tab', title: 'Sem tirar a mão', how: 'Preencheu um formulário só com o teclado.', date: '17 de fevereiro', tone: 'green' },
  { keyLabel: '=', title: 'Conta certa', how: 'Some valores em uma planilha.', tone: 'brand' },
  { keyLabel: 'Esc', title: 'Escapei do golpe', how: 'Reconheça três mensagens falsas.', tone: 'teal' },
  { keyLabel: '#', title: 'Sem repetição', how: 'Crie sua primeira automação.', tone: 'orange' },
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
  { label: '11 jan', value: 90 }, { label: '18 jan', value: 120 }, { label: '25 jan', value: 180 },
  { label: '1 fev', value: 150 }, { label: '8 fev', value: 210 }, { label: '15 fev', value: 165 },
]

export const ranking = [
  { pos: 1, name: 'Colega 1', pts: 240 }, { pos: 2, name: 'Colega 2', pts: 210 }, { pos: 3, name: 'Você', pts: points, me: true },
  { pos: 4, name: 'Colega 3', pts: 160 }, { pos: 5, name: 'Colega 4', pts: 145 },
]

export const learningLog = [
  { date: '17 de fevereiro', text: 'Assistiu à aula “E-mail e comunicação digital”', course: 'Informática do Zero' },
  { date: '17 de fevereiro', text: 'Entregou “Enviar um e-mail com anexo”', course: 'Informática do Zero' },
  { date: '17 de fevereiro', text: 'Ganhou a tecla “Sem tirar a mão”', course: 'Conquista' },
  { date: '3 de fevereiro', text: 'Entregou “Escrever um parágrafo sobre você”', course: 'Informática do Zero' },
  { date: '21 de janeiro', text: 'Assistiu à aula “Introdução ao low code e no code”', course: 'Aplicativos, IA e Automação' },
]

export const certificates = [
  { title: 'Semana da Digitação', hours: '6 horas', date: 'dezembro de 2026', code: 'MODELO-0001', ready: true, missing: 0 },
  { title: 'Informática do Zero', hours: '21 horas', date: '', code: '', ready: false, missing: 6 },
  { title: 'Aplicativos, IA e Automação', hours: '21 horas', date: '', code: '', ready: false, missing: 10 },
]
