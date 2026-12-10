import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import '@fontsource/barlow-condensed/latin-900.css'
import '@fontsource/barlow-condensed/latin-900-italic.css'
import '@fontsource/manrope/latin-400.css'
import '@fontsource/manrope/latin-500.css'
import '@fontsource/manrope/latin-700.css'
import '@fontsource/manrope/latin-800.css'
import { business, creditsLabel, quote } from './business'
import { records } from './lessons'
import { PackageCheckout, RefundChoice, StudentGift, WalletCatalog, WalletMoves } from './student-commerce'
import { Admin } from './admin'
import { CourtPrint, Icon, type SymbolName } from './art'
import { adminState, balance, bookingDays, dateLabel, days, demoStudents, downloadCalendar, duration, euro, initialDemo, lessonQuote, overlaps, publishedSlots, readDemo, reserve, slotFromId, updateDemo, venue, type Demo, type Student } from './demo'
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
  { to: '/crediti', icon: 'balls', label: 'Wallet' },
  { to: '/score', icon: 'score', label: 'Il tuo score' },
  { to: '/a-bordo-campo', icon: 'chat', label: 'A bordo campo' },
] as const

function BottomNav() {
  const { pathname } = useLocation()
  const section = pathname.split('/')[1]
  const current = ['acquista', 'invito', 'movimenti', 'gift-card'].includes(section) ? '/crediti'
    : ['conferma', 'lista-attesa'].includes(section) ? '/prenota'
    : section === 'lezione' ? '/score'
    : ['famiglia', 'notifiche'].includes(section) ? '/allievo'
    : pathname
  return <nav className="bottom" aria-label="Area allievo">
    {nav.map(({ to, icon, label }) => <Link key={to} to={to} className={to === current ? 'active' : undefined}
      aria-current={to === current ? 'page' : undefined}><Icon name={icon}/><span>{label}</span></Link>)}
  </nav>
}

function CreditCard({ demo }: { demo: Demo }) {
  const units = balance(demo)
  return <Link className="credit-card" to="/crediti">
    <div><span className="eyebrow">Il tuo wallet</span><strong className="digits">{creditsLabel(units)} crediti</strong>
      <span>Equivalenti a {creditsLabel(Math.floor(units * 100 / adminState(demo).lesson))} lezioni ordinarie</span></div>
    <Icon name="balls" className="wallet-icon"/>
  </Link>
}

