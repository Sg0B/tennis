import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { business, buyProduct, creditsLabel, feeFor, productAvailable, productRemaining, quote, within, requestId, redeemGift, today, type Business } from './business'
import { adminState, balance, demoStudents, euro, updateDemo, type Demo, type Student } from './demo'
import { registerRefund, type Lesson } from './lessons'

export type DemoControls = { demo: Demo; setDemo: (value: Demo) => void }

export function useDemoSave(setDemo: DemoControls['setDemo']) {
  const running = useRef(false)
  const [pending, setPending] = useState(false)
  const [feedback, setFeedback] = useState({ message: '', error: false })
  async function save(change: (demo: Demo) => Demo, message: string) {
    if (running.current) return false
    running.current = true
    setPending(true)
    setFeedback({ message: '', error: false })
    try {
      setDemo(await updateDemo(change))
      setFeedback({ message, error: false })
      return true
    } catch (reason) {
      setFeedback({ message: reason instanceof Error ? reason.message : 'Operazione non riuscita.', error: true })
      return false
    } finally {
      running.current = false
      setPending(false)
    }
  }
  return { save, pending, feedback, clear: () => setFeedback({ message: '', error: false }) }
}

export function Feedback({ feedback }: { feedback: { message: string; error: boolean } }) {
  return feedback.message ? <p className="notice" role={feedback.error ? 'alert' : 'status'}>{feedback.message}</p> : null
}

export function StudentPicker({ demo, value, onChange, label = 'Acquirente' }: { demo: Demo; value: Student; onChange: (value: Student) => void; label?: string }) {
  const students = demoStudents(demo)
  return <label>{label}<select value={value} onChange={(event) => {
    const student = students.find(({ id }) => id === event.target.value)
    if (student) onChange(student.id)
  }}>{students.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}</select></label>
}

export function WalletCatalog({ demo }: { demo: Demo }) {
  const data = business(demo)
  const ordinary = adminState(demo).lesson
  const publicOffer = (code: Business['promotions'][number]) => !code.student && !code.disabled && within(today(), code.starts, code.ends)
    && (code.limit === undefined || data.sales.filter((sale) => sale.codes.includes(code.code)).length < code.limit)
  return <>
    <section className="panel"><h2>Saldo disponibile</h2><strong className="digits">{creditsLabel(balance(demo))} crediti</strong>
      <p>Equivalenti a {creditsLabel(Math.floor(balance(demo) * 100 / ordinary))} lezioni ordinarie · {creditsLabel(ordinary)} crediti per lezione.</p>
      <Link to="/movimenti" className="action outline">Storico movimenti</Link>
    </section>
    <section className="panel"><h2>Lezione singola</h2><p>{euro(ordinary)} o {creditsLabel(ordinary)} crediti · 60 minuti</p><Link className="action" to="/prenota">Vedi gli orari</Link></section>
    <section><h2>Pacchetti e promozioni</h2><div className="wallet-products">
      {data.products.filter((item) => demoStudents(demo).some(({ id }) => productAvailable(data, item, id))).map((item) => {
        const remaining = productRemaining(data, item)
        return <article className="panel" key={item.id}><h3>{item.name}</h3><p>{item.description}</p>
          <p><strong>{euro(item.price)} · {creditsLabel(item.units)} crediti</strong></p>
          {remaining !== undefined && <p>Disponibilità residua: {remaining}</p>}
          <Link className="action lime" to={'/acquista/' + item.id}>Scegli {item.name}</Link>
        </article>
      })}
    </div></section>
    {data.promotions.some((code) => publicOffer(code)) && <section className="panel"><h2>Codici pubblici</h2><ul className="lesson-list">
      {data.promotions.filter(publicOffer).map(({ code, kind, amount, target }) => <li key={code}><strong>{code}</strong> · {kind === 'percent' ? creditsLabel(amount) + '% di sconto' :
        kind === 'fixed' ? euro(amount) + ' di sconto' : creditsLabel(amount) + ' crediti bonus'} · {target === 'lesson' ? 'Lezioni ordinarie' : target === 'package' ? 'Pacchetti' : 'Lezioni ordinarie e pacchetti'}</li>)}
    </ul></section>}
  </>
}

export function WalletMoves({ data, details }: { data: Business; details?: Demo }) {
  return <ul className="admin-agenda">
    {[...data.moves].reverse().map(({ id, date, label, units, expires, value, student }) => <li key={id}>
      <div><strong>{label}</strong><span>{date}{expires && (expires < today() ? ' · Lotto scaduto' : ' · Scadenza ' + expires)}</span>
        {details && <span>{euro(value)} di valore economico{student && ' · ' + demoStudents(details).find(({ id }) => id === student)?.name}</span>}</div>
      <strong>{units > 0 ? '+' : ''}{creditsLabel(units)} crediti</strong>
    </li>)}
  </ul>
}

