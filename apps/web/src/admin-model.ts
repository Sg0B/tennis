import { adminState, occurrences, overlaps, publishedSlots, slots, type CalendarEntry, type Demo } from './demo'

export function saveCalendar(demo: Demo, entry: CalendarEntry, index?: number) {
  const admin = adminState(demo)
  const ids = occurrences(entry)
  if (!ids.length) throw new Error('Scegli un intervallo valido per la serie.')
  const previous = index === undefined ? undefined : admin.calendar[index]
  const calendar = admin.calendar.filter((_, position) => position !== index)
  const candidate = { ...demo, admin: { ...admin, calendar } }
  const existing = calendar.flatMap(occurrences)
  if (ids.some((id) => existing.some((other) => overlaps(id, other)))) {
    throw new Error('L’orario si sovrappone a un evento del calendario.')
  }
  if (ids.some((id) => demo.bookings.some((booking) => overlaps(id, booking.slot)))) {
    throw new Error('L’orario si sovrappone a una lezione prenotata.')
  }
  if (entry.kind === 'open' && ids.some((id) => publishedSlots(candidate).some((slot) => overlaps(id, slot.id)))) {
    throw new Error('L’orario si sovrappone a una disponibilità pubblicata.')
  }
  if (entry.kind === 'open' && ids.some((id) => admin.weather.some((booking) => overlaps(id, booking.slot)))) {
    throw new Error('L’orario è bloccato per maltempo.')
  }
  const oldIds = previous ? occurrences(previous) : []
  if (oldIds.some((id) => demo.bookings.some((booking) => overlaps(id, booking.slot)))) {
    throw new Error('La serie contiene lezioni prenotate e non può essere modificata.')
  }
  return { ...demo, admin: { ...admin, calendar: [...calendar, entry], hidden: admin.hidden.filter((id) => !ids.includes(id)) } }
}

export function hideOccurrence(demo: Demo, id: string) {
  const admin = adminState(demo)
  if (demo.bookings.some((booking) => overlaps(booking.slot, id))) throw new Error('L’orario è già prenotato.')
  const calendar = admin.calendar.map((entry) => occurrences(entry).includes(id)
    ? { ...entry, skipped: [...(entry.skipped ?? []), id] } : entry)
  const hidden = slots.some((slot) => slot.id === id) ? [...new Set([...admin.hidden, id])] : admin.hidden
  return { ...demo, admin: { ...admin, calendar, hidden } }
}

export function cancelForWeather(demo: Demo, selected: readonly string[]) {
  const cancelled = demo.bookings.filter(({ slot }) => selected.includes(slot))
  const admin = adminState(demo)
  return {
    ...demo,
    bookings: demo.bookings.filter(({ slot }) => !selected.includes(slot)),
    admin: { ...admin, weather: [...admin.weather, ...cancelled] },
  }
}
