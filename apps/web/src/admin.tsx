import { useState, type FormEvent } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Icon, type SymbolName } from './art'
import { VisualCalendar } from './admin-calendar'
import { Cash, type Save } from './cash'
import { business, creditsLabel, feeFor, today } from './business'
import { adminState, balance, dateLabel, demoStudents, euro, overlaps, publishedSlots, type Demo } from './demo'
import { economics, records, updateLesson, type Lesson, type LessonAction } from './lessons'
import { Feedback, useDemoSave, type DemoControls } from './student-commerce'

const navigation: { name: string; to: string; icon: SymbolName }[] = [
  { name: 'Home', to: '/admin', icon: 'home' },
  { name: 'Calendario', to: '/admin/calendario', icon: 'calendar' },
  { name: 'Lezioni', to: '/admin/lezioni', icon: 'racket' },
  { name: 'Coach', to: '/admin/coach', icon: 'chat' },
  { name: 'Cassa', to: '/admin/cassa', icon: 'pay' },
]

const lessonActions: Record<LessonAction, string> = {
  details: 'Modifica dettagli', reschedule: 'Riprogramma', teacher: 'Annulla per conto dell’insegnante',
  weather: 'Annulla per forza maggiore o maltempo', student: 'Registra annullamento dell’allievo',
  absent: 'Registra assenza', completed: 'Completa lezione',
}
const statusLabels = { booked: 'In programma', completed: 'Completata', absent: 'Assenza', cancelled: 'Annullata' }
const refundLabels = { none: '—', pending: 'In attesa della scelta allievo', money: 'Metodo originale', wallet: 'Wallet', rescheduled: 'Riprogrammata' }

function freeSlots(demo: Demo) {
  return publishedSlots(demo).filter(({ id }) => !demo.bookings.some(({ slot }) => overlaps(slot, id)))
}

function Coach({ demo }: { demo: Demo }) {
  const ordinary = adminState(demo).lesson
  const data = business(demo)
  const free = freeSlots(demo).filter(({ id }) => data.breaks[id] === undefined)
  const price = Math.round(ordinary * .85)
  const savings = price - feeFor(data, price) - data.settings.court
  const cards = [
    { title: 'Riempi un orario libero', motivation: free.length ? `${free.length} orari ordinari sono ancora prenotabili. Prova a riempirne uno con Palla Break.` : 'Al momento non risultano orari ordinari liberi.',
      scenario: `Con il 15% di sconto: ${euro(price)} di prezzo, ${euro(savings)} di margine stimato.`, to: '/admin/calendario', label: 'Valuta gli orari' },
    { title: 'Prepara la prossima ricarica', motivation: `La famiglia demo dispone di ${creditsLabel(balance(demo))} crediti. Controlla se il saldo è sufficiente per un’altra lezione.`,
      scenario: `Una lezione ordinaria richiede ${creditsLabel(ordinary)} crediti.`, to: '/admin/cassa', label: 'Valuta il wallet' },
    { title: 'Tieni d’occhio la soglia', motivation: 'Il prezzo e i costi configurati determinano quali iniziative conviene simulare.',
      scenario: `La soglia impostata è ${euro(data.settings.minMargin)}/ora.`, to: '/admin/cassa', label: 'Apri la cassa' },
  ]
  return <section><h2>Suggerimenti del Coach</h2><p>Analisi dimostrativa dei dati locali.</p><div className="wallet-products">
    {cards.map(({ title, motivation, scenario, to, label }) => <article className="panel" key={title}>
      <h3>{title}</h3><p>{motivation}</p><p><strong>{scenario}</strong></p><Link className="action outline" to={to}>{label}</Link>
    </article>)}
  </div></section>
}

