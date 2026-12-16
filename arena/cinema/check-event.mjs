import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { server } from '../../serve.mjs'
import { study, vow } from './session-study.mjs'

const { chromium } = await import('playwright').catch(() => createRequire(process.execPath)('playwright'))
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const app = server({ seatsFile: ':memory:' })
await new Promise((resolve) => app.listen(0, '127.0.0.1', resolve))
const url = 'http://127.0.0.1:' + app.address().port
const post = async (input, path = '/api/table/cinema') => {
  const res = await fetch(url + path, {
    method: 'POST',
    headers: { 'x-cns-dm': '1', 'content-type': 'application/json' },
    body: JSON.stringify(input),
  })
  const result = await res.json()
  if (!res.ok) throw Error(result.error)
  return result
}
try {
  const state = study()
  const { revision } = await post({ state }, '/api/table')
  const errors = []
  const pages = await Promise.all(
    ['a', 'b'].map(async (as) => {
      const page = await browser.newPage({
        viewport: as === 'b' ? { width: 390, height: 844 } : { width: 1280, height: 720 },
      })
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text())
      })
      await page.goto(url + '/play?as=' + as)
      await page.waitForSelector('#hud', { state: 'visible' })
      return page
    }),
  )
  const brief = { ...vow, views: [...vow.views, { ...vow.views[0], id: 'caster', audience: 'a' }] }
  const { token, views } = await post({ action: 'prepare', revision, brief })
  assert.equal(views.length, 2)
  assert.notEqual(views[0].board, views[1].board)
  for (const page of pages) assert.equal(await page.locator('video').count(), 0)
  const act = (action, extra) => post({ action, token, revision, ...extra })
  await act('play', { reviewed: true })
  const wait = async (condition) =>
    Promise.all(pages.map((p) => p.waitForFunction(condition, null, { timeout: 6000 })))
  await wait(() => document.querySelector('video')?.currentTime > 0.25)
  await pages[1].getByRole('button', { name: 'Pause', exact: true }).click()
  await wait(() => document.querySelector('video')?.paused)
  assert.equal((await act('status')).phase, 'paused')
  await act('rewind', { frame: 1 })
  await wait(() => document.querySelector('video')?.currentTime < 0.08)
  await act('resume')
  await wait(() => document.querySelector('video')?.currentTime > 0.35)
  await pages[1].reload()
  await pages[1].waitForFunction(() => document.querySelector('video')?.currentTime > 0.35, null, {
    timeout: 3000,
  })
  const times = await Promise.all(pages.map((p) => p.locator('video').evaluate((v) => v.currentTime)))
  assert.ok(Math.abs(times[0] - times[1]) < 0.25, JSON.stringify(times))
  await wait(() => !document.querySelector('video'))
  assert.equal((await act('status')).phase, 'idle')
  await assert.rejects(act('play', { reviewed: true }), /Stale/)
  const next = await post({ action: 'prepare', revision, brief: vow })
  await post({ action: 'play', token: next.token, revision, reviewed: true })
  await pages[1].waitForFunction(() => document.querySelector('video')?.currentTime > 0.1, null, {
    timeout: 3000,
  })
  assert.equal(await pages[0].locator('video').count(), 0)
  const old = await pages[1].locator('video').evaluate((v) => v.src)
  const updated = await post({ state: { ...state, round: 2 } }, '/api/table')
  await wait(() => !document.querySelector('video'))
  await assert.rejects(post({ action: 'play', token: next.token, revision, reviewed: true }), /Stale/)
  assert.equal((await post({ action: 'status', revision: updated.revision })).phase, 'idle')
  assert.ok(old.startsWith('blob:'))
  assert.deepEqual(errors, [])
  console.log('Private draft, two local seats, pause, rewind, resume, reload and return passed.', times)
} finally {
  await browser.close()
  app.close()
}
