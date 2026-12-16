import test from 'node:test'
import assert from 'node:assert/strict'
import { reserve, rehearsal } from '../qa/reserve-fixture.mjs'
import { planEvent } from '../arena/cinema/event.mjs'
import { party } from '../arena/seats.mjs'

for (const type of ['terminal', 'clinic'])
  test('Pinned Pocket opening follows the approved ' + type + ' geometry', () => {
    const { before, after, brief, pin } = reserve(type, type === 'clinic')
    const prepare = () => planEvent(after, brief, { state: before, revision: 1 }).takes[0]
    const take = prepare()
    assert.equal(before.cast[pin].look.body, 'human')
    assert.deepEqual(
      party(before).map((a) => a.id),
      ['a'],
    )
    assert.equal(
      type === 'clinic' ? take.pocket.contact.dx : take.pocket.contact.dz,
      type === 'clinic' ? -1 : 1,
    )
    assert.equal(take.pocket.contact.side, type === 'clinic' ? -1 : 1)
    assert.equal(take.opening.cast.a.hp, 5)
    assert.equal(after.cast.a.ce, 0)
    assert.equal(after.cast.a.dead, true)
    assert.equal(take.exterior, type === 'terminal' ? 'quay' : undefined)
    brief.views[0].pin = Object.values(before.cast).find((a) => a.name === 'Prior').id
    assert.throws(prepare, /adjacent/)
    brief.views[0].pin = 'secret'
    assert.throws(prepare, /visible standing/)
    brief.views[0].pin = pin
    before.cast[pin].hidden = true
    assert.throws(prepare, /visible standing/)
  })
test('Private rehearsal has separate occupants and no map or hidden origin on the highway', () => {
  const {
    shots: [inside, outside],
    frames,
  } = rehearsal()
  assert.equal(outside.start, inside.frames)
  assert.equal(frames, inside.frames + outside.frames)
  assert.ok(outside.coast)
  for (const key of ['board', 'opening', 'at', 'pocket']) assert.ok(!(key in outside))
  assert.notEqual(outside.coast.driver.name, inside.opening.cast.a.name)
  assert.notEqual(outside.coast.passenger.name, inside.opening.cast.a.name)
})
