import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { server } from '../serve.mjs'
import { splitReserve } from './reserve-fixture.mjs'
import { arrival } from '../arena/session.mjs'
const { chromium } = await import('playwright').catch(() => createRequire(process.execPath)('playwright'))
const app = server()
async function bind(listener) {
  await new Promise((r) => listener.listen(0, '127.0.0.1', r))
  return 'http://127.0.0.1:' + listener.address().port
}
const url = await bind(app),
  origin = await bind(app.players.listener)
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const { before, road, pin, driver } = splitReserve()
  const errors = []
  async function open(url) {
    const p = await browser.newPage()
    p.setDefaultTimeout(9000)
    p.on('pageerror', (e) => errors.push(e.message))
    await p.goto(url)
    return p
  }
  const dm = await open(url)
  await dm.waitForSelector('#hold:not([disabled])')
  await dm.evaluate(
    async (current) => {
      const { save } = await import('/arena/session.mjs')
      await save('current', { version: 1, current, past: [], future: [], curtain: false })
    },
    { ...arrival(before), group: 'rehearsal', away: [{ ...arrival(road), group: 'rehearsal' }] },
  )
  await dm.reload()
  await dm.waitForSelector('#hold:not([disabled])')
  const guest = (id) => open(origin + app.players.issue(id, 'view').path)
  const [source, passenger, rider, stage] = await Promise.all([
    guest('a'),
    guest('b'),
    guest(driver),
    open(url + '/#stage'),
  ])
  const start = performance.now()
  await dm.fill('#words', 'Spend all CE on a binding vow explosion.')
  await dm.click('#improv')
  await dm.getByText('Figure outcomes', { exact: true }).click()
  await dm.locator('#form fieldset').first().getByLabel('Death confirmed').check()
  await dm.getByLabel('Player committed').check()
  await dm.click('#approve')
  await passenger.waitForSelector('#holding')
  const held = performance.now()
  await dm.click('#cinema')
  const studio = dm.locator('#screening')
  await studio.getByLabel('Opening pose').selectOption(pin)
  await studio.getByLabel('Spoken line').fill('Keep driving.')
  await studio.getByRole('checkbox', { name: 'Aki' }).check()
  await studio.getByLabel('Major event').check()
  await studio.getByText('Distant view · coastal highway').click()
  await studio.getByLabel('Include this passenger').check()
  await studio.locator('details select').first().selectOption('b')
  await studio.locator('details select').nth(1).selectOption(driver)
  await studio.getByLabel('The coast').check()
  const preparing = performance.now()
  await studio.getByText('Prepare Pocket burst').click()
  const full = studio.locator('fieldset').filter({ hasText: 'Full cut' })
  await full.getByText('Preview', { exact: true }).first().waitFor({ timeout: 180000 })
  const first = performance.now()
  const play = full.getByText('Play for witnesses')
  await play.waitFor({ timeout: 180000 })
  const ready = performance.now()
  await dm.bringToFront()
  for (const count of [1, 2]) {
    assert.ok(await play.isDisabled())
    await full.getByText('Preview', { exact: true }).first().click()
    await studio.locator('video').evaluate((v) => {
      v.muted = true
      v.playbackRate = 3
      v.play().catch(() => {})
    })
    await studio
      .getByText('Reviewed')
      .nth(count - 1)
      .waitFor({ timeout: 20000 })
  }
  console.log(
    'Rehearsal milliseconds',
    JSON.stringify({
      toHold: Math.round(held - start),
      briefEntry: Math.round(preparing - held),
      firstPreview: Math.round(first - preparing),
      allViews: Math.round(ready - preparing),
      acceleratedReview: Math.round(performance.now() - ready),
    }),
  )
  await play.click()
  await source.waitForSelector('video')
  assert.equal(await passenger.locator('video').count(), 0)
  await passenger.waitForSelector('video', { timeout: 10000 })
  assert.equal(await stage.locator('video').count(), 0)
  assert.equal(await rider.locator('video').count(), 0)
  await source.waitForSelector('video', { state: 'detached' })
  assert.equal(await passenger.locator('video').count(), 1)
  await passenger.waitForSelector('#holding', { state: 'hidden' })
  assert.equal(await passenger.locator('video').count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'Chrome passed: linked locations, separate previews, passenger timed to release, driver and shared stage excluded, automatic release',
  )
} finally {
  await browser.close()
  app.close()
}
