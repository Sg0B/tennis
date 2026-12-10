import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from './art'
import { cancelForWeather, hideOccurrence, saveCalendar } from './admin-model'
import { adminState, balance, dateLabel, demoStudents, euro, occurrences, publishedSlots, slots, updateDemo, type CalendarEntry, type Demo } from './demo'

const labels = { open: 'Disponibilità pubblicata', club: 'Corso circolo', personal: 'Blocco personale' }

function shift(date: string, days: number) {
  const value = new Date(date + 'T12:00:00Z')
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

function validateDay(date: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && shift(date, 0) === date
}

const sections = ['Calendario', 'Formule', 'Allievi', 'Maltempo'] as const
type Section = typeof sections[number]
type Save = (change: (demo: Demo) => Demo, message: string) => Promise<boolean>

function Calendar({ demo, save }: { demo: Demo; save: Save }) {
  const admin = adminState(demo)
  const [day, setDay] = useState('2026-12-12')
  const [view, setView] = useState('Settimana')
  const [edit, setEdit] = useState<number>()
  const [kind, setKind] = useState<CalendarEntry['kind']>('open')
  const [date, setDate] = useState(day)
  const [time, setTime] = useState('14:00')
  const [until, setUntil] = useState('')
  const [remove, setRemove] = useState('')
  const first = view === 'Mese' ? day.slice(0, 7) + '-01' : view === 'Settimana' ? shift(day, -((new Date(day + 'T12:00:00Z').getUTCDay() + 6) % 7)) : day
  const last = view === 'Mese' ? shift(shift(first, 32).slice(0, 7) + '-01', -1) : view === 'Settimana' ? shift(first, 6) : first
  const period = (id: string) => id.slice(0, 10) >= first && id.slice(0, 10) <= last
  const names = demoStudents(demo)
  const visible = publishedSlots(demo)
    .filter(({ id }) => !demo.bookings.some(({ slot }) => slot === id))
    .map(({ id }) => ({ id, label: labels.open, removable: true }))
  const blocks = admin.calendar.flatMap((entry) => entry.kind === 'open' ? [] : occurrences(entry).map((id) =>
    ({ id, label: labels[entry.kind], removable: true })))
  const booked = demo.bookings.map(({ slot, student }) =>
    ({ id: slot, label: 'Lezione · ' + names.find(({ id }) => id === student)?.name, removable: false }))
  const rain = admin.weather.map(({ slot }) => ({ id: slot, label: 'Rain delay · annullata', removable: false }))
  const hidden = slots.filter(({ id }) => admin.hidden.includes(id)).map(({ id }) => ({ id, label: 'Disponibilità ritirata', removable: false }))
  const items = [...visible, ...blocks, ...booked, ...rain, ...hidden].filter(({ id }) => period(id)).sort((a, b) => a.id.localeCompare(b.id))

  async function submit(event: FormEvent) {
    event.preventDefault()
    const previous = edit === undefined ? undefined : admin.calendar[edit]
    const entry = { slot: date + 'T' + time, kind, until: until || undefined, skipped: previous?.slot === date + 'T' + time ? previous?.skipped : undefined }
    const ok = await save((current) => {
      if (!validateDay(date) || !/^([01]\d|2[0-2]):[0-5]\d$/.test(time) ||
          (until && (!validateDay(until) || until < date || until > shift(date, 91)))) {
        throw new Error('Controlla data, orario e fine serie. La serie può durare fino a 13 settimane.')
      }
      const index = previous ? adminState(current).calendar.findIndex((item) => JSON.stringify(item) === JSON.stringify(previous)) : undefined
      if (index === -1) throw new Error('La serie è cambiata. Selezionala di nuovo.')
      return saveCalendar(current, entry, index)
    }, 'Calendario aggiornato.')
    if (ok) { setEdit(undefined); setDay(date); setUntil('') }
  }

  return <div className="admin-calendar">
    <section className="panel">
      <h2>Agenda</h2>
      <div className="admin-fields">
        <label>Vista<select value={view} onChange={(event) => setView(event.target.value)}><option>Giorno</option><option>Settimana</option><option>Mese</option></select></label>
        <label>Data di riferimento<input type="date" value={day} onChange={(event) => { if (validateDay(event.target.value)) setDay(event.target.value) }}/></label>
      </div>
      <p className="admin-period">{dateLabel(first)}{first !== last && ' – ' + dateLabel(last)}</p>
      {items.length ? <ul className="admin-agenda">
        {items.map(({ id, label, removable }) => <li key={id + label}>
          <div><strong>{id.slice(11)} · {dateLabel(id.slice(0, 10))}</strong><span>{label}</span></div>
          {removable && (remove === id ? <div className="admin-row-actions">
            <button type="button" className="text-button" onClick={async () => {
              if (await save((current) => hideOccurrence(current, id), 'Occorrenza rimossa.')) setRemove('')
            }}>Conferma rimozione</button>
            <button type="button" className="text-button" onClick={() => setRemove('')}>Annulla</button>
          </div> : <button type="button" className="text-button" aria-label={`Rimuovi ${id.slice(11)} del ${dateLabel(id.slice(0, 10))}`} onClick={() => setRemove(id)}>Rimuovi</button>)}
        </li>)}
      </ul> : <p>Nessun evento in questo periodo.</p>}
    </section>
    <div>
      <form className="panel admin-form" onSubmit={submit}>
        <h2>{edit === undefined ? 'Aggiungi orario' : 'Modifica evento o serie'}</h2>
        <label>Tipo<select value={kind} onChange={(event) => {
          const value = event.target.value
          if (value === 'open' || value === 'club' || value === 'personal') setKind(value)
        }}><option value="open">Disponibilità prenotabile</option><option value="club">Corso circolo non prenotabile</option><option value="personal">Blocco personale</option></select></label>
        <div className="admin-fields">
          <label>Giorno<input required type="date" value={date} onChange={(event) => setDate(event.target.value)}/></label>
          <label>Inizio<input required type="time" max="22:59" value={time} onChange={(event) => setTime(event.target.value)}/></label>
        </div>
        <label>Ripeti ogni settimana fino al<input type="date" min={date} value={until} onChange={(event) => setUntil(event.target.value)}/></label>
        <p>Durata 60 minuti. Lascia vuota la fine serie per aggiungere un solo evento.</p>
        <button className="action" type="submit">{edit === undefined && kind === 'open' ? 'Pubblica disponibilità' : 'Salva evento'}</button>
        {edit !== undefined && <button className="text-button" type="button" onClick={() => { setEdit(undefined); setUntil('') }}>Annulla modifica</button>}
      </form>
      {admin.calendar.length > 0 && <section className="panel">
        <h2>Eventi inseriti</h2>
        <ul className="admin-agenda">{admin.calendar.map((entry, index) => <li key={entry.slot + entry.kind + index}>
          <div><strong>{entry.slot.slice(11)} · {dateLabel(entry.slot.slice(0, 10))}</strong><span>{labels[entry.kind]}{entry.until && ' · Settimanale'}</span></div>
          <button type="button" className="text-button" onClick={() => {
            setEdit(index); setDate(entry.slot.slice(0, 10)); setTime(entry.slot.slice(11)); setKind(entry.kind); setUntil(entry.until ?? '')
          }}>Modifica</button>
        </li>)}</ul>
      </section>}
    </div>
  </div>
}

function Products({ demo, save }: { demo: Demo; save: Save }) {
  const admin = adminState(demo)
  return <form className="panel admin-form admin-wide" onSubmit={(event) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    void save((current) => {
      const price = (key: string) => {
        const cents = Math.round(Number(data.get(key)) * 100)
        if (!Number.isSafeInteger(cents) || cents < 100 || cents > 100000) throw new Error('Inserisci un prezzo tra 1 e 1.000 euro.')
        return cents
      }
      return { ...current, admin: { ...adminState(current), lesson: price('lesson'), pack: price('pack'), gift: price('gift'),
        packVisible: data.has('packVisible'), giftVisible: data.has('giftVisible') } }
    }, 'Formule aggiornate.')
  }}>
    <h2>Prezzi e visibilità</h2>
    <label>Lezione singola (€)<input name="lesson" type="number" step=".01" min="1" max="1000" required defaultValue={admin.lesson / 100}/></label>
    <label>Pacchetto da 5 ore (€)<input name="pack" type="number" step=".01" min="1" max="1000" required defaultValue={admin.pack / 100}/></label>
    <label className="option"><input type="checkbox" name="packVisible" defaultChecked={admin.packVisible}/>Mostra il pacchetto</label>
    <label>Gift card da 1 ora (€)<input name="gift" type="number" step=".01" min="1" max="1000" required defaultValue={admin.gift / 100}/></label>
    <label className="option"><input type="checkbox" name="giftVisible" defaultChecked={admin.giftVisible}/>Mostra la gift card</label>
    <button className="action" type="submit">Salva formule</button>
  </form>
}

