import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compile, inspect, monsters, validate } from '../arena/cinema/timeline.mjs'
import { mixScene, rate } from '../arena/cinema/sound.mjs'
const load = (name) =>
  JSON.parse(readFileSync(new URL('../arena/cinema/scenes/' + name + '.json', import.meta.url)))
const platform = () => load('last-train')

test('Two independently staged cuts and the comparative study pass a full timeline scan', () => {
  for (const name of ['roof-call', 'last-train', 'curse-study']) {
    const take = compile(load(name))
    assert.deepEqual(inspect(take), [])
    assert.throws(() => take.sample(take.scene.frames))
  }
})
test('A new character changes the face cue in the same scene without moving feet or mutating earlier samples', () => {
  const scene = platform(),
    locations = []
  for (const name of monsters) {
    scene.actors.curse.look = name
    const take = compile(scene)
    const frame = take.sample(41)
    const e = frame.fx.find((e) => e.kind === 'spark')
    assert.ok(e.y > 0 && e.y < frame.actors.curse.y)
    assert.equal(frame.actors.curse.y, 186)
    locations.push(e.y)
    scene.actors.curse.look = 'changed'
    assert.equal(take.sample(41).actors.curse.look, name)
  }
  assert.equal(new Set(locations).size, monsters.length)
})
test('Visible ranges, direction and spoken cut-ins follow the authored clock', () => {
  const t = compile(load('roof-call'))
  assert.equal(t.sample(79).actors.stranger, undefined)
  assert.equal(t.sample(80).actors.stranger.look, 'watcher')
  assert.equal(t.sample(53).actors.runner.dir, 1)
  assert.equal(t.sample(54).actors.runner.dir, -1)
  assert.ok(t.sample(24).fx.some((e) => e.text === 'AKI!'))
  assert.ok(!t.sample(47).fx.some((e) => e.kind === 'caption'))
})
test('Stop freezes performance while release effects remain independently timed', () => {
  const t = compile(platform())
  const first = t.sample(112),
    last = t.sample(117)
  assert.deepEqual(first.actors, last.actors)
  assert.equal(first.zoom, last.zoom)
  assert.ok(first.fx.some((e) => e.kind === 'impact'))
  assert.ok(!last.fx.some((e) => e.kind === 'impact'))
  assert.notDeepEqual(t.sample(121).actors, last.actors)
  assert.equal(t.sample(242).fx.filter((e) => e.kind === 'scar').length, 2)
})
test('Malformed instructions fail early with field-level diagnostics', () => {
  for (const [mutate, match] of [
    [(s) => (s.frames = 0), /frames/],
    [(s) => (s.execute = 'ignored'), /unknown field/],
    [(s) => (s.actors.runner.keys[1][0] = 0), /frame order/],
    [(s) => s.fx.push({ at: 3, kind: 'eye', duration: 3, target: 'curse' }), /human/],
    [(s) => s.fx.push({ at: 1, kind: 'impact', duration: 42 }), /impact/],
    [(s) => (s.camera[1][4] = 'fast'), /curve/],
    [(s) => (s.fx[2].anchor = 'mystery'), /anchor/],
    [(s) => (s.fx[2].target = 'someone-else'), /anchor|target/],
    [(s) => (s.fx[2].duration = 999), /time/],
    [(s) => (s.actors.runner.look = 'missing'), /Stride/],
  ]) {
    const s = platform()
    mutate(s)
    assert.throws(() => validate(s), match)
  }
})
test('Review detects a missed contact and an abrupt jump in the camera', () => {
  const s = platform()
  s.actors.runner.keys.find(([t]) => t === 112)[1] = -34
  s.camera[0][4] = 'hold'
  s.camera[1][1] = 390
  const flags = inspect(compile(s))
  assert.ok(flags.some((h) => h.frame === 112 && h.message.includes('spacing')))
  assert.ok(flags.some((h) => h.frame === 50 && h.message.includes('camera')))
})
test('Chip score and effects mix deterministically to the exact sample count', () => {
  const s = load('roof-call')
  const audio = mixScene(s)
  assert.equal(audio.length, (rate * s.frames) / 24)
  assert.deepEqual(audio, mixScene(s))
  assert.ok(audio.some((v) => v > 1000))
  assert.ok(!mixScene({ ...s, sound: [] }).some(Boolean))
})
