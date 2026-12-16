import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compose, expand } from '../arena/cinema/beats.mjs'
import { compile, inspect } from '../arena/cinema/timeline.mjs'
import { mixScene, rate } from '../arena/cinema/sound.mjs'
const load = (id, folder = 'scores') =>
  JSON.parse(readFileSync(new URL('../arena/cinema/' + folder + '/' + id + '.json', import.meta.url)))
test('Expanded scenes stay ordinary JSON and both reference tracks are lossless', () => {
  const spec = load('aftershock')
  for (const [finale, file] of [
    ['stylized', 'flash-b'],
    ['aftershock', 'flash-c'],
  ]) {
    const expected = load(file, 'scenes')
    assert.equal(expand(expected), expected)
    const source = { ...spec, title: expected.title, finale }
    assert.deepEqual(compose(source), expected)
    const copy = compose(source)
    copy.camera[0][1] = 999
    copy.actors.runner.look = 'avery'
    assert.deepEqual(compose(source), expected)
  }
})
test('An original shot can lead into a displaced ending with contact, insert, marks and landing in sync', () => {
  const score = {
    ...load('aftershock'),
    set: 'roof',
    cast: { runner: ['avery', 28, 1], curse: ['mire', 343, -1] },
    beats: [
      { frames: 30, act: { runner: ['run', 98] }, camera: [192, 125, 1.2] },
      { frames: 20, eye: 'runner', camera: [158, 128, 1.39] },
    ],
  }
  const out = compose(score),
    take = compile(out)
  assert.equal(out.frames, 218)
  assert.deepEqual(out.contacts, [[78, 'runner', 'curse']])
  assert.equal(take.sample(78).actors.runner.x, 205)
  assert.equal(take.sample(78).actors.curse.x, 278)
  assert.equal(take.sample(78).actors.runner.look, 'avery')
  assert.equal(take.sample(78).fx.find((e) => e.kind === 'pinch').x, 251)
  assert.equal(take.sample(88).actors.curse.lift, 0)
  assert.ok(take.sample(106).fx.some((e) => e.kind === 'grimace'))
  assert.ok(out.marks.some(([f, title]) => f === 115 && title === 'Reflex'))
  assert.ok(out.sound.some(([f, cue]) => f === 88 && cue === 'crash'))
  assert.deepEqual(inspect(take), [])
})
test('Pausing a beat retimes both characters, release, sound and persistent damage', () => {
  const s = load('counter')
  for (const delay of [0, 17]) {
    s.beats[0].frames = 24 + delay
    const out = compose(s),
      take = compile(out),
      hit = 40 + delay
    assert.equal(out.contacts[0][0], hit)
    assert.equal(take.sample(hit).actors.scout.dir, -1)
    assert.equal(take.sample(hit + 3).f, hit)
    assert.equal(take.sample(hit + 4).f, hit + 4)
    assert.equal(take.sample(hit + 10).actors.foe.lift, 23)
    assert.equal(take.sample(hit + 14).actors.foe.lift, 0)
    assert.equal(take.sample(hit + 14).actors.foe.x, 96)
    assert.ok(out.sound.some(([f, cue]) => f === hit + 14 && cue === 'crash'))
    assert.ok(take.sample(out.frames - 1).fx.some((e) => e.kind === 'scar' && e.x === 96))
    assert.deepEqual(inspect(take), [])
    assert.equal(mixScene(out).length, Math.round((out.frames * rate) / 24))
  }
})
test('The warning, eye insert and reversal need no combat cues', () => {
  const turn = compose(load('turn')),
    take = compile(turn)
  assert.deepEqual(inspect(take), [])
  assert.equal(turn.contacts.length, 0)
  assert.equal(take.sample(42).fx.find((e) => e.kind === 'eye').target, 'scout')
  assert.equal(take.sample(53).actors.scout.dir, -1)
  assert.equal(take.sample(54).actors.scout.dir, 1)
  assert.equal(take.sample(54).actors.scout.x, 127)
})
test('Hits scale to their performers, duration and screen direction', () => {
  for (const [kind, n] of [
    ['tap', 2],
    ['heavy', 4],
    ['ink', 6],
  ]) {
    const spec = compose({
      title: 'Test',
      cast: { a: ['watcher', 175], b: ['mire', 243, -1] },
      beats: [{ frames: n + 2, hit: ['a', 'b', kind] }],
    })
    assert.equal(spec.fx.find((e) => e.kind === 'stop').duration, n)
    assert.equal(
      spec.fx.some((e) => e.kind === 'knuckle'),
      kind === 'ink',
    )
    assert.equal(
      spec.fx.some((e) => e.kind === 'impact'),
      kind !== 'tap',
    )
    assert.deepEqual(inspect(compile(spec)), [])
  }
})
test('Catch unsupported portraits, accidental teleports, timing errors and misspelled cues before painting', () => {
  const c = load('aftershock')
  assert.throws(() => compose({ ...c, cast: { runner: 'watcher', curse: 'lilt' } }), /Mire/)
  assert.throws(
    () =>
      compose({ ...c, cast: { runner: ['watcher', 150], curse: ['mire', 314, -1] }, beats: [{ frames: 24 }] }),
    /245/,
  )
  for (const [edit, why] of [
    [(s) => (s.beats[0].camra = [0, 1, 2]), /Beat 1.*camra/],
    [(s) => (s.beats[0].act.noone = 'walk'), /Beat 1.*noone/],
    [(s) => (s.beats[2].act.scout[2] = 1), /reach/],
    [(s) => (s.beats[3].frames = 3), /at least/],
    [(s) => (s.beats[5].sound = [[100, 'bell']]), /Beat 6.*offset/],
    [(s) => s.beats.splice(5), /landing/],
  ]) {
    const spec = load('counter')
    edit(spec)
    assert.throws(() => compose(spec), why)
  }
})
