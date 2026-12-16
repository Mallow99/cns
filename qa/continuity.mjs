import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
import { continuity } from './continuity-fixture.mjs'
import { frontage, frontageFrame } from '../arena/cinema/frontage.mjs'
import { eventPainter } from '../arena/cinema/release.mjs'
import { sheet } from '../arena/cinema/sheet.mjs'
import { renderer } from '../arena/render.mjs'
import { spatial } from '../arena/cinema/spatial.mjs'
const { createCanvas } = createRequire(process.execPath)('@napi-rs/canvas')
const { before, restored, plan, at } = continuity()
const draw = eventPainter(plan, createCanvas)
const interior = spatial(plan, createCanvas)
const show = (f) => {
  const out = createCanvas(400, 225)
  if (f === 0 || f === 1) {
    const map = createCanvas(400, 225)
    renderer(map, null, () => createCanvas(1, 1)).draw(0, {
      state: f ? restored : before,
      focus: at,
      grid: true,
    })
    const c = out.getContext('2d')
    c.imageSmoothingEnabled = false
    c.drawImage(
      map,
      44 * (at % before.width) - 178,
      44 * Math.floor(at / before.width) - 90,
      400,
      225,
      0,
      0,
      400,
      225,
    )
    return out
  }
  if (f === 2 || f === 3)
    return frontageFrame(out, frontage(f === 2 ? before : restored, 'b', at), -1, plan.palette)
  if (f === 4 || f === 5)
    return (f === 4 ? interior : spatial({ ...plan, opening: plan.board }, createCanvas))(-11, {
      az: -42,
      el: 34,
      scale: 52,
      distance: 20,
      center: [0, -1, 1],
      origin: [200, 119],
    })
  return draw(f)
}
mkdirSync('local/cinema', { recursive: true })
const labels = [
  'Board before',
  'Board reloaded',
  'Street before',
  'Street reloaded',
  'Inside before',
  'Inside reloaded',
  'Breach',
  'Pull back',
]
writeFileSync(
  'local/cinema/continuity.png',
  sheet(
    createCanvas,
    show,
    plan.frames,
    [0, 1, 2, 3, 4, 5, 159, 207].map((n, i) => [n, labels[i]]),
  ).toBuffer('image/png'),
)
