import test from 'node:test'
import assert from 'node:assert/strict'
import { interior, settings, generate } from '../arena/locations.mjs'
import { passable, gap, door, doorVertical } from '../arena/court.mjs'
import { transferParty } from '../arena/world.mjs'
import { floor } from '../arena/fight.mjs'
import { seatScene, perceive, placeId } from '../arena/seats.mjs'
import { planEvent } from '../arena/cinema/event.mjs'
import { vow } from '../arena/cinema/session-study.mjs'
import { session } from '../arena/session.mjs'

test('Every generated location has furnished, accessible rooms and an unspoiled arrival', () => {
  for (const type of Object.keys(settings)) for (let i=0; i<24; i++) {
    const candidate = {id:type + i, name:'Test west', type}
    const map = interior(candidate)
    const entry = map.tiles.find(t => t.room === 0).at
    assert.equal(map.rooms.length,8)
    const facadeDoors = map.tiles.filter(t=>t.facade && t.kind==="door")
    assert.equal(facadeDoors.length,2)
    for (const d of facadeDoors) {
      assert.equal(d.vertical, true)
      assert.equal(doorVertical(map.tiles, map.width, d), true)
    }
    const hallYs = new Set(map.tiles.filter(t => t.room === 0).map(t => Math.floor(t.at / map.width)))
    assert.equal(hallYs.size, type === 'terminal' || type === 'warehouse' ? 3 : 2)
    assert.deepEqual(map.shown,[0])
    assert.equal(Object.keys(map.cast).length,0)
    const access = new Set([entry])
    for (const at of access) for (const d of [-1,1,map.width,-map.width]) {
      const k = at + d
      if (gap(at,k,map.width) === 1 && (passable(map,k) || map.tiles[k]?.kind === 'door')) access.add(k)
    }
    for (const [index, room] of map.rooms.entries()) {
      if (!index) continue
      assert.ok(access.has(room.label))
      assert.ok(map.objects.some(o => map.tiles[o.at].room === index))
    }
    const {to} = transferParty(floor(),map,{a:entry,b:entry+1})
    const seat = seatScene(to,'b')
    assert.ok(seat.rooms.slice(1).every(r => !r))
    assert.ok(!seat.objects.length)
    if (i === 0) {
      const ready = generate({candidate,scope:'complete'}, new AbortController().signal)
      assert.deepEqual(ready.state, map)
      assert.ok(ready.shell.length)
      const planned = planEvent(to,vow).takes[0]
      assert.equal(planned.at,entry)
      assert.equal(planned.board.width,map.width)
      assert.ok(planned.board.rooms.slice(1).every(r => !r))
    }
  }
})

test('DM priorities and current player intent rerank preparation without exposing private leads', async () => {
  const { candidates } = await import('../arena/locations.mjs')
  const { prioritize } = await import('../arena/preparation.mjs')
  const s = floor()
  const first = candidates(s)
  const low = first.at(-1)
  const reranked = candidates(s, [], ['Go to the ' + low.name], first)
  assert.equal(reranked[0].id,low.id)
  s.leads = { [low.type]:{rank:'skip'}, inn:{rank:'likely',name:'Silent House',id:'secret'} }
  const list = prioritize(candidates(s,[],['Go to the ' + low.name]))
  assert.ok(list.some(c=>c.name==='Silent House'))
  if (low.type !== 'inn') assert.ok(!list.some(c=>c.type === low.type))
  assert.ok(!JSON.stringify(seatScene(s,'a')).includes('Silent House'))
  assert.ok(!candidates(s,[{name:'Silent House'}]).some(c=>c.id==='secret'))
})

test('Exploration rehearsal: pending forecast prepares privately, two exterior doors enter one building, and background expansion leaks nothing', async () => {
  const { candidates } = await import('../arena/locations.mjs')
  const { preparation } = await import('../arena/preparation.mjs')
  const book = session(floor())
  const workshop = preparation(book, generate)
  book.current.s.leads = { inn: { rank: 'likely', name: 'Silent House', id: 'likely-inn' } }
  const beforePos = { a: book.current.s.cast.a.at, b: book.current.s.cast.b.at, shown: [...book.current.s.shown] }
  const ranked = candidates(book.current.s, book.locations, ['Let us check the cargo warehouse'])
  assert.equal(ranked[0].type, 'warehouse')
  await workshop.expand(placeId(book.current.s), ranked)
  assert.equal(book.current.s.cast.a.at, beforePos.a)
  assert.equal(book.current.s.cast.b.at, beforePos.b)
  assert.deepEqual(book.current.s.shown, beforePos.shown)
  assert.ok(workshop.read(ranked[0].id)?.state)
  assert.ok(!JSON.stringify(seatScene(book.current.s, 'a')).includes('Silent House'))

  const surprise = { id: 'surprise-clinic', type: 'clinic', name: 'Unexpected Clinic' }
  await workshop.arrival(surprise)
  const map = workshop.read('surprise-clinic').state
  const doors = map.tiles.filter((t) => t.facade && t.kind === 'door')
  assert.equal(doors.length, 2)

  const arrived = book.travel(book.current, map, { a: doors[0].at - 1, b: doors[1].at + 1 }, true)
  const openedA = perceive(door(arrived.s, doors[0].at))
  const openedBoth = perceive(door(openedA, doors[1].at))
  book.commit(arrived, openedBoth, 'Enter clinic from two doors')

  assert.equal(placeId(book.current.s), 'surprise-clinic')
  assert.ok(book.current.s.sees.a.includes(0) && book.current.s.sees.b.includes(0))
  const viewA = seatScene(book.current.s, 'a')
  const viewB = seatScene(book.current.s, 'b')
  assert.ok(viewA.cast.b && viewB.cast.a)
  for (let r = 1; r <= 6; r++) {
    assert.equal(viewA.rooms[r], null)
    assert.equal(viewB.rooms[r], null)
  }

  const posBeforeBg = { a: book.current.s.cast.a.at, b: book.current.s.cast.b.at, shown: [...book.current.s.shown] }
  await workshop.expand('surprise-clinic', candidates(book.current.s, book.locations))
  assert.equal(book.current.s.cast.a.at, posBeforeBg.a)
  assert.equal(book.current.s.cast.b.at, posBeforeBg.b)
  assert.deepEqual(book.current.s.shown, posBeforeBg.shown)
  for (let r = 1; r <= 6; r++) {
    assert.equal(seatScene(book.current.s, 'a').rooms[r], null)
    assert.equal(seatScene(book.current.s, 'b').rooms[r], null)
  }
})
