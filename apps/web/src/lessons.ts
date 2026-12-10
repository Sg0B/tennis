import { business, feeFor, refundUnits, restore, today, type Business, type Move } from './business'
import { adminState, overlaps, publishedSlots, type Booking, type Demo, type Student } from './demo'

export type LessonAction = 'details' | 'reschedule' | 'teacher' | 'weather' | 'student' | 'absent' | 'completed'
export type Lesson = {
  id: string; slot: string; student: Student; date: string; ordinary: number; court: number
  paid: number; wallet: number; walletValue: number; method: 'credits' | 'payment' | 'legacy'; promo: boolean
  status: 'booked' | 'cancelled' | 'absent' | 'completed'
  refund: 'none' | 'pending' | 'money' | 'wallet' | 'rescheduled'
  notes: string; history: { date: string; action: LessonAction | 'refund'; reason: string; detail?: string }[]
}

export function records(demo: Demo): Lesson[] {
  return demo.lessons ?? [ ...demo.bookings, ...adminState(demo).weather ].map((booking) => ({
    id: 'legacy:' + booking.slot, slot: booking.slot, student: booking.student, date: booking.slot.slice(0, 10),
    ordinary: adminState(demo).lesson, court: 500, paid: booking.price ?? 0, wallet: booking.credits,
    walletValue: 0, method: booking.credits > 0 ? 'credits' : booking.price ? 'payment' : 'legacy',
    promo: false, status: adminState(demo).weather.includes(booking) ? 'cancelled' : 'booked', refund: 'none',
    notes: '', history: [],
  }))
}

export function updateLesson(demo: Demo, id: string, action: LessonAction, reason: string, value = '', date = today()): Demo {
  const lesson = records(demo).find((item) => item.id === id)
  if (!lesson || (lesson.status !== 'booked' && !(action === 'reschedule' && lesson.refund === 'pending'))) throw new Error('Lezione già chiusa.')
  reason = reason.trim()
  if (!reason) throw new Error('Indica una motivazione.')
  const booking: Booking = { slot: lesson.slot, student: lesson.student, credits: lesson.wallet, ...(lesson.paid ? { price: lesson.paid } : {}) }
  let bookings = demo.bookings
  let admin = adminState(demo)
  let data = business(demo)
  const detail = action === 'reschedule' ? lesson.slot.replace('T', ' ') + ' → ' + value.replace('T', ' ') :
    action === 'details' ? (value.trim() || 'Note rimosse') : undefined
  const next = { ...lesson, history: [...lesson.history, { date, action, reason, detail }] }
  if (action === 'details') next.notes = value.trim()
  else if (action === 'reschedule') {
    if (!publishedSlots(demo).some(({ id }) => id === value) || bookings.some(({ slot }) => slot !== lesson.slot && overlaps(slot, value))) {
      throw new Error('Il nuovo orario non è disponibile.')
    }
    if (data.breaks[value] !== undefined || value === lesson.slot) throw new Error('Scegli una diversa disponibilità ordinaria.')
    bookings = [...bookings.filter(({ slot }) => slot !== lesson.slot), { ...booking, slot: value }]
    next.slot = value
    next.status = 'booked'
    if (next.refund === 'pending') next.refund = 'rescheduled'
  } else {
    bookings = bookings.filter(({ slot }) => slot !== lesson.slot)
    next.status = action === 'absent' || action === 'completed' ? action : 'cancelled'
    if (action === 'weather') admin = { ...admin, weather: [...admin.weather, booking] }
    else admin = { ...admin, hidden: [...new Set([...admin.hidden, lesson.slot])] }
    if (action === 'teacher' || action === 'weather') {
      if (lesson.method === 'credits') {
        data = restore(data, lesson.id, date)
        next.refund = 'wallet'
      } else if (lesson.method === 'payment') next.refund = 'pending'
    }
  }
  return { ...demo, admin, business: data, bookings, lessons: records(demo).map((item) => item.id === id ? next : item) }
}

