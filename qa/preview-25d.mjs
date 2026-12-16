import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { server } from '../serve.mjs'
import { renderer } from '../arena/render.mjs'
import { create25dCamera } from '../arena/render25d.mjs'
import { spatial } from '../arena/cinema/spatial.mjs'
import { planEvent } from '../arena/cinema/event.mjs'
import { interior } from '../arena/locations.mjs'
import { addFigure } from '../arena/editor.mjs'
import { spawnSpec } from '../content/curses.mjs'
import { floor } from '../arena/fight.mjs'
import { transferParty } from '../arena/world.mjs'
import { door, reveal, breakWall } from '../arena/court.mjs'
import { perceive } from '../arena/seats.mjs'
import { arrival } from '../arena/session.mjs'

const { chromium } = await import('playwright').catch(() => createRequire(process.execPath)('playwright'))
const { createCanvas, loadImage } = await import('@napi-rs/canvas').catch(() =>
  createRequire(process.execPath)('@napi-rs/canvas'),
)

mkdirSync('local', { recursive: true })

function buildPreviewClinic() {
  const map = interior({ id: 'visual-clinic-25d', type: 'clinic', name: 'Harbor Clinic' })
  for (let i = 0; i < map.rooms.length; i++) reveal(map, i)
  const room1Door = map.tiles.find((t) => t.kind === 'door' && t.leads === 1).at
  const facadeDoor = map.tiles.find((t) => t.kind === 'door' && t.facade).at
  const wallPeek = map.tiles.find((t) => {
    if (t.kind !== 'wall' || !t.solid || t.border || t.facade) return false
    const adj = [-1, 1, -map.width, map.width].map((d) => map.tiles[t.at + d])
    return adj.some((n) => n?.room === 0 && n.kind === 'floor') && adj.some((n) => n?.room === 1 && n.kind === 'floor')
  })?.at
  const recordsFloor = [-1, 1, -map.width, map.width]
    .map((d) => wallPeek + d)
    .find((k) => map.tiles[k]?.room === 1 && map.tiles[k].kind === 'floor')
  let state = perceive(transferParty(floor(), map, { a: room1Door + map.width, b: recordsFloor }).to)
  state = door(state, room1Door)
  state = door(state, facadeDoor)
  if (wallPeek != null) state = breakWall(state, 'b', wallPeek, 'peek').state
  const curseSpot = state.tiles.find(
    (t) =>
      t.room === 4 &&
      t.kind === 'floor' &&
      !state.objects.some((o) => o.at === t.at) &&
      !Object.values(state.cast).some((a) => a.at === t.at),
  )
  if (curseSpot) addFigure(state, curseSpot.at, spawnSpec('siren-bell', { hidden: false }))
  return { state, room1Door, recordsFloor }
}

