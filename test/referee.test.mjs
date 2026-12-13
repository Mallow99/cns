import test from 'node:test'
import assert from 'node:assert/strict'
import { server } from '../serve.mjs'
import { context, proposal } from '../arena/advice.mjs'
import { floor, perform, rollAll } from '../arena/fight.mjs'
const draft = {
  kind: 'action',
  title: 'Pull the rug',
  reason: 'A quick tug could unbalance Avery without injury.',
  target: 'Avery',
  token: 'S',
  ce: 0,
  die: 0,
  dc: 12,
  push: 0,
  condition: 'Off balance',
  object: -1,
  phase: false,
  direct: false,
  reinforced: false,
  travel: 'ground',
  impact: 'ring',
}
const s = floor(),
  ctx = context(s, 'Pull the rug from under Avery')
test('A novel maneuver needs its own roll, with no damage, and only success applies the condition', () => {
  const { cmd } = proposal(s, ctx, draft)
  assert.throws(() => perform(s, cmd))
  for (const roll of [11, 12]) {
    const { state, action } = perform(
      s,
      cmd,
      rollAll(s, cmd, () => roll),
    )
    assert.equal(action.events[0].kind, roll === 11 ? 'miss' : 'effect')
    assert.equal(state.cast[cmd.target].hp, s.cast[cmd.target].hp)
    assert.deepEqual(state.cast[cmd.target].conditions, roll === 11 ? [] : ['Off balance'])
    assert.deepEqual(s.cast[cmd.target].conditions, [])
  }
  assert.throws(() => proposal(s, ctx, { ...draft, target: 'hidden' }))
  assert.throws(() => proposal(s, ctx, { ...draft, object: 300 }))
})
async function endpoint(t, options) {
  const app = server(options)
  await new Promise((done) => app.listen(0, '127.0.0.1', done))
  t.after(() => app.close())
  const root = 'http://127.0.0.1:' + app.address().port
  assert.equal((await fetch(root + '/.env.local')).status, 404)
  return (body = ctx, origin = root) =>
    fetch(root + '/api/ruling', {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
}
test('Only visible, scoped data reaches provider. Enforce origin, schema and per-run cap', async (t) => {
  let calls = 0
  const post = await endpoint(t, {
    key: () => 'private',
    limit: 2,
    request: async (url, options) => {
      calls++
      const payload = JSON.parse(options.body)
      assert.equal(payload.store, false)
      assert.equal(payload.response_format.json_schema.strict, true)
      assert.deepEqual(JSON.parse(payload.messages[1].content), ctx)
      return Response.json({
        choices: [{ message: { content: JSON.stringify(calls === 1 ? draft : { ...draft, dc: 99 }) } }],
      })
    },
  })
  assert.deepEqual(
    ctx.figures.map((f) => f.name),
    ['Aki', 'Avery'],
  )
  assert.equal((await post(ctx, 'https://unrelated.example')).status, 403)
  assert.equal((await post({})).status, 400)
  const result = await post({
    ...ctx,
    secret: 'omit',
    figures: ctx.figures.map((f) => ({ ...f, notes: 'omit' })),
  })
  assert.deepEqual(await result.json(), { draft, remaining: 1 })
  assert.equal((await post()).status, 502)
  assert.equal((await post()).status, 429)
  assert.equal(calls, 2)
})
test('No key never calls upstream', async (t) => {
  let called = false
  const post = await endpoint(t, {
    key: () => '',
    request: () => {
      called = true
    },
  })
  assert.equal((await post()).status, 503)
  assert.equal(called, false)
})
