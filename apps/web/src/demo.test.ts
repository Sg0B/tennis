import test from 'node:test'
import assert from 'node:assert/strict'
import { balance, initialDemo, initialSlot, reserve, slots, migrateDemo, adminState } from './demo'

test('a family booking debits the shared wallet exactly once', () => {
  const current = initialDemo()
  const result = reserve(current, '2026-12-12T11:30', 'giulia', 'credits')
  assert.ok('demo' in result)
  assert.equal(balance(current), 9000)
  assert.equal(balance(result.demo), 6000)
  assert.deepEqual(result.demo.bookings.at(-1), { slot: '2026-12-12T11:30', student: 'giulia', credits: 3000 })
  assert.ok('error' in reserve(result.demo, '2026-12-12T11:30', 'marco', 'credits'))
  assert.equal(balance(result.demo), 6000)
})

test('occupied and unknown slots are rejected for both payment paths', () => {
  for (const method of ['credits', 'payment'] as const) {
    assert.ok('error' in reserve(initialDemo(), initialSlot, 'marco', method))
    assert.ok('error' in reserve(initialDemo(), 'unknown', 'marco', method))
  }
})

test('a wallet cannot go negative and demo payment leaves its balance unchanged', () => {
  let demo = initialDemo()
  const available = slots.filter(({ id }) => id !== initialSlot && id !== '2026-12-11T17:00')
  for (const { id } of available.slice(0, 3)) {
    const result = reserve(demo, id, 'marco', 'credits')
    assert.ok('demo' in result)
    demo = result.demo
  }
  assert.equal(balance(demo), 0)
  assert.ok('error' in reserve(demo, available[3].id, 'marco', 'credits'))
  const paid = reserve(demo, available[3].id, 'marco', 'payment')
  assert.ok('demo' in paid)
  assert.equal(balance(paid.demo), 0)
  assert.equal(paid.demo.bookings.length, 5)
  assert.equal(balance(initialDemo()), 9000)
})

test('migration keeps the customized tariff, outstanding bookings and available nominal units', () => {
  const legacy = initialDemo()
  legacy.admin = { ...adminState(legacy), lesson: 3500 }
  legacy.bookings.push({ slot: '2026-12-12T11:30', student: 'giulia', credits: 60 })
  const migrated = migrateDemo(legacy)
  assert.equal(balance(migrated), 7000)
  assert.deepEqual(migrated.bookings, legacy.bookings)
  assert.equal(migrateDemo(migrated), migrated)
})
