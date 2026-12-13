import test from 'node:test'
import assert from 'node:assert/strict'
import {
  fighter,
  pay,
  trade,
  value,
  attack,
  toolStrike,
  impact,
  initiative,
  roll,
  contest,
  threat,
  wavering,
  sensed,
  trackedByDomain,
} from '../core/rules.mjs'
import { scene, injure } from '../core/encounter.mjs'
import { resolve } from '../core/resolve.mjs'
import { student, students } from '../host/prelude.mjs'

const make = (id, patch = {}) => fighter({ id, grade: 2, mind: 0, agility: 1, pool: 'Steady', ...patch })
const go = (s, type, extra = {}) => resolve(s, { type, actor: 'a', ...extra })
const open = (a = make('a'), b = make('b')) => go(scene(a, b), 'start')
test('Stats + Quick Reference and the three prelude rows', () => {
  const expected = [
    [70, 7, 1],
    [80, 8, 1],
    [90, 9, 1],
    [100, 10, 1],
    [120, 12, 1],
    [140, 15, 1],
    [240, 25, 2],
    [300, 30, 3],
  ]
  expected.forEach((row, grade) => {
    const a = make('a', { grade })
    assert.deepEqual([a.hp, a.punch, a.speed], row)
  })
  for (const [i, tokens] of ['SSC', 'GSC', 'GSC', 'GSS', 'GSS', 'GGC'].entries()) {
    const a = make('a', { mind: i, agility: i })
    assert.deepEqual([a.tokens, a.ac, a.dc], [tokens, i + 8, 19 - 2 * i])
  }
  assert.equal(student('blah').ac, 10)
  assert.equal(Object.keys(students).length, 10)
  for (const k of ['ghost', 'rin', 'violet', 'sin', 'lloyd']) assert.throws(() => student(k))
})
test('Partial restriction is independent of empty grants and differs from complete', () => {
  const a = student('sin', { grade: 1, mind: 1, agility: 0, pool: 'Lean' })
  assert.deepEqual([a.ce, a.punch, a.ac, a.tokens, a.grants], [20, 9, 9, 'SSC', []])
  assert.ok(sensed(a) && trackedByDomain(a))
  assert.equal(toolStrike(a, make('b'), { tier: 'typical' }, { hit: 20, confirm: 9 }).damage, 30)
  const b = fighter({ id: 'b', mind: 1, traits: ['complete'] })
  assert.equal(b.ce, null)
  assert.ok(!sensed(b) && !trackedByDomain(b) && trackedByDomain(b, true) && !wavering(b))
  assert.equal(toolStrike(b, a, { tier: 'strong' }, { hit: 20 }).damage, 33)
  assert.equal(toolStrike(b, make('c', { curse: true }), null, { hit: 20 }).damage, 0)
})
test('Token conservation, exact denominations and banking', () => {
  for (const wallet of ['SSC', 'GSC', 'GSS', 'GGC', 'GGS'])
    for (const token of ['G', 'S', 'C', 'SC']) {
      assert.equal(value(pay(wallet, token)), value(wallet) - value(token))
    }
  assert.equal(pay('GSC', 'S'), 'GC')
  assert.equal(trade('SSC', 'GC'), 'GC')
  assert.throws(() => trade('G', 'GS'))
  let s = go(open(), 'end', { bank: 'GSC' })
  s = go(s, 'start', { actor: 'b' })
  assert.throws(() => go(s, 'strike', { target: 'b' }))
  const hit = { target: 'b', source: 'b', rolls: { hit: 10, damage: 4 } }
  s = go(s, 'strike', { ...hit, window: 'before' })
  assert.equal(s.cast.a.bank, 'SC')
  assert.throws(() => go(s, 'strike', { ...hit, window: 'before' }))
  assert.equal(go(s, 'strike', { ...hit, window: 'miss' }).cast.a.bank, 'C')
})
test('Initiative rerolls ties, CE contests favor user on ties across grades', () => {
  const a = make('a'),
    b = make('b', { grade: 4, agility: 0 })
  assert.deepEqual(initiative([a, b], { a: 8, b: 9 }), { order: null, reroll: ['a', 'b'] })
  assert.deepEqual(initiative([a, b], { a: 8, b: 8 }).order, ['a', 'b'])
  assert.ok(contest(a, b, 12, 8))
  assert.ok(!contest(a, b, 11, 8))
  assert.ok(contest(b, a, 8, 12))
})
test('Keep whole rolls, no stacked advantage, dirty crit uses total', () => {
  assert.equal(roll([9, 4], [3, 9], ['adv', 'adv']), 9)
  assert.equal(roll([9], 2, ['dis', 'adv']), 2)
  assert.throws(() => roll([9, 4], 1))
  const a = make('a'),
    b = make('b')
  assert.deepEqual(attack(a, b, { dice: [9], hitBonus: 2, direct: true }, { hit: 18, damage: [3, 8] }), {
    kind: 'dirty',
    damage: 8,
  })
  assert.equal(attack(a, b, { dice: [9], auto: true }, { damage: 4 }).kind, 'hit')
})
test('Melee tool confirm uses bonus. Ranged, failed confirm and fixed riders', () => {
  const a = make('a'),
    b = make('b')
  const hit = (confirm, ranged = false) =>
    toolStrike(a, b, { tier: 'strong', ranged }, { hit: 20, confirm }, { hitBonus: 1 })
  assert.equal(hit(8).damage, 34)
  assert.equal(hit(7).damage, 17)
  assert.equal(hit(undefined, true).kind, 'max')
  assert.equal(attack(a, b, { dice: [9], direct: true, fixed: 2 }, { hit: 20, confirm: 20 }).damage, 20)
})
test('Flash refunds Steady 9, clears burnout, unconfirmed Zone caps at 17 and fades after 5 quiet turns', () => {
  const a = make('a'),
    b = make('b', { grade: 7 })
  Object.assign(a, { ce: 0, burnout: 2, tool: { tier: 'typical' } })
  let s = open(a, b)
  for (const hit of [20, 19, 18, 17]) {
    s = go(s, 'strike', { target: 'b', rolls: hit === 20 ? { hit, confirm: 10 } : { hit } })
    assert.equal(s.events.at(-1).kind, 'flash')
    assert.equal(s.cast.a.burnout, 0)
    s = go(go(s, 'end'), 'start')
  }
  assert.equal(s.cast.a.ce, 36)
  assert.equal(threat(s.cast.a), 17)
  for (let i = 1; i <= 5; i++) {
    s = go(go(s, 'end'), 'start')
    assert.equal(s.cast.a.zone, i === 5 ? 0 : 3)
  }
})
test('Wavering punches fail against curses unless Flash, tools still connect', () => {
  const a = make('a'),
    b = make('b', { curse: true })
  a.ce = 0
  assert.equal(toolStrike(a, b, null, { hit: 10, damage: [4, 3] }).damage, 0)
  assert.equal(toolStrike(a, b, null, { hit: 20, confirm: 10 }).damage, 18)
  assert.equal(toolStrike(a, b, { tier: 'weak' }, { hit: 10, damage: 4 }).damage, 4)
})
test('Breather uses whole turn below a quarter and upkeep drops at depletion', () => {
  let s = open()
  s.cast.a.ce = 11
  assert.throws(() => go(s, 'breathe'))
  s.cast.a.ce = 10
  const next = go(s, 'breathe')
  assert.deepEqual([next.cast.a.ce, next.cast.a.bank, next.active], [21, '', null])
  assert.throws(() => go(go(s, 'move', { to: 1 }), 'breathe'))
  const a = make('a')
  a.ce = 2
  a.effects = [{ id: 'ride', ce: 2, sustained: true }]
  assert.deepEqual(open(a).cast.a.effects, [])
})
test('Impact bands and focus are independent', () => {
  for (const [n, dc, steps] of [
    [9, null, 0],
    [10, 8, 0],
    [19, 8, 0],
    [20, 12, 1],
    [39, 12, 1],
    [40, 16, 2],
    [59, 16, 2],
    [60, 20, 3],
  ]) {
    assert.deepEqual(impact(n, true, true), { dc, steps, prone: n >= 40 })
    assert.deepEqual(impact(n, false), { dc: null, steps: 0, prone: false })
  }
})
test('Down, lethal follow-up, immediate death and Brink prompts', () => {
  const s = scene(make('a', { mind: 3 }), make('b'))
  injure(s, s.cast.a, 90)
  assert.equal(s.prompts[0].kind, 'brink')
  assert.equal(s.cast.a.dead, false)
  injure(s, s.cast.a, 1)
  injure(s, s.cast.b, 180)
  assert.ok(s.cast.a.dead && s.cast.b.dead)
})
test('Healing follows grade, Output doubles vs curse, regen uses punch', () => {
  const a = make('a', { rct: 'output', traits: ['partial'] })
  a.hp = 20
  const s = open(a, make('b', { curse: true }))
  const heal = { target: 'a', rolls: { damage: 18 } }
  const next = go(s, 'heal', heal)
  assert.deepEqual([next.cast.a.hp, next.cast.a.ce], [38, 26])
  assert.throws(() => go(s, 'heal', { target: 'a', rolls: { damage: 19 } }))
  assert.throws(() => go(next, 'heal', heal))
  const out = go(s, 'heal', { target: 'b', rolls: { hit: 20 } })
  assert.equal(out.cast.b.hp, 54)
  const regen = go(go(out, 'end'), 'start', { actor: 'b' })
  assert.equal(go(regen, 'heal', { actor: 'b', target: 'b', rolls: { damage: 8 } }).cast.b.hp, 62)
})
