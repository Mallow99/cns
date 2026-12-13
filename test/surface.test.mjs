import test from 'node:test'
import assert from 'node:assert/strict'
import { server } from '../serve.mjs'
import { scene } from '../core/encounter.mjs'
import { resolve } from '../core/resolve.mjs'
import { student } from '../host/prelude.mjs'

test('Local rehearsal serves reviewed assets only. No host, roster, tests or source documents', async (t) => {
  const app = server()
  await new Promise((done) => app.listen(0, '127.0.0.1', done))
  t.after(() => app.close())
  const root = 'http://127.0.0.1:' + app.address().port
  for (const path of [
    '/',
    ...[
      'app',
      'actors',
      'court',
      'fight',
      'panel',
      'render',
      'advice',
      'plans',
      'prep',
      'review',
      'projection',
      'session',
      'editor',
      'objects',
    ].map((k) => '/arena/' + k + '.mjs'),
    '/arena/game.css',
    '/core/format.mjs',
    '/core/rules.mjs',
    '/core/resolve.mjs',
    '/core/encounter.mjs',
    '/content/rules.mjs',
    '/content/techniques.mjs',
  ]) {
    const res = await fetch(root + path)
    assert.equal(res.status, 200)
    assert.doesNotMatch(await res.text(), /lloyd|g01|notion\.com|host\/|protector/i)
  }
  for (const path of [
    '/arena/mission.mjs',
    '/arena/night.mjs',
    '/HANDOFF-FOUNDATIONS.md',
    '/CNS-Foundations-Private.zip',
    '/local/dm.png',
    '/lab',
    '/lab/app.mjs',
    '/host/field.mjs',
    '/local/Annex-private.html',
    '/host/desk.mjs',
    '/host/prelude.mjs',
    '/demo.mjs',
    '/test/desk.test.mjs',
    '/SOURCES.md',
    '/ARCHITECTURE.md',
    '/.git/config',
    '/lab/%2e%2e/host/prelude.mjs',
  ]) {
    assert.equal((await fetch(root + path)).status, 404)
  }
})
test('A prepared defense halves one incoming hit only and cracks on a miss', () => {
  let s = scene(student('avery'), student('aki'))
  for (const cmd of [
    { type: 'start', actor: 'avery' },
    { type: 'end', actor: 'avery', bank: 'GC' },
    { type: 'start', actor: 'aki' },
    {
      actor: 'avery',
      type: 'cast',
      book: 'pitch',
      move: 'shell',
      window: 'before',
      against: 'avery',
      source: 'aki',
    },
  ])
    s = resolve(s, cmd)
  const punch = { type: 'strike', actor: 'aki', target: 'avery', rolls: { hit: 14, damage: 7 } }
  assert.equal(resolve(resolve(s, punch), punch).cast.avery.hp, 80)
  const miss = resolve(s, { ...punch, rolls: { hit: 1 } })
  assert.equal(resolve(miss, punch).cast.avery.hp, 83)
})
test('A set wall blocks ranged tools. Passing an intervening fighter flags their banked silver', () => {
  const a = student('aki', { grade: 6 })
  a.tool = { ranged: true, tier: 'strong', reach: 4 }
  const b = student('avery', { at: 1 })
  b.bank = 'S'
  const s = resolve(scene(a, b, student('watcher', { at: 2 })), { type: 'start', actor: 'aki' })
  assert.deepEqual(resolve(s, { type: 'move', actor: 'aki', to: 2 }).prompts, [
    { kind: 'passing', actor: 'avery', target: 'aki' },
  ])
  s.props.push({ wall: true, at: 1 })
  assert.throws(
    () => resolve(s, { type: 'strike', actor: 'aki', target: 'watcher', rolls: { hit: 20 } }),
    /Blocked/,
  )
})
