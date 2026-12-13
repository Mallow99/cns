import test from 'node:test'
import assert from 'node:assert/strict'
import {
  fresh,
  advance,
  actions,
  bankOptions,
  needs,
  opening,
  perform,
  rollAll,
  nextTarget,
  stageView,
} from '../arena/fight.mjs'
import { layout } from '../arena/render.mjs'
import { threat, value } from '../core/rules.mjs'

function play(n = opening.length) {
  let s = fresh()
  for (const turn of opening.slice(0, n)) s = turn ? perform(s, ...turn).state : advance(s)
  return s
}
test('Stage mirror carries geometry and visible HP only, without free text, drafts or hidden cast', () => {
  const s = play()
  const visible = stageView(s)
  s.cast.private = { name: 'Secret' }
  s.props.push({ owner: 'private', at: 5, held: 'Secret', phase: 'liquid', scope: 'pitch' })
  s.cast.a.conditions.push('Private note')
  s.cast.a.name = 'Private name'
  s.log.push({ title: 'Secret ruling' })
  s.prompts.push({ kind: 'Secret trigger' })
  assert.deepEqual(stageView(s), visible)
  assert.equal(visible.cast.c.hp, 29)
  assert.ok(!('ce' in visible.cast.c))
})
test('Rehearsal is a legal round and leaves control with Aki', () => {
  const s = play()
  assert.deepEqual([s.round, s.active, s.cast.a.wallet], [2, 'a', 'SSC'])
  assert.deepEqual([s.cast.a.ce, s.cast.b.hp, s.cast.b.ce, s.cast.c.hp, s.cast.c.ce], [93, 84, 40, 29, 2])
  assert.equal(s.log.length, 7)
  assert.equal(s.log[4].flash, true)
  assert.equal(threat(s.cast.b), 19)
  assert.equal(s.cast.c.at, s.cast.b.at)
  assert.equal(nextTarget(s).id, 'c')
  assert.equal(play(6).cast.c.at, 5)
})
test('Every frame stays overhead, legs have room and placement leaves rules alone', () => {
  for (let n = 0; n <= opening.length; n++) {
    const s = play(n),
      snapshot = structuredClone(s),
      pos = layout(s)
    for (const [id, p] of Object.entries(pos)) {
      assert.ok(p.x >= 24 && p.x <= 264 && p.y >= 32 && p.y <= 140)
      for (const [other, q] of Object.entries(pos))
        if (id !== other) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) >= 30)
    }
    assert.deepEqual(s, snapshot)
  }
})
test('Typed crit, confirm or miss and dirty damage each request only their own rolls', () => {
  const s = play(5),
    t = s.cast.c,
    cmd = opening[5][0]
  assert.deepEqual(
    needs(s, cmd, t, { hit: 20 }).map((r) => r.key),
    ['hit', 'confirm'],
  )
  assert.equal(needs(s, cmd, t, { hit: 19 })[1].count, 2)
  assert.equal(needs(s, cmd, t, { hit: 2 }).length, 1)
  assert.equal(perform(s, cmd, { c: { hit: 20, confirm: 2 } }).state.cast.c.hp, 44)
  assert.throws(() => perform(s, cmd, { c: { hit: 20 } }))
  assert.equal(s.cast.c.hp, 59)
  const auto = rollAll(s, cmd, (d) => d)
  assert.deepEqual(auto, { c: { hit: 20, confirm: 20 } })
  assert.deepEqual(perform(s, cmd, auto, { hold: true }).state.cast.c.at, 4)
})
test('Lantern improvisation leaves rubble, pays cost, pushes and applies a condition on hit', () => {
  const s = fresh()
  const c = {
    type: 'custom',
    actor: 'a',
    target: 'c',
    title: 'Kick the lantern',
    lantern: true,
    tokens: 'S',
    ce: 1,
    die: 8,
    push: 1,
    condition: 'Distracted',
  }
  const n = perform(s, c, { c: { hit: 14, damage: 6 } }).state
  assert.deepEqual(
    [n.lantern, n.rubble, n.cast.c.hp, n.cast.c.at, n.cast.a.ce, n.cast.a.wallet],
    [null, 4, 64, 5, 95, 'SC'],
  )
  assert.deepEqual(n.cast.c.conditions, ['Distracted'])
  assert.equal(s.lantern, 1)
  assert.throws(() => perform(n, c, { c: { hit: 14, damage: 6 } }))
})
test('Volleys, banking and manual area rolls work from the action list', () => {
  const s = play()
  const list = actions(s, s.cast.c)
  const aoe = list.find((item) => item.name === 'Backburn')
  assert.equal(aoe.ce, 1)
  const rolls = rollAll(s, aoe.cmd, (d) => d)
  assert.deepEqual(Object.keys(rolls), ['b', 'c'])
  const n = perform(s, aoe.cmd, rolls).state
  assert.equal(n.cast.b.hp, 62)
  assert.equal(n.cast.c.hp, 7)
  assert.equal(n.cast.c.ce, 0)
  assert.equal(n.cast.a.ce, 92)
  for (const bank of bankOptions(s.cast.a)) assert.equal(value(bank), 5)
  assert.equal(advance(s, 'GC').cast.a.bank, 'GC')
})
