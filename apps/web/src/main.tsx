import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import '@fontsource/barlow-condensed/latin-900.css'
import '@fontsource/barlow-condensed/latin-900-italic.css'
import '@fontsource/manrope/latin-400.css'
import '@fontsource/manrope/latin-500.css'
import '@fontsource/manrope/latin-700.css'
import '@fontsource/manrope/latin-800.css'
import { Admin } from './admin'
import { CourtPrint, Icon, type SymbolName } from './art'
import { adminState, balance, bookingDays, breakSlot, capacity, dateLabel, days, demoStudents, downloadCalendar, duration, euro, initialDemo, overlaps, publishedSlots, readDemo, reserve, slotFromId, updateDemo, venue, type Demo, type Student } from './demo'
import './styles.css'

const genericError = 'Non siamo riusciti a completare l’operazione. Riprova.'
const offlineMessage = 'Non sei connesso. Le prenotazioni richiedono una connessione.'

function Action({ to, children, icon, variant = '', arrow = true }: {
  to: string; children: ReactNode; icon?: SymbolName; variant?: string; arrow?: boolean
}) {
  return <Link className={`action ${variant}`} to={to}>
    {icon && <Icon name={icon}/>}<span>{children}</span>{arrow && <Icon name="arrow"/>}
  </Link>
}

function Logo() {
  return <img className="logo" src="/ball.svg" alt="" width="48" height="48"/>
}

const shortcuts = [
  { to: '/lezioni', icon: 'racket', label: 'Lezioni' },
  { to: '/crediti', icon: 'balls', label: 'Pacchetti' },
  { to: '/gift-card', icon: 'gift', label: 'Gift card' },
  { to: '/come-funziona', icon: 'calendar', label: 'Come funziona' },
] as const

function PublicHome({ demo }: { demo: Demo }) {
  const links = shortcuts.filter(({ to }) => to !== '/gift-card' || adminState(demo).giftVisible)
  const [menu, setMenu] = useState(false)
  return <>
    <header className="top public-top">
      <Link to="/" className="wordmark"><Logo/><span>Private<br/>Tennis Coaching</span></Link>
      <button className="icon-button" aria-label="Menu" aria-expanded={menu} aria-controls="public-menu" onClick={() => setMenu(!menu)}><Icon name="menu"/></button>
      <nav className="popup" id="public-menu" aria-label="Menu pubblico" hidden={!menu}>
        <Link to="/allievo">Area allievo demo</Link>
        {links.map(({ to, label }) => <Link key={to} to={to}>{label}</Link>)}
        <Link to="/contatti">Contatti</Link>
      </nav>
    </header>
    <main id="contenuto">
      <div className="hero">
        <div className="hero-copy">
          <h1>Ci vediamo<br/>in campo.</h1>
          <p>Lezioni di tennis personalizzate,<br className="wide-break"/> per ogni livello e obiettivo.</p>
          <Action to="/prenota" icon="calendar">Prenota una lezione</Action>
        </div>
        <CourtPrint/>
      </div>
      <nav className="shortcuts" aria-label="Scopri il tennis">
        {links.map(({ to, icon, label }) => <Link key={to} to={to}><Icon name={icon}/><span>{label}</span></Link>)}
      </nav>
      <div className="public-sections">
        <section><h2>Ogni giocatore ha la sua partita.</h2><p>Che sia il tuo primo colpo o il prossimo passo del tuo percorso, costruiamo insieme un allenamento adatto a te.</p><Action to="/lezioni" variant="outline">Scopri le lezioni</Action></section>
        <section><h2>Più tennis. Meno pensieri.</h2><p>Scegli una lezione, un pacchetto di ore o un abbonamento, quando disponibile. Organizza il tuo tempo direttamente online.</p><Action to="/crediti" variant="outline">Scopri le formule</Action></section>
        {adminState(demo).giftVisible && <section><h2>Regala un’ora in campo.</h2><p>Un’esperienza da vivere, un nuovo sport da scoprire.</p><Action to="/gift-card" variant="outline">Scopri le gift card</Action></section>}
      </div>
    </main>
    <footer><strong>A presto, in campo.</strong><Link to="/contatti">Contatti</Link><Link to="/privacy">Privacy</Link><Link to="/condizioni">Condizioni</Link><Link to="/allievo">Area allievo demo</Link></footer>
  </>
}

