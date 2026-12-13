import test from 'node:test'
import assert from 'node:assert/strict'
import { floor, perform, startCombat, nextTurn, ruling, actions } from '../arena/fight.mjs'
import {
  gap,
  cell,
  move,
  door,
  breakWall,
  degree,
  passable,
  visible,
  rooms,
  reveal,
  routes,
  speed,
} from '../arena/court.mjs'
import { blocked } from '../core/encounter.mjs'
import { distance } from '../core/rules.mjs'
const k = cell
const meeting = k(4, 5)
function ambush() {
  const s = door(floor(), k(18, 5))
  s.cast.c.hidden = false
  return move(s, 'a', k(18, 7)).state
}
test('Exploration path and free placement do not redistribute anyone, even at a shared destination', () => {
  const s = floor(),
    n = move(s, 'a', s.cast.b.at).state
  assert.equal(n.cast.a.at, n.cast.b.at)
  assert.deepEqual(n.cast.b, s.cast.b)
  assert.deepEqual(n.cast.c, s.cast.c)
  assert.equal(n.cast.a.wallet, '')
  assert.equal(n.cast.a.ce, 120)
  assert.throws(() => move(s, 'a', k(4, 4)))
  assert.throws(() => move(s, 'a', meeting, true))
  const p = move(n, 'a', k(4, 4), true).state
  assert.equal(p.cast.b.at, n.cast.b.at)
  assert.ok(!visible(p, p.cast.a.at))
})
test('Door admits a route and sight. Revealing a room is independent of revealing the curse', () => {
  const s = floor(),
    d = k(18, 5)
  assert.ok(!visible(s, s.cast.c.at))
  assert.ok(!routes(s, s.cast.a).has(s.cast.c.at))
  assert.ok(blocked(s, k(18, 6), k(18, 4)))
  const n = door(s, d)
  assert.ok(visible(n, n.cast.c.at))
  assert.ok(n.cast.c.hidden)
  assert.ok(!blocked(n, k(18, 6), k(18, 4)))
  assert.ok(routes(n, n.cast.a).has(n.cast.c.at))
  reveal(n, 3, false)
  assert.ok(!visible(n, n.cast.c.at))
  assert.ok(visible(n, d))
  assert.ok(s.tiles[d].solid)
})
test('A viewing hole reveals exactly one cell, a breach remains passable', () => {
  const s = move(floor(), 'a', k(3, 6)).state
  const at = k(3, 5),
    beyond = k(3, 4)
  assert.equal(degree({ grade: 0 }, 19, true), 'peek')
  assert.equal(degree({ grade: 3 }, 8, true), 'peek')
  assert.equal(degree({ grade: 3 }, 15, true), 'breach')
  const chip = breakWall(s, 'a', at, 'chip').state
  assert.ok(!visible(chip, beyond) && !passable(chip, at))
  const peek = breakWall(chip, 'a', at, 'peek').state
  assert.deepEqual(
    peek.tiles.filter((t) => visible(peek, t.at) && !visible(chip, t.at)).map((t) => t.at),
    [beyond],
  )
  assert.ok(!passable(peek, at))
  const hole = breakWall(peek, 'a', at, 'breach').state
  assert.ok(passable(hole, at))
  assert.equal(move(hole, 'a', beyond).state.cast.a.at, beyond)
  assert.ok(s.tiles[at].solid)
})
test('Initiative keeps the map and roll order. Movement scales with Agility and spends a Silver', () => {
  const s = ambush()
  const n = startCombat(s, { a: 20, b: 13, c: 14 })
  assert.deepEqual(n.queue, ['a', 'c', 'b'])
  assert.deepEqual(n.tiles, s.tiles)
  assert.equal(n.cast.a.at, s.cast.a.at)
  assert.equal(speed(n, n.cast.a), 4)
  assert.equal(speed(n, n.cast.c), 5)
  assert.equal(gap(k(18, 7), k(17, 6)), 1)
  assert.throws(() => move(n, 'a', k(13, 7)))
  const p = move(n, 'a', k(14, 7)).state
  assert.equal(p.cast.a.wallet, 'SC')
  assert.equal(nextTurn(p).active, 'c')
  assert.equal(move(n, 'a', k(13, 7), true).state.cast.a.wallet, 'SSC')
  assert.throws(() => startCombat(s, { a: 14, b: 14, c: 2 }), /Tie/)
})
test('Concealed actors are absent from initiative, and obstacles prevent diagonal corner cutting', () => {
  const n = startCombat(floor(), { a: 15, b: 16 })
  assert.deepEqual(n.queue, ['b', 'a'])
  assert.ok(blocked(n, k(4, 6), k(3, 5)))
  const open = door(n, meeting)
  assert.ok(blocked(open, k(3, 6), meeting))
  assert.ok(!blocked(open, k(4, 6), meeting))
})
test('A spoken throw moves a real object. Passing through is harmless and costs no CE', () => {
  const s = ambush(),
    r = ruling(s, 'I pick up a rock and throw it at the curse', 'c')
  const shot = perform(s, r.cmd, { c: { hit: 14, damage: 7 } })
  assert.equal(shot.action.object.kind, 'rock')
  assert.equal(shot.state.objects.at(-1).at, s.cast.c.at)
  assert.equal(shot.state.cast.c.hp, 63)
  assert.equal(s.objects[r.cmd.objectId].count, 1)
  assert.equal(shot.state.objects[r.cmd.objectId].count, 0)
  const phase = perform(s, ruling(s, 'toss a rock but it phases right through', 'c').cmd)
  assert.equal(phase.state.cast.c.hp, 70)
  assert.equal(phase.state.cast.a.ce, 120)
  assert.notEqual(phase.action.landing, s.cast.c.at)
})
test('Shelf quantity and landed book agree on every view', () => {
  const s = move(door(floor(), k(11, 5)), 'a', k(10, 2), true).state
  s.cast.b.at = k(11, 2)
  const r = ruling(s, 'I throw a book at Avery', 'b')
  const n = perform(s, r.cmd, { b: { hit: 10, damage: 5 } }).state
  assert.equal(n.objects[r.cmd.objectId].count, 2)
  assert.equal(n.objects.at(-1).kind, 'book')
})
test('A technique measures both axes and cannot cross a closed door', () => {
  const s = startCombat(ambush(), { a: 20, b: 2, c: 14 })
  const move = actions(s, s.cast.c).find((m) => m.name === 'Flame Shot').cmd
  const rolls = { c: { hit: 13, damage: 5 } }
  assert.equal(distance(s.cast.a, s.cast.c), 1)
  assert.throws(() => perform(door(s, k(18, 5)), move, rolls), /Blocked/)
  assert.equal(perform(s, move, rolls).state.cast.c.hp, 65)
})
