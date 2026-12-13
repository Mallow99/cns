import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import '../host/tower.mjs'
const { chromium } = createRequire(process.execPath)('playwright')
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage({ viewport: { width: 1280, height: 850 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('request', (r) => {
  if (!r.url().startsWith('file:')) errors.push(r.url())
})
try {
  await page.goto(pathToFileURL('CNS-Tower.html').href)
  const poseChecks = await page.evaluate(() => {
    const failures = []
    function test(condition, what) {
      if (!condition) failures.push(what)
    }
    test(
      avery.cut === 'crop' && avery.hair[0] === '#fff6e4' && avery.wrap && avery.accent === '#63e9df',
      'Avery reference',
    )
    const poses = (t) => projectCast(t, shot(t).P)
    const [, a, m] = poses(0)
    test(Math.abs(a.s - m.s) < 0.001, 'equal overhead scale')
    const [, a2, m2] = poses(4.5)
    test(m2.s > a2.s && m2.y > a2.y, 'near healer must be larger and lower')
    for (const t of [0, 2.9, 3.5, 4.5, 8.5, 9.5]) {
      const [boss, ...students] = poses(t)
      for (const b of students) {
        // Verify a sole really meets the shared ground line in the rendered sprite.
        c.clearRect(0, 0, 640, 360)
        body(b)
        const alpha = c.getImageData(Math.round(b.x) - 32, Math.round(b.y) - 1, 64, 2).data
        test(
          alpha.some((value, i) => i % 4 === 3 && value > 220),
          'boot gap at ' + t + ' / ' + b.name,
        )
      }
    }
    const anchors = [[], []]
    for (let f = 582; f <= 618; f++) {
      const { boss, enemy } = stagePose(f / 60)
      enemy.feet.forEach(([x, y], i) => {
        if (y === -2) anchors[i].push([f, boss + x * 0.048])
      })
    }
    for (let seq of anchors) {
      test(seq.length > 6, 'missing support phase')
      seq.forEach(([f, x], i) => {
        if (i && f === seq[i - 1][0] + 1) test(Math.abs(x - seq[i - 1][1]) < 0.0001, 'sliding foot at ' + f)
      })
    }
    const [boss, target] = poses(impact)
    const { fist } = body(boss)
    test(
      Math.abs(fist[0] - target.x) < target.s * 6 &&
        Math.abs(fist[1] - target.y + target.s * 20) < target.s * 3,
      'contact outside torso',
    )
    const contactFrames = Array.from({ length: 60 }, (_, i) => (622 + i) / 60)
    for (let t of [0, 4.5, ...contactFrames, 13.4, 17.4]) {
      tower = false
      jump(t)
      const original = canvas.toDataURL()
      tower = true
      jump(t)
      const shared = t < 11.19
      test((original === canvas.toDataURL()) === shared, 'witness camera at ' + t)
      tower = false
      jump(t)
      test(original === canvas.toDataURL(), 'rewind drift at ' + t)
    }
    jump(0)
    return { failures, ratio: m2.s / a2.s, stanceSamples: anchors.map((seq) => seq.length) }
  })
  console.log(poseChecks)
  assert.deepEqual(poseChecks.failures, [])
  await page.click('#inspect')
  assert(await page.evaluate(() => time === impact && !playing))
  await page.keyboard.press('ArrowLeft')
  assert(await page.evaluate(() => Math.abs(time - impact + 1 / 60) < 1e-6))
  await page.click('#reset')
  await page.click('#go')
  await page.waitForTimeout(350)
  await page.keyboard.press('Space')
  assert(await page.evaluate(() => time > 0 && !playing))
  const seek = (t) =>
    page.locator('#seek').evaluate((el, t) => {
      el.value = t
      el.dispatchEvent(new Event('input'))
    }, t)
  const image = () => page.evaluate(() => canvas.toDataURL())
  await seek(10.6)
  assert(await page.isDisabled('#ward'))
  await page.click('#cue')
  assert(await page.evaluate(() => time < impact && !playing))
  await page.click('#ward')
  await seek(18.5)
  assert(await page.evaluate(() => board() && shield && !waiting()))
  const protectedFrame = await image()
  await page.click('#reset')
  await seek(18.5)
  assert(await page.evaluate(() => waiting() && !shield))
  await page.locator('canvas').click()
  await page.selectOption('#view', { label: 'Tower' })
  assert(await page.evaluate(() => board() && !waiting() && !walk))
  assert.notEqual(await image(), protectedFrame)
  await page.selectOption('#view', { label: 'Avery' })
  assert(await page.evaluate(() => waiting()))
  await page.click('#unlock')
  assert(await page.evaluate(() => unlocked && !walk))
  await page.locator('canvas').click({ position: { x: 500, y: 300 } })
  assert(await page.evaluate(() => !!walk))
  await page.click('#reset')
  assert(await page.evaluate(() => !walk && !unlocked && !shield && time === 0))
  assert.deepEqual(errors, [])
  console.log(
    'PASS playback, late shield lock, rewind, shield, split views, hold, unlock, move and reset. No network requests.',
  )
} finally {
  await browser.close()
}