export function PackageCheckout({ demo, setDemo, id, invited }: DemoControls & { id: string; invited: boolean }) {
  const data = business(demo)
  const item = data.products.find((product) => product.id === id)
  const [student, setStudent] = useState<Student>(item?.recipient ?? 'marco')
  const [coupon, setCoupon] = useState('')
  const [receipt, setReceipt] = useState('')
  const { save, pending, feedback } = useDemoSave(setDemo)
  if (receipt) return <><p role="status">{receipt}</p><Link to="/crediti" className="action lime">Torna al wallet</Link></>
  if (!item || (item.visibility === 'private' && !invited)) return <p>Pacchetto non disponibile.</p>
  let total = item.price
  let bonus = 0
  let issue = ''
  try { ({ total, bonus } = quote(data, item.price, 'package', student, coupon, id)) }
  catch (reason) { issue = (reason as Error).message }
  const eligible = productAvailable(data, item, student, invited)
  return <form className="panel admin-form" onSubmit={async (event) => {
    event.preventDefault()
    if (!eligible || issue) return
    const request = requestId()
    if (await save((current) => ({ ...current, business: buyProduct(business(current), id, student, request, coupon, invited, { total, units: item.units + bonus }) }), 'Acquisto simulato.')) {
      setReceipt(`Pagamento simulato di ${euro(total)}. Accreditati ${creditsLabel(item.units + bonus)} crediti.`)
    }
  }}>
    <h2>{item.name}</h2><p>{item.description}</p>
    <StudentPicker demo={demo} value={student} onChange={setStudent}/>
    <label>Codice promozionale (facoltativo)<input value={coupon} onChange={(event) => setCoupon(event.target.value)} maxLength={100}/></label>
    {issue && <p role="status">{issue}</p>}
    <p><strong>{euro(total)} · {creditsLabel(item.units + bonus)} crediti</strong></p>
    {item.expiry && <p>Crediti utilizzabili fino al {item.expiry} incluso.</p>}
    {!eligible && <p>Offerta esaurita, scaduta o non disponibile per questo profilo.</p>}
    <button className="action" disabled={pending || !eligible || !!issue}>Simula acquisto</button>
    <Feedback feedback={feedback}/>
  </form>
}

export function RefundChoice({ demo, setDemo, lesson }: DemoControls & { lesson: Lesson }) {
  const data = business(demo)
  const [choice, setChoice] = useState<'money' | 'wallet'>()
  const { save, pending, feedback } = useDemoSave(setDemo)
  const units = lesson.promo ? Math.min(lesson.ordinary, Math.round(lesson.paid * (100 + data.settings.refundBonus) / 100)) : lesson.paid
  return <form className="panel admin-form" onSubmit={(event) => {
    event.preventDefault()
    if (choice) void save((current) => registerRefund(current, lesson.id, choice), 'Rimborso simulato registrato.')
  }}>
    <h2>Scegli il rimborso</h2>
    <label className="option"><input type="radio" name="refund" checked={choice === 'money'} onChange={() => setChoice('money')}/>Metodo originale · {euro(lesson.paid)}</label>
    <label className="option"><input type="radio" name="refund" checked={choice === 'wallet'} onChange={() => setChoice('wallet')}/>Wallet · {creditsLabel(units)} crediti</label>
    <p>Per riprogrammare, accordati con l’insegnante prima di scegliere il rimborso.</p>
    <button className="action" disabled={!choice || pending}>Conferma rimborso demo</button>
    <Feedback feedback={feedback}/>
  </form>
}

export function StudentGift({ demo, setDemo }: DemoControls) {
  const settings = adminState(demo)
  const [student, setStudent] = useState<Student>('marco')
  const [code, setCode] = useState('')
  const { save, pending, feedback } = useDemoSave(setDemo)
  async function buy() {
    const token = 'CAMPO-' + requestId().slice(0, 8).toUpperCase()
    await save((current) => {
      const currentSettings = adminState(current)
      if (!currentSettings.giftVisible || currentSettings.gift !== settings.gift || currentSettings.lesson !== settings.lesson) {
        throw new Error('La formula è cambiata. Controlla il prezzo prima di riprovare.')
      }
      const data = business(current)
      return { ...current, business: { ...data,
        gifts: [...data.gifts, { code: token, units: settings.lesson, value: settings.gift }],
        sales: [...data.sales, { id: token, date: today(), kind: 'gift', student, codes: [], price: settings.gift,
          fee: feeFor(data, settings.gift), units: settings.lesson }],
      } }
    }, 'Acquisto demo completato. Codice: ' + token)
  }
  function redeem(event: FormEvent) {
    event.preventDefault()
    void save((current) => ({ ...current, business: redeemGift(business(current), code, student) }), 'Crediti accreditati alla famiglia del beneficiario.')
  }
  return <section className="panel admin-form">
    <h2>Gift card demo</h2>
    <StudentPicker demo={demo} value={student} onChange={setStudent} label="Profilo demo"/>
    {settings.giftVisible && <button className="action" type="button" disabled={pending} onClick={buy}>Simula acquisto · {euro(settings.gift)}</button>}
    <form className="admin-form" onSubmit={redeem}><label>Codice regalo<input required value={code} onChange={(event) => setCode(event.target.value)}/></label>
      <button className="action outline" disabled={pending}>Riscatta nel wallet</button>
    </form>
    <Feedback feedback={feedback}/>
  </section>
}
