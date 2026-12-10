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
export type Booking = { slot: string; student: Student; credits: number; price?: number }
export type CalendarEntry = { slot: string; kind: 'open' | 'club' | 'personal'; until?: string; skipped?: string[] }
export type AdminState = {
  calendar: CalendarEntry[]
  hidden: string[]
  weather: Booking[]
  names: Partial<Record<Student, string>>
  lesson: number
  pack: number
  gift: number
  packVisible: boolean
  giftVisible: boolean
}
export type Demo = { version: 1; bookings: Booking[]; waitlist: string[]; admin?: AdminState }

export function adminState(demo: Demo): AdminState {
  return demo.admin ?? { calendar: [], hidden: [], weather: [], names: {}, lesson: lessonPrice,
    pack: 15500, gift: lessonPrice, packVisible: true, giftVisible: true }
}

export function demoStudents(demo: Demo) {
  return students.map(({ id, name }) => ({ id, name: adminState(demo).names[id] ?? name }))
}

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

export function slotFromId(id: string): Slot {
  return { id, date: id.slice(0, 10), time: id.slice(11) }
}

export function overlaps(first: string, second: string) {
  if (first.slice(0, 10) !== second.slice(0, 10)) return false
  const toMinutes = (id: string) => Number(id.slice(11, 13)) * 60 + Number(id.slice(14, 16))
  return Math.abs(toMinutes(first) - toMinutes(second)) < duration
}

export function occurrences(entry: CalendarEntry) {
  const values = []
  const current = new Date(entry.slot + ':00Z')
  const end = entry.until ?? entry.slot.slice(0, 10)
  while (Number.isFinite(current.getTime()) && values.length < 14) {
    const id = current.toISOString().slice(0, 16)
    if (id.slice(0, 10) > end) break
    if (!entry.skipped?.includes(id)) values.push(id)
    current.setUTCDate(current.getUTCDate() + 7)
  }
  return values
}

export function publishedSlots(demo: Demo) {
  const { calendar, hidden, weather } = adminState(demo)
  const blocked = [...calendar.filter(({ kind }) => kind !== 'open').flatMap(occurrences), ...weather.map(({ slot }) => slot)]
  const ids = [...slots.map(({ id }) => id), ...calendar.filter(({ kind }) => kind === 'open').flatMap(occurrences)]
  return [...new Set(ids)].sort().filter((id) => !hidden.includes(id) && !blocked.some((block) => overlaps(block, id))).map(slotFromId)
}

export function bookingDays(demo: Demo) {
  const formatter = new Intl.DateTimeFormat('it-IT', { weekday: 'short', timeZone: 'Europe/Rome' })
  return [...new Set([...days.map(({ date }) => date), ...publishedSlots(demo).map(({ date }) => date)])].sort()
    .map((date) => {
      const short = formatter.format(new Date(date + 'T12:00:00Z')).replace('.', '')
      return { date, short: short[0].toUpperCase() + short.slice(1), number: Number(date.slice(-2)) }
    })
}

export function reserve(demo: Demo, slot: string, student: Student, method: 'credits' | 'payment', expectedPrice?: number): { error: string } | { demo: Demo } {
  if (!publishedSlots(demo).some((candidate) => candidate.id === slot) || demo.bookings.some((booking) => overlaps(booking.slot, slot))) {
    return { error: 'Slot non più disponibile. Scegli un altro orario.' }
  }
  if (!students.some((candidate) => candidate.id === student)) {
    return { error: 'Scegli un allievo della famiglia.' }
  }
  if (method === 'credits' && balance(demo) < duration) {
    return { error: 'Le ore residue sono insufficienti. Puoi simulare il pagamento.' }
  }
  const price = adminState(demo).lesson
  if (method === 'payment' && expectedPrice !== undefined && expectedPrice !== price) {
    return { error: 'La tariffa è cambiata. Controlla il totale e conferma di nuovo.' }
  }
  const booking: Booking = method === 'credits' ? { slot, student, credits: duration } : { slot, student, credits: 0, price }
  return { demo: { ...demo, bookings: [...demo.bookings, booking] } }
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
  const local = new Date(slot.id + ':00Z')
  const offset = new Intl.DateTimeFormat('en', { timeZone: 'Europe/Rome', timeZoneName: 'shortOffset' })
    .formatToParts(new Date(slot.date + 'T12:00:00Z')).find(({ type }) => type === 'timeZoneName')?.value
  const start = new Date(local.getTime() - Number(offset?.slice(3) ?? 1) * 3_600_000)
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
