import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

// Tests import the same renderer as the study, without touching the live session.
export async function checkArt(page) {
  const record = process.argv.includes('--record-art')
  for (const [action, time] of [
    ['Idle', 0],
    ['Move', 420],
    ['Signature', 1250],
  ]) {
    const png = await page.evaluate(
      async ({ action, time }) => {
        const { platformArt } = await import('/arena/actors.mjs')
        const { figure, cast } = platformArt()
        const sheet = document.createElement('canvas')
        sheet.width = 480
        sheet.height = 240
        const c = sheet.getContext('2d')
        c.fillStyle = '#47475d'
        c.fillRect(0, 0, 480, 240)
        cast.forEach((p, i) => {
          c.save()
          c.translate(48 + (i % 5) * 96, 40 + Math.floor(i / 5) * 80)
          figure(c, i, 0, time, action)
          c.restore()
        })
        return sheet.toDataURL().split(',')[1]
      },
      { action, time },
    )
    const name = 'platform-' + action.toLowerCase() + '.png'
    const ref = 'qa/fixtures/' + name
    const bytes = Buffer.from(png, 'base64')
    writeFileSync('local/check-' + name, bytes)
    if (record) {
      mkdirSync('qa/fixtures', { recursive: true })
      writeFileSync(ref, bytes)
    }
    const changes = await page.evaluate(
      async ({ expected, actual }) => {
        const load = async (data) => {
          const img = await createImageBitmap(new Blob([Uint8Array.fromBase64(data)], { type: 'image/png' }))
          const cn = document.createElement('canvas')
          cn.width = img.width
          cn.height = img.height
          const ctx = cn.getContext('2d')
          ctx.drawImage(img, 0, 0)
          return ctx.getImageData(0, 0, img.width, img.height).data
        }
        const a = await load(expected),
          b = await load(actual)
        const changed = new Set()
        if (a.length !== b.length) return ['size']
        for (let i = 0; i < a.length; i++)
          if (a[i] !== b[i])
            changed.add(1 + Math.floor(((i / 4) % 480) / 96) + 5 * Math.floor(i / 4 / 480 / 80))
        return [...changed]
      },
      { expected: readFileSync(ref).toString('base64'), actual: png },
    )
    assert.deepEqual(
      changes,
      [],
      action +
        ' changed at cast positions ' +
        changes.join(', ') +
        '. Compare local/check-' +
        name +
        ' with ' +
        ref,
    )
  }
}

export async function checkScale(ctx, url) {
  for (const dpr of [1, 1.25, 1.5, 2]) {
    const p = await ctx.browser().newPage({ deviceScaleFactor: dpr, viewport: { width: 1280, height: 820 } })
    try {
      await p.goto(url + '/#casting')
      await p.click('#freeze')
      await p.click('#names')
      await p.mouse.move(5, 5)
      await p.waitForTimeout(90)
      for (const id of ['platform', 'focus']) {
        const size = await p.locator('#' + id).evaluate((c) => {
          const box = c.getBoundingClientRect()
          return [(box.width * devicePixelRatio) / c.width, (box.height * devicePixelRatio) / c.height]
        })
        const n = Math.round(size[0])
        assert.ok(n >= 1 && size.every((k) => Math.abs(k - n) < 0.001), id + ' scale at ' + dpr + ': ' + size)
      }
      // Verify the displayed crop, including interior pixel boundaries, at device resolution.
      const screen = (await p.screenshot()).toString('base64')
      const diff = await p.evaluate(async (data) => {
        const img = await createImageBitmap(new Blob([Uint8Array.fromBase64(data)], { type: 'image/png' }))
        const screen = document.createElement('canvas')
        screen.width = img.width
        screen.height = img.height
        const ctx = screen.getContext('2d')
        ctx.drawImage(img, 0, 0)
        return ['platform', 'focus'].map((id) => {
          const c = document.getElementById(id),
            r = c.getBoundingClientRect()
          const n = Math.round((r.width * devicePixelRatio) / c.width)
          const sx = id === 'focus' ? 30 : 53,
            sy = id === 'focus' ? 16 : 56
          const source = c.getContext('2d').getImageData(sx, sy, 36, 40).data
          const checks = []
          // On a physical half-pixel boundary Chrome may snap the whole canvas
          // to either neighbor. Require all pixels to match at one shared origin.
          const origins = (v) => (v % 1 === 0.5 ? [Math.floor(v), Math.ceil(v)] : [Math.round(v)])
          for (const oy of origins(r.y * devicePixelRatio))
            for (const ox of origins(r.x * devicePixelRatio)) {
              const out = ctx.getImageData(ox + sx * n, oy + sy * n, 36 * n, 40 * n).data
              let diff = 0
              for (let y = 0; y < 40 * n; y++)
                for (let x = 0; x < 36 * n; x++) {
                  const j = 4 * (36 * Math.floor(y / n) + Math.floor(x / n)),
                    k = 4 * (36 * n * y + x)
                  if ([0, 1, 2].some((channel) => source[j + channel] !== out[k + channel])) diff++
                }
              checks.push(diff)
            }
          return Math.min(...checks)
        })
      }, screen)
      assert.deepEqual(
        diff,
        [0, 0],
        'Unexpected display pixels at ' + dpr + '× in platform and focus: ' + diff,
      )
    } finally {
      await p.close()
    }
  }
}