export function registerRefund(demo: Demo, id: string, choice: 'money' | 'wallet', date = today()): Demo {
  const lesson = records(demo).find((item) => item.id === id)
  if (!lesson || lesson.status !== 'cancelled' || lesson.refund !== 'pending') throw new Error('Non è disponibile un ulteriore rimborso.')
  const data = business(demo)
  let updated: Business
  if (choice === 'money') updated = { ...data, refunds: [...data.refunds, { id: 'refund:' + id, sale: id, date, amount: lesson.paid }] }
  else {
    const value = lesson.paid
    const bonus = lesson.promo ? Math.max(0, refundUnits(value, lesson.ordinary, data.settings.refundBonus) - value) : 0
    const moves: Move[] = [{ id: 'refund:' + id, date, label: 'Rimborso lezione nel wallet', kind: 'refund', value, units: value, student: lesson.student }]
    if (bonus) moves.push({ id: 'refund:' + id + ':bonus', date, label: 'Bonus rimborso Palla Break', kind: 'bonus', value: 0, units: bonus, student: lesson.student })
    updated = { ...data, moves: [...data.moves, ...moves].filter(({ units }) => units !== 0) }
  }
  return { ...demo, business: updated, lessons: records(demo).map((item) => item.id === id ? {
    ...item, refund: choice, history: [...item.history, { date, action: 'refund' as const, reason: 'Scelta allievo: ' + (choice === 'money' ? 'metodo originale' : 'wallet') }],
  } : item) }
}

export function economics(demo: Demo, from?: string, to?: string) {
  const data = business(demo)
  const period = (date: string) => (!from || date >= from) && (!to || date <= to)
  const sales = data.sales.filter(({ date }) => period(date))
  const refunds = data.refunds.filter(({ date }) => period(date))
  const completed = records(demo).filter((lesson) => lesson.status === 'completed' && period(lesson.history.at(-1)?.date ?? lesson.date))
  const gross = sales.reduce((sum, sale) => sum + sale.price, 0)
  const returned = refunds.reduce((sum, refund) => sum + refund.amount, 0)
  const fees = sales.reduce((sum, sale) => sum + sale.fee, 0)
  const court = completed.reduce((sum, lesson) => sum + lesson.court, 0)
  const revenue = completed.reduce((sum, lesson) => sum + (lesson.method === 'payment' ? lesson.paid : lesson.walletValue), 0)
  const expenses = data.expenses.reduce((total, cost) => {
    if (!cost.recurring || !to) return total + (period(cost.date) ? cost.amount : 0)
    const start = new Date(cost.date + 'T12:00:00Z')
    let sum = 0
    for (let month = 0; month < 1200; month++) {
      const current = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + month, 1, 12))
      const last = new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() + 1, 0)).getUTCDate()
      current.setUTCDate(Math.min(last, start.getUTCDate()))
      const value = current.toISOString().slice(0, 10)
      if (value > to) break
      if (period(value)) sum += cost.amount
    }
    return total + sum
  }, 0)
  const operating = revenue - fees - court - expenses
  return { gross, returned, fees, court, revenue, expenses, operating, completed: completed.length,
    issued: data.moves.filter((move) => period(move.date) && move.units > 0).reduce((sum, move) => sum + move.units, 0),
    spent: -data.moves.filter((move) => period(move.date) && move.kind === 'spend').reduce((sum, move) => sum + move.units, 0) }
}

export function directSale(data: Business, id: string, student: Student, price: number, codes: string[], bonus: number, date: string): Business {
  const moves: Move[] = bonus ? [...data.moves, { id: id + ':bonus', date, label: 'Bonus promozionale lezione', kind: 'bonus', units: bonus, value: 0, student }] : data.moves
  return { ...data, moves, sales: [...data.sales, { id, date, student, kind: 'lesson', price, fee: feeFor(data, price), codes }] }
}
