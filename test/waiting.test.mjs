import test from 'node:test'
import assert from 'node:assert/strict'
import { cinema } from '../host/cinema.mjs'
import { archive } from '../host/archive.mjs'
import { reserve } from '../qa/reserve-fixture.mjs'

test('A late full cut triggers a short render, explicit extension and private completion after narration', async (t) => {
  const { before, after, brief } = reserve()
  const table = { state: after, revision: 2, prior: { state: before, revision: 1 } }
  let time = 0,
    releases = 0,
    finish
  const vault = archive()
  const render = async (take, signal, update) => {
    if (take.frames === 264) {
      update(48)
      await new Promise((r) => (finish = r))
    }
    signal.throwIfAborted()
    return { board: 'private', video: Buffer.from(String(take.frames)) }
  }
  const host = cinema(
    () => table,
    () => {},
    render,
    () => time,
    vault,
    () => releases++,
  )
  t.after(() => {
    host.close()
    vault.close()
  })
  const command = (action, data) => host.command({ action, revision: 2, ...data })
  const full = command('prepare', { brief, autoShort: true, major: true })
  time = 45000
  const first = await command('status')
  assert.equal(first.cuts.length, 2)
  assert.ok(first.cuts[0].estimateMs > first.waitMs)
  assert.equal(first.cuts[0].framesDone, 48)
  time = 93000
  const late = await command('status')
  assert.equal(late.overdue, true)
  assert.equal(late.cuts[1].ready, true)
  assert.equal(releases, 0)
  assert.equal(host.cue('a'), null)
  await command('extend', { token: late.token })
  assert.equal((await command('status')).waitMs, 60000)
  await command('narrate', { token: late.token })
  assert.equal(releases, 1)
  assert.equal((await command('status')).phase, 'idle')
  finish()
  assert.equal((await full).status, 'archived')
  assert.equal(vault.list().length, 2)
  assert.equal(releases, 1)
})

test('Failed production never reruns a ruling and never publishes an unreviewed take', async (t) => {
  const { before, after, brief } = reserve()
  const table = { state: after, revision: 2, prior: { state: before, revision: 1 } }
  const frozen = structuredClone(after)
  let published = 0
  const host = cinema(
    () => table,
    () => published++,
    async () => {
      throw Error('render failed')
    },
  )
  t.after(() => host.close())
  await assert.rejects(host.command({ action: 'prepare', revision: 2, brief }), /render failed/)
  assert.equal((await host.command({ action: 'status', revision: 2 })).phase, 'idle')
  assert.deepEqual(after, frozen)
  assert.equal(published, 0)
  assert.equal(host.cue('a'), null)
})

test('DM archive replay requires review and audience confirmation, keeps state unchanged, and never duplicates archive rows', async (t) => {
  const { before, after, brief } = reserve()
  const table = { state: after, revision: 2, prior: { state: before, revision: 1 } }
  const frozen = structuredClone(after)
  let time = 0
  const vault = archive()
  const host = cinema(
    () => table,
    () => {},
    async (take) => ({ board: 'private', video: Buffer.from('clip-' + take.id + '-' + take.frames) }),
    () => time,
    vault,
  )
  t.after(() => {
    host.close()
    vault.close()
  })
  const run = (action, extra) => host.command({ action, revision: 2, ...extra })
  const prep = await run('prepare', { brief })
  await run('narrate', { token: prep.token })
  assert.equal(vault.list().length, 1)
  const entry = vault.list()[0]

  await assert.rejects(
    run('replay', { production: entry.production, cut: entry.cut, as: 'a', audienceConfirmed: true }),
    /Preview and confirm audience/,
  )
  await assert.rejects(
    run('replay', { production: entry.production, cut: entry.cut, as: 'a', reviewed: true }),
    /Preview and confirm audience/,
  )
  await assert.rejects(
    run('replay', { production: entry.production, cut: entry.cut, as: 'missing', reviewed: true, audienceConfirmed: true }),
    /Archived clip unavailable/,
  )
  table.state.cast.a.hidden = true
  await assert.rejects(
    run('replay', { production: entry.production, cut: entry.cut, as: 'a', reviewed: true, audienceConfirmed: true }),
    /Viewer is not at the table/,
  )
  table.state.cast.a.hidden = false
  await assert.rejects(
    run('replay', { production: entry.production, cut: entry.cut, as: 'a', reviewed: true, audienceConfirmed: true, share: 'a' }),
    /Approve a public view/,
  )

  const live = await run('replay', {
    production: entry.production,
    cut: entry.cut,
    as: 'a',
    reviewed: true,
    audienceConfirmed: true,
  })
  assert.equal(live.ok, true)
  const cue = host.cue('a')
  assert.ok(cue)
  assert.equal(host.cue('b'), null)
  assert.equal(host.stageCue(), null)
  assert.equal(Buffer.from(host.media('a', cue.token)).toString(), 'clip-a-264')
  time = 500
  await run('pause', { token: live.token })
  await run('rewind', { token: live.token, frame: 0 })
  await run('resume', { token: live.token })
  await run('skip', { token: live.token })
  assert.equal(host.cue('a'), null)
  assert.deepEqual(after, frozen)
  assert.equal(vault.list().length, 1)
})

test('Background production finishes privately in the archive without disrupting a second live event', async (t) => {
  const { before, after, brief } = reserve()
  const table = { state: after, revision: 2, prior: { state: before, revision: 1 } }
  let time = 0,
    releases = 0,
    finishSlow
  const vault = archive()
  const host = cinema(
    () => table,
    () => {},
    async (take, signal) => {
      if (take.frames === 264) {
        await new Promise((r) => (finishSlow = r))
      }
      signal.throwIfAborted()
      return { board: 'private', video: Buffer.from('v-' + take.frames) }
    },
    () => time,
    vault,
    () => releases++,
  )
  t.after(() => {
    host.close()
    vault.close()
  })
  const full1 = host.command({ action: 'prepare', revision: 2, brief, autoShort: true, major: true })
  time = 45000
  await host.command({ action: 'status', revision: 2 })
  await new Promise((r) => setTimeout(r, 0))
  const status1 = await host.command({ action: 'status', revision: 2 })
  const short1 = status1.cuts.find((c) => c.cut === 'short')
  assert.ok(short1.ready)
  await host.command({ action: 'play', revision: 2, token: short1.token, reviewed: true })
  await host.command({ action: 'skip', revision: 2, token: short1.token })
  assert.equal(releases, 1)

  table.revision = 3
  const brief2 = {
    ...brief,
    views: [{ ...brief.views[0], effect: 'moment', exterior: undefined, pin: undefined, line: 'Move!' }],
  }
  const prep2 = await host.command({ action: 'prepare', revision: 3, brief: brief2 })
  assert.equal((await host.command({ action: 'status', revision: 3 })).token, prep2.token)

  finishSlow()
  const slowResult = await full1
  assert.equal(slowResult.status, 'archived')
  assert.equal(releases, 1)
  assert.equal((await host.command({ action: 'status', revision: 3 })).token, prep2.token)
  assert.equal(host.cue('a'), null)
  assert.equal(vault.list().length, 3)
})
