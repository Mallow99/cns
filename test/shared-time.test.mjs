import test from 'node:test'
import assert from 'node:assert/strict'
import { floor, startCombat, nextTurn } from '../arena/fight.mjs'
import { session } from '../arena/session.mjs'
import { destination, traceRoute, encounterHint, overrun } from '../arena/world.mjs'
import { seatScene } from '../arena/seats.mjs'

test('Exploration away from combat spends the same movement through reload, switching and travel', () => {
  const first = floor(),
    other = destination(floor())
  let book = session(first)
  book.travel(book.current, other, { a: 164 })
  book.commit(book.current, startCombat(book.current.s, { a: 15 }, ['a']))
  assert.equal(book.timed, true)
  const left = book.liveFloors[0]
  const route = traceRoute(left, 'b', [166, 167, 168, 169, 170], { timed: book.timed })
  book.walkAway(book.current, first.placeId, route.result)
  book = session(first, structuredClone(book.snapshot()))
  book.revisit(book.current, first.placeId)
  assert.throws(() => traceRoute(book.current.s, 'b', [170, 171], { timed: book.timed }), /clock/)
  book.travel(book.current, other.placeId, { b: 166 })
  assert.equal(book.current.s.outside.b, 4)
  assert.throws(() => traceRoute(book.current.s, 'b', [166, 167], { timed: book.timed }), /clock/)
  book.commit(book.current, nextTurn(book.current.s))
  assert.deepEqual(book.current.s.outside, {})
})

test('Overlapping local rounds share one clock tick', () => {
  const first = floor(),
    other = destination(floor())
  const book = session(first)
  book.travel(book.current, other, { a: 164 })
  book.commit(book.current, startCombat(book.current.s, { a: 15 }, ['a']))
  book.revisit(book.current, first.placeId)
  book.commit(book.current, startCombat(book.current.s, { b: 10 }, ['b']))
  book.commit(book.current, nextTurn(book.current.s))
  book.revisit(book.current, other.placeId)
  book.commit(book.current, nextTurn(book.current.s))
  assert.equal(book.current.s.clock, 1)
  assert.equal(book.current.s.round, 2)
})

test('Private encounter prompt preserves concealed actors and warnings never grant a hit', () => {
  const s = floor()
  s.cast.c.at = 167
  const hp = s.cast.b.hp
  assert.match(encounterHint(s), /surprise/)
  assert.ok(!seatScene(s, 'b').cast.c)
  s.cast.c.hidden = false
  s.cast.c.at = 169
  const route = traceRoute(s, 'b', [166, 167, 168, 169], { intent: 'committed', notice: () => true })
  const advice = overrun(route)
  assert.equal(advice.steps, 1)
  assert.match(advice.reason, /No automatic hit/)
  assert.equal(s.cast.b.hp, hp)
  assert.equal(s.cast.b.at, 166)
})
