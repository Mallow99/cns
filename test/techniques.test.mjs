import test from 'node:test'
import assert from 'node:assert/strict'
import { resolve } from '../core/resolve.mjs'
import { scene } from '../core/encounter.mjs'
import { fighter, wavering } from '../core/rules.mjs'
import { compile, table, validate } from '../core/format.mjs'
import { fire, pitch } from '../content/techniques.mjs'
import { student } from '../host/prelude.mjs'

function fight(...cast) {
  let state = scene(...cast)
  return (cmd, books) => {
    if (cmd) state = resolve(state, cmd, books)
    return state
  }
}
const start = (actor) => ({ actor, type: 'start' })
const end = (actor) => ({ actor, type: 'end' })
const shot = (move, extra = {}) => ({
  type: 'cast',
  actor: 'aki',
  book: 'fire',
  move,
  target: 'avery',
  rolls: { avery: { hit: 12, damage: 4 } },
  ...extra,
})
const mat = (move, extra = {}) => ({
  type: 'cast',
  actor: 'avery',
  book: 'pitch',
  move,
  prop: 'p1',
  target: 'aki',
  ...extra,
})
test('Compact format and JSON compile to the same executable technique', () => {
  assert.deepEqual(compile(fire, table(fire), 'table'), compile(fire, JSON.stringify(fire), 'json'))
  assert.throws(() => compile(fire, table(fire).replace('4 4 4', '4'), 'table'))
  const bad = structuredClone(pitch)
  bad.moves[0].steps[0].op = 'execute'
  assert.throws(() => validate(bad))
  const book = structuredClone(fire)
  book.id = 'winter'
  book.moves[0].id = 'snow'
  const run = fight(student('aki', { grants: ['winter'] }), student('avery'))
  run(start('aki'))
  assert.equal(run(shot('snow', { book: 'winter' }), [book]).cast.avery.ce, 41)
})
test('Volley depletes target, actual drain funds next shot with personal minimum, expires next turn', () => {
  const target = student('avery')
  target.ce = 2
  const run = fight(student('aki'), target)
  run(start('aki'))
  run(shot('tap'))
  const s = run(shot('tap'))
  assert.ok(wavering(s.cast.avery))
  assert.equal(s.cast.aki.resources.length, 2)
  assert.throws(() => run(shot('shot', { use: 2 })))
  const next = run(shot('shot'))
  assert.equal(next.cast.aki.ce, 117)
  assert.equal(next.cast.aki.resources.length, 1)
  run(end('aki'))
  assert.equal(run(start('aki')).cast.aki.resources.length, 1)
  assert.deepEqual(run(end('aki')).cast.aki.resources, [])
})
test('Backburn checks every occupant, including allies. Missing dice abort the entire cast', () => {
  const foe = student('avery', { at: 2 })
  const ally = student('watcher', { at: 2, team: 'aki' })
  const initial = scene(student('aki'), foe, ally)
  initial.props.push({ at: 2, tags: ['ce-cloud'] }, { at: 2, tags: ['chair'] })
  const s = resolve(initial, start('aki'))
  assert.throws(() => resolve(s, shot('sweep', { at: 2 })))
  assert.equal(s.cast.aki.ce, 120)
  const out = resolve(s, shot('sweep', { at: 2, rolls: { avery: { hit: 20 }, watcher: { hit: 20 } } }))
  assert.deepEqual(out.props, [{ at: 2, tags: ['chair'] }])
  assert.deepEqual([out.cast.avery.hp, out.cast.watcher.ce, out.cast.aki.resources[0].amount], [68, 38, 4])
})
test('Reaction has a bank, source and timing. Backdraft has no hit roll', () => {
  const run = fight(student('aki'), student('avery'))
  run(start('aki'))
  run({ ...end('aki'), bank: 'GC' })
  run(start('avery'))
  const c = shot('vent', {
    window: 'melee-hit',
    source: 'avery',
    against: 'aki',
    rolls: { avery: { damage: 7 } },
  })
  assert.throws(() => run({ ...c, window: 'miss' }))
  assert.equal(run(c).cast.avery.hp, 83)
  assert.throws(() => run(c))
})
test('Pour → Engulf → Squeeze → Set changes escape price and disables squeezing', () => {
  const run = fight(student('avery'), student('aki', { at: 2 }))
  run(start('avery'))
  run(mat('pour', { at: 1 }))
  run(end('avery'))
  run(start('avery'))
  run(mat('engulf', { rolls: { aki: { hit: 13, damage: 18 } } }))
  run(end('avery'))
  run(start('aki'))
  assert.throws(() => run({ type: 'move', actor: 'aki', to: 1 }))
  assert.equal(resolve(run(), { type: 'escape', actor: 'aki', prop: 'p1' }).cast.aki.wallet, 'SC')
  run(end('aki'))
  run(start('avery'))
  assert.equal(run(mat('squeeze', { rolls: { aki: { damage: 7 } } })).cast.aki.hp, 55)
  run({ actor: 'avery', type: 'set', prop: 'p1' })
  assert.throws(() => run(mat('squeeze', { rolls: { aki: { damage: 7 } } })))
  run(end('avery'))
  run(start('aki'))
  assert.equal(run({ type: 'escape', actor: 'aki', prop: 'p1' }).cast.aki.wallet, 'C')
})
test('Material cap, sticky movement, 20-point wall and Wavering', () => {
  const run = fight(student('avery'), student('aki', { at: 1 }))
  run(start('avery'))
  run(mat('pour', { at: 1 }))
  run(mat('pour', { at: 0 }))
  run(end('avery'))
  run(start('aki'))
  assert.equal(run({ type: 'move', actor: 'aki', to: 2 }).cast.aki.wallet, 'S')
  run(end('aki'))
  run(start('avery'))
  assert.throws(() => run(mat('pour', { at: 0 })))
  assert.throws(() => run(mat('wall', { at: 1 })), /Occupied/)
  run(mat('wall', { at: -1 }))
  const hit = { type: 'impact', actor: 'aki', prop: 'p3' }
  assert.equal(run({ ...hit, damage: 19 }).props.length, 3)
  assert.equal(run({ ...hit, damage: 20 }).props.length, 2)
  const a = student('avery')
  a.ce = 2
  const dry = fight(a)
  dry(start('avery'))
  assert.equal(dry(mat('pour', { at: 0 })).props[0].phase, 'set')
})
test('No CE capacity cannot be Engulfed. Attack with a patch origin. Shell opens a private modifier', () => {
  const run = fight(student('avery'), fighter({ id: 'aki', traits: ['complete'], mind: 1, at: 2 }))
  run(start('avery'))
  run(mat('pour', { at: 1 }))
  run(end('avery'))
  run(start('avery'))
  assert.throws(() => run(mat('engulf', { rolls: { aki: { hit: 20 } } })))
  assert.equal(run(mat('lash', { rolls: { aki: { hit: 20 } } })).cast.aki.hp, 341)
  run(end('avery'))
  run(start('avery'))
  run({ ...end('avery'), bank: 'GC' })
  run(start('aki'))
  assert.equal(run(mat('shell', { window: 'before', against: 'avery', source: 'aki' })).prompts[0].factor, 0.5)
})
