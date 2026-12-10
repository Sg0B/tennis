export const venue = 'Piancastagnaio'
export const duration = 60
export const lessonPrice = 3500
export const capacity = 300

export const days = [
  { date: '2026-12-11', short: 'Ven', number: 11 },
  { date: '2026-12-12', short: 'Sab', number: 12 },
  { date: '2026-12-13', short: 'Dom', number: 13 },
  { date: '2026-12-14', short: 'Lun', number: 14 },
  { date: '2026-12-15', short: 'Mar', number: 15 },
] as const

export const students = [
  { id: 'marco', name: 'Marco' },
  { id: 'giulia', name: 'Giulia' },
] as const

export type Student = typeof students[number]['id']
export type Slot = { id: string; date: string; time: string }
export type Booking = { slot: string; student: Student; credits: number }
export type Demo = { version: 1; bookings: Booking[]; waitlist: string[] }

const times = ['09:00', '10:00', '11:30', '15:00', '17:00']
export const slots: Slot[] = days.slice(0, 4).flatMap(({ date }, index) =>
  (index === 0 ? times.slice(-2) : index === 1 ? times : times.slice(0, 2))
    .map((time) => ({ id: date + 'T' + time, date, time })))
export const breakSlot = slots[1]
export const initialSlot = '2026-12-12T10:00'

export const initialDemo = (): Demo => ({
  version: 1,
  bookings: [{ slot: initialSlot, student: 'marco', credits: 0 }],
  waitlist: [],
})

export function balance(demo: Demo) {
  return 180 - demo.bookings.reduce((sum, booking) => sum + booking.credits, 0)
}

export function reserve(demo: Demo, slot: string, student: Student, method: 'credits' | 'payment'): { error: string } | { demo: Demo } {
  if (!slots.some((candidate) => candidate.id === slot) || demo.bookings.some((booking) => booking.slot === slot)) {
    return { error: 'Slot non più disponibile. Scegli un altro orario.' }
  }
  if (!students.some((candidate) => candidate.id === student)) {
    return { error: 'Scegli un allievo della famiglia.' }
  }
  if (method === 'credits' && balance(demo) < duration) {
    return { error: 'Le ore residue sono insufficienti. Puoi simulare il pagamento.' }
  }
  return {
    demo: { ...demo, bookings: [...demo.bookings, { slot, student, credits: method === 'credits' ? duration : 0 }] },
  }
}

const storageKey = 'tennis-demo-v1'
export function readDemo(): Demo {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (value?.version === 1 && Array.isArray(value.bookings) && Array.isArray(value.waitlist)) return value
  } catch {
    // The sample can still be browsed if storage is unavailable.
  }
  return initialDemo()
}

export async function updateDemo(change: (demo: Demo) => Demo) {
  const update = () => {
    const next = change(readDemo())
    localStorage.setItem(storageKey, JSON.stringify(next))
    return next
  }
  return navigator.locks ? navigator.locks.request(storageKey, update) : update()
}

export const euro = (cents: number) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(cents / 100)
export const dateLabel = (date: string) => new Intl.DateTimeFormat('it-IT', {
  weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Rome',
}).format(new Date(date + 'T12:00:00Z'))

export function downloadCalendar(slot: Slot) {
  const start = new Date(slot.id + ':00+01:00')
  const end = new Date(start.getTime() + duration * 60_000)
  const icsTime = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, '')
  const content = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ci vediamo in campo//Demo//IT',
    'BEGIN:VEVENT', 'UID:tennis-demo-' + icsTime(start), 'DTSTAMP:' + icsTime(new Date()),
    'DTSTART:' + icsTime(start), 'DTEND:' + icsTime(end), 'SUMMARY:Lezione di tennis (demo)',
    'LOCATION:' + venue, 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n')
  const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'lezione-demo.ics'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
