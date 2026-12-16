import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
import { renderer } from '../arena/render.mjs'
import { interior } from '../arena/locations.mjs'
import { floor } from '../arena/fight.mjs'
import { transferParty } from '../arena/world.mjs'
import { door, reveal } from '../arena/court.mjs'
import { perceive } from '../arena/seats.mjs'
import { createDomain } from '../arena/domain.mjs'

const { createCanvas } = await import('@napi-rs/canvas').catch(() =>
  createRequire(process.execPath)('@napi-rs/canvas'),
)

mkdirSync('local', { recursive: true })

function buildScene() {
  const map = interior({ id: 'domain-showcase', type: 'clinic', name: 'Harbor Clinic' })
  for (let i = 0; i < map.rooms.length; i++) reveal(map, i)
  const d1 = map.tiles.find((t) => t.kind === 'door' && t.leads === 1 && t.solid).at
  const hallAt = d1 + map.width
  const recAt = d1 - map.width
  let state = perceive(transferParty(floor(), map, { a: hallAt + 3, b: recAt }).to)
  state = door(state, d1)
  return { state, hallAt, recAt }
}

const { state } = buildScene()
const cw = state.width * 44
const ch = state.height * 44

const paint = (presetId, form, { outside = false, camOpts = null, zoom = null, now = 650, caster = 'a' } = {}) => {
  const c = createCanvas(cw, ch)
  const r = renderer(c, null, () => createCanvas(1, 1))
  const domain = createDomain(presetId, { caster, form, phase: 1 })
  r.draw(now, {
    state,
    grid: true,
    viewMode: 'angle',
    camOpts: camOpts ?? { az: -26, el: 44, zoomScale: 1.05 },
    zoom,
    quality: 'high',
    domain,
    domainOutside: outside,
  })
  return c
}

function drawGridSheet(outPath, titleText, slots) {
  const pw = 920,
    ph = 580,
    pad = 24,
    hdr = 34
  const cols = 2,
    rows = 2
  const sheetW = pw * cols + pad * (cols + 1)
  const sheetH = (ph + hdr) * rows + pad * (rows + 1) + 52
  const out = createCanvas(sheetW, sheetH)
  const ctx = out.getContext('2d')
  ctx.fillStyle = '#090b12'
  ctx.fillRect(0, 0, sheetW, sheetH)
  ctx.fillStyle = '#ffd384'
  ctx.font = 'bold 24px Consolas, monospace'
  ctx.fillText(titleText, pad, 38)
  for (const [src, col, row, title] of slots) {
    const bx = pad + col * (pw + pad)
    const by = 54 + pad + row * (ph + hdr + pad)
    ctx.fillStyle = '#151a28'
    ctx.fillRect(bx, by, pw, hdr + ph)
    ctx.strokeStyle = '#3c4260'
    ctx.lineWidth = 2
    ctx.strokeRect(bx + 1, by + 1, pw - 2, hdr + ph - 2)
    ctx.fillStyle = '#8ddbc8'
    ctx.font = 'bold 14px Consolas, monospace'
    ctx.fillText(title, bx + 12, by + 22)
    ctx.imageSmoothingEnabled = false
    const scale = Math.min((pw - 16) / src.width, (ph - 16) / src.height)
    const dw = Math.round(src.width * scale),
      dh = Math.round(src.height * scale)
    ctx.drawImage(src, bx + Math.round((pw - dw) / 2), by + hdr + Math.round((ph - dh) / 2), dw, dh)
  }
  writeFileSync(outPath, out.toBuffer('image/png'))
  console.log('Saved', outPath)
}

drawGridSheet('local/look-domain-study.png', 'CNS · DOMAIN EXPANSION STUDY — PHLOGISTON (KILN OF ASHES)', [
  [paint('fire', 'incomplete', { caster: 'a' }), 0, 0, '01 · INCOMPLETE — FLOODING ROOMS & OPEN DOORS'],
  [paint('fire', 'complete', { caster: 'a' }), 1, 0, '02 · COMPLETE (INSIDE) — KILN OF ASHES REALM & MONOLITHS'],
  [paint('fire', 'open', { caster: 'a' }), 0, 1, '03 · OPEN-BARRIER — VOLCANIC CRUCIBLE TORII & RITUAL SIGIL'],
  [paint('fire', 'complete', { outside: true, caster: 'a' }), 1, 1, '04 · COMPLETE (EXTERIOR SHELL) — PITCH-BLACK BARRIER SPHERE'],
])

drawGridSheet('local/look-domain-pitch.png', 'CNS · DOMAIN EXPANSION STUDY — BLACK PITCH (MIRE OF UNENDING PITCH)', [
  [paint('pitch', 'incomplete', { caster: 'b' }), 0, 0, '01 · INCOMPLETE — FLOODING LIQUID PITCH ACROSS ROOM'],
  [paint('pitch', 'complete', { caster: 'b' }), 1, 0, '02 · COMPLETE (INSIDE) — MIRROR TAR & OBSIDIAN RIB-ARCHES'],
  [paint('pitch', 'open', { caster: 'b' }), 0, 1, '03 · OPEN-BARRIER — ABYSSAL SINGULARITY SPIRE & SIGILS'],
  [
    paint('pitch', 'open', {
      caster: 'b',
      camOpts: { az: 38, el: 40, zoomScale: 1.45, focusCenter: [11, 8.5] },
    }),
    1,
    1,
    '04 · OPEN-BARRIER CLOSE-UP + 360° ORBIT CHECK',
  ],
])