function StudentHome({ demo }: { demo: Demo }) {
  const next = [...demo.bookings].sort((a, b) => a.slot.localeCompare(b.slot))[0]
  const slot = next ? slotFromId(next.slot) : undefined
  const day = bookingDays(demo).find(({ date }) => date === slot?.date)
  const name = demoStudents(demo)[0].name
  const promo = publishedSlots(demo).find(({ id }) => lessonQuote(demo, id).discount !== undefined
    && !demo.bookings.some(({ slot }) => overlaps(slot, id)))
  const offer = promo && lessonQuote(demo, promo.id)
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
        {promo && offer && <Link className="break-card" to={'/prenota?slot=' + encodeURIComponent(promo.id)}>
          <div><h2>Palla Break.</h2><p>{dateLabel(promo.date)} · {promo.time}<br/><del>{euro(offer.ordinary)}</del> <strong>{euro(offer.price)}</strong> · Pagamento diretto</p></div><Icon name="arrow"/><Icon name="ball" className="break-ball"/>
        </Link>}
      </div>
    </main>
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
  const [preferred, setPreferred] = useState<'credits' | 'payment'>('credits')
  const [coupon, setCoupon] = useState('')
  const offer = lessonQuote(demo, selected?.id ?? '')
  const promo = offer.discount !== undefined
  const canUseWallet = !promo && balance(demo) >= offer.ordinary
  const method = canUseWallet ? preferred : 'payment'
  const code = method === 'payment' && !promo ? coupon : ''
  let price = offer.price
  let codeIssue = ''
  try { price = quote(business(demo), price, 'lesson', student, code).total }
  catch (reason) { codeIssue = (reason as Error).message }
  const daySlots = slots.filter(({ date }) => date === day.date)
  const available = daySlots.some(({ id }) => !demo.bookings.some(({ slot }) => overlaps(slot, id)))

  function pick(date: string, slot?: string) {
    setError('')
    setQuery(slot ? { giorno: date, slot } : { giorno: date }, { replace: true })
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (processing.current || !selected || !valid || !online || !navigator.onLine || codeIssue) return
    processing.current = true
    setPending(true)
    setError('')
    try {
      const next = await updateDemo((current) => {
        if (!navigator.onLine) throw new Error(offlineMessage)
        const result = reserve(current, selected.id, student, method, price, code)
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
            <span><strong>{slot.time}</strong> · {busy ? 'Occupato' : duration + ' min'}{!busy && lessonQuote(demo, slot.id).discount !== undefined &&
              <span className="promo-tag">Palla Break · {euro(lessonQuote(demo, slot.id).price)}</span>}</span><span className="radio-mark" aria-hidden="true">{checked ? '✓' : ''}</span>
          </label>
        })}</div> : <p className="notice">Nessun orario disponibile per questo giorno.</p>}
        {!available && <Action to={'/lista-attesa?giorno=' + day.date} variant="outline" icon="wait">Iscriviti alla lista d’attesa</Action>}
      </fieldset>
      <div className="booking-summary">
        {selected && <>
          {promo ? <p className="promo-tag"><strong>Palla Break</strong> <del>{euro(offer.ordinary)}</del> {euro(price)} · Solo pagamento diretto, senza codici.</p>
            : <fieldset><legend>Come vuoi pagare?</legend>
              <label className="option"><input type="radio" name="payment" checked={method === 'credits'} disabled={!canUseWallet} onChange={() => setPreferred('credits')}/>Wallet · {creditsLabel(offer.ordinary)} crediti</label>
              <label className="option"><input type="radio" name="payment" checked={method === 'payment'} onChange={() => setPreferred('payment')}/>Pagamento diretto · {euro(price)}</label>
            </fieldset>}
          {method === 'payment' && !promo && <label className="booking-code">Codice promozionale (facoltativo)<input value={coupon} onChange={(event) => setCoupon(event.target.value)} maxLength={100}/></label>}
          {codeIssue && <p role="status">{codeIssue}</p>}
          <p>{method === 'credits' ? `Saldo dopo la prenotazione: ${creditsLabel(balance(demo) - offer.ordinary)} crediti.` : 'Pagamento simulato.'}</p>
        </>}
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
      <button className="action confirm" type="submit" disabled={!valid || pending || !online || !!codeIssue}>
        {pending && <BookingLoader/>}
        <span role={pending ? 'status' : undefined}>{pending ? 'Conferma in corso…' : method === 'credits' ? 'Conferma prenotazione' : 'Simula pagamento e prenota'}</span><Icon name="arrow"/>
      </button>
    </form>
  </main>
}

function LessonPage({ demo, setDemo, confirmation = false }: { demo: Demo; setDemo: (value: Demo) => void; confirmation?: boolean }) {
  const { id } = useParams()
  const lessons = records(demo)
  const lesson = lessons.find((item) => item.id === id) ?? lessons.find((item) => item.slot === id && item.status === 'booked')
    ?? [...lessons].reverse().find((item) => item.slot === id)
  if (!lesson) return <Page title="Lezione non disponibile"><Action to="/prenota">Vedi gli orari</Action></Page>
  const slot = slotFromId(lesson.slot)
  const cancelled = lesson.status === 'cancelled'
  const weather = lesson.history.some(({ action }) => action === 'weather') || adminState(demo).weather.some((item) => item.slot === slot.id)
  return <Page title={cancelled ? weather ? 'Rain delay.' : 'Lezione annullata' : confirmation ? 'Game, Set, Match!' : 'Dettagli appuntamento'} icon={confirmation && !cancelled ? 'check' : 'court'}>
    {confirmation && lesson.status === 'booked' && <p>La tua lezione è confermata.</p>}
    <section className="panel lesson-panel">
      <h2>{dateLabel(slot.date)}</h2><strong className="digits">{slot.time}</strong>
      <p>{venue} · Campo coperto · {duration} min<br/>{demoStudents(demo).find(({ id }) => id === lesson.student)?.name} · Lezione demo</p>
      {lesson.notes && <p>{lesson.notes}</p>}
      {lesson.refund === 'wallet' && <p>Crediti restituiti al wallet della famiglia.</p>}
      {lesson.refund === 'money' && <p>Rimborso simulato sul metodo originale: {euro(lesson.paid)}.</p>}
      {lesson.status === 'booked' && <button className="action outline" onClick={() => downloadCalendar(slot)}><Icon name="calendar"/><span>Aggiungi al calendario</span></button>}
    </section>
    {lesson.refund === 'pending' && <RefundChoice demo={demo} setDemo={setDemo} lesson={lesson}/>}
    <Action to="/allievo" variant="lime">Torna alla home</Action>
  </Page>
}