function Students({ demo, save }: { demo: Demo; save: Save }) {
  const names = demoStudents(demo)
  return <form className="panel admin-form admin-wide" onSubmit={(event) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    void save((current) => {
      const names = Object.fromEntries(demoStudents(current).map(({ id }) => [id, String(data.get(id) ?? '').trim()]))
      if (Object.values(names).some((name) => !name || name.length > 28)) throw new Error('Inserisci nomi demo da 1 a 28 caratteri.')
      return { ...current, admin: { ...adminState(current), names } }
    }, 'Profili demo aggiornati.')
  }}>
    <h2>Famiglia demo</h2>
    <p>{balance(demo) / 60} ore nel portafoglio condiviso.</p>
    {names.map(({ id, name }) => <label key={id}>{id === 'marco' ? 'Titolare' : 'Familiare'}<input name={id} required maxLength={28} defaultValue={name}/></label>)}
    <button className="action" type="submit">Salva profili</button>
  </form>
}

function Weather({ demo, save }: { demo: Demo; save: Save }) {
  const [selected, setSelected] = useState<string[]>([])
  const [preview, setPreview] = useState(false)
  const chosen = demo.bookings.filter(({ slot }) => selected.includes(slot))
  const names = demoStudents(demo)
  return <section className="panel admin-form admin-wide">
    <h2>Rain delay</h2>
    <p>Seleziona le lezioni da annullare per maltempo.</p>
    {demo.bookings.length === 0 && <p>Nessuna lezione in programma.</p>}
    {demo.bookings.map(({ slot, student }) => <label className="option" key={slot}>
      <input type="checkbox" checked={selected.includes(slot)} onChange={(event) => {
        setPreview(false)
        setSelected(event.target.checked ? [...selected, slot] : selected.filter((id) => id !== slot))
      }}/>
      {dateLabel(slot.slice(0, 10))} · {slot.slice(11)} · {names.find(({ id }) => id === student)?.name}
    </label>)}
    {preview && chosen.length > 0 ? <div className="notice">
      <p>{chosen.length} lezioni da annullare. Ore da restituire: {chosen.reduce((total, booking) => total + booking.credits, 0) / 60}. Gli orari resteranno bloccati.</p>
      <button className="action" type="button" onClick={async () => {
        if (await save((current) => cancelForWeather(current, chosen.map(({ slot }) => slot)), 'Annullamento registrato. Crediti demo aggiornati.')) {
          setSelected([]); setPreview(false)
        }
      }}>Conferma annullamento</button>
      <button className="text-button" type="button" onClick={() => setPreview(false)}>Torna alla selezione</button>
    </div> : <button className="action outline" type="button" disabled={!chosen.length} onClick={() => setPreview(true)}>Anteprima annullamento</button>}
  </section>
}

