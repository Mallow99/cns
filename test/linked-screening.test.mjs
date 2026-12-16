import test from 'node:test'
import assert from 'node:assert/strict'
import { cinema } from '../host/cinema.mjs'
import { splitReserve } from '../qa/reserve-fixture.mjs'
import { planEvent } from '../arena/cinema/event.mjs'
import { eventAudio, rate } from '../arena/cinema/release.mjs'

test('Linked passenger sees the coast only after release, including on rewind and the short cut', async (t) => {
  const { before, after, road, brief, driver } = splitReserve()
  const table = {
    state: after,
    revision: 2,
    prior: { state: before, revision: 1 },
    bySeat: new Map([
      ['b', road],
      [driver, road],
      ['a', after],
    ]),
  }
  const rendered = []
  let time = 0
  const host = cinema(
    () => table,
    () => {},
    async (take) => {
      rendered.push(take)
      return { video: Buffer.from(take.id) }
    },
    () => time,
  )
  t.after(() => host.close())
  const run = (action, extra) => host.command({ action, revision: 2, ...extra })
  const full = await run('prepare', { brief })
  const short = await run('short', { token: full.token, quick: true })
  assert.deepEqual(
    rendered.map((p) => p.frames),
    [264, 192, 132, 108],
  )
  assert.equal(full.views[1].delay, 6250)
  assert.equal(short.views[1].delay, 2250)
  for (const roadShot of [rendered[1], rendered[3]]) {
    assert.ok(!roadShot.board && !roadShot.opening && !roadShot.pocket && !roadShot.at)
    assert.ok(!JSON.stringify(roadShot).includes('Keep driving'))
    assert.equal(eventAudio(roadShot).length, (rate * roadShot.frames) / 24)
  }
  const token = short.token
  await run('play', { token, reviewed: true })
  assert.ok(host.cue('a'))
  assert.equal(host.cue('b'), null)
  time = 2500
  const cue = host.cue('b')
  assert.equal(cue.position, 250)
  assert.equal(host.media('b', cue.token).toString(), 'b')
  assert.equal(host.media(driver, cue.token), undefined)
  assert.equal(host.stageCue(), null)
  await run('pause', { token })
  time = 12000
  assert.equal(host.cue('b').position, 250)
  await run('rewind', { token, frame: 0 })
  assert.equal(host.cue('b'), null)
  assert.equal(host.media('b', cue.token), undefined)
  await run('resume', { token })
  time += 5600
  assert.equal(host.cue('a'), null)
  assert.equal(host.cue('b').position, 3350)
  await run('skip', { token })
  assert.equal(host.cue('b'), null)
  brief.views[1].driver = 'a'
  assert.throws(() => planEvent(after, brief, table.prior, table.bySeat), /driver/)
})