const nav = [
  { to: '/allievo', icon: 'home', label: 'Home' },
  { to: '/prenota', icon: 'calendar', label: 'Prenota' },
  { to: '/crediti', icon: 'balls', label: 'Crediti' },
  { to: '/score', icon: 'score', label: 'Il tuo score' },
  { to: '/a-bordo-campo', icon: 'chat', label: 'A bordo campo' },
] as const

function BottomNav() {
  return <nav className="bottom" aria-label="Area allievo">
    {nav.map(({ to, icon, label }) => <NavLink key={to} to={to}><Icon name={icon}/><span>{label}</span></NavLink>)}
  </nav>
}

function CreditCard({ demo }: { demo: Demo }) {
  const hours = balance(demo) / 60
  return <Link className="credit-card" to="/crediti">
    <div><span className="eyebrow">Il tuo pacchetto</span><strong className="digits">{hours} / {capacity / 60}</strong><span>Ore disponibili</span></div>
    <div className="credit-balls" aria-hidden="true">{Array.from({ length: 5 }, (_, index) =>
      index < hours ? <Icon key={index} name="ball"/> : <span className="empty-ball" key={index}/>)}</div>
  </Link>
}

function StudentHome({ demo }: { demo: Demo }) {
  const next = [...demo.bookings].sort((a, b) => a.slot.localeCompare(b.slot))[0]
  const slot = next ? slotFromId(next.slot) : undefined
  const day = bookingDays(demo).find(({ date }) => date === slot?.date)
  const name = demoStudents(demo)[0].name
  const promoFree = publishedSlots(demo).some(({ id }) => id === breakSlot.id)
    && !demo.bookings.some(({ slot }) => overlaps(slot, breakSlot.id))
  return <>
    <header className="top student-top">
      <Link to="/" aria-label="Sito pubblico"><Logo/></Link>
      <div className="top-actions">
        <Link className="icon-button bell" to="/notifiche" aria-label="Notifiche"><Icon name="bell"/></Link>
        <Link className="avatar" to="/famiglia" aria-label="Profilo e famiglia">MR</Link>
      </div>
    </header>
    <main id="contenuto" className="student-body">
      <div className="greeting"><p className="eyebrow">Giovedì 10 dicembre <span className="demo-label">· Demo</span></p><h1>Ciao, {name}.<i className="rays" aria-hidden="true"/></h1><p>Pronto a giocare?</p></div>
      <div className="student-grid">
        {slot && day ? <Link to={'/lezione/' + slot.id} className="next-card">
          <span className="eyebrow">Prossima lezione</span><Icon name="arrow" className="next-arrow"/>
          <strong className="digits">{day.short} {day.number}<br/>{slot.time}</strong>
          <span className="venue"><Icon name="pin"/>{venue} · {duration} min</span>
          <Icon name="court" className="next-court"/>
        </Link> : <section className="panel"><h2>Nessuna lezione in programma.</h2><p>Prenota la prossima.</p></section>}
        <Action to="/prenota" icon="racket" variant="lime">Prenota una lezione</Action>
        <CreditCard demo={demo}/>
        {promoFree && <Link className="break-card" to={'/prenota?slot=' + encodeURIComponent(breakSlot.id)}>
          <div><h2>Palla break.</h2><p>Domani si è liberato un posto!<br/>Ore {breakSlot.time} · {duration} min</p></div><Icon name="arrow"/><Icon name="ball" className="break-ball"/>
        </Link>}
      </div>
    </main>
    <BottomNav/>
  </>
}

function Page({ title, children, back = '/allievo', icon }: { title: string; children: ReactNode; back?: string; icon?: SymbolName }) {
  return <main className="inner" id="contenuto">
    <Link to={back} className="icon-button back" aria-label="Indietro"><Icon name="back"/></Link>
    {icon && <Icon name={icon} className="page-art"/>}
    <h1>{title}</h1>
    {children}
  </main>
}

const waitingScores = ['0–15', '15–15', '15–30', '15–40', '30–40', '40–40', 'ADV–'] as const

