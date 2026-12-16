import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { server } from '../serve.mjs'
import { study, vow } from '../arena/cinema/session-study.mjs'
import { cinema } from '../host/cinema.mjs'
import { archive } from '../host/archive.mjs'

async function open(t, file) {
  const app = server({
    seatsFile: file,
    render: async () => ({ board: 'private', video: Buffer.from('film') }),
  })
  await new Promise((r) => app.listen(0, '127.0.0.1', r))
  const close = () => new Promise((r) => app.close(r))
  t.after(async () => {
    if (app.listening) await close()
  })
  const base = 'http://127.0.0.1:' + app.address().port + '/api/'
  const post = (path, body) =>
    fetch(base + path, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'content-type': 'application/json', 'x-cns-dm': '1', 'x-cns-seat': '1' },
    })
  const movie = async (action, revision, extra = {}) =>
    (await post('table/cinema', { action, revision, ...extra })).json()
  const frame = async () => {
    const ctl = new AbortController()
    const res = await fetch(base + 'seat?as=b', { signal: ctl.signal })
    const reader = res.body.getReader()
    let s = ''
    while (!s.includes('\n\n')) s += new TextDecoder().decode((await reader.read()).value)
    ctl.abort()
    return JSON.parse(s.split('\n\n')[0].slice(6))
  }
  return { post, movie, frame, close, base }
}

test('Hold freezes reconnects, roster, card and requests through rendering. Only release exposes state.', async (t) => {
  const { post, movie, frame, base } = await open(t)
  const state = study()
  state.cast.a.ce = 48
  await post('table', { state })
  const before = await frame()
  assert.equal((await movie('hold', 1)).held, true)
  state.cast.a.ce = 0
  state.cast.b.name = 'AFTER'
  state.cast.b.hp = 1
  await post('table', { state })
  assert.deepEqual(await frame(), { ...before, holding: true })
  assert.ok(!(await (await fetch(base + 'seats')).text()).includes('AFTER'))
  assert.equal((await post('seat/act?as=b', { kind: 'say', text: 'late' })).status, 409)
  assert.match((await movie('release', 1)).error, /Stale/)
  const { token, production } = await movie('prepare', 2, { brief: vow })
  assert.equal((await movie('play', 2, { reviewed: true, token })).ok, true)
  assert.deepEqual(await frame(), { ...before, holding: true })
  await movie('skip', 2, { token })
  assert.equal((await frame()).card.name, 'AFTER')
  assert.equal((await fetch(base + 'seat/cinema?as=b&token=' + production)).status, 404)
  assert.equal(
    await (await post('table/cinema', { action: 'archived', production, cut: 'full', as: 'b' })).text(),
    'film',
  )
})

test('An interrupted session restores a closed gate even with the latest autosave', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'cns-hold-'))
  t.after(() => rm(dir, { recursive: true, maxRetries: 4 }))
  const file = join(dir, 'private.db')
  const a = await open(t, file)
  const state = study()
  await a.post('table', { state })
  const take = await a.movie('prepare', 1, { brief: vow })
  await a.movie('hold', 1)
  await a.close()
  const b = await open(t, file)
  await b.post('table', { state })
  assert.deepEqual(await b.frame(), { curtain: true, holding: true })
  assert.equal((await b.movie('archive')).entries[0].production, take.production)
  await b.movie('release', 1)
  assert.ok((await b.frame()).frame)
  await b.close()
})

test('A reviewed short cut plays while full production survives skip and a new location', async () => {
  const vault = archive()
  const table = { state: study(), revision: 1 }
  let resume,
    now = 0
  const render = async (take) => {
    if (!resume)
      await new Promise((r) => {
        resume = r
      })
    return { video: Buffer.from(String(take.frames)), board: 'private' }
  }
  const host = cinema(
    () => table,
    () => {},
    render,
    () => now,
    vault,
  )
  const act = (action, changes = {}) => host.command({ action, revision: 1, ...changes })
  const full = act('prepare', { brief: vow })
  now = 200000
  const status = await act('status')
  assert.equal(status.overdue, true)
  const view = {
    ...vow.views[0],
    script: {
      title: 'Pulse',
      set: 'interior',
      music: 'off',
      cast: { source: ['aki', 200, 1, 'guard'] },
      beats: [{ frames: 12, act: { source: 'coil' } }],
    },
  }
  const short = await act('short', { token: status.token, brief: { ...vow, views: [view] } })
  await act('play', { token: short.token, reviewed: true })
  assert.ok(host.cue('b'))
  await act('skip', { token: short.token })
  table.revision++
  table.state = study('annex')
  resume()
  assert.equal((await full).status, 'archived')
  assert.deepEqual(
    vault.list().map((r) => r.cut),
    ['full', 'short'],
  )
  assert.equal(host.cue('b'), null)
  assert.equal(host.preview('b', status.token), undefined)
  vault.close()
})
