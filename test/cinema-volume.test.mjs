import test from 'node:test'
import assert from 'node:assert/strict'
import { space, color, plume } from '../arena/cinema/volume.mjs'
import { releaseCamera } from '../arena/cinema/spatial.mjs'
import { study, vow } from '../arena/cinema/session-study.mjs'
import { planEvent } from '../arena/cinema/event.mjs'

function render(az, obstruction) {
  const image = { data: new Uint8ClampedArray(400 * 225 * 4) }
  const canvas = { getContext: () => ({ createImageData: () => image, putImageData() {} }) }
  const d = space(canvas, { az, el: 0, scale: 32, distance: 20, center: [0, 0, 1], origin: [200, 112] })
  if (obstruction) d.box(0, 3, 0, 1, 0.3, 2, color('#2222ff'))
  d.march({ radius: 2, top: 3, sample: () => color('#ff2200') })
  return (u, v) => Array.from(image.data.slice((v * 400 + u) * 4, (v * 400 + u) * 4 + 3))
}

test('Solid geometry hides only the part of the volume in its shadow from this lens', () => {
  const open = render(0, false),
    front = render(0, true),
    reverse = render(180, true)
  assert.deepEqual(open(200, 112), [255, 34, 0])
  assert.notDeepEqual(front(200, 112), open(200, 112))
  assert.deepEqual(front(240, 112), open(240, 112))
  assert.deepEqual(reverse(200, 112), open(200, 112))
})

test('The cloud occupies depth, rises and disperses independently of camera movement', () => {
  const palette = ['#aa2233', '#ff7755', '#ffcc00', '#fffafa']
  const field = plume(22, palette)
  assert.ok(releaseCamera(62).az - releaseCamera(0).az > 90)
  assert.ok(field.top > plume(2, palette).top)
  for (const z of [-1, 0, 1]) assert.ok(field.sample(0, z, 4) >>> 24)
  assert.equal(plume(71, palette).sample(0, 0, 4) >>> 24, 0)
})

test('A prepared exterior requires explicit selection and a newly witnessed breach', () => {
  const state = study()
  const views = [{ ...vow.views[0], exterior: 'quay' }]
  const prior = { state: structuredClone(state), revision: 1 }
  assert.throws(() => planEvent(state, { ...vow, views, fromRevision: 1 }, prior), /breach/)
  state.tiles[134].damage = 'breach'
  state.tiles[134].solid = false
  assert.equal(planEvent(state, { ...vow, views, fromRevision: 1 }, prior).takes[0].exterior, 'quay')
  assert.equal(planEvent(state, vow).takes[0].exterior, undefined)
})