function BookingLoader() {
  const [point, setPoint] = useState(-1)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const clock = window.setInterval(() => {
      setPoint((current) => Math.min(current + 1, waitingScores.length - 1))
    }, 750)
    return () => window.clearInterval(clock)
  }, [])
  return point < 0
    ? <span className="loader" aria-hidden="true"/>
    : <span className="loader-score" aria-hidden="true">{waitingScores[point]}</span>
}

function BookingPage({ demo, setDemo, online }: { demo: Demo; setDemo: (value: Demo) => void; online: boolean }) {
  const [query, setQuery] = useSearchParams()
  const dates = bookingDays(demo)
  const slots = publishedSlots(demo)
  const students = demoStudents(demo)
  const price = adminState(demo).lesson
  const navigate = useNavigate()
  const day = dates.find(({ date }) => date === query.get('giorno'))
    ?? dates.find(({ date }) => date === slots.find(({ id }) => id === query.get('slot'))?.date)
    ?? days[1]
  const selected = slots.find(({ id, date }) => id === query.get('slot') && date === day.date)
  const valid = selected && !demo.bookings.some(({ slot }) => overlaps(slot, selected.id))
  const selectionError = query.has('slot') && !valid
  const [student, setStudent] = useState<Student>('marco')
  const [showFamily, setShowFamily] = useState(false)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const processing = useRef(false)
  const method = balance(demo) >= duration ? 'credits' : 'payment'
  const daySlots = slots.filter(({ date }) => date === day.date)
  const available = daySlots.some(({ id }) => !demo.bookings.some(({ slot }) => overlaps(slot, id)))

  function pick(date: string, slot?: string) {
    setError('')
    setQuery(slot ? { giorno: date, slot } : { giorno: date }, { replace: true })
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (processing.current || !selected || !valid || !online || !navigator.onLine) return
    processing.current = true
    setPending(true)
    setError('')
    try {
      const next = await updateDemo((current) => {
        if (!navigator.onLine) throw new Error(offlineMessage)
        const result = reserve(current, selected.id, student, method, price)
        if ('error' in result) throw new Error(result.error)
        return result.demo
      })
      setDemo(next)
      navigate('/conferma/' + selected.id, { replace: true })
    } catch (reason) {
      const message = reason instanceof Error && !(reason instanceof DOMException) ? reason.message : genericError
      setError(message)
      setDemo(readDemo())
    } finally {
      processing.current = false
      setPending(false)
    }
  }

  return <main className="booking" id="contenuto">
    <Link className="icon-button back" to="/allievo" aria-label="Indietro"><Icon name="back"/></Link>
    <header className="booking-heading">
      <p className="eyebrow">Prenota una lezione</p>
      <h1>Quando<br/>giochiamo?<i className="rays" aria-hidden="true"/></h1>
      <Icon name="ball" className="booking-ball"/>
    </header>
    <form className="booking-form" onSubmit={submit}>
      <fieldset><legend>Scegli il giorno</legend><div className="day-picker">
        {dates.map((item) => <label key={item.date} className={item.date === day.date ? 'selected' : ''}>
          <input type="radio" name="giorno" checked={item.date === day.date} onChange={() => pick(item.date)} aria-label={dateLabel(item.date)}/>
          <span aria-hidden="true">{item.short}</span><strong aria-hidden="true">{item.number}</strong>
        </label>)}
      </div></fieldset>
      <fieldset><legend>Orari disponibili</legend>
        {daySlots.length ? <div className="slot-picker">{daySlots.map((slot) => {
          const busy = demo.bookings.some((booking) => overlaps(booking.slot, slot.id))
          const checked = !busy && selected?.id === slot.id
          return <label key={slot.id} className={checked ? 'selected' : ''}>
            <input type="radio" name="orario" checked={checked} disabled={busy} onChange={() => pick(day.date, slot.id)}/>
            <span><strong>{slot.time}</strong> · {busy ? 'Occupato' : duration + ' min'}</span><span className="radio-mark" aria-hidden="true">{checked ? '✓' : ''}</span>
          </label>
        })}</div> : <p className="notice">Nessun orario disponibile per questo giorno.</p>}
        {!available && <Action to={'/lista-attesa?giorno=' + day.date} variant="outline" icon="wait">Iscriviti alla lista d’attesa</Action>}
      </fieldset>
      <div className="booking-summary">
        <p><Icon name={method === 'credits' ? 'ball' : 'pay'}/>{method === 'credits' ? `Utilizzerai 1 delle tue ${balance(demo) / 60} ore residue.` : `Totale demo ${euro(price)}. Nessun addebito reale.`}</p>
        <button className="text-button" type="button" aria-expanded={showFamily} aria-controls="booking-family" onClick={() => setShowFamily(!showFamily)}>
          Allievo: {students.find(({ id }) => id === student)?.name} · Cambia
        </button>
        <fieldset id="booking-family" hidden={!showFamily}><legend>Per chi prenoti?</legend>
          {students.map(({ id, name }) => <label className="option" key={id}><input type="radio" name="allievo" checked={student === id} onChange={() => setStudent(id)}/>{name}</label>)}
          <p>Portafoglio famiglia condiviso.</p>
        </fieldset>
      </div>
      {!online && <p className="notice" role="status">{offlineMessage}</p>}
      {(error || selectionError) && <p className="notice" role="alert">{error || 'Slot non più disponibile. Scegli un altro orario.'}</p>}
      <button className="action confirm" type="submit" disabled={!valid || pending || !online}>
        {pending && <BookingLoader/>}
        <span role={pending ? 'status' : undefined}>{pending ? 'Conferma in corso…' : method === 'credits' ? 'Conferma prenotazione' : 'Simula pagamento e prenota'}</span><Icon name="arrow"/>
      </button>
    </form>
  </main>
}

