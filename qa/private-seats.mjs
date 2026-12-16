import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { server } from '../serve.mjs'
const { chromium } = await import('playwright').catch(() => createRequire(process.execPath)('playwright'))
const app = server()
const bind = async (s) => {
  await new Promise((r) => s.listen(0, '127.0.0.1', r))
  return 'http://127.0.0.1:' + s.address().port
}
const dm = await bind(app),
  player = await bind(app.players.listener)
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const errors = []
  const page = async (ctx, url) => {
    const p = await ctx.newPage()
    p.setDefaultTimeout(4500)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('response', (res) => {
      if (res.status() >= 400 && res.status() !== 403 && !res.url().endsWith('favicon.ico'))
        errors.push(res.url())
    })
    await p.goto(url)
    return p
  }
  const host = await browser.newContext()
  const panel = await page(host, dm)
  await panel
    .waitForResponse((r) => r.url().endsWith('/api/table') && r.ok())
    .catch(async () => {
      assert.equal((await (await fetch(dm + '/api/seats')).json()).length, 2)
    })
  const stage = await page(host, dm + '/#stage')
  const capture = () => stage.evaluate(() => document.querySelector('#board').toDataURL())
  await stage.waitForTimeout(500)
  const cinema = async (action, revision) =>
    (
      await fetch(dm + '/api/table/cinema', {
        method: 'POST',
        headers: { 'x-cns-dm': '1', 'content-type': 'application/json' },
        body: JSON.stringify({ action, revision }),
      })
    ).json()
  await panel.click('#invite')
  await panel.locator('#form select').first().selectOption('b')
  await panel.getByRole('button',{name:'Create link'}).click()
  const link = await panel.getByLabel('Private link').inputValue()
  assert.equal(new URL(link).origin,player)
  const check = await browser.newContext()
  const mobile = await page(check,link)
  await mobile.waitForFunction(()=>document.title.includes('Avery'))
  await panel.getByRole('button',{name:'Revoke'}).click()
  await panel.waitForSelector('#form button:text("Revoke")',{state:'hidden'})
  await check.close()
  await panel.click('#approve')
  for (const mode of ['view', 'control']) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 820 } })
    const { path, id } = app.players.issue('b', mode)
    const p = await page(ctx, player + path)
    await p.waitForFunction(() => document.title.includes('Avery'))
    assert.equal(p.url(), player + '/play')
    assert.equal(await p.locator('[data-tab="act"]').isVisible(), mode === 'control')
    await p.reload()
    await p.waitForFunction(() => document.title.includes('Avery'))
    const send = (url, init) =>
      p.evaluate(async ({ url, init }) => (await fetch(url, init)).status, { url, init })
    const request = {
      get: async (url) => {
        const code = await send(url, {})
        return { status: () => code }
      },
      post: async (url, { headers, data }) => {
        const code = await send(url, {
          method: 'POST',
          headers: { ...headers, 'content-type': 'application/json' },
          body: JSON.stringify(data),
        })
        return { status: () => code }
      },
    }
    assert.equal(
      (
        await request.post(player + '/api/join', { headers: { 'x-cns-invite': path.split('=')[1] } })
      ).status(),
      403,
    )
    for (const url of [
      '/api/seat?as=a',
      '/api/table/requests',
      '/api/knowledge',
      '/api/table/cinema',
      '/arena/panel.mjs',
    ])
      assert.equal((await request.get(player + url)).status(), 403)
    const r = await request.post(player + '/api/seat/act?as=b', {
      headers: { 'x-cns-seat': '1' },
      data: { kind: 'say', text: 'Checking the hallway' },
    })
    assert.equal(r.status(), mode === 'control' ? 200 : 403)
    app.players.revoke(id)
    assert.equal((await request.get(player + '/api/me')).status(), 403)
    await ctx.close()
  }
  const guest = await browser.newContext()
  const seat = await page(guest, player + app.players.issue('b', 'control').path)
  await seat.waitForFunction(() => document.title.includes('Avery'))
  await panel.click('#hold')
  await seat.waitForSelector('#holding')
  assert.ok(await seat.locator('#tabs').evaluate((el) => el.inert))
  await seat.reload()
  await seat.waitForSelector('#holding')
  assert.ok((await cinema('publication')).held)
  await stage.waitForTimeout(350)
  const before = await capture()
  await panel.click('#grid')
  await stage.waitForTimeout(420)
  assert.equal((await capture()) === before, true)
  await panel.click('#hold')
  await panel.click('#close')
  assert.ok((await cinema('publication')).held)
  await panel.click('#hold')
  await panel.click('#approve')
  await seat.waitForSelector('#holding', { state: 'hidden' })
  assert.equal((await cinema('publication')).held, false)
  assert.ok(!(await seat.locator('#tabs').evaluate((el) => el.inert)))
  await stage.waitForTimeout(420)
  assert.equal((await capture()) === before, false)

  // Live viewing-hole check: witness sees one peeked square, undo restores fog.
  const latest = (events) => events.filter(Boolean).at(-1)
  const frames = []
  await seat.exposeFunction('recordSeatFrame', (payload) => frames.push(payload))
  await seat.evaluate(() => {
    const s = new EventSource('/api/seat?as=b')
    s.onmessage = (e) => window.recordSeatFrame(JSON.parse(e.data))
  })
  const bCell = async (x, y) => {
    const box = await panel.locator('#board').boundingBox()
    await panel.mouse.click(box.x + ((x + 0.5) * box.width) / 23, box.y + ((y + 0.5) * box.height) / 15)
  }
  await bCell(3, 6)
  await panel.waitForSelector('aside:not([inert])')
  await panel.waitForTimeout(140)
  await bCell(3, 5)
  await panel.getByRole('button', { name: 'Break wall', exact: true }).click()
  await panel.locator('#form select').first().selectOption('peek')
  await panel.click('#approve')
  await panel.waitForFunction(() => document.querySelector('#saved').textContent === 'Saved')
  await seat.waitForTimeout(160)
  const peekFrame = latest(frames)?.frame?.state
  assert.equal(peekFrame.tiles[5 * 23 + 3].damage, 'peek')
  assert.equal(peekFrame.tiles[5 * 23 + 3].solid, true)
  assert.equal(peekFrame.tiles[4 * 23 + 3].kind, 'floor')
  assert.equal(peekFrame.tiles[4 * 23 + 2].kind, 'fog')
  await panel.click('#undo')
  await panel.waitForFunction(() => document.querySelector('#saved').textContent === 'Saved')
  await seat.waitForTimeout(160)
  assert.equal(latest(frames)?.frame?.state.tiles[4 * 23 + 3].kind, 'fog')

  assert.deepEqual(errors, [])
  console.log('Chrome passed: invitations, scoped actions, reload, revocation, stage hold and viewing-hole sight')
} finally {
  await browser.close()
  app.close()
}
