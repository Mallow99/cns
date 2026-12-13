import test from 'node:test'
import assert from 'node:assert/strict'
import { floor, ruling, perform, diceFor, startCombat } from '../arena/fight.mjs'
import { proposal, context } from '../arena/advice.mjs'
import { cell, door } from '../arena/court.mjs'
import { beat } from '../arena/render.mjs'
import { planDraft } from '../host/plan.mjs'
import { writeFile, access } from 'node:fs/promises'
import { join } from 'node:path'
test('Scene, self, and object inspection need no enemy, attack, or prop consumption', () => {
  const s = floor()
  for (const text of [
    'Steady my breathing',
    'inspect the rock',
    'study the concrete wall',
    'listen for footsteps',
  ]) {
    const plan = ruling(s, text)
    assert.equal(plan.cmd.scene, true)
    const result = perform(s, plan.cmd)
    assert.deepEqual(result.state.objects, s.objects)
    assert.equal(result.state.cast.a.hp, s.cast.a.hp)
  }
  const ctx = context(s, 'Focus on sensing CE')
  const d = proposal(s, ctx, {
    kind: 'self',
    target: '',
    title: 'Listen',
    dc: 10,
    token: 'C',
    ce: 0,
    object: -1,
    condition: 'Listening',
  })
  assert.deepEqual(perform(s, d.cmd, { a: { check: 12 } }).state.cast.a.conditions, ['Listening'])
  assert.deepEqual(perform(s, d.cmd, { a: { check: 5 } }).state.cast.a.conditions, [])
})
test('Brace persists and blocks the door, failure does not', () => {
  const s = floor(),
    at = cell(4, 5)
  s.cast.a.at = cell(4, 6)
  const c = ruling(s, 'try to brace the door', null, null, at).cmd
  assert.throws(() => door(perform(s, c, { a: { check: 15 } }).state, at), /brace/)
  assert.equal(door(perform(s, c, { a: { check: 1 } }).state, at).tiles[at].solid, false)
})
test('Throw to a point moves the actual object, never hurts the thrower', () => {
  const s = floor(),
    plan = ruling(s, 'Throw a rock across the hall')
  assert.equal(plan.aim, true)
  const at = cell(9, 7)
  const result = perform(s, { ...plan.cmd, at })
  assert.equal(result.action.landing, at)
  assert.equal(result.state.objects.at(-1).at, at)
  assert.equal(result.state.cast.a.hp, s.cast.a.hp)
  assert.throws(() => perform(s, { ...plan.cmd, at: cell(3, 2) }), /visible/)
})
test('Punch remains available with a tool in exploration and in initiative', () => {
  const s = floor()
  s.active = 'b'
  s.cast.b.at = cell(4, 7)
  const punch = { type: 'strike', unarmed: true, actor: 'b', target: 'a' }
  for (const state of [s, startCombat(s, { a: 1, b: 18 })]) {
    assert.deepEqual(diceFor(state, punch), [state.cast.b.punch])
    const result = perform(state, punch, { a: { hit: 15, damage: 6 } })
    assert.equal(result.action.title, 'Punch')
    assert.equal(result.state.cast.a.hp, s.cast.a.hp - 6)
    assert.deepEqual(result.state.cast.b.tool, s.cast.b.tool)
    assert.ok(beat(result.action, 0.24).arm < 0)
    assert.ok(beat(result.action, 0.47).arm > 1)
  }
})
test('Codex draft uses isolated input, checks login and cleans up', async () => {
  let dir
  const ctx = { words: 'sample-game-input' }
  const value = await planDraft(ctx, 'rules', {}, async (args, cwd, input) => {
    if (args[0] === 'login') return 'Logged in using ChatGPT'
    dir = cwd
    assert.ok(args.includes('--ephemeral') && args.includes('read-only'))
    assert.ok(!args.join(' ').includes(ctx.words))
    assert.ok(input.includes(ctx.words))
    await writeFile(join(cwd, 'draft.json'), '{"kind":"self"}')
  })
  assert.deepEqual(value, { kind: 'self' })
  await assert.rejects(access(dir))
  await assert.rejects(
    planDraft(ctx, 'rules', {}, async () => 'API key'),
    /ChatGPT/,
  )
})