function LessonPage({ demo, confirmation = false }: { demo: Demo; confirmation?: boolean }) {
  const { id } = useParams()
  const booking = demo.bookings.find(({ slot }) => slot === id)
  const cancelled = adminState(demo).weather.find(({ slot }) => slot === id)
  const slot = id && (booking || cancelled) ? slotFromId(id) : undefined
  if (cancelled && slot) return <Page title="Rain delay." icon="rain">
    <p>La lezione di {dateLabel(slot.date)} alle {slot.time} è stata annullata per maltempo.</p>
    {cancelled.credits > 0 && <p>Le ore sono state restituite al portafoglio famiglia.</p>}
    <Action to="/prenota">Vedi gli orari disponibili</Action>
  </Page>
  if (!booking || !slot) return <Page title="Lezione non disponibile"><Action to="/prenota">Vedi gli orari</Action></Page>
  return <Page title={confirmation ? 'Game, Set, Match!' : 'Dettagli appuntamento'} icon={confirmation ? 'check' : 'court'}>
    {confirmation && <p>La tua lezione è confermata.</p>}
    <section className="panel lesson-panel">
      <h2>{dateLabel(slot.date)}</h2><strong className="digits">{slot.time}</strong>
      <p>{venue} · {duration} min<br/>{demoStudents(demo).find(({ id }) => id === booking.student)?.name} · Lezione demo</p>
      <button className="action outline" onClick={() => downloadCalendar(slot)}><Icon name="calendar"/><span>Aggiungi al calendario</span></button>
    </section>
    <Action to="/allievo" variant="lime">Torna alla home</Action>
  </Page>
}

function Credits({ demo }: { demo: Demo }) {
  const admin = adminState(demo)
  return <Page title="Crediti e formule" icon="tube">
    <p>Portafoglio condiviso della famiglia demo.</p>
    <section className="panel"><h2>Il tuo pacchetto</h2><strong className="digits">{balance(demo) / 60} / 5</strong><p>Ore disponibili</p></section>
    <section className="panel"><h2>Lezione singola</h2><p>60 min · {euro(admin.lesson)} · Tariffa demo</p><Action to="/prenota">Vedi gli orari</Action></section>
    {admin.packVisible && <section className="panel"><h2>Pacchetto da 5 ore</h2><p>{euro(admin.pack)} · Formula dimostrativa. Gli acquisti di pacchetti saranno disponibili in una fase successiva.</p></section>}
    {admin.giftVisible && <Action to="/gift-card" icon="gift" variant="outline">Scopri le gift card</Action>}
  </Page>
}

