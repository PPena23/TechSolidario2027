/**
 * CAMPANHA APADRINHE UM COMPUTADOR: DADOS FICTÍCIOS DE PROTÓTIPO.
 * A meta de R$ 48.000 é a referência inicial do projeto. A divisão por item e os
 * valores arrecadados são exemplos: não representam orçamento nem doações reais.
 */
export const GOAL = 48000
export const UNITS = 13

export type CampaignItem = { name: string; detail: string; qty: number; unit: number; funded: number }

export const items: CampaignItem[] = [
  { name: 'Computador', detail: 'Ryzen 5 5600GT, placa-mãe A520M, 16 GB de memória e monitor Full HD. SSD, teclado e mouse a sala já tem.', qty: UNITS, unit: 3000, funded: 5 },
  { name: 'Proteção elétrica', detail: 'Um nobreak por bancada', qty: 13, unit: 250, funded: 0 },
  { name: 'Rede da sala', detail: 'Switch, cabos e pontos de rede', qty: 1, unit: 1850, funded: 1 },
  { name: 'Fone com microfone', detail: 'Para videoaulas e acessibilidade', qty: 13, unit: 90, funded: 0 },
  { name: 'Kit de gravação', detail: 'Câmera e microfone para videoaulas', qty: 1, unit: 1530, funded: 0 },
  { name: 'Bancadas e tomadas', detail: 'Ajustes na sala para os novos postos', qty: 1, unit: 1200, funded: 0 },
]

export const total = items.reduce((s, i) => s + i.qty * i.unit, 0)
export const raised = items.reduce((s, i) => s + i.funded * i.unit, 0)
export const percent = Math.round((raised / GOAL) * 100)
export const unitsFunded = items[0].funded
console.assert(total === GOAL, 'A soma dos itens precisa fechar com a meta')

/** Arrecadação acumulada (fictícia). O último ponto é igual a `raised`. */
export const weekly = [
  { label: 'Sem 1', value: 1850 }, { label: 'Sem 2', value: 4850 }, { label: 'Sem 3', value: 4850 }, { label: 'Sem 4', value: 7850 },
  { label: 'Sem 5', value: 10850 }, { label: 'Sem 6', value: 13850 }, { label: 'Sem 7', value: 13850 }, { label: 'Sem 8', value: 16850 },
]
console.assert(weekly[7].value === raised, 'A última semana precisa ser igual ao total arrecadado')

export const pledges = [
  { id: 'AP-008', supporter: 'Apoiador de exemplo H', kind: 'Pessoa', gives: '2 fones com microfone', value: 180, status: 'Em conversa', date: '26/02/2027' },
  { id: 'AP-007', supporter: 'Apoiador de exemplo G', kind: 'Empresa', gives: 'Kit de gravação', value: 1530, status: 'Em conversa', date: '25/02/2027' },
  { id: 'AP-006', supporter: 'Apoiador de exemplo F', kind: 'Empresa', gives: '1 computador', value: 3000, status: 'Confirmado', date: '23/02/2027' },
  { id: 'AP-005', supporter: 'Apoiador de exemplo E', kind: 'Empresa', gives: '1 computador', value: 3000, status: 'Confirmado', date: '09/02/2027' },
  { id: 'AP-004', supporter: 'Apoiador de exemplo D', kind: 'Grupo', gives: '1 computador', value: 3000, status: 'Confirmado', date: '02/02/2027' },
  { id: 'AP-003', supporter: 'Apoiador de exemplo C', kind: 'Empresa', gives: '1 computador', value: 3000, status: 'Confirmado', date: '26/01/2027' },
  { id: 'AP-002', supporter: 'Apoiador de exemplo B', kind: 'Pessoa', gives: '1 computador', value: 3000, status: 'Confirmado', date: '12/01/2027' },
  { id: 'AP-001', supporter: 'Apoiador de exemplo A', kind: 'Empresa', gives: 'Rede da sala', value: 1850, status: 'Confirmado', date: '04/01/2027' },
]
console.assert(pledges.filter((p) => p.status === 'Confirmado').reduce((s, p) => s + p.value, 0) === raised, 'Apoios confirmados = arrecadado')

export const money = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
