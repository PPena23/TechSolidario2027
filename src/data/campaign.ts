/**
 * CAMPANHA APADRINHE UM COMPUTADOR.
 * A meta de R$ 48.000 é a referência inicial do projeto. Os preços das peças vêm do
 * levantamento de dezembro de 2026: são referência, NÃO cotação formal.
 * Arrecadação e apoiadores são FICTÍCIOS.
 */
export const GOAL = 48000
export const UNITS = 13
import { producao } from '@/lib/modo'

/** Na versão de produção, nada foi arrecadado ainda: o medidor parte do zero. */
const FUNDED = producao ? 0 : 5

export type CampaignItem = { name: string; detail: string; qty: number; unit: number; funded: number }
const cents = (n: number) => Math.round(n * 100) / 100

const MONITOR = 378.21
const parts: CampaignItem[] = [
  { name: 'Processador', detail: 'Ryzen 5 5600GT, com vídeo integrado', qty: UNITS, unit: 1095.9, funded: FUNDED },
  { name: 'Memória', detail: '16 GB DDR4, em dois módulos de 8 GB', qty: UNITS, unit: 1234.99, funded: FUNDED },
  { name: 'Monitor', detail: '21,5 polegadas, Full HD, com HDMI', qty: UNITS, unit: MONITOR, funded: FUNDED },
  { name: 'Placa-mãe', detail: 'A520M, compatível com o processador', qty: UNITS, unit: 349.99, funded: FUNDED },
  { name: 'Fonte de alimentação', detail: '550 W', qty: UNITS, unit: 279.75, funded: FUNDED },
]
/** Valor de uma estação: a soma das peças que faltam em cada computador. */
export const STATION = cents(parts.reduce((s, p) => s + p.unit, 0))
export const items: CampaignItem[] = [
  ...parts,
  { name: 'Frete, montagem e reserva', detail: 'Estimativa para entrega, montagem e variação de preços.', qty: 1, unit: cents(GOAL - STATION * UNITS), funded: 0 },
]
export const alreadyHave = '15 SSDs (13 para uso e 2 de reserva), 13 conjuntos de teclado e mouse e os gabinetes, que serão reaproveitados'

export const raised = cents(STATION * FUNDED)
export const percent = Math.round((raised / GOAL) * 100)
export const unitsFunded = FUNDED
console.assert(Math.abs(items.reduce((s, i) => s + i.qty * i.unit, 0) - GOAL) < 0.01, 'A soma dos itens precisa fechar com a meta')

/** Arrecadação acumulada (fictícia): estações apadrinhadas até cada semana. */
export const weekly = [1, 1, 2, 2, 3, 3, 4, FUNDED].map((n, i) => ({ label: `Sem ${i + 1}`, value: cents(n * STATION) }))

const station = { gives: '1 estação', value: STATION, status: 'Confirmado' }
export const pledges = [
  { id: 'AP-007', supporter: 'Apoiador de exemplo G', kind: 'Pessoa', gives: '1 monitor', value: MONITOR, status: 'Em conversa', date: '26/02/2027' },
  { id: 'AP-006', supporter: 'Apoiador de exemplo F', kind: 'Empresa', gives: '2 estações', value: cents(STATION * 2), status: 'Em conversa', date: '25/02/2027' },
  { id: 'AP-005', supporter: 'Apoiador de exemplo E', kind: 'Empresa', ...station, date: '23/02/2027' },
  { id: 'AP-004', supporter: 'Apoiador de exemplo D', kind: 'Grupo', ...station, date: '16/02/2027' },
  { id: 'AP-003', supporter: 'Apoiador de exemplo C', kind: 'Empresa', ...station, date: '02/02/2027' },
  { id: 'AP-002', supporter: 'Apoiador de exemplo B', kind: 'Pessoa', ...station, date: '19/01/2027' },
  { id: 'AP-001', supporter: 'Apoiador de exemplo A', kind: 'Empresa', ...station, date: '04/01/2027' },
]

export const money = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
