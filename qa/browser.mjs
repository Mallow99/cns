import { createRequire } from 'node:module'
import { server } from '../serve.mjs'
import { mkdirSync } from 'node:fs'
mkdirSync('local', { recursive: true })
// Optional QA dependency. The table itself runs with Node alone.
const { chromium } = await import('playwright').catch(() => createRequire(process.execPath)('playwright'))
const service = server()
await new Promise((r) => service.listen(0, '127.0.0.1', r))
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const url = 'http://127.0.0.1:' + service.address().port
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await ctx.newPage()
const errors = []
ctx.on('weberror', (e) => {
  errors.push(e.error())
  console.log(e.error())
})
page.setDefaultTimeout(8000)
page.on('console', (e) => {
  if (e.type() === 'error') console.log(e.text())
})
export const sleep = (ms) => page.waitForTimeout(ms)
const shot = async (name, p = page) => {
  await sleep(220)
  await p.screenshot({ path: 'local/' + name + '.png' })
}
try {
  await page.goto(url)
  await sleep(350)
  const stage = await ctx.newPage()
  await stage.goto(url + '/#stage')
  await sleep(350)
  if (['flow', 'prep', 'rules', 'pixels', 'angles', 'casting', 'field'].includes(process.argv[2]))
    await (await import('./' + process.argv[2] + '.mjs')).default({ page, ctx, stage, shot, url, sleep })
  else {
    await shot('dm')
    await shot('stage', stage)
    const lab = await ctx.newPage()
    await lab.goto(url + '/#visual-tests')
    await shot('looks', lab)
  }
  if (errors.length) throw Error('Browser errors')
} finally {
  await browser.close()
  service.close()
}
