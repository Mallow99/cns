import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { checkRoute, seatScene } from '../arena/seats.mjs'
import { server } from '../serve.mjs'
const { chromium } = await import('playwright').catch(() => createRequire(process.execPath)('playwright'))
const app = server({ seatsFile: ':memory:' })
await new Promise((resolve) => app.listen(0, '127.0.0.1', resolve))
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(5000)
  const errors = [],
    posts = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (req) => {
    if (req.url().endsWith('/api/table')) posts.push(req.postDataJSON())
  })
  await page.goto('http://127.0.0.1:' + app.address().port)
  const saved = () => page.waitForFunction(() => document.querySelector('#saved').textContent === 'Saved')
  await saved()
  const initial = posts.at(-1).state
  assert.ok(initial.placeId)
  const select = page.locator('#panel[open] #form select').first()
  async function open(value, name) {
    await page.click('#sessions')
    await select.selectOption(value)
    if (name) await page.getByLabel('Location name').fill(name)
    await page.click('#approve')
    await saved()
  }
  await open('new:annex', 'East')
  const east = posts.at(-1).state
  assert.notEqual(east.placeId, initial.placeId)
  assert.equal(east.name, 'East')
  assert.equal(posts.at(-1).curtain, true)
  await page.reload()
  await page.waitForFunction(() => document.querySelector('#saved').textContent === 'Restored')
  await open('visit:' + initial.placeId)
  assert.deepEqual(posts.at(-1).state, initial)
  await open('visit:' + east.placeId)
  assert.deepEqual(posts.at(-1).state, east)
  for (const [button, expected] of [
    ['undo', initial],
    ['redo', east],
  ]) {
    await page.click('#' + button)
    await saved()
    assert.deepEqual(posts.at(-1).state, expected)
  }
  const cell = async (selector, x, y, w = 19, h = 13) => {
    const b = await page.locator(selector).boundingBox()
    await page.mouse.click(b.x + ((x + 0.5) * b.width) / w, b.y + ((y + 0.5) * b.height) / h)
  }
  const settled = async () => {
    await page.waitForSelector('aside:not([inert])')
    await page.waitForTimeout(140)
  }
  await open('new:stacks', 'West')
  const west = posts.at(-1).state
  await page.click('#curtain')
  await cell('#board', 7, 9)
  await page.getByRole('button', { name: 'Open door', exact: true }).click()
  await settled()
  await cell('#board', 5, 9)
  await settled()
  await cell('#board', 5, 8)
  await page.getByRole('button', { name: 'Take book', exact: true }).click()
  await page.click('#approve')
  await settled()
  const traveler = posts.at(-1).state.cast.a
  const carrying = (s) => s.objects.filter((o) => o.carrier === 'a' && o.kind === 'book' && o.count)
  assert.equal(carrying(posts.at(-1).state).length, 1)
  await page.click('#sessions')
  await select.selectOption('depart:annex')
  await page.getByLabel('Location name').fill('Dock')
  const map = '#form canvas'
  await cell(map, 0, 0, 23, 15)
  assert.equal(await page.isDisabled('#approve'), true)
  assert.equal(posts.at(-1).state.placeId, west.placeId)
  await cell(map, 3, 7, 23, 15)
  await cell(map, 3, 7, 23, 15)
  assert.equal(await page.innerText('#approve'), 'Travel with 1')
  await page.click('#approve')
  await saved()
  const dock = posts.at(-1).state
  assert.equal(dock.name, 'Dock')
  assert.equal(dock.cast.a.at, 164)
  assert.equal(dock.cast.b, undefined)
  assert.equal(dock.cast.a.hp, traveler.hp)
  assert.equal(carrying(dock).length, 1)
  assert.equal(posts.at(-1).curtain, true)
  await page.reload()
  await page.waitForFunction(() => document.querySelector('#saved').textContent === 'Restored')
  assert.equal(posts.at(-1).linked.length, 1)
  const left = posts.at(-1).linked[0]
  assert.equal(left.placeId, west.placeId)
  await page.click('#curtain')
  const root = new URL(page.url()).origin
  const player = await browser.newPage()
  player.setDefaultTimeout(5500)
  player.on('pageerror', (e) => errors.push(e.message))
  await player.goto(root + '/play?as=b')
  await player.click('[data-tab=act]')
  await player.fill('#say', 'Check the shelves')
  await player.click('#sayForm button')
  const visit = page.getByRole('button', { name: 'Review at West' })
  await visit.waitFor()
  const path = [left.cast.b.at]
  const next = [1, -1, left.width, -left.width]
    .map((d) => path[0] + d)
    .find((k) => {
      const decision = checkRoute(seatScene(left, 'b'), 'b', [...path, k])
      return decision.ok && !decision.needsDM
    })
  assert.ok(next)
  const move = async (place) =>
    fetch(root + '/api/seat/act?as=b', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-cns-seat': '1' },
      body: JSON.stringify({ kind: 'move', path: [...path, next], place }),
    })
  assert.equal((await move(dock.placeId)).status, 409)
  const moved = page.waitForRequest(
    (r) => r.url() === root + '/api/table' && r.postDataJSON().linked[0]?.cast.b?.at === next,
  )
  assert.equal((await move(west.placeId)).status, 200)
  await moved
  assert.deepEqual(posts.at(-1).state, dock)
  await page.click('#undo')
  await saved()
  assert.equal(posts.at(-1).linked[0].cast.b.at, left.cast.b.at)
  await visit.click()
  await saved()
  assert.equal(posts.at(-1).state.placeId, west.placeId)
  await page.locator('#requestList').getByRole('button', { name: 'Rule…' }).waitFor()
  await page.click('#undo')
  await saved()
  assert.equal(posts.at(-1).state.placeId, dock.placeId)
  await page.click('#curtain')
  await page.fill('#words', 'Begin a ritual')
  await page.click('#manual')
  await page.click('#approve')
  await page.waitForSelector('.intercepts')
  await player.check('#intercept')
  await player.fill('#say', 'Catch their wrist before they finish')
  await player.click('#sayForm button')
  const block = page.locator('.intercepts fieldset')
  await block.locator('select').first().selectOption('stop')
  await block.locator('input[type=number]').fill('1')
  await block.locator('input[type=checkbox]').check()
  await page.click('#approve')
  await page.waitForFunction(() => document.querySelector('#summary').textContent.includes('arrival square'))
  await cell('.intercepts canvas', 4, 7, 23, 15)
  await page.click('#approve')
  await page.waitForSelector('#panel', { state: 'hidden' })
  await saved()
  const intercepted = posts.at(-1)
  assert.equal(intercepted.state.cast.b.at, 165)
  assert.equal(intercepted.state.cast.b.ce, left.cast.b.ce - 1)
  assert.equal(intercepted.linked.length, 0)
  await page.click('#undo')
  await saved()
  assert.equal(posts.at(-1).linked[0].cast.b.ce, left.cast.b.ce)
  assert.equal(posts.at(-1).state.cast.b, undefined)
  console.log('Chrome passed: remote reaction placement and single-step undo')
  await player.close()
  console.log('Chrome passed: live split request, offscreen walk, stale place, review and undo')
  await page.click('#sessions')
  await select.selectOption('travel:' + west.placeId)
  await cell(map, 5, 9)
  await page.click('#approve')
  await saved()
  const returned = posts.at(-1).state
  assert.equal(returned.placeId, west.placeId)
  assert.equal(returned.cast.b.at, west.cast.b.at)
  assert.equal(carrying(returned).length, 1)
  assert.equal(returned.objects.find((o) => o.at === 157 && o.kind === 'shelf').count, 2)
  await page.click('#undo')
  await saved()
  assert.deepEqual(posts.at(-1).state, dock)
  await page.click('#redo')
  await saved()
  assert.deepEqual(posts.at(-1).state, returned)
  console.log('Chrome passed: travel, split party, rejected placements, inventory, reunion and undo')
  assert.ok(posts.every((post) => !JSON.stringify(post).includes('"away":')))
  assert.deepEqual(errors, [])
  console.log('Chrome passed: new location, reload, return, undo, redo and private storage')
} finally {
  await browser.close()
  app.close()
}
