import test from 'node:test'
import assert from 'node:assert/strict'
import { study, vow } from '../arena/cinema/session-study.mjs'
import { available, planEvent } from '../arena/cinema/event.mjs'
import { cinema } from '../host/cinema.mjs'
import { cell } from '../arena/court.mjs'
import { perceive } from '../arena/seats.mjs'

const brief = (changes = {}) => ({ ...vow, ...changes })
const shot = (changes) => ({ ...vow.views[0], ...changes })
const fake = async (take) => ({ board: 'private', video: Buffer.from(take.id) })
function setup(render = fake) {
  let time = 0
  const table = { state: study(), revision: 4 }
  const changes = []
  const host = cinema(
    () => table,
    () => changes.push(host.cue('b')),
    render,
    () => time,
  )
  const act = (action, extra) => host.command({ action, revision: 4, ...extra })
  return { host, act, table, changes, advance: (n) => (time += n) }
}

test('One vow follows the source, session geometry and portable palette', () => {
  const s = study(),
    n = study('annex')
  const [a, b] = [s, n].map((state) => planEvent(state, vow).takes[0])
  assert.notEqual(a.board.width, b.board.width)
  assert.equal(a.at, s.cast.a.at)
  assert.equal(b.at, n.cast.a.at)
  assert.notEqual(a.at, b.at)
  assert.equal(a.frames, 120)
  assert.equal(a.board.objects[0].id, s.objects.find((o) => o.id === a.board.objects[0].id).id)
  assert.equal(a.board.cast.a.ce, undefined)
  assert.equal(a.board.log, undefined)
  assert.equal(a.board.cast.c, undefined)
  assert.equal(a.board.rooms[1], null)
  const v = shot({ origin: 'b', palette: ['#223344', '#446688', '#7799ff', '#eeeeff'] })
  const recast = planEvent(n, brief({ views: [v] })).takes[0]
  assert.equal(recast.at, n.cast.b.at)
  assert.equal(recast.scene.actors.source.look, 'avery')
  assert.deepEqual(recast.palette, v.palette)
  n.cast.a.name = 'New arrival'
  const custom = planEvent(n, vow).takes[0]
  assert.equal(custom.portraits.source.hair[0], n.cast.a.look.hair)
})
test('A remembered room cannot supply actors or camera data through a closed door', () => {
  const s = study('annex')
  s.cast.c.hidden = false
  s.sees.b.push(3)
  s.shown.push(3)
  assert.ok(!available(s, 'b').cast.some((a) => a.id === 'c'))
  assert.throws(() => planEvent(s, brief({ views: [shot({ origin: 'c' })] })), /sight/)
  assert.throws(() => planEvent(s, brief({ views: [shot({ roles: { source: 'a', extra: 'c' } })] })), /sight/)
  assert.throws(
    () =>
      planEvent(s, brief({ views: [shot({ effect: 'score', use: 'scores/turn', roles: { scout: 'a' } })] })),
    /Unbound/,
  )
  assert.equal(
    planEvent(
      s,
      brief({ views: [shot({ effect: 'score', use: 'scores/turn', roles: { scout: 'a', caller: 'b' } })] }),
    ).takes[0].scene.actors.caller.look,
    'avery',
  )
})
test('Opening and release reflect approved damage without revealing a room early', () => {
  const s = study('annex')
  const at = cell(5, 5)
  const next = structuredClone(s)
  next.tiles[at].damage = 'breach'
  next.tiles[at].solid = false
  next.shown.push(1)
  const state = perceive(next)
  const before = structuredClone(state)
  const take = planEvent(state, brief({ fromRevision: 2 }), { revision: 2, state: s }).takes[0]
  assert.throws(
    () => planEvent(state, brief({ fromRevision: 2 }), { revision: 2, state: study('annex') }),
    /Stale opening/,
  )
  assert.equal(take.opening.tiles[at].solid, true)
  assert.equal(take.board.tiles[at].damage, 'breach')
  assert.equal(take.opening.tiles[cell(5, 4)].kind, 'fog')
  assert.equal(take.board.tiles[cell(5, 4)].kind, 'floor')
  assert.deepEqual(state, before)
  assert.throws(() => planEvent(state, brief({ fromRevision: 1 }), { revision: 2, state: s }), /Stale/)
})
test('A live decision, mundane action, missing art or unsettled outcome produces no media', async () => {
  const { act } = setup(() => assert.fail('unexpected render'))
  for (const flags of [{ canAct: true }, { important: false }])
    assert.equal((await act('prepare', { brief: brief(flags) })).status, 'stay-in-play')
  await assert.rejects(act('prepare', { brief: brief({ approved: false }) }), /Resolve/)
  assert.equal((await act('prepare', { brief: brief({ looks: { a: 'unknown' } }) })).status, 'needs-assets')
  assert.equal((await act('status')).phase, 'idle')
})
test('Per-seat media, explicit release, pause, rewind, skip and revocation are presentation only', async () => {
  const { host, act, table, advance } = setup()
  const before = structuredClone(table)
  const { token } = await act('prepare', { brief: vow })
  assert.equal(host.cue('b'), null)
  assert.equal(host.preview('a', token), undefined)
  await assert.rejects(act('play', { token }), /transition/)
  await act('play', { token, reviewed: true })
  assert.equal(host.stageCue(),null)
  const cue = host.cue('b')
  assert.equal(host.cue('a'), null)
  assert.equal(host.media('a', cue.token), undefined)
  assert.equal(host.media('b', cue.token).toString(), 'b')
  assert.equal(host.interrupt('a', cue.token), false)
  advance(700)
  assert.ok(host.interrupt('b', cue.token))
  advance(300)
  assert.equal(host.cue('b').position, 700)
  await act('rewind', { token, frame: 6 })
  await act('resume', { token })
  assert.equal(host.cue('b').position, 250)
  await act('skip', { token })
  assert.equal(host.media('b', cue.token), undefined)
  assert.equal(host.preview('b', token), undefined)
  assert.deepEqual(table, before)
})
test('Cancellation and a late worker cannot replace a newer rehearsal', async () => {
  let finish
  const { host, act, table } = setup(() => new Promise((r) => (finish = r)))
  const pending = act('prepare', { brief: vow })
  const stale = finish
  const { token } = await act('status')
  await act('cancel', { token })
  const newer = act('prepare', { brief: vow })
  // Two jobs resolve out of order.
  finish(await fake({ id: 'new' }))
  const current = await newer
  assert.notEqual(current.token, token)
  stale(await fake({ id: 'old' }))
  await assert.rejects(pending, /Stale/)
  assert.equal(host.preview('b', current.token).toString(), 'new')
  host.clear()
  table.revision++
  await assert.rejects(act('play', { token, reviewed: true }), /Stale/)
})
test('Worker failure and rejection keep the tabletop unchanged and usable', async () => {
  const { act, table } = setup(async () => {
    throw Error('Encoder down')
  })
  const before = structuredClone(table)
  await assert.rejects(act('prepare', { brief: vow }), /Encoder/)
  assert.deepEqual(table, before)
  assert.equal((await act('status')).phase, 'idle')
  assert.equal((await act('inspect', { as: 'b' })).revision, 4)
})

