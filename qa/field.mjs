import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
export default async function ({ ctx, url, shot }) {
  const p = await ctx.newPage()
  await import('../host/field.mjs')
  const offline = await ctx.newPage()
  offline.setDefaultTimeout(3600)
  const external = []
  offline.on('request', (r) => {
    if (/^https?:/.test(r.url())) external.push(r.url())
  })
  await offline.goto(new URL('../local/Annex-private.html', import.meta.url).href)
  await offline.getByRole('button', { name: 'Crowd', exact: true }).click()
  assert.equal(await offline.locator('#pilot option').count(), 10)
  assert.equal(await offline.locator('#pilot option').last().innerText(), 'Lloyd')
  const privateFrame = await offline.locator('#floor').evaluate(async (c) => {
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    return c.toDataURL()
  })
  await offline.getByRole('button', { name: 'Talk', exact: true }).click()
  await offline.waitForFunction(() => document.getElementById('readout').textContent.includes('Desta'))
  assert.deepEqual(external, [])
  await offline.close()
  p.setDefaultTimeout(4500)
  const requests = []
  p.on('request', (r) => requests.push(r.url()))
  await p.setViewportSize({ width: 1280, height: 720 })
  await p.goto(url + '/#field')
  const click = async (label) => {
    await p.getByRole('button', { name: label, exact: true }).click()
    await wait()
  }
  const wait = async () =>
    p.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
  const select = async (i) => {
    await p.locator('#models button').nth(i).click()
    await wait()
  }
  const raw = async () => {
    await wait()
    return p.locator('#floor').evaluate((c) => c.toDataURL())
  }
  const read = () => p.locator('#readout').innerText()
  const hit = async (x, y, shift = false) => {
    const r = await p.locator('#floor').boundingBox()
    if (shift) await p.keyboard.down('Shift')
    await p.mouse.click(r.x + ((x + 0.5) * r.width) / 23, r.y + ((y + 0.5) * r.height) / 15)
    if (shift) await p.keyboard.up('Shift')
    await p.mouse.move(2, 2)
    await wait()
  }
  await click('Crowd')
  await p.mouse.move(2, 2)
  await shot('field-720', p)
  assert.equal(await p.locator('#pilot option').count(), 10)
  assert.equal(await p.locator('#models button:visible').count(), 5)
  assert.equal(await p.locator('#models button').count(), 8)
  assert.equal((await p.locator('#floor').boundingBox()).width, 1012)
  const base = await raw()
  assert.ok(base === privateFrame, 'offline artwork and browser artwork must match')
  const poses = await p.evaluate(async () => {
    const { fieldAvatar, fieldCast } = await import('/arena/actors.mjs')
    const c = document.createElement('canvas')
    c.width = c.height = 32
    const g = c.getContext('2d')
    g.translate(16, 16)
    const actors = fieldCast()
    return ['Pocket', 'Stride', 'Compass'].map((style) => {
      const draw = (angle, stride, extend) => {
        g.clearRect(-16, -16, 32, 32)
        fieldAvatar(g, actors[2], style, angle, 250, { stride, ready: 1, extend })
        return c.toDataURL()
      }
      return [
        new Set(Array.from({ length: 8 }, (_, i) => draw((i * Math.PI) / 4, 0, 0))).size,
        new Set([-1, 0, 1].map((step) => draw(0, step, 0))).size,
        new Set([-0.45, 0, 1].map((reach) => draw(0, 0, reach))).size,
      ]
    })
  })
  assert.deepEqual(
    poses,
    [
      [8, 3, 3],
      [8, 3, 3],
      [8, 3, 3],
    ],
    'Distinct facings, steps, and strike phases',
  )
  for (const [stem, styles] of [
    ['field', ['Overhead', 'Miniature', 'Silhouette', 'Spirit', 'Chess']],
    ['field-rpg', ['Pocket', 'Stride', 'Compass']],
  ]) {
    const art = await p.evaluate(async (fieldStyles) => {
      const { fieldAvatar, fieldCast } = await import('/arena/actors.mjs')
      const actors = fieldCast()
      const sheet = document.createElement('canvas')
      sheet.width = actors.length * 26
      sheet.height = fieldStyles.length * 3 * 26
      const c = sheet.getContext('2d')
      c.fillStyle = '#434153'
      c.fillRect(0, 0, sheet.width, sheet.height)
      for (const [row, style] of fieldStyles.entries()) {
        for (const [i, actor] of actors.entries()) {
          for (let k = 0; k < 3; k++) {
            c.save()
            c.translate(13 + 26 * i, 13 + (row * 3 + k) * 26)
            fieldAvatar(c, actor, style, [1.2, 0, -0.75][k], 250, {
              ready: k && !actor.npc ? 1 : 0,
              extend: k === 2 ? 1 : 0,
            })
            c.restore()
          }
        }
      }
      return sheet.toDataURL().split(',')[1]
    }, styles)
    const ref = 'qa/fixtures/' + stem + '-poses.png'
    const check = 'local/check-' + stem + '.png'
    writeFileSync(check, Buffer.from(art, 'base64'))
    if (process.argv.includes('--record-' + stem) || process.argv.includes('--record-art'))
      writeFileSync(ref, Buffer.from(art, 'base64'))
    const changed = await p.evaluate(
      async ([a, b]) => {
        const pixels = async (data) => {
          const image = await createImageBitmap(
            new Blob([Uint8Array.fromBase64(data)], { type: 'image/png' }),
          )
          const c = document.createElement('canvas')
          c.width = image.width
          c.height = image.height
          const ctx = c.getContext('2d')
          ctx.drawImage(image, 0, 0)
          return ctx.getImageData(0, 0, c.width, c.height).data
        }
        const one = await pixels(a),
          two = await pixels(b)
        return one.length !== two.length || one.some((n, i) => n !== two[i])
      },
      [art, readFileSync(ref).toString('base64')],
    )
    assert.ok(!changed, 'Compare ' + check + ' with ' + ref)
  }
  const unique = new Set()
  await p.evaluate(() => {
    const sheet = document.createElement('canvas')
    sheet.width = 1200
    sheet.height = 264
    window.studySheet = sheet
  })
  for (let i = 0; i < 5; i++) {
    await select(i)
    assert.equal(await p.inputValue('#seek'), '5860')
    unique.add(await raw())
    await p.evaluate((i) => {
      const x = i * 240,
        c = window.studySheet.getContext('2d')
      c.fillStyle = '#181820'
      c.fillRect(x, 0, 240, 264)
      c.font = 'bold 16px Segoe UI'
      c.fillStyle = i === 0 ? '#fac77c' : '#f0eee4'
      c.fillText(document.querySelectorAll('#models button span')[i].firstChild.textContent, x + 11, 24)
      c.imageSmoothingEnabled = false
      c.drawImage(document.querySelector('#floor'), 183, 110, 110, 110, x + 10, 35, 220, 220)
    }, i)
  }
  assert.equal(unique.size, 5)
  writeFileSync(
    'local/field-rpg-lineup.png',
    Buffer.from(await p.evaluate(() => window.studySheet.toDataURL().split(',')[1]), 'base64'),
  )
  await click('Show earlier styles')
  for (let i = 5; i < 8; i++) {
    await select(i)
    unique.add(await raw())
  }
  assert.equal(unique.size, 8)
  await select(0)
  await click('Hide earlier styles')
  assert.ok((await raw()) === base)
  for (const style of ['Pocket', 'Stride', 'Compass']) {
    await p.selectOption('#change', style)
    await wait()
    assert.equal(await p.innerText('#phase'), 'Combat · ' + style)
    await click('Talk')
    assert.equal(await p.innerText('#phase'), 'Explore · Pocket')
    await click('Crowd')
  }
  await p.selectOption('#change', 'same')
  assert.ok((await raw()) !== base)
  await p.selectOption('#change', 'Spirit')
  await wait()
  assert.match(await p.innerText('#phase'), /Spirit/)
  await p.selectOption('#change', 'stance')
  await click('Impact')
  assert.match(await read(), /contact/)
  await click('Book throw')
  assert.match(await read(), /doorway/)
  await click('Doorway')
  await click('Talk')
  await click('Close-up')
  await shot('field-converse', p)
  await click('Close-up')
  await click('Reset')
  await hit(3, 4)
  assert.match(await read(), /speaking with Mission staff/)
  await hit(4, 2)
  assert.match(await read(), /blocked/)
  await hit(4, 6)
  await p.waitForFunction(() => document.querySelector('#readout').textContent.includes('arrived'))
  await click('Combat')
  await click('Explore')
  await click('Crowd')
  await hit(11, 7)
  assert.match(await read(), /Fare Eater/)
  await hit(10, 6, true)
  await p.waitForTimeout(340)
  await click('Names')
  await shot('field-shared', p)
  const occupied = await p.locator('#floor').boundingBox()
  await p.mouse.move(occupied.x + (10.5 * occupied.width) / 23, occupied.y + (6.5 * occupied.height) / 15)
  await wait()
  assert.match(await read(), /Aki \+ Avery/)
  await p.selectOption('#pilot', '4')
  await p.mouse.move(occupied.x + (10.5 * occupied.width) / 23, occupied.y + (6.5 * occupied.height) / 15)
  await wait()
  assert.match(await read(), /Aki \+ Avery/)
  await click('Names')
  await click('Reset')
  await p.selectOption('#pilot', '6')
  await click('Throw book')
  await hit(6, 7)
  assert.match(await read(), /Blocked/)
  await hit(11, 7)
  await p.waitForFunction(() => document.querySelector('#readout').textContent.includes('Two books remain'))
  await click('Replay')
  await click('Crowd')
  for (const [width, height] of [
    [1440, 900],
    [1000, 760],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height })
    await wait()
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'layout ' + width)
    await p.screenshot({ path: 'local/field-view-' + width + '.png', fullPage: true })
  }
  assert.ok(requests.every((u) => u.startsWith(url + '/') && !u.includes('/api/')))
  await p.close()
  console.log(
    'Verified mixed roster, eight styles, deterministic switching, alternate stance, cues, manual routes, staff, strike, sharing, throw, display sizes and local requests.',
  )
}
