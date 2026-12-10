import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { adminState, balance, demoStudents, euro, type Demo, type Student } from './demo'
import { business, creditsLabel, economicBalance, margin, moneyInput, productRemaining, requestId, spend, today, type Business, type Product, type Promotion } from './business'
import { economics, records } from './lessons'
import { StudentPicker, WalletMoves } from './student-commerce'

export type Save = (change: (demo: Demo) => Demo, message: string) => Promise<boolean>
const tabs = ['Riepilogo', 'Movimenti', 'Tariffe', 'Pacchetti', 'Promozioni', 'Gift card', 'Wallet', 'Costi e impostazioni'] as const
const optional = (form: FormData, key: string) => String(form.get(key) ?? '').trim() || undefined
const integer = (form: FormData, key: string) => {
  const value = optional(form, key)
  if (!value) return undefined
  const amount = Number(value)
  if (!Number.isSafeInteger(amount) || amount < 1) throw new Error('I limiti devono essere interi positivi.')
  return amount
}

function Form({ children, title, submit, label = 'Salva' }: {
  children: ReactNode; title: string; submit: (data: FormData) => void; label?: string
}) {
  function handle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    submit(new FormData(event.currentTarget))
  }
  return <form className="panel admin-form" onSubmit={handle}>
    <h2>{title}</h2>{children}<button className="action" type="submit">{label}</button>
  </form>
}

function Amount({ name, label, value, min = 0 }: { name: string; label: string; value?: number; min?: number }) {
  return <label>{label}<input type="number" step=".01" min={min} max="1000000" name={name} defaultValue={value} required/></label>
}

function Dates({ starts, ends }: { starts?: string; ends?: string }) {
  return <div className="admin-fields"><label>Disponibile dal<input type="date" name="starts" defaultValue={starts}/></label>
    <label>Disponibile fino al<input type="date" name="ends" defaultValue={ends}/></label></div>
}

function windowFrom(form: FormData) {
  const starts = optional(form, 'starts')
  const ends = optional(form, 'ends')
  if (starts && ends && starts > ends) throw new Error('La data di fine precede l’inizio.')
  return { starts, ends }
}

function Limits({ limit, perUser }: { limit?: number; perUser?: number }) {
  return <div className="admin-fields">
    <label>Limite totale<input type="number" min="1" step="1" name="limit" defaultValue={limit}/></label>
    <label>Limite per profilo<input type="number" min="1" step="1" name="perUser" defaultValue={perUser}/></label>
  </div>
}

