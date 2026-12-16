import test from 'node:test'
import assert from 'node:assert/strict'
import { rehearse } from '../arena/cinema/director.mjs'
import { street, rescue, breach } from '../arena/cinema/cues.mjs'
import { look } from '../arena/cinema/cast.mjs'
import { lens, orbit, track } from '../arena/cinema/camera.mjs'

test('Recast or move before the cue without moving the witness or the source scene', () => {
  for (const protectedId of ['avery', 'watcher', 'aki'])
    for (const offset of [0, -2]) {
      const scene = street({ protectedId, offset })
      const initial = structuredClone(scene)
      const take = rehearse(rescue({ protectedId }), scene)
      const packet = take.view('medic')
      assert.equal(packet.target.x, 9 + offset)
      assert.equal(packet.protectedId, protectedId)
      assert.equal(packet.plant, 10 + offset)
      assert.equal(packet.landing, 4 + offset)
      packet.target.x = 0
      assert.equal(take.view('medic').target.x, 9 + offset)
      take.skip()
      const { cast } = take.scene
      assert.equal(cast[protectedId].at, 84 + offset)
      assert.equal(cast.escort.at, 90 + offset)
      assert.deepEqual(cast.medic, initial.cast.medic)
      assert.deepEqual(scene, initial)
    }
  assert.notDeepEqual(look('avery').hair, look('watcher').hair)
  assert.throws(() => look('unknown'))
})

test('A blocked path never plays or settles, including on skip', () => {
  for (const at of [84, 86, 93, 98]) {
    const s = street()
    s.props.push({ at, wall: true })
    const take = rehearse(rescue(), s)
    take.play(0)
    take.tick(5000)
    take.skip()
    assert.equal(take.phase, 'blocked')
    assert.equal(take.view('avery'), null)
    assert.deepEqual(take.scene, s)
    assert.equal(take.settled, false)
  }
})

test('Hidden actor, unseen path and unknown seats receive no cut or framing', () => {
  const s = street({ hidden: true })
  assert.equal(rehearse(rescue(), s).view('medic'), null)
  s.cast.escort.hidden = false
  s.cast.avery.secret = 'private notes'
  s.tiles[86].room = 1
  s.sees.avery.push(1)
  const take = rehearse(rescue(), s)
  assert.equal(take.view('medic'), null)
  assert.equal(take.view('stranger'), null)
  assert.ok(take.view('avery'))
  assert.doesNotMatch(JSON.stringify(take.view('avery')), /secret|private notes/)
})

test('Interrupt before contact, scrub without applying, abandon or resume to the same outcome as skip', () => {
  const cue = rescue(),
    scene = street()
  const take = rehearse(cue, scene)
  take.play(0)
  take.tick(2750)
  assert.equal(take.frame, cue.contact)
  take.pause()
  take.tick(5000)
  assert.equal(take.frame, cue.contact)
  take.seek(64)
  take.play(7000)
  take.tick(8000)
  assert.equal(take.phase, 'ended')
  const skipped = rehearse(cue, scene)
  skipped.skip()
  assert.deepEqual(take.scene, skipped.scene)
  const abandoned = rehearse(cue, scene)
  abandoned.seek(86)
  abandoned.seek(64)
  abandoned.cancel()
  abandoned.skip()
  assert.deepEqual(abandoned.scene, scene)
  assert.equal(abandoned.view('medic'), null)
})

test('A replay or repeated skip never calls the outcome twice', () => {
  let calls = 0
  const take = rehearse({ fps: 24, length: 3, prepare: () => ({ commit: () => ({ calls: ++calls }) }) }, {})
  take.skip()
  take.skip()
  take.play(0)
  take.tick(2000)
  take.seek(0)
  take.skip()
  assert.equal(calls, 1)
})

test('Breach shares one clock and selects a single clip per seat', () => {
  const take = rehearse(breach, {})
  take.seek(386)
  assert.equal(take.view('avery').beat, take.view('medic').beat)
  take.seek(387)
  assert.equal(take.view('avery').beat, 'Flight')
  assert.equal(take.view('medic').beat, 'Breach')
  assert.doesNotMatch(take.view('medic').clip, /Avery/)
  assert.equal(take.view('stranger'), null)
  take.skip()
  assert.equal(take.view('medic').beat, 'Overhead')
  assert.equal(take.view('medic').hold, false)
  assert.equal(take.view('avery').hold, true)
})

test('Orbit keeps the focal point fixed and a single track clamps at both ends', () => {
  assert.equal(orbit(0).az, -24)
  assert.equal(orbit(1).az, -188)
  for (const t of [0, 0.13, 0.45, 0.73, 1]) {
    const p = lens(orbit(t))
    assert.deepEqual(p(2.5, 0, 1.28).slice(0, 2), [200, 114])
    assert.notEqual(p(3, 2, 1)[2], p(3, -2, 1)[2])
  }
  const keys = [
    [0, 4, 9],
    [2, 6, 1],
  ]
  assert.deepEqual(track(keys, -1), [4, 9])
  assert.deepEqual(track(keys, 1), [5, 5])
  assert.deepEqual(track(keys, 3), [6, 1])
})
