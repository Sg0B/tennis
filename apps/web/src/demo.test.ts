import test from 'node:test'
import assert from 'node:assert/strict'
import { balance, breakSlot, initialDemo, initialSlot, reserve, slots } from './demo'

test('a family booking debits the shared wallet exactly once', () => {
  const current = initialDemo()
  const result = reserve(current, breakSlot.id, 'giulia', 'credits')
  assert.ok('demo' in result)
  assert.equal(balance(current), 180)
  assert.equal(balance(result.demo), 120)
  assert.deepEqual(result.demo.bookings.at(-1), { slot: breakSlot.id, student: 'giulia', credits: 60 })
  assert.ok('error' in reserve(result.demo, breakSlot.id, 'marco', 'credits'))
  assert.equal(balance(result.demo), 120)
})

test('occupied and unknown slots are rejected for both payment paths', () => {
  for (const method of ['credits', 'payment'] as const) {
    assert.ok('error' in reserve(initialDemo(), initialSlot, 'marco', method))
    assert.ok('error' in reserve(initialDemo(), 'unknown', 'marco', method))
  }
})

test('a wallet cannot go negative and demo payment leaves its balance unchanged', () => {
  let demo = initialDemo()
  const available = slots.filter(({ id }) => id !== initialSlot)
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
  assert.equal(balance(initialDemo()), 180)
})