const history = [
  { date: '2026-12-05', time: '10:00' }, { date: '2026-11-28', time: '10:00' },
]
function Score({ demo }: { demo: Demo }) {
  return <Page title="Il tuo score." icon="board">
    <div className="scoreboard"><div><strong>{history.length}</strong>Lezioni svolte</div><div><strong>{history.length}</strong>Ore in campo</div></div>
    <section className="panel"><h2>In programma</h2>
      {demo.bookings.length ? <ul className="lesson-list">{[...demo.bookings].sort((a, b) => a.slot.localeCompare(b.slot)).map(({ slot, student }) =>
        <li key={slot}><Link to={'/lezione/' + slot}>{dateLabel(slot.slice(0, 10))} · {slot.slice(11)} · {demoStudents(demo).find(({ id }) => id === student)?.name}</Link></li>)}</ul> : <p>Nessuna lezione in programma.</p>}
    </section>
    {adminState(demo).weather.length > 0 && <section className="panel"><h2>Annullate per maltempo</h2><ul className="lesson-list">
      {adminState(demo).weather.map(({ slot }) => <li key={slot}><Link to={'/lezione/' + slot}>{dateLabel(slot.slice(0, 10))} · {slot.slice(11)} · Rain delay</Link></li>)}
    </ul></section>}
    <section className="panel"><h2>Storico</h2><ul className="lesson-list">{history.map(({ date, time }) => <li key={date}>{dateLabel(date)} · {time} · 60 min</li>)}</ul></section>
  </Page>
}

function Assistant({ demo }: { demo: Demo }) {
  const [choice, setChoice] = useState('')
  const answer = useRef<HTMLElement>(null)
  useEffect(() => { if (choice) answer.current?.focus() }, [choice])
  const slots = publishedSlots(demo)
  const firstFree = slots.find(({ id }) => !demo.bookings.some(({ slot }) => overlaps(slot, id)))
  const weekend = slots.find(({ id, date }) => [0, 6].includes(new Date(date + 'T12:00:00Z').getUTCDay()) && !demo.bookings.some(({ slot }) => overlaps(slot, id)))
  const next = [...demo.bookings].sort((a, b) => a.slot.localeCompare(b.slot))[0]
  const actions = [
    { label: 'Vorrei prenotare una lezione', to: '/prenota' },
    { label: 'Qual è la prima disponibilità?', to: firstFree ? '/prenota?slot=' + firstFree.id : '/lista-attesa' },
    { label: 'Vorrei giocare nel weekend', to: weekend ? '/prenota?slot=' + weekend.id : '/lista-attesa' },
    { label: 'Vorrei ripetere l’ultima lezione', to: '/prenota?giorno=' + days[1].date, info: 'L’ultima lezione di Marco era sabato alle 10:00. Scegli un orario disponibile per la prossima.' },
    { label: 'Devo spostare o annullare una lezione', to: next ? '/lezione/' + next.slot : '/score', info: 'Apri i dettagli della lezione. Per modifiche o disdette, contatta direttamente l’insegnante.' },
    { label: 'Quante ore mi rimangono?', to: '/crediti', info: `Ore disponibili nel portafoglio famiglia: ${balance(demo) / 60}.` },
    { label: 'Vorrei acquistare un pacchetto', to: '/crediti' },
    { label: 'Cosa succede se piove?', to: '/maltempo' },
    { label: 'Ho bisogno di altro', to: '/contatti', info: 'Per richieste particolari, contatta direttamente la tua insegnante.' },
  ]
  const detail = actions.find(({ label }) => label === choice)
  return <Page title="A bordo campo." icon="mascot">
    <p>Ciao, {demoStudents(demo)[0].name}! Come posso aiutarti?</p>
    {detail ? <section className="panel" tabIndex={-1} ref={answer}><h2>{detail.label}</h2><p>{detail.info}</p>
      <Action to={detail.to}>Continua</Action><button className="text-button" onClick={() => setChoice('')}>Torna al menu</button></section>
      : <><p>Scegli una delle opzioni per continuare.</p><div className="menu-list">
        {actions.map(({ label, to, info }) => info
          ? <button className="action outline" key={label} onClick={() => setChoice(label)}><span>{label}</span><Icon name="arrow"/></button>
          : <Action key={label} to={to} variant="outline">{label}</Action>)}
      </div></>}
  </Page>
}

