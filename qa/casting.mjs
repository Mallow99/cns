import { checkArt, checkScale } from './cast-art.mjs'
import assert from 'node:assert/strict'

export default async function ({ ctx, shot, url }) {
  const p = await ctx.newPage()
  p.setDefaultTimeout(4200)
  const requests = []
  p.on('request', (r) => requests.push(r.url()))
  await p.goto(url + '/#casting')
  const click = (label) => p.getByRole('button', { name: label, exact: true }).click()
  const snapshot = (selector) =>
    p.locator(selector).evaluate(async (c) => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      return c.toDataURL()
    })
  await click('Pause')
  await checkArt(p)
  await checkScale(ctx, url)
  const before = await snapshot('#platform')
  assert.ok(before === (await snapshot('#platform')))
  const cast = await p.locator('#character option').allTextContents()
  assert.equal(new Set(cast).size, 15)
  assert.equal(await p.getByRole('button', { name: 'Seals' }).count(), 0)
  assert.equal(cast.slice(0, 3).join(','), 'Aki,Avery,Violet')
  const outputs = new Set()
  for (const mode of ['Full color', 'Ink & paper']) {
    await click(mode)
    for (const [i, actor] of cast.entries()) {
      await p.selectOption('#character', String(i))
      assert.ok(await p.innerText('#role'))
      assert.equal(await p.locator('#character option:checked').innerText(), actor)
      const title = await p.innerText('#moveName')
      if (i < 3)
        assert.equal(title, ['Phlogiston · Flame Shot', 'Black Pitch · Pour', 'Bloodhound · Trail'][i])
      assert.equal((await p.innerText('#credit')).toLowerCase().includes('notion'), i < 3)
      outputs.add(await snapshot('#focus'))
    }
  }
  assert.equal(outputs.size, 30)
  await click('Full color')
  await click('Next figure')
  assert.equal(await p.inputValue('#character'), '0')
  assert.ok(before === (await snapshot('#platform')))
  await click('Previous figure')
  assert.equal(await p.inputValue('#character'), '14')
  const rect = await p.locator('#platform').boundingBox()
  await p.mouse.click(rect.x + (rect.width * 293) / 440, rect.y + (rect.height * 218) / 282)
  assert.equal(await p.inputValue('#character'), '13')
  await click('Names')
  await click('Whole cast')
  for (const action of ['Idle', 'Move', 'Signature']) {
    await click(action)
    await p.waitForTimeout(action === 'Signature' ? 1180 : 380)
    const first = await snapshot('#platform')
    await p.waitForTimeout(170)
    await click('Pause')
    assert.ok(first !== (await snapshot('#platform')))
  }
  await shot('platform-cast', p)
  await click('Names')
  for (const [width, height] of [
    [1280, 720],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height })
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    await p.screenshot({ path: 'local/platform-' + width + '.png', fullPage: true })
  }
  assert.ok(requests.every((u) => u.startsWith(url + '/') && !u.includes('/api/')))
  console.log(
    'Verified ' +
      outputs.size +
      ' unique close-ups, three reference frames, platform and focus pixels at four display scales, selection, pause, responsive layout and local-only assets.',
  )
  await p.close()
}
