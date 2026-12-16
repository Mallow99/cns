import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { server } from '../serve.mjs'
import { interior } from '../arena/locations.mjs'
import { floor } from '../arena/fight.mjs'
import { transferParty } from '../arena/world.mjs'
import { reveal } from '../arena/court.mjs'
import { perceive } from '../arena/seats.mjs'
import { arrival } from '../arena/session.mjs'

const { chromium } = await import('playwright').catch(() => createRequire(process.execPath)('playwright'))
const { createCanvas, loadImage } = await import('@napi-rs/canvas').catch(() =>
  createRequire(process.execPath)('@napi-rs/canvas'),
)

const app = server()
const bind = async (listener) => {
  await new Promise((r) => listener.listen(0, '127.0.0.1', r))
  return 'http://127.0.0.1:' + listener.address().port
}
const dmUrl = await bind(app)
const playerUrl = await bind(app.players.listener)
const browser = await chromium.launch({ channel: 'chrome', headless: true })

function shortestHallPath(map, from, to) {
  const queue = [[from]]
  const seen = new Set([from])
  while (queue.length) {
    const path = queue.shift()
    const cur = path.at(-1)
    if (cur === to) return path
    for (const d of [-1, 1, -map.width, map.width]) {
      const next = cur + d
      if (seen.has(next)) continue
      const tile = map.tiles[next]
      if (!tile) continue
      if (next === to || (tile.room === 0 && tile.kind === 'floor' && !tile.solid)) {
        seen.add(next)
        queue.push([...path, next])
      }
    }
  }
  throw Error('No hall path found')
}

function makeBackdrop() {
  const c = createCanvas(1920, 1080)
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#0b0d15'
  ctx.fillRect(0, 0, 1920, 1080)

  ctx.fillStyle = '#151a28'
  ctx.fillRect(24, 18, 1872, 46)
  ctx.strokeStyle = '#3c4260'
  ctx.lineWidth = 2
  ctx.strokeRect(25, 19, 1870, 44)
  ctx.fillStyle = '#ffd384'
  ctx.font = 'bold 22px Consolas, monospace'
  ctx.fillText('CNS · CURSES & SORCERERS — LIVE PLAYTEST & REHEARSAL TOUR', 44, 49)
  ctx.fillStyle = '#8ddbc8'
  ctx.font = 'bold 16px Consolas, monospace'
  ctx.textAlign = 'right'
  ctx.fillText('LOCALHOST DM + TWO ISOLATED PHONE INVITATIONS', 1876, 48)
  ctx.textAlign = 'left'

  const frames = [
    { x: 24, y: 74, w: 1120, h: 890, title: 'DM DESKTOP (PRIVATE · LOCALHOST ONLY)', accent: '#ffd384' },
    { x: 1168, y: 74, w: 356, h: 890, title: 'PHONE 1 · AVERY (VIEW-ONLY)', accent: '#8ddbc8' },
    { x: 1544, y: 74, w: 356, h: 890, title: 'PHONE 2 · AKI (DIRECT CONTROL)', accent: '#ff8fae' },
  ]
  for (const f of frames) {
    ctx.fillStyle = '#121624'
    ctx.fillRect(f.x, f.y, f.w, f.h)
    ctx.strokeStyle = '#3c4260'
    ctx.strokeRect(f.x + 1, f.y + 1, f.w - 2, f.h - 2)
    ctx.fillStyle = '#191f32'
    ctx.fillRect(f.x + 2, f.y + 2, f.w - 4, 28)
    ctx.fillStyle = f.accent
    ctx.font = 'bold 14px Consolas, monospace'
    ctx.fillText(f.title, f.x + 12, f.y + 21)
  }
  return c
}

mkdirSync('local', { recursive: true })
const outMp4 = 'local/rehearsal-tour.mp4'
let encStderr = ''
const enc = spawn(
  'ffmpeg',
  [
    '-y',
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgba',
    '-s',
    '1920x1080',
    '-r',
    '12',
    '-i',
    'pipe:0',
    '-c:v',
    'libx264',
    '-preset',
    'fast',
    '-crf',
    '18',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    outMp4,
  ],
  { windowsHide: true, stdio: ['pipe', 'ignore', 'pipe'] },
)
enc.stderr.on('data', (d) => (encStderr += d.toString()))
const encDone = new Promise((resolve, reject) => {
  enc.once('error', reject)
  enc.once('exit', (code) => {
    if (code === 0) resolve()
    else reject(Error('ffmpeg exited ' + code + ': ' + encStderr.slice(-400)))
  })
})

