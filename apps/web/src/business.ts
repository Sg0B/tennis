import type { Demo, Student } from './demo'

export const demoDay = '2026-12-10'
export function requestId() {
  const values = crypto.getRandomValues(new Uint32Array(4))
  return Array.from(values, (part) => part.toString(16).padStart(8, '0')).join('')
}
export const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(new Date())
export const creditsLabel = (units: number) => new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2 }).format(units / 100)
export const moneyInput = (value: FormDataEntryValue | null) => {
  const match = /^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(String(value ?? '').trim())
  if (!match) throw new Error('Inserisci un importo con al massimo due decimali.')
  return Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'))
}

export type Lot = { parent: string; units: number; value: number; expires?: string }
export type Move = {
  id: string; date: string; label: string; kind: 'purchase' | 'bonus' | 'gift' | 'refund' | 'spend' | 'adjustment'
  units: number; value: number; expires?: string; parts?: Lot[]; student?: Student
}
export type Product = {
  id: string; name: string; description: string; price: number; units: number
  expiry?: string; starts?: string; ends?: string; limit?: number; perUser?: number
  visibility: 'public' | 'private'; recipient?: Student; active: boolean
}
export type Promotion = {
  code: string; kind: 'percent' | 'fixed' | 'bonus'; amount: number
  student?: Student; newOnly: boolean; firstOnly: boolean; minimum: number
  starts?: string; ends?: string; limit?: number; perUser?: number; stack: boolean
  target: 'lesson' | 'package' | 'any'; product?: string; disabled?: boolean
}
export type Sale = {
  id: string; date: string; kind: 'package' | 'lesson' | 'gift'; student: Student
  product?: string; price: number; fee: number; codes: string[]; name?: string; units?: number
}
export type Expense = { id: string; category: string; label: string; amount: number; date: string; lesson?: string; recurring: boolean }
export type GiftCard = { code: string; units: number; value: number; claimed?: Student }
export type Business = {
  moves: Move[]; products: Product[]; promotions: Promotion[]; sales: Sale[]
  refunds: { id: string; sale: string; amount: number; date: string }[]
  breaks: Record<string, number>; gifts: GiftCard[]; expenses: Expense[]
  settings: { court: number; feeRate: number; feeFixed: number; minMargin: number; refundBonus: number; studentPolicy: string }
}

const seedProducts: Product[] = [
  ['warm-up', 'Warm Up', 8500, 9000], ['rally', 'Rally', 13500, 15000],
  ['performance', 'Performance', 25000, 30000], ['grand-slam', 'Grand Slam', 46000, 60000],
].map(([id, name, price, units]) => ({
  id: String(id), name: String(name), price: Number(price), units: Number(units),
  description: 'Crediti per le lezioni ordinarie.', active: true, visibility: 'public',
}))

export function business(demo: Demo): Business {
  return demo.business ?? {
    moves: [{ id: 'initial', date: demoDay, label: 'Saldo demo iniziale', kind: 'gift', units: 9000, value: 0 }],
    products: seedProducts, promotions: [], sales: [], refunds: [], breaks: { '2026-12-11T17:00': 16.67 },
    gifts: [], expenses: [], settings: { court: 500, feeRate: 1.5, feeFixed: 25, minMargin: 1000, refundBonus: 10, studentPolicy: '' },
  }
}

export function remainingLots(data: Business, date = today(), includeExpired = false) {
  const lots = new Map<string, Lot>()
  for (const move of data.moves) {
    if (move.units > 0) {
      const additions = move.parts?.length ? move.parts : [{ parent: move.id, units: move.units, value: move.value, expires: move.expires }]
      for (const part of additions) {
        const previous = lots.get(part.parent)
        lots.set(part.parent, { ...part, units: (previous?.units ?? 0) + part.units, value: (previous?.value ?? 0) + part.value })
      }
    } else for (const part of move.parts ?? []) {
      const lot = lots.get(part.parent)
      if (lot) { lot.units -= part.units; lot.value -= part.value }
    }
  }
  return [...lots.values()].filter((lot) => lot.units > 0 && (includeExpired || !lot.expires || lot.expires >= date))
}

