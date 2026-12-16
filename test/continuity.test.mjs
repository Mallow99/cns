import test from 'node:test'
import assert from 'node:assert/strict'
import { continuity } from '../qa/continuity-fixture.mjs'
import { frontage } from '../arena/cinema/frontage.mjs'
import { interior } from '../arena/locations.mjs'
import { seatScene } from '../arena/seats.mjs'
import { walk } from '../arena/court.mjs'
import { session } from '../arena/session.mjs'
import { floor } from '../arena/fight.mjs'

test('Window and exterior agree after save, breach and reload without copying secret rooms', () => {
  const { restored, plan, before, other, at } = continuity()
  assert.equal(frontage(before, 'b', at).facade.find((t) => t.at === at).solid, true)
  assert.equal(plan.opening.tiles[at].solid, true)
  assert.equal(plan.board.tiles[at].solid, false)
  const outside = frontage(restored, 'b', at)
  assert.deepEqual(outside, plan.outside)
  assert.equal(outside.facade.find((t) => t.at === at).damage, 'breach')
  assert.equal(outside.facade.find((t) => t.at === at).solid, false)
  assert.ok(!outside.fixtures.some((o) => o.kind === 'shelf'))
  assert.ok(other.tiles.every((t) => !t.damage))
  assert.equal(other.sees, undefined)
  const exit = walk(restored, 'a', [at + restored.width, at, at - restored.width])
  assert.equal(exit.state.cast.a.at, at - restored.width)
  restored.sees.b = [2]
  assert.throws(() => frontage(restored, 'b', at), /not seen/)
})

test('Two doors, one place. Explicit exterior reveal grants no interior knowledge.', () => {
  const map = interior({ id: 'harbor', type: 'inn', name: 'Hearth' })
  const doors = map.tiles.filter((t) => t.kind === 'door' && t.facade)
  const book = session(floor())
  const { s } = book.travel(book.current, map, { a: doors[0].at - 1, b: doors[1].at + 1 }, true)
  assert.deepEqual(s.sees.a, [s.site.outside])
  assert.deepEqual(s.sees.b, [s.site.outside])
  for (const id of ['a', 'b']) {
    const view = seatScene(s, id)
    assert.equal(view.rooms.filter(Boolean).length, 1)
    assert.equal(view.rooms[0], null)
    assert.equal(view.tiles.filter((t) => t.facade && t.kind === 'door').length, 2)
    assert.equal(s.cast[id].at, id === 'a' ? doors[0].at - 1 : doors[1].at + 1)
  }
})
