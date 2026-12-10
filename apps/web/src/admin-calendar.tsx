import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { hideOccurrence, saveCalendar } from './admin-model'
import { business, breakPrice, feeFor, today } from './business'
import { adminState, dateLabel, demoStudents, euro, occurrences, overlaps, publishedSlots, type CalendarEntry, type Demo } from './demo'
import { records } from './lessons'
import type { Save } from './cash'

export function shift(date: string, days: number) {
  const value = new Date(date + 'T12:00:00Z')
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

function validateDay(date: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && shift(date, 0) === date
}

const monday = (day: string) => shift(day, -((new Date(day + 'T12:00:00Z').getUTCDay() + 6) % 7))
const hours = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0') + ':00')
const types = { open: 'Disponibilità', club: 'Corso circolo', personal: 'Blocco personale', lesson: 'Lezione', break: 'Palla Break', closed: 'Annullata' }
type Entry = { slot: string; type: keyof typeof types; label: string; lesson?: string }

function EventForm({ save, entry, position, replace, close, selectDay }: {
  save: Save; entry: CalendarEntry; position?: number; replace?: string; close: () => void; selectDay: (date: string) => void
}) {
  const [kind, setKind] = useState(entry.kind)
  const [date, setDate] = useState(entry.slot.slice(0, 10))
  const [time, setTime] = useState(entry.slot.slice(11))
  const [until, setUntil] = useState(entry.until ?? '')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const slot = date + 'T' + time
    const saved = await save((current) => {
      if (!validateDay(date) || !/^([01]\d|2[0-2]):[0-5]\d$/.test(time) ||
          (until && (!validateDay(until) || until < date || until > shift(date, 91)))) throw new Error('Controlla orari e date. La serie può durare fino a 13 settimane.')
      const admin = adminState(current)
      const index = position === undefined ? undefined : admin.calendar.findIndex((item) => JSON.stringify(item) === JSON.stringify(entry))
      if (index === -1) throw new Error('L’evento è cambiato. Selezionalo di nuovo.')
      const base = replace ? hideOccurrence(current, replace) : current
      const result = saveCalendar(base, { slot, kind, until: until || undefined, skipped: entry.slot === slot ? entry.skipped : undefined }, index)
      const data = business(result)
      const breaks = { ...data.breaks }
      if (replace && (replace !== slot || kind !== 'open')) delete breaks[replace]
      if (index !== undefined) for (const old of occurrences(entry)) {
        if (kind !== 'open' || !publishedSlots(result).some(({ id }) => id === old)) delete breaks[old]
      }
      return { ...result, business: { ...data, breaks } }
    }, 'Calendario aggiornato.')
    if (saved) { selectDay(date); close() }
  }
  return <form className="panel admin-form" onSubmit={submit}>
    <h2>{position === undefined ? 'Aggiungi orario' : 'Modifica evento o serie'}</h2>
    <label>Tipo<select value={kind} onChange={(event) => {
      const value = event.target.value
      if (value === 'open' || value === 'club' || value === 'personal') setKind(value)
    }}><option value="open">Disponibilità prenotabile</option><option value="club">Corso circolo non prenotabile</option><option value="personal">Blocco personale</option></select></label>
    <div className="admin-fields"><label>Giorno<input required type="date" value={date} onChange={(event) => setDate(event.target.value)}/></label>
      <label>Inizio<input required type="time" max="22:59" value={time} onChange={(event) => setTime(event.target.value)}/></label></div>
    <label>Ripeti ogni settimana fino al<input type="date" min={date} value={until} onChange={(event) => setUntil(event.target.value)}/></label>
    <p>Durata 60 minuti. Lascia vuota la fine serie per aggiungere un solo evento.</p>
    <button className="action" type="submit">{position === undefined && kind === 'open' ? 'Pubblica disponibilità' : 'Salva evento'}</button>
    <button className="text-button" type="button" onClick={close}>Chiudi editor</button>
  </form>
}

function BreakEditor({ slot, demo, save }: { slot: string; demo: Demo; save: Save }) {
  const data = business(demo)
  const [discount, setDiscount] = useState(data.breaks[slot]?.toString() ?? '16.67')
  const ordinary = adminState(demo).lesson
  const percent = Number(discount)
  const price = breakPrice(ordinary, percent)
  const fee = feeFor(data, price)
  const margin = price - fee - data.settings.court
  return <form className="admin-form" onSubmit={(event) => {
    event.preventDefault()
    void save((current) => {
      if (!publishedSlots(current).some(({ id }) => id === slot) || current.bookings.some(({ slot: booked }) => overlaps(slot, booked))) {
        throw new Error('L’orario non è più libero.')
      }
      if (!Number.isFinite(percent) || percent < 0 || percent > 99) throw new Error('Imposta una percentuale da 0 a 99.')
      const data = business(current)
      const breaks = { ...data.breaks }
      if (percent) breaks[slot] = percent
      else delete breaks[slot]
      return { ...current, business: { ...data, breaks } }
    }, percent ? 'Palla Break salvata.' : 'Tariffa ordinaria ripristinata.')
  }}>
    <label>Sconto Palla Break (%), 0 per rimuovere<input type="number" min="0" max="99" step=".01" required value={discount} onChange={(event) => setDiscount(event.target.value)}/></label>
    <p>Ordinaria {euro(ordinary)} · Promozionale {euro(price)} · Sconto {discount || '0'}%</p>
    <p>Commissione {euro(fee)} · Campo {euro(data.settings.court)} · Margine {euro(margin)}</p>
    {margin < data.settings.minMargin && <p><strong>Sotto la soglia di marginalità.</strong></p>}
    <button className="action lime">Salva Palla Break</button>
  </form>
}