export function expireLots(data: Business, date = today()): Business {
  const expired = remainingLots(data, date, true).filter((lot) => lot.expires && lot.expires < date)
  if (!expired.length) return data
  const moves: Move[] = expired.map((lot) => ({
    id: 'expired:' + lot.parent + ':' + data.moves.length, label: 'Scadenza crediti', date: lot.expires!,
    kind: 'adjustment', units: -lot.units, value: -lot.value, parts: [lot],
  }))
  return { ...data, moves: [...data.moves, ...moves] }
}

export const walletBalance = (data: Business, date = today()) => remainingLots(data, date).reduce((sum, lot) => sum + lot.units, 0)
export const economicBalance = (data: Business) => remainingLots(data).reduce((sum, lot) => sum + lot.value, 0)
export const feeFor = (data: Business, price: number) => price > 0 ? Math.round(price * data.settings.feeRate / 100) + data.settings.feeFixed : 0
export const breakPrice = (ordinary: number, discount: number) => Math.round(ordinary * (100 - discount) / 100)
export const refundUnits = (paid: number, ordinary: number, bonus: number) => Math.min(ordinary, Math.round(paid * (100 + bonus) / 100))

export function spend(data: Business, units: number, id: string, label: string, student: Student, date = today()) {
  if (!Number.isSafeInteger(units) || units < 1 || data.moves.some((move) => move.id === id)) throw new Error('Movimento non valido o già registrato.')
  let needed = units
  const parts: Lot[] = []
  const lots = remainingLots(data, date).sort((a, b) => (a.expires ?? '9999').localeCompare(b.expires ?? '9999'))
  for (const lot of lots) {
    const amount = Math.min(needed, lot.units)
    if (!amount) break
    parts.push({ ...lot, units: amount, value: Math.round(lot.value * amount / lot.units) })
    needed -= amount
  }
  if (needed) throw new Error('Crediti insufficienti. Puoi scegliere il pagamento diretto.')
  const move: Move = { id, date, kind: 'spend', label, units: -units, value: -parts.reduce((sum, lot) => sum + lot.value, 0), parts, student }
  return { ...data, moves: [...data.moves, move] }
}

export function restore(data: Business, debit: string, date = today()) {
  const move = data.moves.find(({ id, kind }) => id === debit && kind === 'spend')
  if (!move || data.moves.some(({ id }) => id === 'refund:' + debit)) throw new Error('Questo movimento è già stato rimborsato o non esiste.')
  const refund: Move = { ...move, id: 'refund:' + debit, date, kind: 'refund', label: 'Restituzione crediti lezione', units: -move.units, value: -move.value }
  return { ...data, moves: [...data.moves, refund] }
}

export const within = (date: string, starts?: string, ends?: string) => (!starts || starts <= date) && (!ends || ends >= date)

export function productRemaining(data: Business, product: Product) {
  return product.limit === undefined ? undefined : Math.max(0, product.limit - data.sales.filter(({ product: id }) => id === product.id).length)
}

export function productAvailable(data: Business, product: Product, student: Student, invited = false, date = today()) {
  return product.active && (product.visibility === 'public' || invited) && (!product.recipient || product.recipient === student) &&
    within(date, product.starts, product.ends) && (!product.expiry || product.expiry >= date) &&
    productRemaining(data, product) !== 0 &&
    (product.perUser === undefined || data.sales.filter(({ product: id, student: buyer }) => id === product.id && buyer === student).length < product.perUser)
}

