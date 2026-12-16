import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compile, inspect } from '../arena/cinema/timeline.mjs'
import { mixScene, rate } from '../arena/cinema/sound.mjs'
const scene = (id) =>
  JSON.parse(readFileSync(new URL('../arena/cinema/scenes/flash-' + id + '.json', import.meta.url)))

test('Animation on threes keeps the camera moving and preserves off-beat key poses', () => {
  const data = scene('b')
  data.actors.runner.cadence = [[0, 3]]
  const { sample } = compile(data)
  assert.deepEqual(sample(27).actors.runner, sample(28).actors.runner)
  assert.notEqual(sample(27).cx, sample(28).cx)
  assert.equal(sample(29).actors.runner.pose, 'walk')
  assert.equal(sample(29).actors.runner.age, 0)
  assert.equal(sample(30).actors.runner.age, 0)
})
test('A and B share contact but give the compression and launch different clocks', () => {
  for (const [id, release, land] of [
    ['a', 122, 127],
    ['b', 118, 122],
  ]) {
    const take = compile(scene(id)),
      { sample } = take
    assert.deepEqual(inspect(take), [])
    assert.equal(sample(112).actors.runner.pose, 'drive')
    assert.ok(sample(112).fx.some((e) => e.kind === 'pinch'))
    assert.equal(sample(114).actors.curse.pose, 'buckle')
    assert.equal(
      sample(114).fx.some((e) => e.kind === 'knuckle'),
      id === 'b',
    )
    assert.equal(sample(release - 1).actors.curse.lift, 0)
    assert.ok(sample(release + 2).actors.curse.lift > 25)
    assert.equal(sample(land).actors.curse.lift, 0)
    assert.ok(sample(land + 3).actors.curse.lift < sample(release + 2).actors.curse.lift)
    assert.equal(sample(land + 6).actors.curse.lift, 0)
    assert.ok(sample(240).fx.some((e) => e.kind === 'fracture'))
    const pcm = mixScene(take.scene)
    const section = (a, b) => pcm.subarray(Math.round((rate * a) / 24), Math.round((rate * b) / 24))
    assert.ok(!section(106, 109).some(Boolean))
    assert.ok(section(116, 119).some((n) => Math.abs(n) > 18500))
  }
})
test('Aftershock keeps B’s punch, rolls across the bounce and stages a failed first recovery', () => {
  const b = compile(scene('b')),
    c = compile(scene('c'))
  assert.deepEqual(inspect(c), [])
  const state = ({ project, ...frame }) => frame
  for (let f = 0; f < 112; f++) assert.deepEqual(state(c.sample(f)), state(b.sample(f)))
  const mire = (f) => c.sample(f).actors.curse
  assert.equal(b.sample(112).actors.curse.shock, undefined)
  for (let f = 112; f <= 118; f++) {
    assert.deepEqual(c.sample(f).actors.runner, b.sample(f).actors.runner)
    assert.equal(mire(f).shock, f - 112)
  }
  assert.ok(mire(120).lift > mire(126).lift && mire(126).lift > 0)
  assert.equal(mire(122).lift, 0)
  for (let f = 118; f < 130; f++) assert.equal(mire(f).turn, (f - 118) / 12)
  assert.deepEqual(
    [139, 140, 158, 159].map((f) => c.sample(f).fx.some((e) => e.kind === 'grimace')),
    [false, true, true, false],
  )
  assert.deepEqual(
    [130, 175, 189, 220, 238].map((f) => mire(f).pose),
    ['down', 'kneel', 'down', 'rise', 'guard'],
  )
})
test('The compiler rejects invalid holds, overlapping arcs and unsupported graphic inserts', () => {
  for (const update of [
    (s) => (s.actors.runner.cadence = [[0, 0]]),
    (s) =>
      (s.actors.runner.cadence = [
        [6, 3],
        [4, 2],
      ]),
    (s) =>
      (s.actors.curse.flight = [
        [2, 7, 30, 0],
        [6, 9, 40, 0],
      ]),
    (s) => (s.actors.curse.flight = [[2, 7, -40, 1]]),
    (s) => s.fx.push({ kind: 'knuckle', at: 22, duration: 2, target: 'curse' }),
    (s) => s.fx.push({ kind: 'impact', style: 'unknown', at: 22, duration: 2 }),
  ]) {
    const spec = scene('a')
    update(spec)
    assert.throws(() => compile(spec))
  }
})