function Family({ demo, setDemo }: { demo: Demo; setDemo: (value: Demo) => void }) {
  const [ask, setAsk] = useState(false)
  const [message, setMessage] = useState('')
  async function reset() {
    try {
      setDemo(await updateDemo(initialDemo))
      setMessage('Demo ripristinata.')
      setAsk(false)
    } catch {
      setMessage(genericError)
    }
  }
  return <Page title="Profilo e famiglia" icon="family">
    <section className="panel"><h2>Famiglia demo</h2><ul className="lesson-list">{demoStudents(demo).map(({ id, name }) => <li key={id}>{name} · {id === 'marco' ? 'Titolare' : 'Familiare'}</li>)}</ul><p>Le ore sono condivise. Scegli per chi prenoti nella schermata di prenotazione.</p></section>
    {ask ? <section className="panel"><h2>Ripristinare la demo?</h2><p>Prenotazioni, iscrizioni e impostazioni amministrative verranno ripristinate ai valori iniziali.</p>
      <button className="action" onClick={reset}><span>Conferma reset demo</span></button>
      <button className="text-button" onClick={() => setAsk(false)}>Annulla</button></section>
      : <button className="action outline" onClick={() => setAsk(true)}><span>Reset demo</span></button>}
    {message && <p role="status">{message}</p>}
  </Page>
}

function Waitlist({ demo, setDemo, online }: { demo: Demo; setDemo: (value: Demo) => void; online: boolean }) {
  const [query] = useSearchParams()
  const dates = bookingDays(demo)
  const [date, setDate] = useState(dates.find((day) => day.date === query.get('giorno'))?.date ?? days[4].date)
  const [period, setPeriod] = useState('Qualsiasi orario')
  const [error, setError] = useState('')
  const key = date + '|' + period
  async function enroll(event: React.FormEvent) {
    event.preventDefault()
    if (!online || !navigator.onLine) return
    setError('')
    try {
      setDemo(await updateDemo((current) => ({ ...current, waitlist: [...new Set([...current.waitlist, key])] })))
    } catch {
      setError(genericError)
    }
  }
  return <Page title="Pronto a entrare in campo?" icon="wait" back="/prenota">
    <p>Indica quando vorresti giocare. L’iscrizione demo non riserva una lezione.</p>
    <form className="panel menu-list" onSubmit={enroll}>
      <label>Giorno<select value={date} onChange={(event) => {
        const day = dates.find(({ date }) => date === event.target.value)
        if (day) setDate(day.date)
      }}>{dates.map(({ date }) => <option key={date} value={date}>{dateLabel(date)}</option>)}</select></label>
      <label>Fascia oraria<select value={period} onChange={(event) => setPeriod(event.target.value)}><option>Qualsiasi orario</option><option>Mattina</option><option>Pomeriggio</option></select></label>
      <button className="action" disabled={!online || demo.waitlist.includes(key)}><span>Iscriviti alla lista d’attesa</span></button>
      {demo.waitlist.includes(key) && <p role="status">Iscrizione demo registrata.</p>}
      {!online && <p className="notice" role="status">{offlineMessage}</p>}
      {error && <p className="notice" role="alert">{error}</p>}
    </form>
  </Page>
}

function Gift({ demo }: { demo: Demo }) {
  const admin = adminState(demo)
  if (!admin.giftVisible) return <Page title="Gift card non disponibile" back="/"><Action to="/">Torna al sito</Action></Page>
  return <Page title="Regala un’ora in campo." icon="gift" back="/">
    <p>Un’esperienza da vivere, un nuovo sport da scoprire.</p>
    <section className="panel"><h2>Gift card · 1 ora</h2><p>{euro(admin.gift)} · Valore dimostrativo</p><p>In questa anteprima puoi vedere la formula regalo. Acquisto e riscatto saranno disponibili in una fase successiva.</p></section>
    <Action to="/">Torna al sito</Action>
  </Page>
}