export function quote(data: Business, price: number, target: 'lesson' | 'package', student: Student, raw = '', product?: string, date = today()) {
  const codes = raw.toUpperCase().trim().split(/[ ,]+/).filter(Boolean)
  if (new Set(codes).size !== codes.length) throw new Error('Un codice può essere applicato una sola volta.')
  const previous = data.sales.filter((sale) => sale.student === student)
  const promos = codes.map((code) => {
    const promo = data.promotions.find((item) => item.code === code)
    if (!promo || promo.disabled || (promo.target !== 'any' && promo.target !== target) || (promo.product && promo.product !== product) ||
        (promo.student && promo.student !== student) || price < promo.minimum || !within(date, promo.starts, promo.ends) ||
        (promo.firstOnly && previous.length > 0) || (promo.newOnly && (previous.length > 0 || student === 'marco')) ||
        (promo.limit !== undefined && data.sales.filter((sale) => sale.codes.includes(code)).length >= promo.limit) ||
        (promo.perUser !== undefined && previous.filter((sale) => sale.codes.includes(code)).length >= promo.perUser)) {
      throw new Error('Codice non valido per questo acquisto: ' + code)
    }
    return promo
  })
  if (promos.length > 1 && promos.some(({ stack }) => !stack)) throw new Error('Questi codici non sono cumulabili.')
  let total = price
  let bonus = 0
  for (const promo of promos) {
    if (promo.kind === 'bonus') bonus += promo.amount
    else total = Math.max(0, total - (promo.kind === 'fixed' ? promo.amount : Math.round(total * promo.amount / 10000)))
  }
  return { total, bonus, codes }
}

export function buyProduct(data: Business, id: string, student: Student, request: string, raw = '', invited = false, expected?: number | { total: number; units: number }, date = today()) {
  if (data.sales.some((sale) => sale.id === request)) throw new Error('Acquisto già registrato.')
  const product = data.products.find((item) => item.id === id)
  if (!product || !productAvailable(data, product, student, invited, date)) throw new Error('Pacchetto non disponibile.')
  const { total, bonus, codes } = quote(data, product.price, 'package', student, raw, id, date)
  const changed = typeof expected === 'number' ? expected !== total
    : expected && (expected.total !== total || expected.units !== product.units + bonus)
  if (changed) throw new Error('Le condizioni del pacchetto sono cambiate. Controlla il riepilogo.')
  const purchased = Math.min(total, product.units)
  const moves: Move[] = []
  if (purchased) moves.push({ id: request, date, label: product.name, kind: 'purchase', units: purchased, value: total, expires: product.expiry, student })
  const extra = product.units - purchased + bonus
  if (extra) moves.push({ id: request + ':bonus', date, label: 'Bonus · ' + product.name, kind: 'bonus', units: extra, value: 0, expires: product.expiry, student })
  return { ...data, moves: [...data.moves, ...moves], sales: [...data.sales, {
    id: request, date, student, kind: 'package' as const, product: id, name: product.name,
    price: total, fee: feeFor(data, total), units: product.units + bonus, codes,
  }] }
}

export function margin(data: Business, price: number, units: number, ordinary: number) {
  const lessons = ordinary > 0 ? units / ordinary : 0
  const fee = feeFor(data, price)
  const result = Math.round(price - fee - lessons * data.settings.court)
  return { lessons, fee, result, hourly: lessons ? Math.round(result / lessons) : 0, effective: lessons ? Math.round(price / lessons) : 0 }
}

export function redeemGift(data: Business, raw: string, student: Student, date = today()) {
  const code = raw.trim().toUpperCase()
  const gift = data.gifts.find((item) => item.code === code)
  if (!gift || gift.claimed) throw new Error('Gift card inesistente o già riscattata.')
  const move: Move = { id: 'gift:' + code, date, label: 'Gift card riscattata', kind: 'gift',
    value: gift.value, units: Math.min(gift.units, gift.value), student }
  const bonus: Move = { id: move.id + ':bonus', date, label: 'Bonus gift card', kind: 'bonus', value: 0,
    units: gift.units - move.units, student }
  return { ...data, gifts: data.gifts.map((item) => item === gift ? { ...item, claimed: student } : item),
    moves: [...data.moves, ...[move, bonus].filter(({ units }) => units > 0)] }
}
