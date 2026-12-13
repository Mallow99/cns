import assert from 'node:assert/strict'
export default async function ({ page: p, stage, shot, sleep }) {
  const click = (q) => p.click(q)
  const see = async (q, t) =>
    assert.ok((await p.innerText(q)).includes(t), t + ' missing in ' + (await p.innerText(q)))
  const wait = async () => {
    await p.waitForSelector('aside:not([inert])')
    await sleep(90)
  }
  const approve = async () => {
    await click('#approve')
    await wait()
  }
  const sq = async (x, y) => {
    const b = await p.locator('#board').boundingBox()
    await p.mouse.click(b.x + ((x + 0.5) * b.width) / 23, b.y + ((y + 0.5) * b.height) / 15)
  }
  try {
    await click('#sheet')
    await p.getByLabel('HP', { exact: true }).fill('65')
    await p.locator('#form textarea').fill('DM-note')
    await approve()
    await see('#cast', '65/80')
    await click('#build')
    await click('#technique')
    await p.getByLabel('Name', { exact: true }).fill('Prism drift')
    await p.getByLabel('CE', { exact: true }).fill('3')
    await p.getByLabel('Damage die').fill('8')
    await p.locator('details summary').click()
    await p.getByLabel('Impact').selectOption('lightning')
    await approve()
    await click('#finish')
    await click('#curtain')
    await see('#cast', '120/120')
    await see('#quick', 'Prism drift')
    await p.reload()
    await wait()
    await see('#curtain', 'Pause stage')
    await click('#quick button')
    await click('#approve')
    await p.getByLabel('Hit for Avery').fill('16')
    await p.getByLabel('Damage for Avery').fill('5')
    await approve()
    await see('#cast', '117/120')
    await see('#cast', '85/90')
    await click('#replay')
    await wait()
    await see('#cast', '117/120')
    await click('#undo')
    await see('#cast', '120/120')
    await click('#redo')
    await p.reload()
    await wait()
    await see('#cast', '117/120')
    await see('#cast', '85/90')
    await see('#log', 'damage 5')
    await click('#preview')
    await sleep(180)
    await click('#preview')
    await click('#zoom')
    await sleep(200)
    await click('#zoom')
    await p.selectOption('#style', 'morning')
    await wait()
    await sq(3, 8)
    await p.getByRole('button', { name: 'Take rock' }).click()
    await approve()
    await see('#cast', 'Holding rock')
    await click('#actions button:last-child')
    await sq(12, 7)
    await click('#approve')
    await wait()
    await see('#log', 'Throw rock')
    await shot('prep')
    await shot('prep-stage', stage)
    console.log(
      'DM sheet, shortcut preparation, dice, resources, replay/undo/redo/reload, camera, player preview, lighting, rock throw passed',
    )
  } catch (e) {
    await shot('problem')
    console.log(await p.locator('body').innerText())
    throw e
  }
}