function Credits({ demo }: { demo: Demo }) {
  return <Page title="Il tuo wallet" icon="tube">
    <p>Portafoglio condiviso della famiglia demo.</p>
    <WalletCatalog demo={demo}/>
    <Action to="/gift-card" icon="gift" variant="outline">{adminState(demo).giftVisible ? 'Scopri le gift card' : 'Riscatta una gift card'}</Action>
  </Page>
}

function PurchasePage({ demo, setDemo, invited = false }: { demo: Demo; setDemo: (value: Demo) => void; invited?: boolean }) {
  const { id = '' } = useParams()
  return <Page title={invited ? 'Offerta privata' : 'Acquista crediti'} back="/crediti" icon="balls">
    <PackageCheckout key={id} demo={demo} setDemo={setDemo} id={id} invited={invited}/>
  </Page>
}

const history = [
  { date: '2026-12-05', time: '10:00' }, { date: '2026-11-28', time: '10:00' },
]
function Score({ demo }: { demo: Demo }) {
  const lessons = records(demo).filter(({ status }) => status !== 'booked')
  const played = history.length + lessons.filter(({ status }) => status === 'completed').length
  return <Page title="Il tuo score." icon="board">
    <div className="scoreboard"><div><strong>{played}</strong>Lezioni svolte</div><div><strong>{played}</strong>Ore in campo</div></div>
    <section className="panel"><h2>In programma</h2>
      {demo.bookings.length ? <ul className="lesson-list">{[...demo.bookings].sort((a, b) => a.slot.localeCompare(b.slot)).map(({ slot, student }) =>
        <li key={slot}><Link to={'/lezione/' + slot}>{dateLabel(slot.slice(0, 10))} · {slot.slice(11)} · {demoStudents(demo).find(({ id }) => id === student)?.name}</Link></li>)}</ul> : <p>Nessuna lezione in programma.</p>}
    </section>
    {lessons.length > 0 && <section className="panel"><h2>Lezioni registrate</h2><ul className="lesson-list">
      {lessons.map(({ id, slot, status, refund }) => <li key={id}><Link to={'/lezione/' + encodeURIComponent(id)}>
        {dateLabel(slot.slice(0, 10))} · {slot.slice(11)} · {status === 'completed' ? 'Completata' : status === 'absent' ? 'Assenza' : 'Annullata'}{refund === 'pending' && ' · Scegli il rimborso'}
      </Link></li>)}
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
    { label: 'Quanti crediti mi rimangono?', to: '/crediti', info: `Crediti disponibili nel wallet famiglia: ${creditsLabel(balance(demo))}.` },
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
    <section className="panel"><h2>Famiglia demo</h2><ul className="lesson-list">{demoStudents(demo).map(({ id, name }) => <li key={id}>{name} · {id === 'marco' ? 'Titolare' : 'Familiare'}</li>)}</ul><p>I crediti sono condivisi. Scegli per chi prenoti nella schermata di prenotazione.</p></section>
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

function Gift({ demo, setDemo }: { demo: Demo; setDemo: (value: Demo) => void }) {
  return <Page title="Regala un’ora in campo." icon="gift" back="/crediti">
    <p>Una gift card accredita al beneficiario il valore nominale di una lezione ordinaria.</p>
    <StudentGift demo={demo} setDemo={setDemo}/>
  </Page>
}

function StudentLayout() {
  return <div className="has-bottom"><Outlet/><BottomNav/></div>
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
  return <div className={`shell ${pathname === '/' ? 'public-shell' : ''}`}>
    <a className="skip" href="#contenuto">Vai al contenuto</a>
    <Routes>
      <Route path="/" element={<PublicHome demo={demo}/>}/>
      <Route path="/admin/*" element={<Admin demo={demo} setDemo={setDemo}/>}/>
      <Route element={<StudentLayout/>}>
      <Route path="/allievo" element={<StudentHome demo={demo}/>}/>
      <Route path="/prenota" element={<BookingPage demo={demo} setDemo={setDemo} online={online}/>}/>
      <Route path="/lezione/:id" element={<LessonPage demo={demo} setDemo={setDemo}/>}/>
      <Route path="/conferma/:id" element={<LessonPage demo={demo} setDemo={setDemo} confirmation/>}/>
      <Route path="/crediti" element={<Credits demo={demo}/>}/>
      <Route path="/score" element={<Score demo={demo}/>}/>
      <Route path="/a-bordo-campo" element={<Assistant demo={demo}/>}/>
      <Route path="/famiglia" element={<Family demo={demo} setDemo={setDemo}/>}/>
      <Route path="/gift-card" element={<Gift demo={demo} setDemo={setDemo}/>}/>
      <Route path="/lista-attesa" element={<Waitlist demo={demo} setDemo={setDemo} online={online}/>}/>
      <Route path="/notifiche" element={<Page title="Notifiche" icon="bell"><section className="panel">{records(demo).some(({ refund }) => refund === 'pending') ? <><h2>Rimborsi da scegliere</h2><ul className="lesson-list">
        {records(demo).filter(({ refund }) => refund === 'pending').map(({ id, slot }) => <li key={id}><Link to={'/lezione/' + encodeURIComponent(id)}>Scegli il rimborso · {slot.replace('T', ' ')}</Link></li>)}
      </ul></> : <h2>Nessuna nuova notifica.</h2>}<p>Consulta l’avviso dimostrativo per il maltempo.</p><Action to="/maltempo" icon="rain" variant="outline">Rain delay</Action></section></Page>}/>
      <Route path="/maltempo" element={<Page title="Rain delay." icon="rain"><p>Scenario dimostrativo.</p><p>La lezione è stata sospesa o annullata. Consulta i dettagli per sapere come recuperarla.</p><Action to="/contatti" variant="outline">Contatti</Action></Page>}/>
      <Route path="/movimenti" element={<Page title="Movimenti wallet" back="/crediti"><WalletMoves data={business(demo)}/></Page>}/>
      <Route path="/acquista/:id" element={<PurchasePage demo={demo} setDemo={setDemo}/>}/>
      <Route path="/invito/:id" element={<PurchasePage demo={demo} setDemo={setDemo} invited/>}/>
      </Route>
      <Route path="/lezioni"  element={<Page title="Ogni giocatore ha la sua partita." icon="racket" back="/"><p>Che sia il tuo primo colpo o il prossimo passo del tuo percorso, costruiamo insieme un allenamento adatto a te.</p><Action to="/prenota">Prenota una lezione</Action></Page>}/>
      <Route path="/come-funziona" element={<Page title="Come funziona" icon="calendar" back="/"><p>Scegli un orario disponibile, accedi al tuo account e conferma. Se hai crediti nel wallet, puoi usarli per una lezione ordinaria.</p><p>La demo usa un profilo già attivo e dati fittizi.</p><Action to="/allievo">Esplora l’area allievo</Action></Page>}/>
      <Route path="/contatti" element={<Page title="Contatti" back="/"><p>I recapiti dell’insegnante saranno aggiunti dopo la validazione.</p></Page>}/>
      <Route path="/privacy" element={<Page title="Privacy" back="/"><p>La demo conserva prenotazioni e preferenze fittizie nel browser. L’informativa del servizio sarà disponibile dopo la validazione.</p><Action to="/famiglia" variant="outline">Vai al reset demo</Action></Page>}/>
      <Route path="/condizioni" element={<Page title="Condizioni" back="/"><p>Le condizioni del servizio saranno disponibili dopo la validazione. Le operazioni nella demo sono simulate.</p></Page>}/>
      <Route path="*" element={<Navigate to="/" replace/>}/>
    </Routes>
  </div>
}

createRoot(document.getElementById('root')!).render(<BrowserRouter><App/></BrowserRouter>)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/sw.js').catch(() => undefined)
}