export function VisualCalendar({ demo, save, initialView = 'Settimana' }: { demo: Demo; save: Save; initialView?: string }) {
  const [day, setDay] = useState('2026-12-12')
  const [view, setView] = useState(initialView)
  const [selected, setSelected] = useState<Entry>()
  const [editor, setEditor] = useState<{ entry: CalendarEntry; position?: number; replace?: string }>()
  const [removing, setRemoving] = useState(false)
  const detail = useRef<HTMLElement>(null)
  const formArea = useRef<HTMLDivElement>(null)
  const grid = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const viewport = grid.current
    if (!viewport) return
    const column = viewport.querySelector<HTMLElement>('[data-day="' + day + '"]')
    if (column) viewport.scrollLeft = Math.max(0, column.offsetLeft - 58)
  }, [day, view])
  useEffect(() => {
    const target = editor ? formArea.current : selected ? detail.current : null
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'center' })
  }, [editor, selected])
  const admin = adminState(demo)
  const data = business(demo)
  const month = day.slice(0, 7) + '-01'
  const first = view === 'Mese' ? monday(month) : view === 'Settimana' ? monday(day) : day
  const week = Array.from({ length: view === 'Giorno' ? 1 : 7 }, (_, index) => shift(first, index))
  const entries: Entry[] = [
    ...publishedSlots(demo).filter(({ id }) => !demo.bookings.some(({ slot }) => overlaps(slot, id))).map(({ id }) =>
      ({ slot: id, type: data.breaks[id] === undefined ? 'open' as const : 'break' as const, label: data.breaks[id] === undefined ? 'Disponibilità' : 'Palla Break' })),
    ...admin.calendar.flatMap((entry) => entry.kind === 'open' ? [] : occurrences(entry).map((slot) => ({ slot, type: entry.kind, label: types[entry.kind] }))),
    ...records(demo).filter(({ status }) => status !== 'absent').map((item) => ({ slot: item.slot,
      type: item.status === 'cancelled' ? 'closed' as const : 'lesson' as const, label: demoStudents(demo).find(({ id }) => id === item.student)?.name ?? 'Lezione', lesson: item.id })),
  ]
  function navigateDate(direction: number) {
    if (view === 'Mese') {
      const from = new Date(month + 'T12:00:00Z')
      from.setUTCMonth(from.getUTCMonth() + direction)
      setDay(from.toISOString().slice(0, 10))
    } else setDay(shift(day, view === 'Settimana' ? direction * 7 : direction))
    setSelected(undefined)
  }
  function newEvent(slot: string) {
    setSelected(undefined)
    setEditor({ entry: { kind: 'open', slot } })
  }
  function selectEvent(item: Entry) {
    setSelected(item); setEditor(undefined); setRemoving(false)
  }
  const position = selected ? admin.calendar.findIndex((entry) => occurrences(entry).includes(selected.slot)) : -1
  const dayEntries = (date: string) => entries.filter(({ slot }) => slot.startsWith(date))
  const bookedTime = (slot: string) => entries.some((entry) => entry.type !== 'closed' && overlaps(entry.slot, slot))
  const firstHour = Math.min(7, ...entries.filter(({ slot }) => week.some((date) => slot.startsWith(date))).map(({ slot }) => Number(slot.slice(11, 13))))
  const timeline = hours.slice(firstHour)
  const draft = editor && <div tabIndex={-1} ref={formArea}><EventForm key={editor.entry.slot + ':' + editor.position} {...editor} save={save} close={() => setEditor(undefined)} selectDay={setDay}/></div>
  return <>
    <div className="calendar-toolbar">
      <label>Vista<select value={view} onChange={(event) => setView(event.target.value)}><option>Giorno</option><option>Settimana</option><option>Mese</option></select></label>
      <label>Data di riferimento<input type="date" value={day} onChange={(event) => { if (validateDay(event.target.value)) setDay(event.target.value) }}/></label>
    </div>
    <div className="calendar-controls">
      <button type="button" className="icon-button" aria-label="Periodo precedente" onClick={() => navigateDate(-1)}>‹</button>
      <strong>{view === 'Mese' ? new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric' }).format(new Date(month + 'T12:00:00Z')) :
        view === 'Settimana' ? dateLabel(first) + ' – ' + dateLabel(week[6]) : dateLabel(day)}</strong>
      <button type="button" className="icon-button" aria-label="Periodo successivo" onClick={() => navigateDate(1)}>›</button>
      <button className="text-button" type="button" onClick={() => { setDay(today()); setSelected(undefined) }}>Oggi</button>
      <button type="button" className="text-button" onClick={() => newEvent(day + 'T14:00')}>Aggiungi orario</button>
    </div>
    <div className="calendar-legend">{Object.entries(types).map(([key, title]) => <span className={'event event-' + key} key={key}>{title}</span>)}</div>
    {draft}
    {selected && <section className="panel admin-form" tabIndex={-1} ref={detail}>
      <h2>{types[selected.type]} · {selected.label}</h2>
      <p>{dateLabel(selected.slot.slice(0, 10))} · {selected.slot.slice(11)}</p>
      {selected.lesson ? <Link className="action" to={'/admin/lezioni/' + encodeURIComponent(selected.lesson)}>Apri dettaglio lezione</Link> : <>
        {(selected.type === 'open' || selected.type === 'break') && <BreakEditor key={selected.slot} slot={selected.slot} demo={demo} save={save}/>}
        {position >= 0 && <button className="text-button" type="button" onClick={() => {
          setEditor({ entry: admin.calendar[position], position }); setSelected(undefined)
        }}>Modifica evento o serie</button>}
        {position < 0 && (selected.type === 'open' || selected.type === 'break') && <button className="text-button" type="button" onClick={() => {
          setEditor({ entry: { slot: selected.slot, kind: 'open' }, replace: selected.slot }); setSelected(undefined)
        }}>Modifica disponibilità</button>}
        <button className="text-button" type="button" onClick={async () => {
          if (!removing) { setRemoving(true); return }
          if (await save((current) => {
            const result = hideOccurrence(current, selected.slot)
            const data = business(result)
            const breaks = { ...data.breaks }
            delete breaks[selected.slot]
            return { ...result, business: { ...data, breaks } }
          }, 'Occorrenza rimossa.')) setSelected(undefined)
        }}>{removing ? 'Conferma rimozione' : 'Rimuovi occorrenza'}</button>
      </>}
      <button className="text-button" type="button" onClick={() => setSelected(undefined)}>Chiudi dettaglio</button>
    </section>}
    {view === 'Mese' ? <div className="month-grid" aria-label="Calendario mensile">
      {['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'].map((label) => <strong key={label}>{label}</strong>)}
      {Array.from({ length: 42 }, (_, index) => shift(first, index)).map((date) => {
        const events = dayEntries(date)
        return <button type="button" key={date} aria-label={dateLabel(date) + ' · ' + events.length + ' eventi'} className={date.startsWith(month.slice(0, 7)) ? '' : 'outside-month'}
          onClick={() => { setDay(date); setView('Giorno') }}>
          <strong>{Number(date.slice(-2))}</strong>{events.length > 0 && <span>{events.length} <span className="calendar-long-label">eventi</span></span>}
          <span className="calendar-dots" aria-hidden="true">{[...new Set(events.map(({ type }) => type))].map((type) => <i className={'event-' + type} key={type}/>)}</span>
        </button>
      })}
    </div> : <div className="calendar-scroll" tabIndex={0} ref={grid} role="region" aria-label={view === 'Giorno' ? 'Timeline giornaliera' : 'Griglia settimanale'}>
      <div className={'time-grid ' + (view === 'Settimana' ? 'week-grid' : 'day-grid')}>
        <div className="time-column" aria-hidden="true"><div className="cal-day-title">Ora</div>{timeline.map((hour) => <div className="time-cell" key={hour}>{hour}</div>)}</div>
        {week.map((date) => <div className="day-column" data-day={date} key={date}>
          <div className="cal-day-title">{dateLabel(date)}</div>
          {timeline.map((hour) => {
            const events = dayEntries(date).filter(({ slot }) => slot.slice(11, 13) === hour.slice(0, 2))
            const slot = date + 'T' + hour
            return <div className="time-cell" key={hour}>{events.map((item) =>
              <button type="button" className={'event event-' + item.type} key={item.slot + (item.lesson ?? item.type)} onClick={() => selectEvent(item)}>
                <strong>{item.slot.slice(11)} · {types[item.type]}</strong><span>{item.label !== types[item.type] ? item.label : ''}</span>
              </button>)}
              {!events.length && hour !== '23:00' && !bookedTime(slot) && <button type="button" className="free-cell" aria-label={'Aggiungi ' + dateLabel(date) + ' alle ' + hour} onClick={() => newEvent(slot)}>+</button>}
            </div>
          })}
        </div>)}
      </div>
    </div>}
  </>
}
