import test from 'node:test'
import assert from 'node:assert/strict'
import { business, buyProduct, economicBalance, expireLots, feeFor, margin, productAvailable, productRemaining, quote, redeemGift, refundUnits, restore, spend, walletBalance, type Business, type Product } from './business'
import { adminState, balance, breakSlot, initialDemo, migrateDemo, reserve } from './demo'
import { economics, records, registerRefund, updateLesson } from './lessons'

const day = '2026-12-10'
const base = () => migrateDemo(initialDemo())

test('Performance credits 300 for €250 and wallet consumption is not a second sale', () => {
  const initial = base()
  const bought = buyProduct(business(initial), 'performance', 'marco', 'purchase', '', false, 25000, day)
  assert.equal(walletBalance(bought, day), 39000)
  assert.equal(bought.sales[0].price, 25000)
  assert.equal(bought.moves.find(({ id }) => id === 'purchase:bonus')?.units, 5000)
  assert.throws(() => buyProduct(bought, 'performance', 'marco', 'purchase'))
  const reservation = reserve({ ...initial, business: bought }, '2026-12-12T11:30', 'marco', 'credits', 3000)
  assert.ok('demo' in reservation)
  assert.equal(balance(reservation.demo), 36000)
  assert.equal(economics(reservation.demo).gross, 25000)
})

test('Palla Break requires a direct payment, without codes, and offers alternative exclusive refunds', () => {
  const initial = base()
  assert.ok('error' in reserve(initial, breakSlot.id, 'marco', 'credits'))
  assert.ok('error' in reserve(initial, breakSlot.id, 'marco', 'payment', undefined, 'CODICE'))
  const reserved = reserve(initial, breakSlot.id, 'marco', 'payment', 2500, '', 'lesson-1')
  assert.ok('demo' in reserved)
  assert.equal(balance(reserved.demo), 9000)
  const cancelled = updateLesson(reserved.demo, 'lesson-1', 'teacher', 'Prova annullamento', '', day)
  assert.equal(records(cancelled).find(({ id }) => id === 'lesson-1')?.refund, 'pending')
  assert.equal(balance(cancelled), 9000)
  const cash = registerRefund(cancelled, 'lesson-1', 'money', day)
  assert.equal(economics(cash).returned, 2500)
  assert.equal(economics(cash).fees, 63)
  assert.throws(() => registerRefund(cash, 'lesson-1', 'wallet'))
  const wallet = registerRefund(cancelled, 'lesson-1', 'wallet', day)
  assert.equal(balance(wallet), 11750)
  assert.equal(business(wallet).moves.at(-1)?.units, 250)
  assert.equal(economicBalance(business(wallet)), 2500)
  assert.throws(() => registerRefund(wallet, 'lesson-1', 'wallet'))
  assert.equal(refundUnits(2750, 3000, 10), 3000)
  assert.equal(refundUnits(2250, 3000, 10), 2475)
  assert.equal(refundUnits(2900, 3000, 0), 2900)
})

test('stock limits and a one-use code are enforced in the mutation', () => {
  const initial = business(base())
  const limited: Product = { id: 'limited', name: 'Match Point', description: '', price: 75000, units: 100000,
    visibility: 'public', limit: 3, active: true }
  let data: Business = { ...initial, products: [...initial.products, limited], promotions: [{
    code: 'DEMO10', kind: 'percent', amount: 1000, minimum: 0, target: 'package',
    firstOnly: false, newOnly: false, stack: false, limit: 1,
  }] }
  assert.equal(productRemaining(data, limited), 3)
  data = buyProduct(data, 'limited', 'marco', 'limited1', 'demo10', false, 67500, day)
  assert.throws(() => quote(data, 75000, 'package', 'giulia', 'DEMO10', 'limited', day))
  data = buyProduct(data, 'limited', 'marco', 'limited2', '', false, undefined, day)
  data = buyProduct(data, 'limited', 'giulia', 'limited3', '', false, undefined, day)
  assert.equal(productRemaining(data, limited), 0)
  assert.equal(productAvailable(data, limited, 'marco', false, day), false)
  assert.throws(() => buyProduct(data, 'limited', 'giulia', 'limited4', '', false, undefined, day))
})

test('economic provenance and expiry survive a wallet refund', () => {
  const data = business(base())
  const rich: Business = { ...data, moves: [{ id: 'lot', date: day, label: 'Pacchetto', kind: 'purchase',
    units: 4500, value: 4050, expires: '2026-12-20' }] }
  const spent = spend(rich, 3000, 'd', 'Test', 'marco', day)
  const restored = restore(spent, 'd', day)
  assert.equal(walletBalance(restored, day), 4500)
  assert.equal(walletBalance(restored, '2026-12-21'), 0)
  assert.equal(restored.moves.at(-1)?.parts?.[0].value, 2700)
  assert.throws(() => restore(restored, 'd', day))
})

test('fees and Performance margin match the commercial example', () => {
  const demo = base()
  const data = business(demo)
  assert.equal(feeFor(data, 25000), 400)
  assert.deepEqual(margin(data, 25000, 30000, adminState(demo).lesson),
    { lessons: 10, fee: 400, result: 19600, hourly: 1960, effective: 2500 })
})

test('private offers require their invitation and gift redemption is one-time', () => {
  const initial = business(base())
  const link: Product = { ...initial.products[0], id: 'private', visibility: 'private', recipient: 'giulia' }
  const data = { ...initial, gifts: [{ code: 'GIFT', units: 3000, value: 2500 }], products: [link] }
  assert.equal(productAvailable(data, link, 'giulia', false, day), false)
  assert.equal(productAvailable(data, link, 'marco', true, day), false)
  assert.equal(productAvailable(data, link, 'giulia', true, day), true)
  const redeemed = redeemGift(data, 'gift', 'giulia', day)
  assert.equal(walletBalance(redeemed, day), 12000)
  assert.throws(() => redeemGift(redeemed, 'gift', 'giulia', day))
})

test('expiry writes an auditable adjustment without charging the wallet twice', () => {
  const data = business(base())
  const expiry: Business = { ...data, moves: [{ id: 'lot', date: day, label: 'Pacchetto', kind: 'purchase',
    units: 4500, value: 4050, expires: '2026-12-20' }] }
  assert.equal(walletBalance(expiry, '2026-12-20'), 4500)
  const expired = expireLots(expiry, '2026-12-21')
  assert.equal(expired.moves.at(-1)?.units, -4500)
  assert.equal(expired.moves.at(-1)?.value, -4050)
  assert.equal(walletBalance(expired, '2026-12-21'), 0)
  assert.equal(expireLots(expired, '2026-12-22'), expired)
})
