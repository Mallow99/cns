// Visual checks run separately so node --test has no native graphics dependency.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { readFileSync, existsSync } from 'node:fs'
import { createTake, length } from './starter.mjs'
import { createTake as beam } from './beam.mjs'
const { createCanvas } = await import('@napi-rs/canvas').catch(() =>
  createRequire(process.execPath)('@napi-rs/canvas'),
)
const a = createTake(createCanvas, 'avery'),
  w = createTake(createCanvas, 'watcher')
const hash = createHash('sha256')
for (let f = 0; f < length; f++) {
  const png = a(f).toBuffer('image/png')
  hash.update(png)
  if (f === 66) assert.ok(!png.equals(w(f).toBuffer('image/png')))
}
assert.equal(
  hash.digest('hex'),
  'a178cf2272925f68146925911fc47d0c7e1044ff3bb4ffe7d6c0a7c344f65c06',
  'Check Beam 04 rescue PNGs or the installed canvas version',
)
const ref = beam(createCanvas, 'avery'),
  swap = beam(createCanvas, 'watcher')
for (const f of [18, 183, 346, 402, 915, 220, 276, 535, 839]) {
  const one = ref(f).toBuffer('image/png'),
    two = swap(f).toBuffer('image/png')
  const visible = [18, 183, 346, 402, 915].includes(f)
  assert.equal(!one.equals(two), visible, 'Check the cast change at ' + f)
  const file = 'local/cinema/beam-watcher/' + String(f).padStart(4, '0') + '.png'
  if (existsSync(file)) assert.ok(two.equals(readFileSync(file)), 'Refresh the Watcher preview for frame ' + f)
}
console.log('87 original frames matched. Recast, continuity and solo inserts passed.')