try {
  const map = interior({ type: 'clinic', id: 'tour-clinic', name: 'Harbor Clinic' })
  const wallAt = map.tiles.find((t) => {
    if (t.kind !== 'wall' || !t.solid || t.border) return false
    const adj = [-1, 1, -map.width, map.width].map((d) => map.tiles[t.at + d])
    return adj.some((x) => x?.room === 0 && x.kind === 'floor') && adj.some((x) => x?.room === 1 && x.kind === 'floor')
  }).at
  const hallWallAt = [-1, 1, -map.width, map.width]
    .map((d) => wallAt + d)
    .find((k) => map.tiles[k]?.room === 0 && map.tiles[k].kind === 'floor')
  const door1At = map.tiles.find((t) => t.kind === 'door' && t.leads === 1 && t.solid).at
  const door6At = map.tiles.find((t) => t.kind === 'door' && t.leads === 6 && t.solid).at
  reveal(map, 6)
  const room6At = [-1, 1, -map.width, map.width]
    .map((d) => door6At + d)
    .find((k) => map.tiles[k]?.room === 6 && map.tiles[k].kind === 'floor' && !map.objects.some((o) => o.at === k))
  const before = perceive(transferParty(floor(), map, { b: hallWallAt, a: room6At }).to)

  const errors = []
  const posts = []
  const openPage = async (url, viewport, mobile = false) => {
    const ctx = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile })
    const p = await ctx.newPage()
    p.setDefaultTimeout(12000)
    p.on('pageerror', (e) => errors.push(e.message))
    await p.goto(url)
    return { ctx, p }
  }

  const dmObj = await openPage(dmUrl, { width: 1240, height: 950 })
  const dm = dmObj.p
  dm.on('request', (r) => {
    if (r.url() === dmUrl + '/api/table') posts.push(r.postDataJSON().state)
  })
  await dm.waitForSelector('#hold:not([disabled])')
  await dm.evaluate(async (current) => {
    const { save } = await import('/arena/session.mjs')
    await save('current', { version: 1, current, past: [], future: [], curtain: false })
  }, arrival(before))
  await dm.reload()
  await dm.waitForSelector('#hold:not([disabled])')

  const [phoneBObj, phoneAObj] = await Promise.all([
    openPage(playerUrl + app.players.issue('b', 'view').path, { width: 356, height: 780 }, true),
    openPage(playerUrl + app.players.issue('a', 'control').path, { width: 356, height: 780 }, true),
  ])
  const phoneB = phoneBObj.p
  const phoneA = phoneAObj.p
  await phoneB.waitForFunction(() => document.title.includes('Avery'))
  await phoneA.waitForFunction(() => document.title.includes('Aki'))

  const backdrop = makeBackdrop()
  const frameCanvas = createCanvas(1920, 1080)
  const ctx = frameCanvas.getContext('2d')
  const contactCanvas = createCanvas(1920, 736)
  const sCtx = contactCanvas.getContext('2d')
  sCtx.fillStyle = '#0b0d15'
  sCtx.fillRect(0, 0, 1920, 736)

  let currentBanner = { index: 1, title: '', subtitle: '' }
  const setBanner = (index, title, subtitle) => {
    currentBanner = { index, title, subtitle }
  }

  let frameCount = 0
  const writeFrame = async (buf, times) => {
    for (let i = 0; i < times; i++) {
      frameCount++
      if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once('drain', r))
    }
  }

  const capture = async (repeat = 1, stillSlot = null) => {
    const [bDm, bB, bA] = await Promise.all([
      dm.screenshot({ type: 'png' }),
      phoneB.screenshot({ type: 'png' }),
      phoneA.screenshot({ type: 'png' }),
    ])
    const [iDm, iB, iA] = await Promise.all([loadImage(bDm), loadImage(bB), loadImage(bA)])
    ctx.drawImage(backdrop, 0, 0)
    ctx.drawImage(iDm, 24, 104, 1120, 860)
    ctx.drawImage(iB, 1168, 144, 356, 780)
    ctx.drawImage(iA, 1544, 144, 356, 780)

    // Bottom chapter banner
    ctx.fillStyle = '#151a28'
    ctx.fillRect(24, 982, 1872, 82)
    ctx.strokeStyle = '#ffd384'
    ctx.lineWidth = 2
    ctx.strokeRect(25, 983, 1870, 80)
    ctx.fillStyle = '#ffd384'
    ctx.font = 'bold 20px Consolas, monospace'
    ctx.fillText(`0${currentBanner.index} · ${currentBanner.title}`, 44, 1014)
    ctx.fillStyle = '#f2e6cf'
    ctx.font = '18px Consolas, monospace'
    ctx.fillText(currentBanner.subtitle, 44, 1044)

    if (stillSlot !== null) {
      const col = stillSlot % 3
      const row = Math.floor(stillSlot / 3)
      sCtx.drawImage(frameCanvas, col * 640, row * 368, 636, 358)
    }
    const raw = Buffer.from(ctx.getImageData(0, 0, 1920, 1080).data.buffer)
    await writeFrame(raw, repeat)
  }

  const beat = async (ms, repeat = 4, stillSlot = null) => {
    const end = Date.now() + ms
    let saved = false
    while (Date.now() < end || !saved) {
      await capture(repeat, !saved ? stillSlot : null)
      saved = true
      if (Date.now() < end) await dm.waitForTimeout(Math.min(180, Math.max(40, end - Date.now())))
    }
  }

  const animate = async (ms, stillSlot = null) => {
    const start = Date.now()
    let saved = false
    while (Date.now() - start < ms) {
      const mid = Date.now() - start >= ms * 0.55
      await capture(1, !saved && mid ? stillSlot : null)
      if (!saved && mid) saved = true
      await dm.waitForTimeout(65)
    }
    if (!saved && stillSlot !== null) await capture(1, stillSlot)
  }

  const clickBoard = async (k) => {
    const board = dm.locator('#board')
    const box = await board.boundingBox()
    await board.click({
      position: {
        x: ((k % before.width) + 0.5) * (box.width / before.width),
        y: (Math.floor(k / before.width) + 0.5) * (box.height / before.height),
      },
    })
  }

  // Chapter 1: Isolated player seats
  setBanner(
    1,
    'ISOLATED PLAYER SEATS',
    'DM sees all rooms; Phone 1 (Avery) sees only Hallway; Phone 2 (Aki) sees only closed Room 6.',
  )
  assert.deepEqual(posts.at(-1).sees.b, [0])
  assert.deepEqual(posts.at(-1).sees.a, [6])
  await beat(1800, 5, 0)

  // Chapter 2: Viewing hole (peek) + undo
  setBanner(
    2,
    'VIEWING HOLE (PEEK) & UNDO',
    'DM punches a viewing hole in the wall: Phone 1 sees one square beyond it; Undo restores fog.',
  )
  await dm.locator('#cast .row', { hasText: 'Avery' }).click()
  await clickBoard(wallAt)
  await dm.getByRole('button', { name: 'Break wall', exact: true }).click()
  await dm.locator('#form select').first().selectOption('peek')
  await capture(3)
  await dm.click('#approve')
  await dm.waitForFunction(() => document.querySelector('#saved').textContent === 'Saved')
  await beat(1600, 5, 1)
  await dm.click('#undo')
  await dm.waitForFunction(() => document.querySelector('#saved').textContent === 'Saved')
  await beat(1100, 4)

  // Chapter 3: DM-guided door entry for voice/view-only player
  setBanner(
    3,
    'VOICE-PLAYER DOOR ENTRY (TRACE ROUTE)',
    'DM traces a route for view-only Phone 1 to Room 1 door. Only Phone 1 sees inside Room 1.',
  )
  const route = shortestHallPath(map, hallWallAt, door1At).slice(1)
  await dm.getByRole('button', { name: 'Trace route', exact: true }).click()
  await dm.locator('#form select').first().selectOption('b')
  const routeCanvas = dm.locator('canvas[aria-label="Spoken route map"]')
  const rBox = await routeCanvas.boundingBox()
  for (const k of route) {
    await routeCanvas.click({
      position: {
        x: ((k % before.width) + 0.5) * (rBox.width / before.width),
        y: (Math.floor(k / before.width) + 0.5) * (rBox.height / before.height),
      },
    })
    await capture(2)
  }
  await dm.click('#approve')
  await animate(1200)
  await dm.waitForFunction(() => document.querySelector('#saved').textContent === 'Saved')
  await dm.waitForSelector('#hold:not([disabled])')
  assert.equal(posts.at(-1).tiles[door1At].solid, false)
  assert.ok(posts.at(-1).sees.b.includes(1))
  assert.deepEqual(posts.at(-1).sees.a, [6])
  await beat(1600, 5, 2)

  // Chapter 4: Direct-control phone dice roll, combat initiative, and live interception
  setBanner(
    4,
    'MOBILE DICE, COMBAT & INTERCEPTION',
    'Phone 2 rolls d20, joins initiative, and intercepts an action while DM rules on CE cost.',
  )
  await phoneA.click('[data-tab=dice]')
  await phoneA.locator('#dieButtons button', { hasText: 'd20' }).click()
  await dm.locator('#requestList .roll', { hasText: /Aki rolled d20/ }).waitFor()
  await animate(1000)

  await dm.click('#initiative')
  await dm.getByLabel(/Aki/).fill('11')
  await dm.getByLabel(/Avery/).fill('16')
  await capture(3)
  await dm.click('#approve')
  await dm.waitForFunction(() => document.querySelector('#saved').textContent === 'Saved')
  await beat(900, 3)

  const ceBefore = posts.at(-1).cast.a.ce
  await phoneA.click('[data-tab=act]')
  await phoneA.check('#intercept')
  await phoneA.fill('#say', 'Step in before the blow lands')
  await phoneA.click('#sayForm button')
  await capture(3)

  await dm.fill('#words', 'Channel cursed energy')
  await dm.click('#manual')
  await dm.click('#approve')
  await dm.waitForSelector('.intercepts fieldset')
  const block = dm.locator('.intercepts fieldset')
  await block.locator('select').first().selectOption('stop')
  await block.locator('input[type=number]').fill('2')
  await block.locator('input[type=checkbox]').check()
  await capture(6, 3)
  await dm.click('#approve')
  await dm.waitForSelector('#panel', { state: 'hidden' })
  await dm.waitForFunction(() => document.querySelector('#saved').textContent === 'Saved')
  assert.equal(posts.at(-1).cast.a.ce, ceBefore - 2)
  await beat(1000, 4)

  // Chapter 5: Hold views, door opening while held, 2.5D Pocket cinematic for witness only
  setBanner(
    5,
    'HOLD VIEWS & 2.5D POCKET CINEMATIC',
    'Phones hold cleanly during staging; Aki gets the private 2.5D door-opening cut while Avery stays held.',
  )
  await phoneA.click('[data-tab=map]')
  await dm.click('#hold')
  await phoneA.waitForSelector('#holding')
  await phoneB.waitForSelector('#holding')
  await beat(900, 3)

  await clickBoard(door6At)
  await dm.getByRole('button', { name: 'Open door', exact: true }).click()
  await dm.waitForSelector('#hold:not([disabled])')
  await capture(3)

  await dm.click('#cinema')
  const studio = dm.locator('#screening')
  await studio.getByLabel('Focus character').selectOption('a')
  await studio.getByLabel('Approved outcome').fill('Aki opens the clinic door into the hall.')
  await studio.getByLabel('Spoken line').fill('Stay behind me.')
  await studio.getByLabel('Pacing').selectOption('brisk')
  await studio.getByLabel('Use the held opening for a visible change').check()
  await studio.getByRole('checkbox', { name: 'Aki' }).check()
  await studio.getByLabel('Major event').check()
  await capture(3)
  await studio.getByText('Direct Pocket scene').click()
  await studio.getByRole('button', { name: 'Preview', exact: true }).waitFor({ timeout: 45000 })
  await studio.getByRole('button', { name: 'Preview', exact: true }).click()
  await studio.locator('video').evaluate((v) => {
    v.muted = true
    v.playbackRate = 3
    v.play().catch(() => {})
  })
  await studio.getByText('Reviewed', { exact: true }).waitFor({ timeout: 25000 })
  await studio.getByRole('button', { name: 'Play for witnesses', exact: true }).click()
  await phoneA.waitForSelector('video')
  assert.equal(await phoneB.locator('video').count(), 0)
  await animate(4200, 4)
  await studio.getByRole('button', { name: 'Skip and release', exact: true }).click()
  await phoneA.waitForSelector('#holding', { state: 'hidden' })
  await phoneB.waitForSelector('#holding', { state: 'hidden' })
  await beat(1100, 4)

  // Chapter 6: DM Archive with audience re-check gate
  setBanner(
    6,
    'DM ARCHIVE & AUDIENCE RE-CHECK',
    'Finished takes save privately to the DM archive; replaying requires re-holding, previewing, and confirming.',
  )
  await dm.locator('#screening').getByRole('button', { name: 'DM archive', exact: true }).click()
  await dm.locator('#screening .clip').first().waitFor()
  await beat(1800, 6, 5)
  await dm.locator('#screening').getByRole('button', { name: 'Close', exact: true }).click()
  await beat(700, 3)

  assert.deepEqual(errors, [])

  enc.stdin.end()
  await encDone

  writeFileSync('local/rehearsal-tour-check.png', contactCanvas.toBuffer('image/png'))
  const info = JSON.parse(
    execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height,duration', '-of', 'json', outMp4], {
      encoding: 'utf8',
    }),
  ).streams[0]
  assert.equal(info.width, 1920)
  assert.equal(info.height, 1080)
  assert.ok(Number(info.duration) > 12)
  console.log('Tour recorded:', outMp4, info.width + 'x' + info.height, Number(info.duration).toFixed(1) + 's', 'frames=' + frameCount)

  await Promise.all([dmObj.ctx.close(), phoneBObj.ctx.close(), phoneAObj.ctx.close()])
} finally {
  if (!enc.stdin.writableEnded) enc.stdin.end()
  await browser.close()
  app.close()
}
