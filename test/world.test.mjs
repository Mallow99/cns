import test from 'node:test'
import assert from 'node:assert/strict'
import { floor, startCombat, nextTurn, joinCombat, perform, transferPlan } from '../arena/fight.mjs'
import { destination, traceRoute } from '../arena/world.mjs'
import { session } from '../arena/session.mjs'
import { cell, door, move, walk } from '../arena/court.mjs'
import { held, onFloor } from '../arena/objects.mjs'
import { seatScene } from '../arena/seats.mjs'

test('Party travel transfers one actual book, HP and CE across widths, reload and undo', () => {
  const s = move(door(floor('stacks'), 178), 'a', 176).state
  const shelf = onFloor(s, 157)[0]
  const picked = perform(s, transferPlan(s, shelf, 'take', shelf.at).cmd).state
  const uid = held(picked, 'a')[0].uid
  picked.cast.a.hp = 7
  picked.cast.a.ce = 0
  const book = session(picked)
  const target = destination(floor())
  assert.throws(() => book.travel(book.current, target, { a: 164, b: 164 }), /unoccupied/)
  assert.equal(book.revision, 0)
  const visit = book.travel(book.current, target, { a: 164 })
  assert.equal(visit.s.cast.a.width, 23)
  assert.equal(visit.s.cast.a.hp, 7)
  assert.equal(visit.s.cast.a.ce, 0)
  assert.equal(visit.away[0].s.cast.a, undefined)
  assert.equal(visit.away[0].s.cast.b.at, s.cast.b.at)
  assert.equal(held(visit.away[0].s, 'a').length, 0)
  assert.equal(visit.s.cast.b, undefined)
  assert.ok(!JSON.stringify(seatScene(visit.s, 'a')).includes(s.placeId))
  const copy = session(null, structuredClone(book.snapshot()))
  const back = copy.travel(copy.current, s.placeId, { a: 176 })
  assert.equal(onFloor(back.s, 157)[0].count, 2)
  assert.deepEqual(
    held(back.s, 'a').map((o) => o.origin),
    [{ place: s.placeId, uid }],
  )
  assert.equal(held(back.away[0].s, 'a').length, 0)
  assert.deepEqual(copy.undo(back), visit)
  assert.deepEqual(copy.redo(visit), back)
})

test('A reaction before the first turn invalidates earlier review and can spend resources only once', () => {
  const s = joinCombat(startCombat(floor(), { a: 7 }, ['a']), 'b', 19)
  const book = session(s)
  const window = book.propose(book.current, 'Vow')
  const old = window.review()
  window.intercept('b', 'Reach Aki before the vow')
  assert.throws(() => window.approve(old, {}, () => s), /new interception/)
  const ruling = { b: { allowed: true, reachable: true, perceived: true, ce: 4 } }
  const view = window.review()
  assert.throws(() => window.approve(view, {}, () => s), /every interception/)
  assert.throws(
    () =>
      window.approve(view, ruling, () => {
        throw Error('Need a roll')
      }),
    /roll/,
  )
  assert.equal(book.current.s.cast.b.ce, 42)
  const done = window.approve(view, ruling, (n) => n)
  assert.equal(done.s.cast.b.ce, 38)
  assert.throws(() => window.intercept('b', 'again'), /resolved/)
  assert.throws(() => window.approve(view, ruling, (n) => n), /resolved/)
  assert.equal(book.undo(done).s.cast.b.ce, 42)
})

test('Local initiative shares elapsed rounds, keeps the current order and admits newcomers at wrap', () => {
  const s = floor()
  s.cast.c.hidden = false
  const start = startCombat(s, { a: 10, c: 2 }, ['a', 'c'])
  assert.deepEqual(start.queue, ['a', 'c'])
  const moved = walk(start, 'b', [166, 167, 168, 169, 170]).state
  assert.throws(() => walk(moved, 'b', [170, 171]), /clock/)
  assert.throws(() => joinCombat(moved, 'b', 10), /Tie/)
  const joined = joinCombat(moved, 'b', 19)
  assert.deepEqual(joined.queue, ['a', 'c'])
  const next = nextTurn(joined)
  assert.equal(next.active, 'c')
  const wrapped = nextTurn(next)
  assert.equal(wrapped.clock, 1)
  assert.equal(wrapped.round, 2)
  assert.equal(wrapped.active, 'b')
  assert.deepEqual(wrapped.queue, ['b', 'a', 'c'])
  assert.deepEqual(wrapped.outside, {})
})

test('A discovery interrupts only the traveled prefix, before a hidden obstruction', () => {
  const s = move(floor(), 'b', cell(18, 7)).state
  const path = [7, 6, 5, 4].map((y) => cell(18, y))
  s.tiles[path.at(-1)].solid = true
  for (const intent of ['cautious', 'committed']) {
    const step = traceRoute(s, 'b', path, { intent, openDoors: true })
    assert.equal(step.decision, intent === 'committed' ? 'ruling' : 'stop')
    assert.equal(step.result.state.cast.b.at, path[2])
    assert.deepEqual(step.remaining, path.slice(2))
    assert.equal(s.tiles[path[2]].solid, true)
  }
})

test('Forecast prioritizes credible destinations. A late background result cannot overwrite live changes.', async () => {
  const { preparation, prioritize } = await import('../arena/preparation.mjs')
  const choices = [9, 8, 7, 6, 5, 4].map((n) => ({
    id: 'site' + n,
    probability: n / 10,
    weak: n === 9,
    likely: n === 4,
  }))
  assert.deepEqual(
    prioritize(choices).map((c) => c.id),
    ['site8', 'site7', 'site4'],
  )
  const s = floor(),
    book = session(s)
  const calls = []
  let finish
  const queue = preparation(book, async ({ candidate, existing, scope }) => {
    calls.push([candidate.id, scope])
    if (existing)
      return new Promise((r) => {
        finish = r
      })
    return { state: { ...destination(floor()), placeId: candidate.id } }
  })
  const surprise = { id: 'unexpected' }
  assert.throws(() => queue.expand(surprise.id, choices), /Place the party/)
  await queue.arrival(surprise)
  assert.deepEqual(calls, [['unexpected', 'visible']])
  book.travel(book.current, queue.read('unexpected').state, { a: 164 })
  const expanding = queue.expand('unexpected', choices)
  await Promise.resolve()
  const changed = structuredClone(book.current.s)
  changed.tiles[4].damage = 'chip'
  book.commit(book.current, changed)
  finish({ exterior: 'old elevation' })
  const results = await expanding
  assert.equal(results[0].value.stale, true)
  assert.equal(queue.read('unexpected'), undefined)
  assert.equal(book.current.s.tiles[4].damage, 'chip')
  assert.equal(queue.read('site8').state.placeId, 'site8')
  assert.equal(queue.read('site6'), undefined)
})

test('Shared elapsed time follows map switches without replaying the other encounter', () => {
  const s = floor(),
    other = floor('stacks')
  const book = session(s)
  const active = book.travel(book.current, destination(other), { a: other.cast.a.at })
  const stale = book.current
  book.commit(active, startCombat(active.s, { a: 15 }, ['a']))
  book.commit(book.current, nextTurn(book.current.s))
  assert.equal(book.current.s.clock, 1)
  assert.throws(() => book.travel(stale, s.placeId, { a: 164 }), /stale/)
  const original = book.revisit(book.current, s.placeId)
  assert.equal(original.s.clock, 1)
  assert.equal(original.s.combat, false)
  assert.equal(original.s.cast.b.at, s.cast.b.at)
  assert.equal(book.revisit(original, other.placeId).s.round, 2)
})