function App() {
  const [demo, setDemo] = useState(readDemo)
  const [online, setOnline] = useState(navigator.onLine)
  const { pathname } = useLocation()
  const previous = useRef(pathname)
  useEffect(() => {
    const sync = () => setDemo(readDemo())
    const connectivity = () => setOnline(navigator.onLine)
    window.addEventListener('storage', sync)
    window.addEventListener('online', connectivity)
    window.addEventListener('offline', connectivity)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('online', connectivity)
      window.removeEventListener('offline', connectivity)
    }
  }, [])
  useEffect(() => {
    if (previous.current === pathname) return
    previous.current = pathname
    window.scrollTo(0, 0)
    const title = document.querySelector<HTMLElement>('main h1')
    title?.setAttribute('tabindex', '-1')
    title?.focus({ preventScroll: true })
  }, [pathname])
  const supplementalNav = ['/crediti', '/score', '/a-bordo-campo', '/famiglia', '/notifiche'].includes(pathname)
  return <div className={`shell ${pathname === '/' ? 'public-shell' : ''} ${supplementalNav ? 'has-bottom' : ''}`}>
    <a className="skip" href="#contenuto">Vai al contenuto</a>
    <Routes>
      <Route path="/" element={<PublicHome demo={demo}/>}/>
      <Route path="/admin" element={<Admin demo={demo} setDemo={setDemo}/>}/>
      <Route path="/allievo" element={<StudentHome demo={demo}/>}/>
      <Route path="/prenota" element={<BookingPage demo={demo} setDemo={setDemo} online={online}/>}/>
      <Route path="/lezione/:id" element={<LessonPage demo={demo}/>}/>
      <Route path="/conferma/:id" element={<LessonPage demo={demo} confirmation/>}/>
      <Route path="/crediti" element={<Credits demo={demo}/>}/>
      <Route path="/score" element={<Score demo={demo}/>}/>
      <Route path="/a-bordo-campo" element={<Assistant demo={demo}/>}/>
      <Route path="/famiglia" element={<Family demo={demo} setDemo={setDemo}/>}/>
      <Route path="/gift-card" element={<Gift demo={demo}/>}/>
      <Route path="/lista-attesa" element={<Waitlist demo={demo} setDemo={setDemo} online={online}/>}/>
      <Route path="/notifiche" element={<Page title="Notifiche" icon="bell"><section className="panel"><h2>Nessuna nuova notifica.</h2><p>Consulta l’avviso dimostrativo per il maltempo.</p><Action to="/maltempo" icon="rain" variant="outline">Rain delay</Action></section></Page>}/>
      <Route path="/maltempo" element={<Page title="Rain delay." icon="rain"><p>Scenario dimostrativo.</p><p>La lezione è stata sospesa o annullata. Consulta i dettagli per sapere come recuperarla.</p><Action to="/contatti" variant="outline">Contatti</Action></Page>}/>
      <Route path="/lezioni" element={<Page title="Ogni giocatore ha la sua partita." icon="racket" back="/"><p>Che sia il tuo primo colpo o il prossimo passo del tuo percorso, costruiamo insieme un allenamento adatto a te.</p><Action to="/prenota">Prenota una lezione</Action></Page>}/>
      <Route path="/come-funziona" element={<Page title="Come funziona" icon="calendar" back="/"><p>Scegli un orario disponibile, accedi al tuo account e conferma. Se hai già delle ore, puoi utilizzarle direttamente.</p><p>La demo usa un profilo già attivo e dati fittizi.</p><Action to="/allievo">Esplora l’area allievo</Action></Page>}/>
      <Route path="/contatti" element={<Page title="Contatti" back="/"><p>I recapiti dell’insegnante saranno aggiunti dopo la validazione.</p></Page>}/>
      <Route path="/privacy" element={<Page title="Privacy" back="/"><p>La demo conserva prenotazioni e preferenze fittizie nel browser. L’informativa del servizio sarà disponibile dopo la validazione.</p><Action to="/famiglia" variant="outline">Vai al reset demo</Action></Page>}/>
      <Route path="/condizioni" element={<Page title="Condizioni" back="/"><p>Le condizioni del servizio saranno disponibili dopo la validazione. Le operazioni nella demo sono simulate.</p></Page>}/>
      <Route path="*" element={<Navigate to="/" replace/>}/>
    </Routes>
    {supplementalNav && <BottomNav/>}
  </div>
}

createRoot(document.getElementById('root')!).render(<BrowserRouter><App/></BrowserRouter>)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/sw.js').catch(() => undefined)
}
