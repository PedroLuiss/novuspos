import type { PaymentRecord, Subscription } from '../types'

export const DEMO_SUBSCRIPTION_ID = 'sub-demo-1'

function isoDate(offsetDays: number): string {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  return date.toISOString().slice(0, 10)
}

export const demoSubscription: Subscription = {
  id: DEMO_SUBSCRIPTION_ID,
  planId: 'novus-mensual',
  status: 'active',
  startedAt: isoDate(-20),
  renewsAt: isoDate(10),
  amount: 4.99,
  currency: 'USD',
}

export const demoPayments: PaymentRecord[] = [
  {
    id: 'pay-demo-003',
    subscriptionId: DEMO_SUBSCRIPTION_ID,
    reference: '48291573',
    method: 'transfer',
    bank: 'Banco de Venezuela',
    paidAt: isoDate(-2),
    amount: 4.99,
    currency: 'USD',
    status: 'pending_review',
    proofName: 'comprobante-transferencia.jpg',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'pay-demo-002',
    subscriptionId: DEMO_SUBSCRIPTION_ID,
    reference: '77120498',
    method: 'mobile',
    bank: 'Banesco',
    paidAt: isoDate(-32),
    amount: 4.99,
    currency: 'USD',
    status: 'approved',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'pay-demo-001',
    subscriptionId: DEMO_SUBSCRIPTION_ID,
    reference: '33918540',
    method: 'mobile',
    bank: 'Mercantil',
    paidAt: isoDate(-62),
    amount: 4.99,
    currency: 'USD',
    status: 'approved',
    createdAt: new Date().toISOString(),
  },
]

/** Instituciones financieras venezolanas y códigos de identificación bancaria. */
export const banks = [
  { code: '0102', name: 'Banco de Venezuela' },
  { code: '0104', name: 'Venezolano de Crédito' },
  { code: '0105', name: 'Mercantil' },
  { code: '0108', name: 'BBVA Provincial' },
  { code: '0114', name: 'Bancaribe' },
  { code: '0115', name: 'Banco Exterior' },
  { code: '0128', name: 'Banco Caroní' },
  { code: '0134', name: 'Banesco' },
  { code: '0137', name: 'Banco Sofitasa' },
  { code: '0138', name: 'Banco Plaza' },
  { code: '0146', name: 'Bangente' },
  { code: '0151', name: 'BFC Banco Fondo Común' },
  { code: '0156', name: '100% Banco' },
  { code: '0157', name: 'DelSur Banco Universal' },
  { code: '0163', name: 'Banco del Tesoro' },
  { code: '0166', name: 'Banco Agrícola de Venezuela' },
  { code: '0168', name: 'Bancrecer' },
  { code: '0169', name: 'Mi Banco' },
  { code: '0171', name: 'Banco Activo' },
  { code: '0172', name: 'Bancamiga' },
  { code: '0174', name: 'Banplus' },
  { code: '0175', name: 'Banco Bicentenario' },
  { code: '0177', name: 'Banco de la Fuerza Armada Nacional Bolivariana' },
  { code: '0178', name: 'Banco Digital de los Trabajadores' },
  { code: '0191', name: 'Banco Nacional de Crédito' },
]

export const statusLabels = {
  active: 'Activa',
  pending_review: 'Pago en revisión',
  inactive: 'Desactivada',
  expired: 'Vencida',
  cancelled: 'Cancelada',
} as const

export const paymentStatusLabels = {
  pending_review: 'Por evaluar',
  approved: 'Aprobado',
  rejected: 'Rechazado',
} as const