function Home({ demo }: { demo: Demo }) {
  const day = today()
  const lessons = records(demo).filter(({ status }) => status === 'booked').sort((a, b) => a.slot.localeCompare(b.slot))
  const outstanding = records(demo).filter(({ refund }) => refund === 'pending')
  const totals = economics(demo, day.slice(0, 7) + '-01', day)
  const free = freeSlots(demo)
  const names = demoStudents(demo)
  return <>
    <dl className="admin-stats">
      <div><dt>Lezioni di oggi</dt><dd>{lessons.filter(({ slot }) => slot.startsWith(day)).length}</dd></div>
      <div><dt>Disponibilità libere</dt><dd>{free.length}</dd></div>
      <div><dt>Rimborsi da scegliere</dt><dd>{outstanding.length}</dd></div>
      <div><dt>Incassi netti del mese</dt><dd>{euro(totals.gross - totals.returned)}</dd></div>
    </dl>
    <div className="admin-calendar">
      <section className="panel"><h2>Prossime prenotazioni</h2>
        {lessons.length ? <ul className="admin-agenda">{lessons.slice(0, 5).map(({ id, slot, student }) => <li key={id}>
          <div><strong>{slot.slice(11)} · {dateLabel(slot.slice(0, 10))}</strong><span>{names.find(({ id }) => id === student)?.name}</span></div>
          <Link className="text-button" to={'/admin/lezioni/' + encodeURIComponent(id)}>Apri lezione</Link>
        </li>)}</ul> : <p>Nessuna prenotazione in programma.</p>}
      </section>
      <section className="panel admin-form"><h2>Azioni rapide</h2>
        <Link className="action lime" to="/admin/calendario">Gestisci disponibilità</Link>
        <Link className="action outline" to="/admin/lezioni">Consulta lezioni e allievi</Link>
        <p>Lista d’attesa: {demo.waitlist.length} richieste demo.</p>
        <p>Rimborsi diretti richiedono la scelta esplicita dell’allievo nella sua area.</p>
      </section>
    </div>
    <Coach demo={demo}/>
  </>
}

function Students({ demo, save }: { demo: Demo; save: Save }) {
  const names = demoStudents(demo)
  return <form className="panel admin-form" onSubmit={(event) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    void save((current) => {
      const names = Object.fromEntries(demoStudents(current).map(({ id }) => [id, String(data.get(id) ?? '').trim()]))
      if (Object.values(names).some((name) => !name || name.length > 28)) throw new Error('Inserisci nomi demo da 1 a 28 caratteri.')
      return { ...current, admin: { ...adminState(current), names } }
    }, 'Profili demo aggiornati.')
  }}>
    <h2>Famiglia demo</h2><p>{creditsLabel(balance(demo))} crediti nel wallet condiviso.</p>
    {names.map(({ id, name }) => <label key={id}>{id === 'marco' ? 'Titolare' : 'Familiare'}<input name={id} required maxLength={28} defaultValue={name}/></label>)}
    <button className="action" type="submit">Salva profili</button>
  </form>
}

function LessonEditor({ demo, lesson, save }: { demo: Demo; lesson: Lesson; save: Save }) {
  const [action, setAction] = useState<LessonAction>('details')
  const [edit, setEdit] = useState(false)
  const name = demoStudents(demo).find(({ id }) => id === lesson.student)?.name
  const actions = (Object.keys(lessonActions) as LessonAction[]).filter((key) => lesson.status === 'booked' || (lesson.refund === 'pending' && key === 'reschedule'))
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const reason = String(data.get('reason') ?? '')
    const value = String(data.get('value') ?? '')
    if (await save((current) => updateLesson(current, lesson.id, action, reason, value), 'Lezione aggiornata.')) setEdit(false)
  }
  return <>
    <Link className="text-button" to="/admin/lezioni">Torna alle lezioni</Link>
    <section className="panel admin-form">
      <h2>{name} · {dateLabel(lesson.slot.slice(0, 10))} · {lesson.slot.slice(11)}</h2>
      <p>Piancastagnaio · Campo coperto · 60 minuti</p>
      <p>Stato: <strong>{statusLabels[lesson.status]}</strong>{lesson.promo && ' · Palla Break'}</p>
      <p>Pagamento: {lesson.method === 'credits' ? creditsLabel(lesson.wallet) + ' crediti' : lesson.method === 'payment' ? euro(lesson.paid) + ' simulati' : 'Lezione demo preesistente'}</p>
      <p>Rimborso: {refundLabels[lesson.refund]}</p>
      {lesson.notes && <p>{lesson.notes}</p>}
      {actions.length > 0 && !edit && <button className="action lime" type="button" onClick={() => { setEdit(true); setAction(actions[0]) }}>Modifica lezione</button>}
      {lesson.refund === 'pending' && <Link className="action outline" to={'/lezione/' + encodeURIComponent(lesson.id)}>Apri scelta rimborso dell’allievo</Link>}
    </section>
    {edit && <form className="panel admin-form" onSubmit={submit}>
      <h2>Modifica lezione</h2>
      <label>Azione<select value={action} onChange={(event) => {
        const value = actions.find((key) => key === event.target.value)
        if (value) setAction(value)
      }}>{actions.map((key) => <option key={key} value={key}>{lessonActions[key]}</option>)}</select></label>
      {action === 'details' && <label>Note della lezione<textarea name="value" rows={3} defaultValue={lesson.notes} maxLength={500}/></label>}
      {action === 'reschedule' && <label>Nuovo orario<select name="value" required>
        <option value="">Scegli una disponibilità ordinaria</option>
        {freeSlots(demo).filter(({ id }) => business(demo).breaks[id] === undefined).map(({ id, date, time }) =>
          <option value={id} key={id}>{dateLabel(date)} · {time}</option>)}
      </select></label>}
      {(action === 'weather' || action === 'teacher') && <p>{lesson.method === 'credits' ? 'Verranno restituiti i crediti originari.' : lesson.method === 'payment' ? 'L’allievo potrà scegliere il rimborso o concordare un nuovo orario.' : 'Lezione demo senza pagamento registrato.'}</p>}
      {action === 'student' && <p>La politica di rimborso per annullamenti dell’allievo è da definire. Verrà registrato l’annullamento.</p>}
      <label>Motivazione<textarea name="reason" rows={2} required maxLength={300}/></label>
      <button className="action" type="submit">Conferma modifica</button>
      <button className="text-button" type="button" onClick={() => setEdit(false)}>Annulla modifica</button>
    </form>}
    <section className="panel"><h2>Storico modifiche</h2>
      {lesson.history.length ? <ul className="admin-agenda">{lesson.history.map(({ date, action, reason, detail }, index) => <li key={index}>
        <div><strong>{date} · {action === 'refund' ? 'Rimborso' : lessonActions[action]}</strong><span>{reason}</span>{detail && <span>{detail}</span>}</div>
      </li>)}</ul> : <p>Nessuna modifica registrata.</p>}
    </section>
  </>
}