function Recipient({ demo, value }: { demo: Demo; value?: Student }) {
  return <label>Destinatario demo<select name="student" defaultValue={value ?? ''}>
    <option value="">Qualsiasi profilo</option>{demoStudents(demo).map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
  </select></label>
}

function selectStudent(data: FormData): Student | undefined {
  const value = data.get('student')
  return value === 'marco' || value === 'giulia' ? value : undefined
}

function Cards({ entries }: { entries: [string, string | number][] }) {
  return <dl className="admin-stats">{entries.map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
}

function Summary({ demo }: { demo: Demo }) {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState(today)
  const data = business(demo)
  const totals = economics(demo, from, to)
  const active = records(demo).filter(({ status }) => status === 'booked')
  const future = Math.round(balance(demo) / adminState(demo).lesson * data.settings.court) + active.reduce((sum, lesson) => sum + lesson.court, 0)
  return <>
    <div className="admin-fields"><label>Dal<input type="date" value={from} onChange={(event) => setFrom(event.target.value)}/></label>
      <label>Al<input type="date" value={to} onChange={(event) => setTo(event.target.value)}/></label></div>
    <h2>Liquidità nel periodo</h2>
    <Cards entries={[['Incassi lordi', euro(totals.gross)], ['Rimborsi monetari', euro(totals.returned)], ['Incassi al netto dei rimborsi', euro(totals.gross - totals.returned)], ['Commissioni, anche su rimborsi', euro(totals.fees)]]}/>
    <h2>Lezioni svolte e marginalità</h2>
    <Cards entries={[['Lezioni effettuate', totals.completed], ['Ricavi attribuiti alle lezioni svolte', euro(totals.revenue)], ['Costi del campo', euro(totals.court)],
      ['Altri costi', euro(totals.expenses)], ['Margine operativo stimato', euro(totals.operating)],
      ['Ricavo medio orario', euro(totals.completed ? Math.round(totals.revenue / totals.completed) : 0)],
      ['Margine medio orario', euro(totals.completed ? Math.round(totals.operating / totals.completed) : 0)]]}/>
    <p>Il margine operativo demo include i costi e le commissioni del periodo. Il calcolo fiscale resta fuori dal prototipo.</p>
    <h2>Crediti e impegni</h2>
    <Cards entries={[['Crediti erogati nel periodo', creditsLabel(totals.issued)], ['Crediti consumati nel periodo', creditsLabel(totals.spent)],
      ['Crediti disponibili oggi', creditsLabel(balance(demo))], ['Valore economico residuo oggi', euro(economicBalance(data))],
      ['Costo futuro stimato del campo', euro(future)]]}/>
  </>
}

function Transactions({ data }: { data: Business }) {
  return <section className="panel"><h2>Incassi e rimborsi</h2>
    {data.sales.length || data.refunds.length ? <ul className="admin-agenda">
      {[...data.sales.map((sale) => ({ id: sale.id, date: sale.date, label: sale.name ?? (sale.kind === 'gift' ? 'Gift card' : 'Lezione'), value: sale.price, fee: sale.fee })),
        ...data.refunds.map((refund) => ({ id: refund.id, date: refund.date, label: 'Rimborso monetario', value: -refund.amount, fee: 0 }))]
        .sort((a, b) => b.date.localeCompare(a.date)).map(({ id, date, label, value, fee }) => <li key={id}>
          <div><strong>{label}</strong><span>{date} · Commissione {euro(fee)}</span></div><strong>{euro(value)}</strong>
        </li>)}
    </ul> : <p>Nessun movimento di cassa.</p>}
  </section>
}

function Rates({ demo, save }: { demo: Demo; save: Save }) {
  const admin = adminState(demo)
  return <Form title="Tariffe" submit={(form) => void save((current) => {
    const lesson = moneyInput(form.get('lesson'))
    const gift = moneyInput(form.get('gift'))
    if (lesson <= 0 || gift <= 0) throw new Error('Le tariffe devono essere positive.')
    return { ...current, admin: { ...adminState(current), lesson, gift, giftVisible: form.has('giftVisible') } }
  }, 'Tariffe aggiornate.')}>
    <Amount name="lesson" label="Lezione ordinaria (€ e crediti)" value={admin.lesson / 100} min={.01}/>
    <Amount name="gift" label="Gift card da una lezione (€)" value={admin.gift / 100} min={.01}/>
    <label className="option"><input type="checkbox" name="giftVisible" defaultChecked={admin.giftVisible}/>Mostra la gift card</label>
  </Form>
}

export function MarginPreview({ data, price, units, ordinary }: { data: Business; price: number; units: number; ordinary: number }) {
  const preview = margin(data, price, units, ordinary)
  return <div className="notice">
    <p>{creditsLabel(Math.round(preview.lessons * 100))} lezioni equivalenti · Costo allievo {euro(preview.effective)}/ora</p>
    <p>Commissione {euro(preview.fee)} · Campo {euro(Math.round(preview.lessons * data.settings.court))}</p>
    <p>Margine stimato <strong>{euro(preview.result)}</strong> · {euro(preview.hourly)}/ora</p>
    {preview.hourly < data.settings.minMargin && <p><strong>Sotto la soglia di marginalità.</strong></p>}
  </div>
}

function ProductEditor({ demo, save, item, close }: { demo: Demo; save: Save; item?: Product; close: () => void }) {
  const [price, setPrice] = useState(item?.price ?? 25000)
  const [units, setUnits] = useState(item?.units ?? 30000)
  const data = business(demo)
  const ordinary = adminState(demo).lesson
  const updatePreview = (form: HTMLFormElement) => {
    const values = new FormData(form)
    try { setPrice(moneyInput(values.get('price'))); setUnits(moneyInput(values.get('units'))) }
    catch { /* An incomplete field keeps the last valid simulation. */ }
  }
  return <div onChange={(event) => {
    if (event.target instanceof HTMLInputElement && event.target.form) updatePreview(event.target.form)
  }}>
    <Form title={item ? 'Modifica pacchetto' : 'Nuovo pacchetto'} submit={(form) => {
      const id = item?.id ?? requestId()
      void save((current) => {
        const name = optional(form, 'name')
        const price = moneyInput(form.get('price'))
        const units = moneyInput(form.get('units'))
        if (!name || price < 1 || units < 1) throw new Error('Compila nome, prezzo e crediti.')
        const visibility = form.get('visibility') === 'private' ? 'private' : 'public'
        const recipient = visibility === 'private' ? selectStudent(form) : undefined
        const data = business(current)
        const entry: Product = { id, name, description: optional(form, 'description') ?? '', price, units,
          expiry: optional(form, 'expiry'), ...windowFrom(form), limit: integer(form, 'limit'), perUser: integer(form, 'perUser'),
          visibility, recipient, active: form.has('active') }
        return { ...current, business: { ...data, products: [...data.products.filter((item) => item.id !== id), entry] } }
      }, 'Pacchetto salvato.').then((ok) => { if (ok) close() })
    }}>
      <label>Nome<input name="name" required maxLength={70} defaultValue={item?.name}/></label>
      <label>Descrizione<textarea name="description" rows={2} maxLength={300} defaultValue={item?.description}/></label>
      <div className="admin-fields"><Amount name="price" label="Prezzo (€)" value={price / 100} min={.01}/><Amount name="units" label="Crediti" value={units / 100} min={.01}/></div>
      <p>Crediti bonus: {creditsLabel(Math.max(0, units - price))} · Risparmio: {units ? Math.round((1 - price / units) * 100) : 0}%</p>
      <MarginPreview data={data} price={price} units={units} ordinary={ordinary}/>
      <Dates starts={item?.starts} ends={item?.ends}/>
      <label>Scadenza crediti<input type="date" name="expiry" defaultValue={item?.expiry}/></label>
      <Limits limit={item?.limit} perUser={item?.perUser}/>
      <label>Visibilità<select name="visibility" defaultValue={item?.visibility ?? 'public'}><option value="public">Pubblica</option><option value="private">Solo link d’invito</option></select></label>
      <Recipient demo={demo} value={item?.recipient}/>
      <label className="option"><input type="checkbox" name="active" defaultChecked={item?.active ?? true}/>Attivo</label>
      <button className="text-button" type="button" onClick={close}>Annulla modifica</button>
    </Form>
  </div>
}

function Packages({ demo, save }: { demo: Demo; save: Save }) {
  const [edit, setEdit] = useState('')
  const data = business(demo)
  return <>
    <button className="action lime" onClick={() => setEdit('new')}>Crea pacchetto o offerta privata</button>
    {edit && <ProductEditor key={edit} demo={demo} save={save} item={data.products.find(({ id }) => id === edit)} close={() => setEdit('')}/>}
    <div className="wallet-products">{data.products.map((item) => <article className="panel admin-form" key={item.id}>
      <h2>{item.name}</h2><p>{euro(item.price)} · {creditsLabel(item.units)} crediti</p>
      <p>{item.active ? 'Attivo' : 'Disattivato'} · {item.visibility === 'public' ? 'Pubblico' : 'Su invito'}{item.limit !== undefined && ' · Residui: ' + productRemaining(data, item)}</p>
      {item.visibility === 'private' && <Link to={'/invito/' + item.id}>Apri link d’invito demo</Link>}
      <button type="button" className="text-button" onClick={() => setEdit(item.id)}>Modifica {item.name}</button>
    </article>)}</div>
  </>
}

function Promotions({ demo, save }: { demo: Demo; save: Save }) {
  const data = business(demo)
  const ordinary = adminState(demo).lesson
  const [kind, setKind] = useState<Promotion['kind']>('percent')
  const [amount, setAmount] = useState('')
  const [simulation, setSimulation] = useState('')
  const product = data.products.find(({ id }) => id === simulation)
  const base = product?.price ?? ordinary
  const value = Math.max(0, Number(amount.replace(',', '.')) || 0)
  const projected = Math.max(0, base - (kind === 'percent' ? Math.round(base * value / 100) : kind === 'fixed' ? Math.round(value * 100) : 0))
  const units = (product?.units ?? ordinary) + (kind === 'bonus' ? Math.round(value * 100) : 0)
  return <>
    <Form title="Nuovo codice promozionale" submit={(form) => void save((current) => {
      const code = optional(form, 'code')?.toUpperCase()
      const currentData = business(current)
      if (!code || !/^[A-Z0-9-]{3,30}$/.test(code) || currentData.promotions.some((item) => item.code === code)) throw new Error('Scegli un codice univoco di 3–30 caratteri.')
      const amount = moneyInput(form.get('amount'))
      if (!amount || (kind === 'percent' && amount > 10000)) throw new Error('Imposta uno sconto o un bonus valido.')
      const product = optional(form, 'product')
      const target = form.get('target')
      const promotion: Promotion = { code, kind, amount, ...windowFrom(form), student: selectStudent(form),
        minimum: moneyInput(form.get('minimum')), limit: integer(form, 'limit'), perUser: integer(form, 'perUser'),
        newOnly: form.has('newOnly'), firstOnly: form.has('firstOnly'), stack: form.has('stack'),
        target: product || target === 'package' ? 'package' : target === 'lesson' ? 'lesson' : 'any', product }
      return { ...current, business: { ...currentData, promotions: [...currentData.promotions, promotion] } }
    }, 'Codice creato.')}>
      <label>Codice<input name="code" required maxLength={30}/></label>
      <label>Tipo<select value={kind} onChange={(event) => {
        const value = event.target.value
        if (value === 'percent' || value === 'fixed' || value === 'bonus') setKind(value)
      }}><option value="percent">Sconto percentuale</option><option value="fixed">Sconto in euro</option><option value="bonus">Crediti bonus</option></select></label>
      <label>{kind === 'percent' ? 'Sconto (%)' : kind === 'fixed' ? 'Sconto (€)' : 'Crediti bonus'}<input name="amount" type="number" min=".01" step=".01" required value={amount} onChange={(event) => setAmount(event.target.value)}/></label>
      <Amount name="minimum" label="Acquisto minimo (€)" value={0}/>
      <label>Applicabile a<select name="target"><option value="any">Pacchetti e lezioni dirette</option><option value="lesson">Lezioni dirette</option><option value="package">Pacchetti</option></select></label>
      <label>Pacchetto specifico<select name="product" value={simulation} onChange={(event) => setSimulation(event.target.value)}>
        <option value="">Nessuno</option>{data.products.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</select></label>
      <Recipient demo={demo}/><Dates/><Limits/>
      <label className="option"><input type="checkbox" name="newOnly"/>Solo nuovi profili demo</label>
      <label className="option"><input type="checkbox" name="firstOnly"/>Solo primo acquisto</label>
      <label className="option"><input type="checkbox" name="stack"/>Cumulabile con altri codici cumulabili</label>
      <p>Simulazione con {product?.name ?? 'una lezione ordinaria pagata direttamente'}.</p>
      <MarginPreview data={data} price={projected} units={units} ordinary={ordinary}/>
    </Form>
    <section className="panel"><h2>Codici registrati</h2><ul className="admin-agenda">
      {data.promotions.map(({ code, limit, target, disabled }) => <li key={code}><div><strong>{code}</strong><span>{target === 'any' ? 'Lezioni e pacchetti' : target === 'lesson' ? 'Lezioni' : 'Pacchetti'}</span></div>
        <div><span>{data.sales.filter(({ codes }) => codes.includes(code)).length}{limit && ' / ' + limit} utilizzi</span>
          <button type="button" className="text-button" onClick={() => void save((current) => {
            const data = business(current)
            return { ...current, business: { ...data, promotions: data.promotions.map((item) =>
              item.code === code ? { ...item, disabled: !item.disabled } : item) } }
          }, 'Stato promozione aggiornato.')}>{disabled ? 'Riattiva' : 'Disattiva'}</button></div></li>)}
    </ul></section>
  </>
}

function Wallet({ demo, save }: { demo: Demo; save: Save }) {
  const [student, setStudent] = useState<Student>('marco')
  return <>
    <Form title="Registra un movimento wallet" submit={(form) => {
      const id = requestId()
      void save((current) => {
        const data = business(current)
        const units = moneyInput(form.get('units'))
        const label = optional(form, 'reason')
        if (!units || !label) throw new Error('Inserisci quantità positiva e motivazione.')
        if (form.get('operation') === 'debit') {
          const debited = spend(data, units, id, label, student)
          return { ...current, business: { ...debited, moves: debited.moves.map((move) => move.id === id ? { ...move, kind: 'adjustment' } : move) } }
        }
        return { ...current, business: { ...data, moves: [...data.moves, {
          id, kind: 'gift', units, value: 0, date: today(), label, student,
        }] } }
      }, 'Movimento wallet registrato.')
    }}>
      <label>Operazione<select name="operation"><option value="gift">Crediti omaggio</option><option value="debit">Rettifica in diminuzione</option></select></label>
      <StudentPicker demo={demo} value={student} onChange={setStudent} label="Beneficiario"/>
      <Amount name="units" label="Crediti" min={.01}/>
      <label>Motivazione<input name="reason" required maxLength={120}/></label>
    </Form>
    <section className="panel"><h2>Registro wallet</h2><p>{creditsLabel(balance(demo))} crediti disponibili.</p><WalletMoves data={business(demo)} details={demo}/></section>
  </>
}

function Costs({ demo, save }: { demo: Demo; save: Save }) {
  const data = business(demo)
  const { settings } = data
  return <div className="admin-calendar">
    <Form title="Impostazioni economiche" submit={(form) => void save((current) => {
      const data = business(current)
      const feeRate = moneyInput(form.get('feeRate')) / 100
      const refundBonus = moneyInput(form.get('refundBonus')) / 100
      if (feeRate > 100 || refundBonus > 100) throw new Error('Usa percentuali tra 0 e 100.')
      return { ...current, business: { ...data, settings: {
        court: moneyInput(form.get('court')), feeRate, feeFixed: moneyInput(form.get('fixed')),
        minMargin: moneyInput(form.get('minimum')), refundBonus, studentPolicy: optional(form, 'policy') ?? '',
      } } }
    }, 'Impostazioni salvate.')}>
      <Amount name="court" label="Campo per ora (€)" value={settings.court / 100}/>
      <Amount name="feeRate" label="Commissione percentuale stimata" value={settings.feeRate}/>
      <Amount name="fixed" label="Commissione fissa stimata (€)" value={settings.feeFixed / 100}/>
      <Amount name="minimum" label="Margine orario minimo (€)" value={settings.minMargin / 100}/>
      <Amount name="refundBonus" label="Bonus rimborso Palla Break (%), 0 per disattivare" value={settings.refundBonus}/>
      <label>Bozza politica annullamenti allievo<textarea name="policy" rows={3} maxLength={500} defaultValue={settings.studentPolicy}/></label>
    </Form>
    <div><Form title="Registra altro costo" submit={(form) => {
      const id = requestId()
      void save((current) => {
        const data = business(current)
        const label = optional(form, 'label')
        const category = optional(form, 'category')
        const date = optional(form, 'date')
        const amount = moneyInput(form.get('value'))
        if (!label || !category || !date || !amount) throw new Error('Compila i dati del costo.')
        return { ...current, business: { ...data, expenses: [...data.expenses, {
          id, label, category, date, amount, lesson: optional(form, 'lesson'), recurring: form.has('recurring'),
        }] } }
      }, 'Costo registrato.')
    }}>
      <label>Categoria<input name="category" required maxLength={50}/></label>
      <label>Descrizione<input name="label" required maxLength={100}/></label>
      <Amount name="value" label="Importo (€)" min={.01}/>
      <label>Data<input name="date" type="date" required defaultValue={today()}/></label>
      <label>Lezione associata<select name="lesson"><option value="">Nessuna</option>
        {records(demo).map(({ id, slot }) => <option key={id} value={id}>{slot.replace('T', ' ')}</option>)}</select></label>
      <label className="option"><input name="recurring" type="checkbox"/>Ripeti ogni mese</label>
    </Form>
    <section className="panel"><h2>Costi registrati</h2><ul className="admin-agenda">{data.expenses.map(({ id, category, label, amount, date, recurring }) => <li key={id}>
      <div><strong>{label}</strong><span>{category} · {date}{recurring && ' · Mensile'}</span></div><strong>{euro(amount)}</strong>
    </li>)}</ul></section></div>
  </div>
}

export function Cash({ demo, save }: { demo: Demo; save: Save }) {
  const [tab, setTab] = useState<typeof tabs[number]>('Riepilogo')
  const data = business(demo)
  const content: Record<typeof tabs[number], ReactNode> = {
    Riepilogo: <Summary demo={demo}/>, Movimenti: <Transactions data={data}/>,
    Tariffe: <Rates demo={demo} save={save}/>, Pacchetti: <Packages demo={demo} save={save}/>,
    Promozioni: <Promotions demo={demo} save={save}/>, Wallet: <Wallet demo={demo} save={save}/>,
    'Costi e impostazioni': <Costs demo={demo} save={save}/>,
    'Gift card': <section className="panel"><h2>Gift card demo emesse</h2><p>Le gift card accreditano crediti quando il beneficiario le riscatta.</p>
      <p><Link to="/gift-card">Apri il flusso allievo</Link></p>
      <ul className="admin-agenda">{data.gifts.map(({ code, units, claimed }) => <li key={code}><div><strong>{code}</strong>
        <span>{claimed ? 'Riscattata da ' + demoStudents(demo).find(({ id }) => id === claimed)?.name : 'Da riscattare'}</span></div><strong>{creditsLabel(units)} crediti</strong></li>)}</ul></section>,
  }
  return <><nav className="admin-nav scroll-tabs" aria-label="Sezioni cassa">{tabs.map((name) =>
    <button type="button" key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>)}</nav>{content[tab]}</>
}
