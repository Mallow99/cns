import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compose } from '../arena/cinema/beats.mjs'
import { compile, inspect } from '../arena/cinema/timeline.mjs'
import { lens } from '../arena/cinema/camera.mjs'
const load = (id) =>
  JSON.parse(readFileSync(new URL('../arena/cinema/scores/' + id + '.json', import.meta.url)))
test('Rush into a native grip, release and separate in either direction without shifting the bystander', () => {
  for (const d of [1, -1]) {
    const data = load('relay')
    data.cast.lead = ['medic', 200 - d * 162, d]
    data.cast.scout = ['aki', 200 + d * 78, d, 'guard']
    data.cast.witness = ['watcher', 175, -1, 'idle', 137, 2]
    data.beats.splice(3)
    const take = compile(compose(data)),
      s = (f) => take.sample(f)
    assert.deepEqual(inspect(take), [])
    assert.equal(s(30).actors.lead.pose, 'grip')
    assert.equal(s(30).actors.scout.pose, 'caught')
    assert.equal(s(43).actors.scout.pose, 'recoil')
    assert.equal(s(57).actors.scout.pose, 'kneel')
    assert.equal(s(57).actors.scout.x, 200 + d * 163)
    for (let i = 1; i < 58; i++) {
      assert.equal(s(i).actors.witness.x, 175)
      assert.ok(Math.abs(s(i).cx - s(i - 1).cx) < 10)
      assert.equal(s(i).actors.lead.dir, d)
    }
  }
})
test('A vault and evade each leave the floor once and land at the programmed position', () => {
  const take = compile(compose(load('relay')))
  const m = (f) => take.sample(f).actors.lead
  for (const [start, stop, delta] of [
    [58, 78, -78],
    [78, 103, 125],
  ]) {
    assert.equal(m(start).lift, 0)
    assert.ok(m(start + 10).lift >= 10)
    assert.equal(m(stop).lift, 0)
    assert.equal(m(stop).x - m(start).x, delta)
  }
  assert.deepEqual(inspect(take), [])
})
test('The same recovery can use human and curse poses with no injected outcome or forced insert', () => {
  for (const look of ['avery', 'watcher', 'mire', 'wake', 'lilt', 'hollow']) {
    const take = compile(
      compose({
        title: 'test',
        cast: { p: [look, 192] },
        beats: [
          { frames: 60, move: ['struggle', 'p'], shot: ['push', 'p'] },
          { frames: 36, move: ['recover', 'p'], shot: ['reveal', 'p'] },
        ],
      }),
    )
    const pose = (f) => take.sample(f).actors.p.pose
    assert.equal(pose(17), 'kneel')
    assert.equal(pose(23), ['avery', 'watcher'].includes(look) ? 'fallen' : 'down')
    assert.equal(pose(59), 'guard')
    assert.equal(pose(95), 'guard')
    assert.equal(
      take.scene.fx.some((e) => e.kind === 'grimace'),
      false,
    )
    assert.deepEqual(inspect(take), [])
  }
})
test('Street orbit keeps one moving lens and holds the ends. Projection is deterministic across seeks.', () => {
  const take = compile(compose(load('crossing')))
  assert.deepEqual(inspect(take), [])
  const s = (f) => take.sample(f)
  assert.equal(s(0).district.camera.az, -2)
  assert.equal(s(153).district.camera.az, -166)
  assert.deepEqual(s(14).district.camera, s(0).district.camera)
  assert.deepEqual(s(117).district.camera, s(131).district.camera)
  assert.ok(s(0).actors.scout.x > s(0).actors.lead.x)
  assert.ok(s(131).actors.scout.x < s(131).actors.lead.x)
  const snapshot = s(56).actors
  for (let f = 15; f <= 117; f++) {
    const q = s(f),
      p = q.actors.scout
    assert.ok(q.district.camera.az < s(f - 1).district.camera.az)
    const [x, y, k] = lens(q.district.camera)(2.5 + (127 * 0.085) / 3.65, (34 * 0.085) / 3.65)
    assert.ok(Math.abs(p.x - x) < 1e-6 && Math.abs(p.y - y) < 1e-6 && Math.abs(p.scale - 0.085 * k) < 1e-6)
  }
  assert.deepEqual(snapshot, s(56).actors)
})
test('Reject incompatible layouts and impossible grabs before painting', () => {
  for (const [update, re] of [
    [(s) => (s.beats[0].shot = ['follow', 'bad']), /Unknown shot role/],
    [(s) => (s.beats[0].shot = ['orbit']), /street/],
    [(s) => (s.beats[0].camera = [200, 124, 1]), /either/],
    [(s) => s.beats.shift(), /hand range/],
    [(s) => (s.cast.scout[0] = 'mire'), /Stride/],
    [(s) => (s.beats[2].move[3] = 200), /distance/],
    [(s) => (s.beats[0].act = { lead: 'guard' }), /one movement/],
  ]) {
    const data = load('relay')
    update(data)
    assert.throws(() => compose(data), re)
  }
})
