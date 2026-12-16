import test from 'node:test'
import assert from 'node:assert/strict'
import { server } from '../serve.mjs'
import { floor } from '../arena/fight.mjs'
import { session, arrival } from '../arena/session.mjs'
import { destination } from '../arena/world.mjs'

async function table(t) {
  const app = server()
  t.after(() => app.close())
  const listen = async (listener) => {
    await new Promise((r) => listener.listen(0, '127.0.0.1', r))
    return 'http://127.0.0.1:' + listener.address().port + '/api/'
  }
  const dm = await listen(app),
    guest = await listen(app.players.listener)
  const post = (path, data, headers = {}) =>
    fetch(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(data),
    })
  const command = (path, data) => post(dm + path, data, { 'x-cns-dm': '1' })
  const publish = (book, extra = {}) =>
    command('table', { state: book.current.s, linked: book.liveFloors, ...extra })
  const join = async (id) => {
    const key = app.players.issue(id, 'control').path.split('=')[1]
    const res = await post(guest + 'join', {}, { 'x-cns-invite': key })
    const cookie = res.headers.get('set-cookie').split(';')[0]
    return {
      async frame() {
        const ctrl = new AbortController()
        const res = await fetch(guest + 'seat?as=' + id, { headers: { cookie }, signal: ctrl.signal })
        const stream = res.body.getReader()
        const decoder = new TextDecoder()
        let text = ''
        while (!text.includes('\n\n')) text += decoder.decode((await stream.read()).value, { stream: true })
        ctrl.abort()
        return JSON.parse(text.split('\n\n')[0].slice(6))
      },
      act: (data) => post(guest + 'seat/act?as=' + id, data, { cookie, 'x-cns-seat': '1' }),
    }
  }
  return { publish, join, command }
}

test('Travel keeps both grants live while independent template copies stay isolated', async (t) => {
  const { publish, join, command } = await table(t)
  const west = floor('stacks'),
    dock = destination(floor())
  const book = session(west)
  await publish(book)
  const a = await join('a'),
    b = await join('b')
  book.travel(book.current, dock, { a: 164 })
  book.current.s.log.push('private dock secret')
  const { revision } = await (await publish(book)).json()
  const first = await a.frame(),
    second = await b.frame()
  assert.equal(first.place, dock.placeId)
  assert.equal(second.place, west.placeId)
  assert.ok(!first.frame.state.cast.b && !second.frame.state.cast.a)
  assert.ok(!JSON.stringify(first).includes(west.placeId))
  assert.ok(!JSON.stringify(second).includes('private dock secret'))
  assert.equal(
    (await b.act({ kind: 'say', text: 'Block the door', intercept: true, place: west.placeId })).status,
    200,
  )
  assert.equal((await command('table/resolve', { place: dock.placeId, checkInterceptions: [] })).status, 200)
  const hold = await command('table/cinema', { action: 'hold', revision, checkInterceptions: [] })
  assert.equal(hold.status, 200)
  assert.equal((await b.frame()).holding, true)
  assert.equal((await b.act({ kind: 'roll', sides: 20 })).status, 409)
  await command('table/cinema', { action: 'release', revision })
  book.revisit(book.current, west.placeId)
  await publish(book)
  assert.equal((await b.frame()).mine[0].text, 'Block the door')
  assert.equal((await command('table/resolve', { place: west.placeId, checkInterceptions: [] })).status, 409)
  const independent = floor()
  book.open(book.current, arrival(independent))
  assert.deepEqual(book.liveFloors, [])
  await publish(book)
  assert.deepEqual(await a.frame(), { absent: true })
  assert.deepEqual(await b.frame(), { absent: true })
  assert.equal((await b.act({ kind: 'roll', sides: 20 })).status, 403)
  book.undo(book.current)
  await publish(book)
  assert.equal((await a.frame()).place, dock.placeId)
  assert.equal((await b.frame()).place, west.placeId)
  assert.equal((await publish(book, { linked: [floor()] })).status, 400)
  assert.equal((await b.frame()).place, west.placeId)
})
