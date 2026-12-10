import test from 'node:test'
import assert from 'node:assert/strict'
import { hideOccurrence, saveCalendar } from './admin-model'
import { records, updateLesson } from './lessons'
import { adminState, balance, initialDemo, initialSlot, publishedSlots, reserve } from './demo'

test('weekly openings are bookable and removing one occurrence preserves the series', () => {
  const opening = '2026-12-19T14:00'
  const following = '2026-12-26T14:00'
  const demo = saveCalendar(initialDemo(), { slot: opening, kind: 'open', until: '2026-12-26' })
  assert.ok(publishedSlots(demo).some(({ id }) => id === opening))
  const changed = hideOccurrence(demo, opening)
  assert.ok('error' in reserve(changed, opening, 'marco', 'credits'))
  assert.ok('demo' in reserve(changed, following, 'marco', 'credits'))
})

test('personal and club blocks hide intersecting openings and preserve existing lessons', () => {
  const demo = initialDemo()
  assert.throws(() => saveCalendar(demo, { slot: '2026-12-12T09:30', kind: 'club' }))
  assert.throws(() => hideOccurrence(demo, initialSlot))
  const blocked = saveCalendar(demo, { slot: '2026-12-12T14:45', kind: 'personal' })
  assert.ok('error' in reserve(blocked, '2026-12-12T15:00', 'marco', 'credits'))
})

test('weather cancellation returns credits once and blocks the abandoned slot', () => {
  const slot = '2026-12-12T11:30'
  const booked = reserve(initialDemo(), slot, 'giulia', 'credits')
  assert.ok('demo' in booked)
  assert.equal(balance(booked.demo), 6000)
  const id = records(booked.demo).find((lesson) => lesson.slot === slot)!.id
  const cancelled = updateLesson(booked.demo, id, 'weather', 'Prova demo')
  assert.equal(balance(cancelled), 9000)
  assert.throws(() => updateLesson(cancelled, id, 'weather', 'Prova demo'))
  assert.ok('error' in reserve(cancelled, slot, 'marco', 'credits'))
})

test('payment uses the confirmed price and keeps the snapshot after edits', () => {
  const base = initialDemo()
  const changed = { ...base, admin: { ...adminState(base), lesson: 4500 } }
  const slot = '2026-12-12T11:30'
  assert.ok('error' in reserve(changed, slot, 'marco', 'payment', 3500))
  const booked = reserve(changed, slot, 'marco', 'payment', 4500)
  assert.ok('demo' in booked)
  assert.equal(booked.demo.bookings.at(-1)?.price, 4500)
})
