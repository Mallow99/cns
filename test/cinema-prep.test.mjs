import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { inventory, prepare } from '../arena/cinema/prepare.mjs'
const brief = (n) => JSON.parse(readFileSync(new URL('../arena/cinema/briefs/' + n + '.json', import.meta.url)))
test('The prep gate leaves choices and mundane events in play', () => {
  for (const fields of [{ important: false }, { canAct: true }]) {
    const plan = prepare({ ...brief('rehearsal'), ...fields })
    assert.equal(plan.status, 'stay-in-play')
    assert.deepEqual(plan.takes, [])
  }
})
test('Recasts are independent and catalog sources remain untouched', () => {
  const b = brief('rehearsal')
  b.views.push({ ...b.views[0], id: 'alternate', cast: { runner: 'aki' } })
  const r = prepare(b)
  assert.equal(r.status, 'review')
  assert.deepEqual(
    r.takes.map((t) => t.scene.actors.runner.look),
    ['avery', 'aki'],
  )
  assert.equal(inventory().scripts['scores/aftershock'].roles.runner, 'watcher')
  b.views[0].use = '../assets'
  assert.throws(() => prepare(b), /script key/)
})
test('Missing art yields a list, never a substitute take', () => {
  const b = brief('surprise')
  assert.equal(prepare(b).status, 'needs-assets')
  assert.equal(prepare(b).takes[0].scene, undefined)
  b.views.push(b.views[0])
  assert.throws(() => prepare(b), /unique view/)
})