function Lessons({ demo, save, detail }: { demo: Demo; save: Save; detail?: string }) {
  const [filter, setFilter] = useState('all')
  const lessons = records(demo)
  const selected = lessons.find(({ id }) => id === detail)
  const names = demoStudents(demo)
  if (selected) return <LessonEditor key={selected.id} lesson={selected} demo={demo} save={save}/>
  return <div className="admin-calendar">
    <section className="panel">
      <h2>Prenotazioni e storico</h2>
      <label>Stato<select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">Tutti</option>
        {Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select></label>
      <ul className="admin-agenda">{[...lessons].filter(({ status }) => filter === 'all' || filter === status)
        .sort((a, b) => b.slot.localeCompare(a.slot)).map(({ id, slot, status, student, refund }) => <li key={id}>
          <div><strong>{dateLabel(slot.slice(0, 10))} · {slot.slice(11)}</strong>
            <span>{names.find(({ id }) => id === student)?.name} · {statusLabels[status]}{refund === 'pending' && ' · Rimborso da scegliere'}</span></div>
          <Link className="text-button" to={'/admin/lezioni/' + encodeURIComponent(id)}>Dettaglio</Link>
        </li>)}</ul>
    </section>
    <Students demo={demo} save={save}/>
  </div>
}

function safeRouteId(value?: string) {
  try { return value ? decodeURIComponent(value) : undefined }
  catch { return undefined }
}

export function Admin({ demo, setDemo }: DemoControls) {
  const { pathname } = useLocation()
  const [, , section, detail] = pathname.split('/')
  const transaction = useDemoSave(setDemo)
  const content = section === 'calendario' ? <VisualCalendar demo={demo} save={transaction.save}/>
    : section === 'lezioni' ? <Lessons demo={demo} save={transaction.save} detail={safeRouteId(detail)}/>
    : section === 'coach' ? <Coach demo={demo}/>
    : section === 'cassa' ? <Cash demo={demo} save={transaction.save}/>
    : <Home demo={demo}/>
  return <div className="has-bottom">
    <main className="admin" id="contenuto">
      <header className="admin-header">
        <div><p className="eyebrow">Area insegnante · Demo</p><h1>{navigation.find(({ to }) => to === '/admin/' + section)?.name ?? 'Gestione campo.'}</h1></div>
        <Link to="/allievo" className="action outline"><Icon name="home"/><span>Area allievo</span></Link>
      </header>
      {!section && <p>Dati dimostrativi salvati in questo browser. L’area è accessibile senza login.</p>}
      <Feedback feedback={transaction.feedback}/>
      {content}
    </main>
    <nav className="bottom" aria-label="Area insegnante">{navigation.map(({ name, to, icon }, index) =>
      <NavLink key={to} to={to} end={index === 0} onClick={transaction.clear}><Icon name={icon}/><span>{name}</span></NavLink>)}</nav>
  </div>
}