// 1. Offline 4-panel comparison + 6-panel 360° orbit audit
function renderSheets() {
  const { state, room1Door } = buildPreviewClinic()
  const cw = state.width * 44
  const ch = state.height * 44
  const paintPanel = (viewMode, camOpts = null, zoom = null, quality = 'high', style = null) => {
    const c = createCanvas(cw, ch)
    const r = renderer(c, style ? { style } : null, () => createCanvas(1, 1))
    r.draw(400, { state, grid: true, viewMode, camOpts, zoom, quality })
    return c
  }

  const pFlat = paintPanel('flat')
  const pTilt = paintPanel('tilt')
  const pAngle = paintPanel('angle')

  // 4th panel: 2.5D Spatial Cinema door opening mid-swing
  const clinicBase = interior({ id: 'visual-clinic-cinema', type: 'clinic', name: 'Harbor Clinic' })
  const dTile = clinicBase.tiles.find((t) => t.kind === 'door' && t.leads === 1 && t.solid)
  const hallFloor = [-1, 1, -clinicBase.width, clinicBase.width]
    .map((d) => dTile.at + d)
    .find((k) => clinicBase.tiles[k]?.room === 0 && !clinicBase.tiles[k].solid)
  const { to } = transferParty(floor(), clinicBase, { a: hallFloor, b: hallFloor + 1 })
  const cBefore = perceive(to)
  const cAfter = perceive(door(cBefore, dTile.at))
  const take = planEvent(
    cAfter,
    {
      id: 'preview-door',
      mode: 'surprise',
      prompt: 'Open door',
      outcome: 'Aki swings open the clinic door.',
      important: true,
      canAct: false,
      approved: true,
      fromRevision: 1,
      views: [{ id: 'v1', audience: 'a', origin: 'a', effect: 'moment', direction: 'pocket', line: 'Check inside.', stopAt: 'Next' }],
    },
    { state: cBefore, revision: 1 },
  ).takes[0]
  const cineCanvas = spatial(take, createCanvas)(7, {
    az: 36,
    el: 34,
    scale: 56,
    distance: 20,
    center: [0, -0.7, 0.85],
    origin: [200, 118],
  })

  const drawGridSheet = (outPath, titleText, cols, rows, slots) => {
    const pw = 920,
      ph = 580,
      pad = 24,
      hdr = 34
    const sheetW = pw * cols + pad * (cols + 1)
    const sheetH = (ph + hdr) * rows + pad * (rows + 1) + 52
    const out = createCanvas(sheetW, sheetH)
    const ctx = out.getContext('2d')
    ctx.fillStyle = '#0b0d15'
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

  drawGridSheet('local/look-25d-comparison.png', 'CNS · 2.5D PERSPECTIVE & ARCHITECTURE POLISH COMPARISON', 2, 2, [
    [pFlat, 0, 0, '01 · POLISHED 3/4 TABLETOP — ZERO-BLEED QUADRANTS · 10-FT HALLWAY · ORIENTED DOORS'],
    [pTilt, 1, 0, '02 · 2.5D TILTED PERSPECTIVE (VIEW: 2.5D) — WATERTIGHT CORNERS & WALL-ALIGNED PROPS'],
    [pAngle, 0, 1, '03 · 2.5D ANGLED DIORAMA (VIEW: ANGLE) — FORE/SIDE DEPTH ACROSS CLINIC'],
    [cineCanvas, 1, 1, '04 · 2.5D SPATIAL CINEMA — SEAMLESS QUADRANTS · THIN WALLS · ORIENTED SHELVES & DOOR'],
  ])

  drawGridSheet('local/look-25d-orbit.png', 'CNS · 360° ORBIT & CORNER / BOOKSHELF / SPRITE AUDIT', 3, 2, [
    [paintPanel('tilt', { az: 0, el: 50, zoomScale: 1 }), 0, 0, '01 · AZ 0° (SOUTH LOOKING NORTH)'],
    [paintPanel('angle', { az: 45, el: 46, zoomScale: 1 }), 1, 0, '02 · AZ +45° (SE CORNER VIEW)'],
    [paintPanel('angle', { az: 135, el: 46, zoomScale: 1 }), 2, 0, '03 · AZ +135° (NE LOOKING SW)'],
    [paintPanel('angle', { az: 225, el: 46, zoomScale: 1 }), 0, 1, '04 · AZ +225° (NW LOOKING SE)'],
    [paintPanel('angle', { az: 315, el: 46, zoomScale: 1 }), 1, 1, '05 · AZ +315° (SW LOOKING NE)'],
    [paintPanel('angle', { az: -26, el: 44, zoomScale: 1.1 }, room1Door), 2, 1, '06 · CLOSE-UP (CORNERS · SHELVES · SWING DOOR · SPRITES)'],
  ])

  drawGridSheet('local/look-25d-quality.png', 'CNS · GRAPHICS QUALITY & LIGHTING COMPARISON', 2, 2, [
    [paintPanel('angle', null, null, 'high', 'lantern'), 0, 0, '01 · LANTERN · HIGH QUALITY (BOUNCE · 4-SIDED AO · BLOOM · VIGNETTE)'],
    [paintPanel('angle', null, null, 'low', 'lantern'), 1, 0, '02 · LANTERN · LOW QUALITY (FAST SHADING)'],
    [paintPanel('angle', null, null, 'high', 'morning'), 0, 1, '03 · DAYLIGHT · HIGH QUALITY (INWARD WINDOW SHAFTS)'],
    [paintPanel('angle', null, null, 'high', 'violet'), 1, 1, '04 · AFTER HOURS · HIGH QUALITY (NIGHT BLOOM & SHAFTS)'],
  ])
}

renderSheets()

// 2. Live Chrome test: DM + Laptop Player 360° orbit, exact picking at rotated angles, music toggle, & tour clip
const app = server({ seatsFile: ':memory:' })
const bind = async (listener) => {
  await new Promise((r) => listener.listen(0, '127.0.0.1', r))
  return 'http://127.0.0.1:' + listener.address().port
}
const dmUrl = await bind(app)
const playerUrl = await bind(app.players.listener)
const browser = await chromium.launch({ channel: 'chrome', headless: true })

try {
  const clinic = interior({ id: 'live-25d-clinic', type: 'clinic', name: 'Harbor Clinic' })
  const doorAt = clinic.tiles.find((t) => t.kind === 'door' && t.leads === 1 && t.solid).at
  const hallAt = doorAt + clinic.width
  const { to } = transferParty(floor(), clinic, { a: hallAt, b: hallAt + 2 })
  const initialState = perceive(to)

  const dmCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const dm = await dmCtx.newPage()
  // Laptop-primary player viewport (1440x900)
  const laptopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const laptop = await laptopCtx.newPage()
  const errors = []
  dm.on('pageerror', (e) => errors.push('DM: ' + e.message))
  laptop.on('pageerror', (e) => errors.push('Laptop: ' + e.message))

  await dm.goto(dmUrl)
  await dm.waitForSelector('#hold:not([disabled])')
  await dm.evaluate(async (current) => {
    const { save } = await import('/arena/session.mjs')
    await save('current', { version: 1, current, past: [], future: [], curtain: false })
  }, arrival(initialState))
  await dm.reload()
  await dm.waitForSelector('#hold:not([disabled])')
  await dm.waitForSelector('#viewMode')
  const invite = app.players.issue('a', 'control').path

  await laptop.goto(playerUrl + invite)
  await laptop.waitForSelector('#camTools')
  await laptop.waitForSelector('#view')

  // Test music toggle & camera rotation on laptop player
  await laptop.click('#angle') // 2.5D
  await laptop.click('#angle') // Angle
  await laptop.click('#rotRight') // rotate +45° -> az = 19°
  await laptop.click('#rotRight') // rotate +45° -> az = 64°
  await laptop.click('#music') // ♪ Soft
  assert.equal(await laptop.textContent('#music'), '♪ Soft')
  await laptop.click('#quality') // High
  assert.equal(await laptop.textContent('#quality'), 'High')
  await laptop.click('#quality') // Low
  assert.equal(await laptop.textContent('#quality'), 'Low')
  await laptop.click('#quality') // Auto·HD
  assert.equal(await laptop.textContent('#quality'), 'Auto·HD')
  await laptop.waitForTimeout(320)

  // Open Act drawer on right dock to verify laptop split view screenshot
  await laptop.click('[data-tab="act"]')
  await laptop.waitForTimeout(420)
  await laptop.screenshot({ path: 'local/look-25d-laptop.png' })
  console.log('Saved local/look-25d-laptop.png')
  await laptop.click('[data-tab="map"]')
  await laptop.waitForTimeout(250)

  // Verify DM 360° rotation + music toggle + exact door clicking at rotated angle!
  await dm.click('#viewMode') // 2.5D
  await dm.click('#viewMode') // Angle (az = -26)
  await dm.click('#rotRight') // az = +19
  await dm.click('#rotRight') // az = +64
  await dm.click('#music') // ♪ Music: Soft
  assert.equal(await dm.textContent('#music'), '♪ Music: Soft')
  await dm.waitForTimeout(380)

  const clickDoorAtAz = async (az) => {
    const pt = await dm.evaluate(
      ({ k, angleDeg }) => {
        const board = document.querySelector('#board')
        const r = board.getBoundingClientRect()
        return { k, angleDeg, r: { left: r.left, top: r.top, width: r.width, height: r.height }, bw: board.width, bh: board.height }
      },
      { k: doorAt, angleDeg: az },
    )
    const w = Math.round(pt.bw / 44),
      h = Math.round(pt.bh / 44)
    const cam = create25dCamera(w, h, pt.bw, pt.bh, 'angle', null, { az, el: 46, zoomScale: 1 })
    const p = cam.project((doorAt % w) + 0.5, Math.floor(doorAt / w) + 0.5, 0)
    const x = pt.r.left + (p.sx / pt.bw) * pt.r.width
    const y = pt.r.top + (p.sy / pt.bh) * pt.r.height
    await dm.mouse.click(x, y)
    await dm.waitForTimeout(140)
    const txt = await dm.textContent('#inspect')
    assert.ok(/door/i.test(txt), `Expected door in inspect at az=${az}, got ${txt}`)
  }
  await clickDoorAtAz(64)

  // Reset camera & test DM Settings quality selector
  await dm.click('#settings')
  await dm.waitForSelector('#panel[open] select')
  await dm.selectOption('#panel[open] select', 'low')
  await dm.click('#approve')
  await dm.waitForTimeout(80)
  await dm.click('#settings')
  await dm.waitForSelector('#panel[open] select')
  assert.equal(await dm.$eval('#panel[open] select', (el) => el.value), 'low')
  await dm.selectOption('#panel[open] select', 'auto')
  await dm.click('#approve')

  await dm.click('#rotReset')
  await laptop.click('#angle') // cycles Angle -> 3/4
  await dm.click('#viewMode') // cycles Angle -> 3/4
  await dm.waitForTimeout(200)

  // Verify DM Build mode Bestiary preset spawns a curse cleanly in 3/4 view
  await dm.click('#build')
  await dm.click('#figure')
  const openEmptyFloor = initialState.tiles.find(
    (t) =>
      t.room === 0 &&
      t.kind === 'floor' &&
      !initialState.objects.some((o) => o.at === t.at) &&
      !Object.values(initialState.cast).some((a) => a.at === t.at),
  ).at
  const bW = initialState.width
  const bPt = await dm.evaluate(() => {
    const board = document.querySelector('#board')
    const r = board.getBoundingClientRect()
    return { r: { left: r.left, top: r.top, width: r.width, height: r.height }, bw: board.width, bh: board.height }
  })
  const bx = bPt.r.left + (((openEmptyFloor % bW) + 0.5) / bW) * bPt.r.width
  const by = bPt.r.top + ((Math.floor(openEmptyFloor / bW) + 0.5) / initialState.height) * bPt.r.height
  await dm.mouse.click(bx, by)
  await dm.waitForSelector('#panel[open] select')
  await dm.selectOption('#panel[open] select', 'siren-bell')
  await dm.click('#approve')
  await dm.waitForTimeout(100)
  assert.ok(/Siren Bell/.test(await dm.textContent('#cast')), 'Expected Siren Bell spawned from Bestiary preset')
  await dm.click('#build') // finish building
  await dm.click('#undo') // undo test spawn cleanly before tour clip
  await dm.click('#curtain') // resume player stage before tour clip

  const canvas = createCanvas(1920, 1080)
  const ctx = canvas.getContext('2d')
  const ff = spawn(
    'ffmpeg',
    ['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', '1920x1080', '-r', '12', '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', 'local/look-25d-tour.mp4'],
    { stdio: ['pipe', 'ignore', 'ignore'] },
  )
  const snaps = []
  const captureFrames = async (caption, count) => {
    for (let i = 0; i < count; i++) {
      const [dmPng, lapPng] = await Promise.all([dm.screenshot({ type: 'png' }), laptop.screenshot({ type: 'png' })])
      const [dmImg, lapImg] = await Promise.all([loadImage(dmPng), loadImage(lapPng)])
      ctx.fillStyle = '#0b0d15'
      ctx.fillRect(0, 0, 1920, 1080)
      ctx.fillStyle = '#151a28'
      ctx.fillRect(24, 18, 1872, 48)
      ctx.fillStyle = '#ffd384'
      ctx.font = 'bold 20px Consolas, monospace'
      ctx.fillText('CNS · 360° 2.5D & LAPTOP TOUR — ' + caption, 42, 49)
      ctx.drawImage(dmImg, 24, 84, 930, 654)
      ctx.drawImage(lapImg, 974, 84, 922, 576)
      ctx.fillStyle = '#8ddbc8'
      ctx.font = 'bold 14px Consolas, monospace'
      ctx.fillText('DM TABLETOP (PRIVATE)', 28, 760)
      ctx.fillText('PLAYER LAPTOP (/PLAY · ISOLATED SEAT)', 978, 682)
      const buf = ctx.getImageData(0, 0, 1920, 1080).data
      ff.stdin.write(Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength))
      if (i === Math.floor(count / 2)) {
        const sCopy = createCanvas(1920, 1080)
        sCopy.getContext('2d').drawImage(canvas, 0, 0)
        snaps.push([sCopy, caption])
      }
      await dm.waitForTimeout(65)
    }
  }

  await captureFrames('01 · POLISHED 3/4 VIEW ON DM & LAPTOP', 16)
  await dm.click('#viewMode') // 2.5D
  await laptop.click('#angle') // 2.5D
  await captureFrames('02 · 2.5D TILTED TABLETOP', 16)
  await dm.click('#viewMode') // Angle
  await laptop.click('#angle') // Angle
  await captureFrames('03 · 2.5D ANGLED DIORAMA', 16)
  await dm.click('#rotRight')
  await dm.click('#rotRight')
  await laptop.click('#rotRight')
  await laptop.click('#rotRight')
  await captureFrames('04 · ORBITED +90° (WALL CUTAWAYS & SPRITES ADAPT)', 20)

  await clickDoorAtAz(64)
  await dm.click('#inspect button:has-text("Open door")')
  await captureFrames('05 · DOOR SWINGS OPEN INTO ROOM FROM ANY ANGLE', 20)

  ff.stdin.end()
  await new Promise((r) => ff.on('close', r))

  const csW = 960 * 2 + 30,
    csH = 540 * 3 + 40
  const cs = createCanvas(csW, csH)
  const cctx = cs.getContext('2d')
  cctx.fillStyle = '#0b0d15'
  cctx.fillRect(0, 0, csW, csH)
  snaps.forEach(([img], idx) => {
    const x = 10 + (idx % 2) * 970,
      y = 10 + Math.floor(idx / 2) * 550
    cctx.drawImage(img, x, y, 960, 540)
  })
  writeFileSync('local/look-25d-tour-check.png', cs.toBuffer('image/png'))
  assert.deepEqual(errors, [])
  console.log('Saved local/look-25d-tour.mp4 and local/look-25d-tour-check.png with zero errors.')
} finally {
  await browser.close()
  app.close()
}
