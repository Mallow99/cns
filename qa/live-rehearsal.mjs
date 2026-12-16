import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { server } from '../serve.mjs'
import { renderTake } from '../host/cinema.mjs'
const { chromium } = await import('playwright').catch(() => createRequire(process.execPath)('playwright'))

let failNext = false
let gateFull = false
let releaseFull = null
const render = async (plan, signal, progress) => {
  if (failNext) {
    failNext = false
    throw Error('Encoder offline')
  }
  if (gateFull && plan.blast) {
    gateFull = false
    await new Promise((resolve, reject) => {
      releaseFull = resolve
      signal.addEventListener('abort', () => reject(Error('Render interrupted')), { once: true })
    })
  }
  return renderTake(plan, signal, progress)
}

const app = server({ render })
const bind = async (listener) => {
  await new Promise((r) => listener.listen(0, '127.0.0.1', r))
  return 'http://127.0.0.1:' + listener.address().port
}
const dmUrl = await bind(app)
const playerUrl = await bind(app.players.listener)
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const errors = []
  const open = async (url, viewport = { width: 1440, height: 900 }) => {
    const ctx = await browser.newContext({ viewport })
    const p = await ctx.newPage()
    p.setDefaultTimeout(12000)
    p.on('pageerror', (e) => errors.push(e.message))
    await p.goto(url)
    return { ctx, p }
  }

  const dmCtx = await open(dmUrl)
  const dm = dmCtx.p
  const posts = []
  dm.on('request', (r) => {
    if (r.url() === dmUrl + '/api/table') posts.push(r.postDataJSON().state)
  })
  await dm.waitForSelector('#hold:not([disabled])')

  const [seatACtx, seatBCtx, stageCtx] = await Promise.all([
    open(playerUrl + app.players.issue('a', 'view').path, { width: 390, height: 820 }),
    open(playerUrl + app.players.issue('b', 'control').path, { width: 390, height: 820 }),
    open(dmUrl + '/#stage'),
  ])
  const seatA = seatACtx.p
  const seatB = seatBCtx.p
  const stage = stageCtx.p
  await seatA.waitForFunction(() => document.title.includes('Aki'))
  await seatB.waitForFunction(() => document.title.includes('Avery'))
  await stage.waitForTimeout(350)
  const initialAkiHp = await seatA.locator('#hpText').textContent()
  const initialAkiCe = await seatA.locator('#ceText').textContent()
  const stageBefore = await stage.evaluate(() => document.querySelector('#board').toDataURL())

  // Phase A: Hold during major vow and reconnect seat A without leaking post-event stats or stage pixels.
  await dm.fill('#words', 'I spend all my cursed energy in a binding vow to release an explosion.')
  await dm.click('#improv')
  await dm.getByText('Figure outcomes', { exact: true }).click()
  await dm.locator('#form fieldset').first().getByLabel('Death confirmed').check()
  await dm.getByLabel('Player committed').check()
  await dm.click('#approve')
  await seatA.waitForSelector('#holding')
  await seatB.waitForSelector('#holding')
  await stage.waitForTimeout(350)
  assert.equal(await stage.evaluate(() => document.querySelector('#board').toDataURL()), stageBefore)

  await seatA.reload()
  await seatA.waitForSelector('#holding')
  assert.equal(await seatA.locator('#hpText').textContent(), initialAkiHp)
  assert.equal(await seatA.locator('#ceText').textContent(), initialAkiCe)

  // Phase B: Render failure leaves table usable and applies approved cost exactly once on release.
  failNext = true
  await dm.click('#cinema')
  const studio = dm.locator('#screening')
  await studio.getByLabel('Direction').selectOption('moment')
  await studio.getByRole('checkbox', { name: 'Aki' }).check()
  await studio.getByLabel('Major event').check()
  await studio.getByText('Direct Pocket scene').click()
  await studio.locator('[role=status]').filter({ hasText: 'Encoder offline' }).waitFor()
  assert.equal(await seatA.locator('video').count(), 0)
  assert.equal(await seatB.locator('video').count(), 0)
  assert.equal(await stage.locator('video').count(), 0)
  await studio.getByRole('button', { name: 'Close' }).click()

  await dm.click('#hold')
  await dm.getByRole('button', { name: 'Release views', exact: true }).click()
  await seatA.waitForSelector('#holding', { state: 'hidden' })
  await seatB.waitForSelector('#holding', { state: 'hidden' })
  assert.equal(posts.at(-1).cast.a.hp, 0)
  assert.equal(posts.at(-1).cast.a.ce, 0)
  assert.equal((await seatA.locator('#hpText').textContent()).split('/')[0], '0')
  assert.equal((await seatA.locator('#ceText').textContent()).split('/')[0], '0')

  // Phase C: Play short cut, advance table, start Event 2 while Event 1 full cut finishes into archive,
  // then replay Event 1 from archive with explicit audience re-check.
  await dm.click('#undo')
  await dm.waitForFunction(() => document.querySelector('#saved').textContent === 'Saved')
  await dm.waitForSelector('#hold:not([disabled])')
  assert.equal((await seatA.locator('#hpText').textContent()), initialAkiHp)

  await dm.click('#hold')
  await seatA.waitForSelector('#holding')
  await seatB.waitForSelector('#holding')
  gateFull = true
  await dm.click('#cinema')
  await studio.getByLabel('Approved outcome').fill('Burst event one.')
  await studio.getByLabel('Direction').selectOption('burst')
  await studio.getByRole('checkbox', { name: 'Avery' }).check()
  await studio.getByLabel('Major event').check()
  await studio.getByRole('button', { name: 'Prepare Pocket burst', exact: true }).click()
  await studio.getByRole('button', { name: 'Prepare shorter cut too', exact: true }).click()
  const short = studio.locator('fieldset').filter({ hasText: 'Short cut' })
  await short.getByRole('button', { name: 'Preview', exact: true }).waitFor({ timeout: 180000 })
  await short.getByRole('button', { name: 'Preview', exact: true }).click()
  await dm.bringToFront()
  await studio.locator('video').evaluate((v) => {
    v.muted = true
    v.playbackRate = 3
    v.play().catch(() => {})
  })
  await short.getByText('Reviewed', { exact: true }).waitFor({ timeout: 20000 })
  await short.getByRole('button', { name: 'Play for witnesses', exact: true }).click()
  await seatB.waitForSelector('video')
  assert.equal(await seatA.locator('video').count(), 0)
  assert.equal(await stage.locator('video').count(), 0)
  await studio.getByRole('button', { name: 'Skip and release', exact: true }).click()
  await seatB.waitForSelector('#holding', { state: 'hidden' })
  await studio.getByRole('button', { name: 'Close' }).click()

  // Advance table while Event 1's full cut is still gated in background.
  const bBox = await dm.locator('#board').boundingBox()
  await dm.mouse.click(bBox.x + (3.5 * bBox.width) / 23, bBox.y + (6.5 * bBox.height) / 15)
  await dm.waitForSelector('aside:not([inert])')
  await dm.waitForSelector('#hold:not([disabled])')
  const revisionBeforeReplay = posts.at(-1)

  // Start Event 2, release Event 1's full cut while Event 2 is active, confirm Event 2 stays intact.
  await dm.click('#hold')
  await dm.click('#cinema')
  await studio.getByLabel('Approved outcome').fill('Event two quick check.')
  await studio.getByLabel('Direction').selectOption('moment')
  await studio.getByLabel('Pacing').selectOption('brisk')
  await studio.getByRole('checkbox', { name: 'Aki' }).check()
  await studio.getByLabel('Major event').check()
  await studio.getByText('Direct Pocket scene').click()
  await studio.getByRole('button', { name: 'Preview', exact: true }).waitFor({ timeout: 45000 })
  releaseFull()
  await dm.waitForTimeout(200)
  await studio.getByRole('button', { name: 'Revise direction', exact: true }).waitFor()
  await studio.getByRole('button', { name: 'Revise direction', exact: true }).click()

  // Open DM archive, wait for both short · b and full · b, test audience re-check gate, and replay full · b.
  await studio.getByRole('button', { name: 'DM archive', exact: true }).click()
  for (let i = 0; i < 60; i++) {
    await studio.getByText(/archived on this page/).waitFor()
    if ((await studio.locator('.clip').count()) >= 2 && (await studio.getByText(/full · b/).count()) >= 1) break
    await dm.waitForTimeout(500)
    await studio.getByRole('button', { name: 'DM archive', exact: true }).click()
  }
  const fullRow = studio.locator('.clip').filter({ hasText: /full · b/ }).first()
  const showBtn = fullRow.getByRole('button', { name: 'Show to Avery', exact: true })
  assert.ok(await showBtn.isDisabled())
  await fullRow.getByRole('button', { name: 'View privately', exact: true }).click()
  await dm.bringToFront()
  await studio.locator('video').evaluate((v) => {
    v.muted = true
    v.playbackRate = 3
    v.play().catch(() => {})
  })
  // Still disabled until DM explicitly confirms Avery may still see this clip.
  await dm.waitForTimeout(600)
  assert.ok(await showBtn.isDisabled())
  await fullRow.getByLabel('Confirm Avery may still see this clip').check()
  await dm.waitForFunction((b) => !b.disabled, await showBtn.elementHandle())
  await showBtn.click()
  await seatB.waitForSelector('video')
  assert.equal(await seatA.locator('video').count(), 0)
  assert.equal(await stage.locator('video').count(), 0)
  await studio.getByRole('button', { name: 'Skip and release', exact: true }).click()
  await seatB.waitForSelector('#holding', { state: 'hidden' })
  assert.equal(posts.at(-1).cast.a.hp, revisionBeforeReplay.cast.a.hp)
  assert.equal(posts.at(-1).cast.a.at, revisionBeforeReplay.cast.a.at)

  await Promise.all([dmCtx.ctx.close(), seatACtx.ctx.close(), seatBCtx.ctx.close(), stageCtx.ctx.close()])
  assert.deepEqual(errors, [])
  console.log('Chrome passed: reconnect during hold, render failure fallback, background archive across events, and gated archive replay')
} finally {
  releaseFull?.()
  await browser.close()
  app.close()
}
