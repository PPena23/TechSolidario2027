import * as demo from '@/data/admin'
import * as campanha from '@/data/campaign'
import { CLASS_LIMIT, CLASS_MIN, courses } from '@/data/courses'
import { authLive } from '@/lib/conta'
import { rotulo, usePainel, type Inscricao } from '@/lib/painel'

/**
 * Dados das telas do painel. Na demonstração vêm de data/admin (fictícios, com selo);
 * na versão real são calculados das inscrições do banco. As telas são as mesmas:
 * só muda de onde vêm os números. O que ainda não existe no banco (presença,
 * progresso, apoios da campanha) vem vazio, e a tela diz que ainda não há registro.
 */
export type Turma = Omit<demo.Turma, 'attendance'> & { attendance: number | null; inicio?: string }
export type Student = Omit<demo.Student, 'attendance' | 'progress'> & { attendance: number | null; progress: number | null }
export type Pledge = (typeof campanha.pledges)[number]
type Point = { label: string; value: number }

export type Dados = {
  real: boolean
  estado: 'carregando' | 'pronto' | 'erro'
  turmas: Turma[]
  active: number
  waitingTotal: number
  reviewing: number
  totalApplications: number
  seatsTotal: number
  avgAttendance: number | null
  applicationsByWeek: Point[]
  ages: Point[]
  attendanceByWeek: Point[]
  students: Student[]
  applications: demo.Application[]
  desks: typeof demo.desks
  sala: string
  desde: string
  campanha: { raised: number; percent: number; unitsFunded: number; weekly: Point[]; pledges: Pledge[] }
}

const ocupa = (i: Inscricao) => i.situacao === 'reservada' || i.situacao === 'matriculada'
const curto = (iso: string) => new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', timeZone: 'America/Sao_Paulo' }).format(new Date(iso)).replace('.', '')
const data = (iso: string) => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/Sao_Paulo' }).format(new Date(iso))
const longa = (iso: string) => new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`))

function daDemo(): Dados {
  return {
    real: false, estado: 'pronto', turmas: demo.turmas, active: demo.active, waitingTotal: demo.waitingTotal, reviewing: demo.reviewing,
    totalApplications: demo.totalApplications, seatsTotal: demo.seatsTotal, avgAttendance: demo.avgAttendance, applicationsByWeek: demo.applicationsByWeek,
    ages: demo.ages, attendanceByWeek: demo.attendanceByWeek, students: demo.students, applications: demo.applications, desks: demo.desks,
    sala: 'Quarta-feira, 19h15. Informática do Zero.', desde: 'desde 4 de janeiro',
    campanha: { raised: campanha.raised, percent: campanha.percent, unitsFunded: campanha.unitsFunded, weekly: campanha.weekly, pledges: campanha.pledges },
  }
}

/** Semana (segunda-feira) em que a inscrição chegou, para o gráfico por semana. */
function semana(iso: string) {
  const d = new Date(new Date(iso).toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }))
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d
}

function doBanco(ins: Inscricao[], turmasBanco: { id: string; curso_id: string; inicio: string; horario: string; vagas: number }[], pendentes: number, estado: Dados['estado']): Dados {
  const vivas = ins.filter((i) => i.situacao !== 'cancelada')
  const turmas: Turma[] = courses.map((c) => {
    const t = turmasBanco.find((x) => x.curso_id === c.slug)
    const dela = vivas.filter((i) => i.turma.curso_id === c.slug)
    const n = dela.filter(ocupa).length
    const vagas = t?.vagas ?? CLASS_LIMIT
    return {
      id: t?.id ?? c.slug, course: c.short, day: c.day, time: c.time, enrolled: n, waiting: dela.filter((i) => i.situacao === 'espera').length,
      attendance: null, teacher: 'A definir', inicio: t?.inicio,
      status: n >= vagas ? 'Formada' : n >= vagas - 2 ? 'Quase cheia' : n < CLASS_MIN ? 'Aguardando mínimo' : 'Com vagas',
    }
  })
  const active = turmas.reduce((s, t) => s + t.enrolled, 0)
  const pessoas = [...new Map(vivas.map((i) => [i.estudante.id, i])).values()]

  const semanas = new Map<number, number>()
  for (const i of ins) { const k = semana(i.criado_em).getTime(); semanas.set(k, (semanas.get(k) ?? 0) + 1) }
  const applicationsByWeek = [...semanas].sort((a, b) => a[0] - b[0]).map(([k, value]) => ({ label: curto(new Date(k).toISOString()), value }))

  const faixas: [string, number, number][] = [['Até 17 anos', 0, 17], ['18 a 29', 18, 29], ['30 a 59', 30, 59], ['60 ou mais', 60, 200]]
  const ages = faixas.map(([label, de, ate]) => ({ label, value: pessoas.filter((i) => i.estudante.idade >= de && i.estudante.idade <= ate).length }))

  const students: Student[] = vivas.filter(ocupa).map((i) => ({
    id: i.id, name: i.estudante.nome, age: i.estudante.idade, course: courses.find((c) => c.slug === i.turma.curso_id)?.short ?? i.turma.curso_id,
    attendance: null, progress: null, status: i.situacao === 'matriculada' ? 'Confirmada' : 'Vaga reservada', since: curto(i.criado_em),
  })).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))

  const applications: demo.Application[] = [...ins].sort((a, b) => b.criado_em.localeCompare(a.criado_em)).map((i) => ({
    id: i.id, name: i.estudante.nome, age: i.estudante.idade, course: courses.find((c) => c.slug === i.turma.curso_id)?.short ?? i.turma.curso_id,
    date: data(i.criado_em), level: i.estudante.experiencia ?? 'Não informou', gmail: Boolean(i.estudante.gmail), status: i.situacao === 'espera' ? 'Lista de espera' : rotulo(i),
  }))

  // Próxima aula pelo calendário real das turmas.
  const proxima = [...turmas].filter((t) => t.inicio).sort((a, b) => a.inicio!.localeCompare(b.inicio!))[0]
  const primeira = ins.map((i) => i.criado_em).sort()[0]

  return {
    real: true, estado, turmas, active, waitingTotal: turmas.reduce((s, t) => s + t.waiting, 0), reviewing: pendentes,
    totalApplications: ins.length, seatsTotal: turmasBanco.reduce((s, t) => s + t.vagas, 0) || CLASS_LIMIT * courses.length, avgAttendance: null,
    applicationsByWeek, ages, attendanceByWeek: [], students, applications,
    desks: demo.desks.map((d) => ({ ...d, state: 'livre' as const })),
    sala: proxima ? `As aulas começam em ${longa(proxima.inicio!)}, com ${proxima.course}.` : 'As aulas ainda não começaram.',
    desde: primeira ? `desde ${longa(primeira.slice(0, 10))}` : 'nenhuma ainda',
    campanha: { raised: 0, percent: 0, unitsFunded: 0, weekly: [], pledges: [] },
  }
}

export function useDados(): Dados {
  const painel = usePainel()
  if (!authLive || !painel) return daDemo()
  return doBanco(painel.inscricoes, painel.turmas, painel.pendentes, painel.estado)
}
