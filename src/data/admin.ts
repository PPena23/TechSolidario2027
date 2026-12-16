/** PAINEL ADMINISTRATIVO: todos os registros são FICTÍCIOS. */
import { CLASS_LIMIT, CLASS_MIN, courses, signups } from './courses'

/** Computadores da sala. As turmas têm 12 vagas; a 13ª máquina fica de apoio e pode ser usada por quem precisar. */
export const SEATS = 13

const attendance = [88, 81, 84, 76]

export type Turma = { id: string; course: string; day: string; time: string; enrolled: number; waiting: number; attendance: number; teacher: string; status: string }
export const turmas: Turma[] = courses.map((c, i) => ({
  id: `T${i + 1}-2027`,
  course: c.short,
  day: c.day,
  time: c.time,
  enrolled: signups[c.slug].taken,
  waiting: signups[c.slug].waiting,
  attendance: attendance[i],
  teacher: 'A definir',
  status: signups[c.slug].taken >= CLASS_LIMIT ? 'Formada' : signups[c.slug].taken >= CLASS_LIMIT - 2 ? 'Quase cheia' : signups[c.slug].taken < CLASS_MIN ? 'Aguardando mínimo' : 'Com vagas',
}))

export const active = turmas.reduce((s, t) => s + t.enrolled, 0)
export const waitingTotal = turmas.reduce((s, t) => s + t.waiting, 0)
export const reviewing = 14
export const totalApplications = active + waitingTotal + reviewing
export const seatsTotal = CLASS_LIMIT * turmas.length
export const avgAttendance = Math.round(turmas.reduce((s, t) => s + t.attendance * t.enrolled, 0) / active)

export const applicationsByWeek = [
  { label: '4 jan', value: 5 }, { label: '11 jan', value: 8 }, { label: '18 jan', value: 12 }, { label: '25 jan', value: 7 },
  { label: '1 fev', value: 9 }, { label: '8 fev', value: 8 }, { label: '15 fev', value: 5 }, { label: '22 fev', value: 3 },
]
console.assert(applicationsByWeek.reduce((s, w) => s + w.value, 0) === totalApplications, 'Inscrições por semana = total')

export const ages = [
  { label: 'Até 17 anos', value: 5 }, { label: '18 a 29', value: 10 }, { label: '30 a 59', value: 14 }, { label: '60 ou mais', value: 8 },
]
console.assert(ages.reduce((s, a) => s + a.value, 0) === active, 'Faixas de idade = matriculados')

export const attendanceByWeek = [
  { label: 'Sem 1', value: 91 }, { label: 'Sem 2', value: 89 }, { label: 'Sem 3', value: 86 },
  { label: 'Sem 4', value: 79 }, { label: 'Sem 5', value: 84 }, { label: 'Sem 6', value: 83 },
]

export type Student = { id: string; name: string; age: number; course: string; attendance: number; progress: number; status: string; since: string }
export const students: Student[] = [
  { id: 'E-001', name: 'Ana Souza', age: 62, course: 'Informática do Zero', attendance: 92, progress: 50, status: 'Em dia', since: 'fev 2027' },
  { id: 'E-002', name: 'Bruno Lima', age: 24, course: 'Programação do Zero', attendance: 83, progress: 42, status: 'Em dia', since: 'fev 2027' },
  { id: 'E-003', name: 'Célia Rocha', age: 48, course: 'Aplicativos, IA e Automação', attendance: 50, progress: 25, status: 'Atenção', since: 'fev 2027' },
  { id: 'E-004', name: 'Davi Martins', age: 16, course: 'Criação de Sites', attendance: 100, progress: 58, status: 'Em dia', since: 'fev 2027' },
  { id: 'E-005', name: 'Elza Nogueira', age: 71, course: 'Informática do Zero', attendance: 83, progress: 42, status: 'Em dia', since: 'fev 2027' },
  { id: 'E-006', name: 'Fábio Teles', age: 35, course: 'Aplicativos, IA e Automação', attendance: 67, progress: 42, status: 'Atenção', since: 'mar 2027' },
  { id: 'E-007', name: 'Gisele Prado', age: 29, course: 'Programação do Zero', attendance: 100, progress: 58, status: 'Em dia', since: 'fev 2027' },
  { id: 'E-008', name: 'Heitor Alves', age: 19, course: 'Criação de Sites', attendance: 92, progress: 50, status: 'Em dia', since: 'fev 2027' },
  { id: 'E-009', name: 'Iara Campos', age: 54, course: 'Informática do Zero', attendance: 100, progress: 58, status: 'Em dia', since: 'fev 2027' },
  { id: 'E-010', name: 'João Batista Reis', age: 67, course: 'Informática do Zero', attendance: 58, progress: 33, status: 'Atenção', since: 'mar 2027' },
]

export type Application = { id: string; name: string; age: number; course: string; date: string; level: string; contact: string; status: string }
export const applications: Application[] = [
  { id: 'I-057', name: 'Karina Duarte', age: 41, course: 'Informática do Zero', date: '26/02/2027', level: 'Nunca usou computador', contact: 'WhatsApp', status: 'Nova' },
  { id: 'I-056', name: 'Luiz Fernando Dias', age: 58, course: 'Informática do Zero', date: '26/02/2027', level: 'Sabe o básico', contact: 'WhatsApp', status: 'Nova' },
  { id: 'I-055', name: 'Marina Costa', age: 33, course: 'Aplicativos, IA e Automação', date: '25/02/2027', level: 'Sabe o básico', contact: 'E-mail', status: 'Nova' },
  { id: 'I-054', name: 'Nelson Pires', age: 64, course: 'Informática do Zero', date: '24/02/2027', level: 'Nunca usou computador', contact: 'Telefone', status: 'Lista de espera' },
  { id: 'I-053', name: 'Olívia Freitas', age: 22, course: 'Criação de Sites', date: '23/02/2027', level: 'Usa bem', contact: 'WhatsApp', status: 'Em análise' },
  { id: 'I-052', name: 'Paulo Moraes', age: 45, course: 'Programação do Zero', date: '19/02/2027', level: 'Usa bem', contact: 'E-mail', status: 'Em análise' },
  { id: 'I-051', name: 'Rita Barbosa', age: 37, course: 'Aplicativos, IA e Automação', date: '18/02/2027', level: 'Sabe o básico', contact: 'WhatsApp', status: 'Aprovada' },
  { id: 'I-050', name: 'Sérgio Antunes', age: 52, course: 'Informática do Zero', date: '17/02/2027', level: 'Sabe o básico', contact: 'WhatsApp', status: 'Lista de espera' },
]

/** Estado das 13 bancadas na aula de hoje. */
export type DeskState = 'uso' | 'livre' | 'manutencao'
export const desks: { n: number; state: DeskState }[] = Array.from({ length: SEATS }, (_, i) => ({ n: i + 1, state: i === 8 ? 'manutencao' : i === 11 ? 'livre' : 'uso' }))

export const documents = [
  { title: 'Termo de uso do espaço da Casa da Cultura', group: 'Institucional', status: 'A publicar' },
  { title: 'Plano de trabalho do novo ciclo', group: 'Planejamento', status: 'Em preparação' },
  { title: 'Orçamento detalhado do laboratório', group: 'Campanha', status: 'Em preparação' },
  { title: 'Prestação de contas da campanha', group: 'Campanha', status: 'Após a campanha' },
  { title: 'Relatório de atividades de 2024 e 2025', group: 'Resultados', status: 'Em preparação' },
  { title: 'Política de privacidade e uso de imagem', group: 'Institucional', status: 'Em preparação' },
]