test('Direction compiles each audience separately. Distant observations cannot bind an unseen source.', async () => {
  const { eventAudio } = await import('../arena/cinema/release.mjs')
  const state = study('annex')
  const observation = {
    effect: 'witness', disclosed: true,
    script: { title: 'Passing light', set: 'interior', music: 'off',
      cast: { witness: ['avery', 180, 1, 'guard'] },
      beats: [{ frames: 31, act: { witness: 'guard' } }] },
  }
  const view = { id: 'outside', audience: 'b', stopAt: 'Player reaction', shots: [observation, observation] }
  const request = brief({ views: [view] })
  const camera = () => planEvent(state, request).takes[0]
  const take = camera()
  assert.equal(take.frames, 62)
  assert.equal(take.shots[1].start, 31)
  assert.equal(eventAudio(take).length, Math.round(62 * 44100 / 24))
  assert.ok(!JSON.stringify(take).includes('binding vow'))
  assert.ok(take.shots.every((s) => !s.board && !s.at && !s.opening))
  state.cast.a.name = 'Hidden caster'
  state.cast.a.hidden = true
  assert.deepEqual(camera(), take)
  observation.audience = 'a'
  assert.throws(camera, /switch audience/)
  delete observation.audience
  observation.origin = 'a'
  assert.throws(camera, /without an origin/)
  delete observation.origin
  observation.disclosed = false
  assert.throws(camera, /Approve/)
})

test('The distant highway camera has two explicitly visible occupants and no room or origin', () => {
  const state = study('annex')
  const view = { id:'road', audience:'b', driver:'a', effect:'witness', direction:'coast',
    disclosed:true, stopAt:'First reaction' }
  const plan = () => planEvent(state,brief({views:[view]})).takes[0]
  const shot = plan()
  assert.ok(shot.coast && !shot.board && !shot.opening && !shot.at)
  assert.equal(shot.frames,192)
  assert.ok(!JSON.stringify(shot).includes(state.placeId))
  state.cast.a.hidden = true
  assert.throws(plan,/visible driver/)
  state.cast.a.hidden = false
  state.cast.a.hp = 0
  assert.throws(plan,/visible driver/)
})