export function Admin({ demo, setDemo }: { demo: Demo; setDemo: (value: Demo) => void }) {
  const [section, setSection] = useState<Section>('Calendario')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const admin = adminState(demo)
  const save: Save = async (change, message) => {
    setError(''); setMessage('')
    try {
      setDemo(await updateDemo(change))
      setMessage(message)
      return true
    } catch (reason) {
      setError(reason instanceof Error && !(reason instanceof DOMException) ? reason.message : 'Salvataggio non riuscito. Riprova.')
      return false
    }
  }
  const panels: Record<Section, ReactNode> = {
    Calendario: <Calendar demo={demo} save={save}/>,
    Formule: <Products demo={demo} save={save}/>,
    Allievi: <Students demo={demo} save={save}/>,
    Maltempo: <Weather demo={demo} save={save}/>,
  }
  return <main className="admin" id="contenuto">
    <header className="admin-header">
      <div><p className="eyebrow">Area insegnante · Demo</p><h1>Gestione campo.</h1></div>
      <Link to="/allievo" className="action outline"><Icon name="home"/><span>Area allievo</span></Link>
    </header>
    <p>Dati dimostrativi salvati in questo browser. L’area è accessibile senza login.</p>
    <dl className="admin-stats">
      <div><dt>Lezioni in programma</dt><dd>{demo.bookings.length}</dd></div>
      <div><dt>Orari liberi</dt><dd>{publishedSlots(demo).filter(({ id }) => !demo.bookings.some(({ slot }) => slot === id)).length}</dd></div>
      <div><dt>Pagamenti simulati attivi</dt><dd>{euro(demo.bookings.reduce((total, item) => total + (item.price ?? 0), 0))}</dd></div>
      <div><dt>Annullate per pioggia</dt><dd>{admin.weather.length}</dd></div>
    </dl>
    <nav className="admin-nav" aria-label="Sezioni amministrative">{sections.map((key) =>
      <button type="button" key={key} aria-pressed={section === key} onClick={() => { setSection(key); setMessage(''); setError('') }}>{key}</button>)}</nav>
    {message && <p className="notice" role="status">{message}</p>}
    {error && <p className="notice" role="alert">{error}</p>}
    {panels[section]}
  </main>
}
