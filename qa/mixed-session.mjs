import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { server } from '../serve.mjs'
import { interior } from '../arena/locations.mjs'
import { floor } from '../arena/fight.mjs'
import { transferParty } from '../arena/world.mjs'
import { reveal } from '../arena/court.mjs'
import { perceive } from '../arena/seats.mjs'
import { arrival } from '../arena/session.mjs'

const { chromium } = await import('playwright').catch(() => createRequire(process.execPath)('playwright'))
const app = server()
const bind = async (listener) => {
  await new Promise((r) => listener.listen(0, '127.0.0.1', r))
  return 'http://127.0.0.1:' + listener.address().port
}
const dmUrl = await bind(app)
const playerUrl = await bind(app.players.listener)
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const errors = []
  const open = async (url, viewport, mobile = false) => {
    const ctx = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile })
    const p = await ctx.newPage()
    p.setDefaultTimeout(12000)
    p.on('pageerror', (e) => errors.push(e.message))
    await p.goto(url)
    return { ctx, p }
  }

  const map = interior({ type: 'clinic', id: 'qa-mixed-clinic', name: 'Harbor Clinic' })
  const doorAt = map.tiles.find((t) => t.kind === 'door' && t.leads === 1 && t.solid).at
  const hallAt = [-1, 1, -map.width, map.width]
    .map((d) => doorAt + d)
    .find((k) => map.tiles[k]?.room === 0 && !map.tiles[k].solid)
  reveal(map, 6)
  const freeRoom6 = (k) =>
    map.tiles[k]?.room === 6 && map.tiles[k].kind === 'floor' && !map.objects.some((o) => o.at === k)
  const room6At = map.tiles.find((t) => freeRoom6(t.at) && [-1, 1, -map.width, map.width].some((d) => freeRoom6(t.at + d))).at
  const adjRoom6 = [-1, 1, -map.width, map.width].map((d) => room6At + d).find(freeRoom6)
  const before = perceive(transferParty(floor(), map, { b: hallAt, a: room6At }).to)

  const dmCtx = await open(dmUrl, { width: 1440, height: 900 })
  const dm = dmCtx.p
  const posts = []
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
  assert.deepEqual(posts.at(-1).sees.b, [0])
  assert.deepEqual(posts.at(-1).sees.a, [6])

  const [seatACtx, seatBCtx, stageCtx] = await Promise.all([
    open(playerUrl + app.players.issue('a', 'control').path, { width: 390, height: 844 }, true),
    open(playerUrl + app.players.issue('b', 'view').path, { width: 390, height: 844 }, true),
    open(dmUrl + '/#stage', { width: 1280, height: 720 }),
  ])
  const seatA = seatACtx.p
  const seatB = seatBCtx.p
  const stage = stageCtx.p
  await seatA.waitForFunction(() => document.title.includes('Aki'))
  await seatB.waitForFunction(() => document.title.includes('Avery'))
  assert.equal(await seatB.locator('[data-tab=act]').isVisible(), false)
  assert.equal(await seatA.locator('[data-tab=dice]').isVisible(), true)

  // Part A: DM guides phone viewer Avery (b) through Room 1's closed door; Aki (a) stays isolated in Room 6.
  await dm.getByRole('button', { name: 'Trace route', exact: true }).click()
  await dm.locator('#form select').first().selectOption('b')
  const routeCanvas = dm.locator('canvas[aria-label="Spoken route map"]')
  const box = await routeCanvas.boundingBox()
  await dm.mouse.click(
    box.x + ((doorAt % before.width) + 0.5) * (box.width / before.width),
    box.y + (Math.floor(doorAt / before.width) + 0.5) * (box.height / before.height),
  )
  await dm.click('#approve')
  await dm.waitForFunction(() => document.querySelector('#saved').textContent === 'Saved')
  await dm.waitForSelector('#hold:not([disabled])')
  assert.equal(posts.at(-1).tiles[doorAt].solid, false)
  assert.ok(posts.at(-1).sees.b.includes(1))
  assert.deepEqual(posts.at(-1).sees.a, [6])

  // Part B: Direct-control dice roll -> initiative -> reconnect without double roll/cost -> single Silver move.
  await seatA.click('[data-tab=dice]')
  await seatA.locator('#dieButtons button', { hasText: 'd20' }).click()
  await dm.locator('#requestList .roll', { hasText: /Aki rolled d20/ }).waitFor()
  const rollCountBefore = await dm.locator('#requestList .roll').count()

  await dm.click('#initiative')
  await dm.getByLabel(/Aki/).fill('15')
  await dm.getByLabel(/Avery/).fill('10')
  await dm.click('#approve')
  await dm.waitForFunction(() => document.querySelector('#saved').textContent === 'Saved')
  const combatStart = posts.at(-1)
  assert.equal(combatStart.combat, true)
  const walletBefore = combatStart.cast.a.wallet
  const hpBefore = await seatA.locator('#hpText').textContent()
  const ceBefore = await seatA.locator('#ceText').textContent()

  // Reconnect direct-control seat A: no duplicate roll, no lost HP/CE, no spent token.
  await seatA.reload()
  await seatA.waitForSelector('#hud')
  assert.equal(await seatA.locator('#hpText').textContent(), hpBefore)
  assert.equal(await seatA.locator('#ceText').textContent(), ceBefore)
  assert.equal(await dm.locator('#requestList .roll').count(), rollCountBefore)
  assert.equal(posts.at(-1).cast.a.wallet, walletBefore)

  // Request one combat move on seat A and approve once on DM: costs one Silver exactly once.
  const moveStatus = await seatA.evaluate(
    async ({ path, place }) =>
      (
        await fetch('/api/seat/act?as=a', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-cns-seat': '1' },
          body: JSON.stringify({ kind: 'move', path, intent: 'cautious', place }),
        })
      ).status,
    { path: [room6At, adjRoom6], place: before.placeId },
  )
  assert.equal(moveStatus, 200)
  await dm.locator('#requestList').getByRole('button', { name: 'Approve', exact: true }).click()
  await dm.waitForSelector('aside:not([inert])')
  await dm.waitForSelector('#hold:not([disabled])')
  const afterMove = posts.at(-1)
  assert.equal(afterMove.cast.a.at, adjRoom6)
  assert.equal(afterMove.cast.a.wallet.length, walletBefore.length - 1)

  // Part C: Hold views, direct private moment for Aki only, play & release, reload DM and verify state.
  await dm.click('#hold')
  await seatA.waitForSelector('#holding')
  await seatB.waitForSelector('#holding')
  await dm.click('#cinema')
  const studio = dm.locator('#screening')
  await studio.getByLabel('Approved outcome').fill('Aki braces inside the clinic room.')
  await studio.getByLabel('Spoken line').fill('Hold the hall.')
  await studio.getByLabel('Direction').selectOption('moment')
  await studio.getByLabel('Pacing').selectOption('brisk')
  await studio.getByRole('checkbox', { name: 'Aki' }).check()
  await studio.getByLabel('Major event').check()
  await studio.getByText('Direct Pocket scene').click()
  await studio.getByRole('button', { name: 'Preview', exact: true }).waitFor({ timeout: 45000 })
  await studio.getByRole('button', { name: 'Preview', exact: true }).click()
  await dm.bringToFront()
  await studio.locator('video').evaluate((v) => {
    v.muted = true
    v.playbackRate = 3
    v.play().catch(() => {})
  })
  await studio.getByText('Reviewed', { exact: true }).waitFor({ timeout: 20000 })
  await studio.getByRole('button', { name: 'Play for witnesses', exact: true }).click()
  await seatA.waitForSelector('video')
  assert.equal(await seatB.locator('video').count(), 0)
  assert.ok(await seatB.locator('#holding').isVisible())
  assert.equal(await stage.locator('video').count(), 0)

  await studio.getByRole('button', { name: 'Skip and release', exact: true }).click()
  await seatA.waitForSelector('#holding', { state: 'hidden' })
  await seatB.waitForSelector('#holding', { state: 'hidden' })

  await dm.reload()
  await dm.waitForFunction(() => document.querySelector('#saved').textContent === 'Restored')
  await dm.waitForSelector('#hold:not([disabled])')
  const reloaded = posts.at(-1)
  assert.equal(reloaded.placeId, 'qa-mixed-clinic')
  assert.equal(reloaded.combat, true)
  assert.equal(reloaded.tiles[doorAt].solid, false)
  assert.equal(reloaded.cast.a.at, adjRoom6)
  assert.equal(reloaded.cast.a.wallet.length, walletBefore.length - 1)
  assert.ok(reloaded.sees.b.includes(1))
  assert.deepEqual(reloaded.sees.a, [6])

  await Promise.all([dmCtx.ctx.close(), seatACtx.ctx.close(), seatBCtx.ctx.close(), stageCtx.ctx.close()])
  assert.deepEqual(errors, [])
  console.log('Chrome passed: mixed phone viewer, direct control dice/combat reconnect, private moment and reload')
} finally {
  await browser.close()
  app.close()
}
