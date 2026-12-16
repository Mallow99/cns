import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { rooms, prop, validateEnvironment, dimensions } from '../arena/scenery.mjs'
import { stamps, stamp } from '../arena/cinema/stamps.mjs'
import { compile } from '../arena/cinema/timeline.mjs'
import { compose } from '../arena/cinema/beats.mjs'
import { painter } from '../arena/cinema/paint.mjs'
import { createRequire } from 'node:module'
const { createCanvas } = await import('@napi-rs/canvas').catch(() =>
  createRequire(process.execPath)('@napi-rs/canvas'),
)
const archive = () => JSON.parse(readFileSync(new URL('../arena/cinema/scores/archive.json', import.meta.url)))
const image = (score, f = 0) => painter(compile(compose(score)), createCanvas)(f).toBuffer('image/png')
test('Portable set preserves state, edits are local and visible in a render', () => {
  const spec = archive()
  const before = image(spec)
  const copy = compose(spec)
  const shelf = spec.environment.props.find((p) => p.kind === 'shelf')
  shelf.count = 2
  const changed = image(spec)
  assert.notDeepEqual(changed, before)
  spec.environment.props.find((p) => p.kind === 'door').open = true
  assert.notDeepEqual(image(spec), changed)
  assert.equal(copy.environment.props.find((p) => p.kind === 'shelf').count, 3)
  assert.deepEqual(image(JSON.parse(JSON.stringify(spec))), image(spec))
  for (const layout of rooms) validateEnvironment(layout)
})
test('All instant objects round-trip as editable sprites and layer above or below the same actor', () => {
  const s = archive()
  for (const name of Object.keys(stamps)) {
    const p = prop('pixel', 137, 'test', { name, y: 177, pixels: stamp(name), size: 3 })
    assert.deepEqual(dimensions(p), [48, 48])
    s.environment.props = [p]
    const first = image(s)
    p.front = true
    assert.notDeepEqual(first, image(s))
    assert.deepEqual(compose(s).environment.props[0].pixels, stamp(name))
  }
})
test('A beat script and recastable finale can both carry an independently authored set', () => {
  const spec = archive()
  const compiled = compose({
    title: 'Study',
    set: 'interior',
    environment: spec.environment,
    finale: 'stylized',
  })
  assert.deepEqual(compiled.environment, spec.environment)
  assert.equal(
    compiled.fx.some((e) => e.kind === 'train'),
    false,
  )
  assert.throws(
    () => compose({ ...spec, set: 'street', beats: [{ frames: 104, shot: ['orbit'] }] }),
    /side view/,
  )
})
test('Reject invalid scene imports before they reach the canvas', () => {
  for (const edit of [
    (e) => e.props.push(e.props[0]),
    (e) => (e.props[1].size = Infinity),
    (e) => (e.props[0].kind = 'unknown'),
    (e) => (e.props[0].name = ''),
    (e) => (e.props[0].tint = 'url()'),
    (e) => (e.props[0].id = 'x y'),
    (e) => (e.props[0] = prop('pixel', 0, 'tile', { pixels: ['ffff'] })),
    (e) => (e.props[0] = prop('shelf', 0, 'rack', { count: 13 })),
    (e) => (e.props[0].front = 'yes'),
    (e) => (e.theme = 'constructor'),
  ]) {
    const s = archive()
    edit(s.environment)
    assert.throws(() => compose(s), /Scenery/)
  }
})
