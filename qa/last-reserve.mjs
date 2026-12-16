import { createRequire } from 'node:module'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { eventPainter } from '../arena/cinema/release.mjs'
import { sheet } from '../arena/cinema/sheet.mjs'
import { renderTake } from '../host/cinema.mjs'
import { rehearsal } from './reserve-fixture.mjs'
const { createCanvas } = createRequire(process.execPath)('@napi-rs/canvas')
const clinic = process.argv.includes('--clinic')
const plan = rehearsal(clinic)
const draw = eventPainter(plan, createCanvas)
mkdirSync('local/cinema', { recursive: true })
const folder = mkdtempSync(clinic ? 'local/cinema/clinic-' : 'local/cinema/last-reserve-')
console.log(folder)
writeFileSync(
  folder + '/board.png',
  sheet(
    createCanvas,
    draw,
    plan.frames,
    [1, 72, 143, 153, 187, 250, 280, 345, 393, 445].filter(f => f < plan.frames).map((f) => [f, '']),
  ).toBuffer('image/png'),
)
if (!process.argv.includes('--board')) {
  const { video } = await renderTake(plan, new AbortController().signal)
  writeFileSync(folder + '/last-reserve.mp4', video)
}
