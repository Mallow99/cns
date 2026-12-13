import assert from 'node:assert/strict'

export default async function ({ ctx, shot, url }) {
  for (const route of ['perspectives', 'styles']) {
    const p = await ctx.newPage()
    p.setDefaultTimeout(4000)
    await p.goto(url + '/#' + route)
    const phase = (value) =>
      p.waitForFunction((v) => document.querySelector('#phase').textContent === v, value)
    const aim = async (selector, x, y) => {
      const box = await p.locator(selector).boundingBox()
      await p.mouse.click(
        box.x + ((x * 48 + 24 - 120) / 432) * box.width,
        box.y + ((y * 48 + 24 - 300) / 288) * box.height,
      )
    }
    const action = (name) => p.getByRole('button', { name, exact: true }).click()
    await p.locator('#time').evaluate((el) => {
      el.value = 900
      el.dispatchEvent(new Event('input'))
    })
    await phase('Reset')
    for (const id of ['#above', '#tilt']) {
      const pixel = await p
        .locator(id)
        .evaluate((c) => Array.from(c.getContext('2d').getImageData(384, 156, 1, 1).data))
      assert.deepEqual(pixel, [210, 167, 89, 255])
    }
    if (route === 'styles') {
      const snap = () =>
        p.locator('.panes canvas').evaluateAll(async (canvases) => {
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
          return canvases.map((c) => {
            const ctx = c.getContext('2d')
            return { ground: Array.from(ctx.getImageData(8, 87, 1, 1).data), frame: c.toDataURL() }
          })
        })
      const before = await snap()
      assert.notDeepEqual(before[0].ground, before[1].ground)
      await p.click('#swap')
      const swapped = await snap()
      assert.deepEqual(swapped[0].ground, before[1].ground)
      assert.deepEqual(swapped[1].ground, before[0].ground)
      await p.click('#swap')
      await p.click('#shuffle')
      const fresh = await snap()
      assert.ok(fresh.every((v, i) => v.frame !== before[i].frame))
      await p.click('#original')
      assert.ok((await snap()).every((v, i) => v.frame === before[i].frame))
      // Same paused action, seven distinct projections, no command or time changes.
      const shots = new Set()
      for (const code of ['A', 'C', 'D', 'E1', 'E2', 'F', 'G']) {
        await p.selectOption('#leftStyle', code)
        shots.add((await snap())[0].frame)
        assert.equal(await p.inputValue('#time'), '900')
      }
      assert.equal(shots.size, 7)
      await p.click('#preset1')
      assert.equal(await p.isVisible('#rankBar'), false)
      assert.equal(await p.inputValue('#leftStyle'), 'D')
      assert.equal(await p.inputValue('#rightStyle'), 'G')
      await p.click('#preset2')
      assert.equal(await p.inputValue('#leftStyle'), 'F')
      await p.click('#preset3')
      assert.equal(await p.inputValue('#leftStyle'), 'A')
      await p.click('#preset0')
      await p.click('#membera')
      const roles = [new Set(), new Set()]
      for (const name of ['Pawn', 'Rook', 'Bishop', 'Knight', 'King']) {
        await p.click('#mark' + name)
        assert.equal(await p.innerText('#membera'), 'Aki · ' + name)
        assert.equal(await p.innerText('#memberb'), 'Avery · Knight')
        ;(await snap()).forEach((v, i) => roles[i].add(v.frame))
      }
      assert.deepEqual(
        roles.map((r) => r.size),
        [5, 5],
      )
      await p.click('#markPawn')
      assert.ok((await snap()).every((v, i) => v.frame === before[i].frame))
      for (const width of [1280, 390]) {
        await p.setViewportSize({ width, height: width === 1280 ? 720 : 844 })
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
        await shot('styles-' + width, p)
      }
      await p.setViewportSize({ width: 1440, height: 900 })
    }
    await p.click('#grid')
    for (const actor of ['a', 'b']) {
      await p.selectOption('#lead', actor)
      await action('Throw')
      await aim('#tilt', 4, 7)
      assert.match(await p.innerText('#read'), /open floor/)
      await aim('#tilt', 6, 8)
      await p.click('#hit')
      await phase('Contact')
      assert.match(await p.innerText('#read'), /column 7, row 9/)
      await action('Walk')
      await aim('#above', 10, 9)
      await p.click('#hit')
      await phase('Arrive')
      assert.match(await p.innerText('#read'), /Walk to column 11, row 10/)
      await action('Pulse')
      await aim('#above', 5, 9)
      await p.click('#release')
      await phase('Travel')
      assert.match(await p.innerText('#read'), /Aim at column 6, row 10/)
      await action('Turn')
      await aim('#tilt', 6, 8)
      await p.waitForFunction(() => /31[45]°/.test(document.querySelector('#phase').textContent))
      assert.equal(await p.innerText('#play'), 'Play')
      await p.click('#detail')
      await shot(route + '-' + actor, p)
      const [a, c] = await p.locator('.panes canvas').evaluateAll((cs) => cs.map((el) => el.toDataURL()))
      assert.notEqual(a, c)
      await p.click('#detail')
      await p.click('#restart')
      assert.equal(await p.innerText('#play'), 'Pause')
    }
    await p.close()
  }
}
