import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createDomain, DOMAINS, DOMAIN_FORMS } from '../arena/domain.mjs'
import { renderer } from '../arena/render.mjs'
import { interior } from '../arena/locations.mjs'
import { floor } from '../arena/fight.mjs'
import { transferParty } from '../arena/world.mjs'
import { reveal, door } from '../arena/court.mjs'
import { perceive } from '../arena/seats.mjs'

const { createCanvas } = await import('@napi-rs/canvas').catch(() =>
  createRequire(process.execPath)('@napi-rs/canvas'),
)

test('Domain Expansion presets render cleanly across Incomplete, Complete (Inside/Outside), and Open-Barrier in High and Low quality', () => {
  const map = interior({ id: 'domain-unit-clinic', type: 'clinic', name: 'Harbor Clinic' })
  for (let i = 0; i < map.rooms.length; i++) reveal(map, i)
  const doorAt = map.tiles.find((t) => t.kind === 'door' && t.leads === 1 && t.solid).at
  const hallAt = doorAt + map.width
  const recAt = doorAt - map.width
  let state = perceive(transferParty(floor(), map, { a: hallAt, b: recAt }).to)
  state = door(state, doorAt)

  const cw = state.width * 22
  const ch = state.height * 22

  const renderSample = (presetId, form, domainOutside = false, quality = 'high') => {
    const c = createCanvas(cw, ch)
    const r = renderer(c, null, () => createCanvas(1, 1))
    const domain = createDomain(presetId, { caster: presetId === 'fire' ? 'a' : 'b', form })
    r.draw(420, { state, viewMode: 'angle', quality, domain, domainOutside })
    const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
    // Sample sparse stride hash to prove distinct non-blank visuals without slow full-buffer compare
    let hash = 0,
      nonZero = 0
    for (let i = 0; i < data.length; i += 97) {
      if (data[i] || data[i + 1] || data[i + 2]) nonZero++
      hash = (Math.imul(hash, 31) + data[i] + data[i + 1] + data[i + 2]) >>> 0
    }
    assert.ok(nonZero > 40, `Expected non-blank pixels for ${presetId} ${form}`)
    return hash
  }

  for (const presetId of Object.keys(DOMAINS)) {
    const sigs = new Set()
    for (const form of DOMAIN_FORMS) {
      sigs.add(renderSample(presetId, form, false, 'high'))
      sigs.add(renderSample(presetId, form, false, 'low'))
    }
    sigs.add(renderSample(presetId, 'complete', true, 'high'))
    assert.ok(sigs.size >= 4, `Expected distinct renders across Domain forms for ${presetId}`)
  }
})
