import test from 'node:test'
import assert from 'node:assert/strict'
import { corner, incoming, intervention } from '../demo.mjs'
import { desk, declare, opportunities, project } from '../host/desk.mjs'
import { protector } from '../host/prelude.mjs'

test('Independent intervention, refusal, immutable preview, stale rejection, undo', () => {
  const s = corner()
  const dm = desk(s)
  const pass = dm.propose(incoming)
  assert.equal(pass.preview.cast.lloyd.hp, 72)
  dm.reject(pass.id)
  assert.throws(() => dm.approve(pass.id))
  const stale = dm.propose(incoming)
  const save = dm.propose(intervention)
  save.preview.cast.lloyd.hp = 1
  assert.deepEqual(dm.read(), s)
  dm.approve(save.id)
  assert.throws(() => dm.approve(stale.id))
  const guard = dm.read().cast[protector.id]
  assert.deepEqual([guard.hp, guard.ce, guard.bank, guard.form], [232, 80, 'SS', 'partial'])
  assert.deepEqual(dm.read().cast.lloyd, s.cast.lloyd)
  dm.undo()
  assert.deepEqual(dm.read(), s)
})
test('No command by ward, no extra gold, no automatic protection', () => {
  const s = corner()
  const guard = s.cast[protector.id]
  assert.throws(() => declare(s, 'one', guard.id, 'protect'))
  assert.throws(() => declare(s, 'one', 'b', 'strike'))
  assert.equal(declare(s, 'one', 'a', 'help').text, 'help')
  guard.bank = ''
  assert.ok(!opportunities(s, { kind: 'plea', target: 'lloyd' })[0].canPay)
  assert.throws(() => desk(s).propose(intervention))
  guard.hp = 0
  assert.deepEqual(opportunities(s, { kind: 'danger', target: 'lloyd' }), [])
})
test('No private data on player or spectator path before or after reveal', () => {
  const s = corner()
  const before = project(s, 'one')
  delete s.cast[protector.id]
  delete s.bonds
  assert.deepEqual(project(s, 'one'), before)
  const state = corner()
  state.cast.lloyd.conditions.push('private')
  state.cast[protector.id].grants.push('private')
  state.events.push({ details: { name: 'private' } })
  const dm = desk(state)
  dm.approve(dm.propose(intervention).id)
  assert.deepEqual(dm.view('one'), { ...before, log: [intervention.observation] })
  assert.deepEqual(dm.view(), {
    board: [
      { id: 'a', name: 'Lloyd', at: 0 },
      { id: 'b', name: 'Stranger', at: 0 },
    ],
    sheet: null,
    log: [intervention.observation],
  })
})
test('Explicit DM correction is reviewable and reversible', () => {
  const dm = desk(corner())
  dm.approve(
    dm.propose({
      type: 'override',
      actor: 'lloyd',
      numbers: { hp: 41 },
      condition: 'Pinned by fallen sign',
      reason: 'Table ruling',
    }).id,
  )
  assert.equal(dm.view('one').sheet.hp, 41)
  assert.deepEqual(dm.read().cast.lloyd.conditions, ['Pinned by fallen sign'])
  dm.undo()
  assert.equal(dm.view('one').sheet.hp, 80)
})
