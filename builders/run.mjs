// Run from any working directory. All fixtures are fictional. No live saves.
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const root = fileURLToPath(new URL('../', import.meta.url))
process.chdir(root)
const local = join(root, 'local', 'builders')
const draft = process.argv.includes('--draft') || process.argv.includes('--start')
const files = { claude: ['arena/cinema/frontage.mjs'], neon: ['arena/seat.css', 'arena/seat.html'] }
function candidate(name, src) {
  return join(root, 'builders', name, 'draft', src.split('/').at(-1))
}
function stage(name) {
  const dir = join(root, 'builders', name, 'draft')
  mkdirSync(dir, { recursive: true })
  for (const src of files[name]) {
    const file = candidate(name, src)
    let data = readFileSync(src, 'utf8')
    if (name === 'claude')
      data = data
        .replaceAll("from './", "from '../../../arena/cinema/")
        .replaceAll("from '../seats.mjs'", "from '../../../arena/seats.mjs'")
    if (!existsSync(file)) {
      writeFileSync(file, data, { flag: 'wx' })
      writeFileSync(file + '.base', data, { flag: 'wx' })
      console.log('Created', file)
    } else console.log('Preserved', file)
  }
}
const loaders = [
  createRequire(import.meta.url),
  createRequire(process.execPath),
  createRequire(join(local, 'package.json')),
]
function dependency(name) {
  for (const load of loaders) {
    try {
      return load(name)
    } catch (e) {
      if (e.code !== 'MODULE_NOT_FOUND') throw e
    }
  }
  throw Error('Missing ' + name + '. See CNS-BUILDERS.md for the isolated setup.')
}
function output(name) {
  mkdirSync(local, { recursive: true })
  const folder = mkdtempSync(join(local, name + '-'))
  console.log('Private output', folder)
  return folder
}
async function browser() {
  const { chromium } = dependency('playwright')
  return chromium
    .launch({ channel: 'chrome', headless: true })
    .catch(() => chromium.launch({ headless: true }))
}
async function doctor() {
  console.log('Node', process.version, process.execPath)
  if (Number(process.versions.node.split('.')[0]) < 24)
    console.log('Use Node 24 for parity with the project.')
  for (const tool of ['ffmpeg', 'ffprobe', 'git']) {
    const result = spawnSync(tool, [tool === 'git' ? '--version' : '-version'], {
      windowsHide: true,
      encoding: 'utf8',
    })
    console.log(tool, result.status === 0 ? 'available' : 'unavailable')
  }
  for (const check of ['canvas', 'browser', 'sqlite']) {
    try {
      if (check === 'canvas') dependency('@napi-rs/canvas').createCanvas(2, 2).toBuffer('image/png')
      if (check === 'browser') {
        const b = await browser()
        console.log('Browser', b.version())
        await b.close()
      }
      if (check === 'sqlite') {
        const { DatabaseSync } = await import('node:sqlite')
        new DatabaseSync(':memory:').close()
      }
      console.log(check, 'OK')
    } catch (e) {
      console.log(check, e.message.split('\n')[0])
    }
  }
}
async function claude() {
  const { createCanvas } = dependency('@napi-rs/canvas')
  const { frontage, frontageFrame } = await import(
    draft ? pathToFileURL(candidate('claude', 'frontage.mjs')).href : '../arena/cinema/frontage.mjs'
  )
  const { interior, settings } = await import('../arena/locations.mjs')
  const { floor } = await import('../arena/fight.mjs')
  const { transferParty } = await import('../arena/world.mjs')
  const { reveal } = await import('../arena/court.mjs')
  const { resolveOutcome } = await import('../arena/outcome.mjs')
  const { sheet } = await import('../arena/cinema/sheet.mjs')
  const out = output('claude'),
    palette = ['#7b36fb', '#ff3779', '#ffb64b', '#fff7cb']
  const manifest = {}
  for (const type of Object.keys(settings)) {
    const s = interior({ type, id: 'sample-' + type, name: 'Sample' })
    const at = s.tiles.filter((t) => t.facade && t.window)[1].at
    reveal(s, s.site.outside)
    const { to } = transferParty(floor(), s, { a: at - s.width })
    const next = resolveOutcome(to, {
      source: 'a',
      title: 'Approved opening',
      ce: 0,
      walls: [{ at, damage: 'breach' }],
    })
    const first = frontage(to, 'a', at),
      last = frontage(next, 'a', at)
    assert.equal(last.facade.find((t) => t.at === at).solid, false)
    const copy = structuredClone([first, last])
    const draw = (f) =>
      frontageFrame(
        createCanvas(400, 225),
        f === 0 ? first : last,
        f <= 1 ? -1 : f,
        palette,
        f === 1 ? 0 : f === 2 ? 48 : 0,
      )
    const png = sheet(createCanvas, draw, 40, [
      [0, 'Intact'],
      [1, 'Breach'],
      [8, 'Ignition'],
      [26, 'Pull back'],
    ]).toBuffer('image/png')
    assert.deepEqual([first, last], copy)
    assert.deepEqual(draw(2).toBuffer('image/png'), draw(2).toBuffer('image/png'))
    writeFileSync(join(out, type + '.png'), png)
    manifest[type] = { at, sha256: createHash('sha256').update(png).digest('hex') }
  }
  writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 2))
  console.log('Six exterior boards. Check the openings and silhouette by eye.')
}
async function neon() {
  const { server } = await import('../serve.mjs')
  const { floor } = await import('../arena/fight.mjs')
  const out = output('neon')
  const app = server({ seatsFile: ':memory:' })
  const b = await browser(),
    errors = [],
    metrics = []
  const listen = async (service) => {
    await new Promise((r) => service.listen(0, '127.0.0.1', r))
    return 'http://127.0.0.1:' + service.address().port
  }
  try {
    const dm = await listen(app),
      player = await listen(app.players.listener)
    const post = async (path, data) => {
      const response = await fetch(dm + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-cns-dm': '1' },
        body: JSON.stringify(data),
      })
      assert.equal(response.status, 200)
      return response.json()
    }
    const state = floor()
    state.cast.b.name = 'Avery Nightingale'
    state.log.push('private fixture')
    const { revision } = await post('/api/table', { state })
    for (const mode of ['view', 'control']) {
      const ctx = await b.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      })
      if (draft)
        for (const [route, file] of [
          ['/arena/seat.css', 'seat.css'],
          ['/play', 'seat.html'],
        ]) {
          await ctx.route(player + route, async (handler) =>
            handler.fulfill({
              body: file.endsWith('.css') ? readFileSync(candidate('neon', file)) : readFileSync(candidate('neon', file),'utf8').replace('<head>', '<head><meta name="cns-private" content="1">'),
              contentType: file.endsWith('css') ? 'text/css' : 'text/html',
            }),
          )
        }
      const page = await ctx.newPage()
      page.on('pageerror', (e) => errors.push(e.message))
      page.setDefaultTimeout(6500)
      await page.goto(player + app.players.issue('b', mode).path)
      await page.waitForSelector('#hud')
      assert.equal(await page.isVisible('[data-tab=act]'), mode === 'control')
      assert.equal(await page.isVisible('[data-tab=dice]'), mode === 'control')
      assert.equal(await page.isVisible('#who'), false)
      const capture = async (label) => {
        const key = mode + '-' + label
        await page.waitForTimeout(140)
        metrics.push({
          key,
          ...(await page.evaluate(() => ({
            width: innerWidth,
            height: innerHeight,
            overflow: document.documentElement.scrollWidth - innerWidth,
            controls: [...document.querySelectorAll('button,select,textarea')]
              .filter((e) => e.offsetHeight)
              .map((e) => {
                const { x, y, width, height } = e.getBoundingClientRect()
                return { label: e.innerText || e.id, x, y, width, height }
              }),
          }))),
        })
        await page.screenshot({ path: join(out, key + '.png') })
      }
      for (const [width, height] of [
        [320, 568],
        [390, 844],
        [844, 390],
      ]) {
        await page.setViewportSize({ width, height })
        await capture(width + '-map')
        const tab = mode === 'view' ? 'me' : 'act'
        await page.click('[data-tab=' + tab + ']')
        await capture(width + '-' + tab)
        await page.click('[data-tab=map]')
      }
      await page.setViewportSize({ width: 390, height: 844 })
      await post('/api/table/cinema', { action: 'hold', revision })
      await page.waitForSelector('#holding')
      assert.ok(await page.locator('#tabs').evaluate((el) => el.inert))
      await capture('hold')
      await post('/api/table/cinema', { action: 'release', revision })
      await page.waitForSelector('#holding', { state: 'hidden' })
      await ctx.close()
    }
    assert.deepEqual(errors, [])
    writeFileSync(join(out, 'metrics.json'), JSON.stringify(metrics, null, 2))
    console.log(metrics.length, 'phone screenshots. Inspect clipping and control dimensions in metrics.json.')
  } finally {
    await b.close()
    app.close()
  }
}
const jobs = { doctor, claude, neon }
const job = process.argv[2] ?? 'doctor'
if (!Object.hasOwn(jobs, job)) throw Error('Choose doctor, claude or neon')
if (process.argv.includes('--start') && files[job]) stage(job)
if (job !== 'doctor') console.log(job, draft ? 'draft' : 'live baseline')
await jobs[job]()
