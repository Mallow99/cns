import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { floor } from '../arena/fight.mjs'
import { cell, door, move, reveal, walk, breakWall, visible } from '../arena/court.mjs'
import { perceive, seatScene, seatCard, checkRoute, knownRooms, setSees, sight, place, wholeFloor } from '../arena/seats.mjs'
import { publicFrame } from '../arena/projection.mjs'
import { knowledgeStore } from '../host/seats.mjs'
import { server } from '../serve.mjs'
import { interior } from '../arena/locations.mjs'
import { transferParty } from '../arena/world.mjs'
import { addFigure } from '../arena/editor.mjs'
import { session } from '../arena/session.mjs'

// Annex: 0 Hallway, 1 Meeting room, 2 Records, 3 Store room, 4 Reception, 5 Washroom, 6 Stairwell.
// Aki is 'a' at (3,7), Avery 'b' at (5,7), Hollow 'c' hidden in the store room at (18,3).
const AVERY = 'b',
  AKI = 'a'
const start = () => perceive(floor())
const roomTiles = (view, r) => view.tiles.filter((t) => t.room === r)
const fogged = (view, r, s) =>
  s.tiles.filter((t) => t.room === r).every((t) => view.tiles[t.at].kind === 'fog')

test('A new character sees the hallway and its doors, and nothing beyond them', () => {
  const s = start()
  assert.deepEqual(s.sees[AVERY], [0])
  const v = seatScene(s, AVERY)
  for (let r = 1; r < s.rooms.length; r++) {
    assert.ok(fogged(v, r, s), s.rooms[r].name + ' should be fog')
    assert.equal(v.rooms[r], null)
  }
  assert.deepEqual(v.known, [])
  assert.ok(roomTiles(v, 0).length > 0)
  assert.equal(v.tiles[cell(4, 5)].kind, 'door')
  assert.equal(v.tiles[cell(4, 5)].leads, undefined, 'a door never says where it leads')
  // Walls are only drawn where they touch what he can see, so no room shape leaks.
  assert.equal(v.tiles[cell(4, 0)].kind, 'fog')
  assert.equal(v.tiles[cell(8, 2)].kind, 'fog')
})

test('Known layouts show shape and name only, and only for that character', () => {
  const s = start()
  const known = knownRooms(s, [place(s, 1), place(s, 5)])
  const v = seatScene(s, AVERY, known)
  assert.deepEqual(v.known.sort(), [1, 5])
  for (const r of [1, 5]) {
    assert.ok(roomTiles(v, r).every((t) => t.known && t.kind === 'floor'))
    assert.equal(v.rooms[r].name, s.rooms[r].name)
  }
  assert.ok(fogged(v, 2, s), 'Records stays hidden')
  assert.ok(fogged(v, 3, s), 'Store room stays hidden')
  // No furniture in a remembered room: the meeting room desks and the washroom sinks.
  const inKnown = (o) => [1, 5].includes(s.tiles[o.at]?.room)
  assert.ok(s.objects.some(inKnown))
  assert.ok(!v.objects.some(inKnown))
  // Aki has no knowledge of his own.
  const aki = seatScene(s, AKI, knownRooms(s, []))
  assert.ok(fogged(aki, 1, s) && fogged(aki, 5, s))
  // A whole-floor grant gives every outline and still no contents or figures.
  const all = seatScene(s, AVERY, knownRooms(s, [wholeFloor(s)]))
  assert.equal(all.known.length, s.rooms.length - 1)
  assert.equal(all.cast.c, undefined)
  assert.ok(!all.objects.some((o) => s.tiles[o.at].room !== 0))
})

test('Only characters who could see into a room learn its contents', () => {
  let s = start()
  // Avery walks to the hallway square in front of the store room door; Aki stays put.
  s = perceive(move(s, AVERY, cell(18, 7)).state)
  s = perceive(door(s, cell(18, 5)))
  assert.ok(s.sees[AVERY].includes(3), 'Avery looks through the open door')
  assert.ok(!s.sees[AKI].includes(3), 'Aki is down the hall, out of line')
  assert.ok(!sight(s, cell(3, 7), cell(18, 3)))
  // The curse stays hidden until the DM releases it, even in a seen room.
  assert.equal(seatScene(s, AVERY).cast.c, undefined)
  s.cast.c.hidden = false
  assert.ok(seatScene(s, AVERY).cast.c)
  assert.equal(seatScene(s, AKI).cast.c, undefined)
})

test('DM reveals one room to one character. Concealing hides it from every seat', () => {
  let s = structuredClone(start())
  setSees(s, AVERY, 2, true)
  s = perceive(s)
  assert.ok(seatScene(s, AVERY).rooms[2])
  assert.ok(fogged(seatScene(s, AKI), 2, s))
  // Line of sight never takes away what the DM granted, and never re-adds a removal.
  setSees(s, AVERY, 2, false)
  assert.ok(!perceive(s).sees[AVERY].includes(2))
  // A shared conceal clears the room from every seat.
  s = perceive(move(s, AVERY, cell(18, 7)).state)
  s = perceive(door(s, cell(18, 5)))
  reveal(s, 3, false)
  assert.ok(!s.sees[AVERY].includes(3))
})

test('No motion inside a remembered room is ever sent to that seat', () => {
  let s = start()
  s.cast.c.hidden = false
  const before = s
  const after = move(s, 'c', cell(17, 3)) // the curse shuffles inside the store room
  const known = knownRooms(s, [place(s, 3)])
  const frame = publicFrame(
    { state: after.state, motion: { before, action: after.action, start: 0 } },
    (x) => seatScene(x, AVERY, known),
  )
  assert.equal(frame.motion, undefined)
  assert.equal(frame.state.cast.c, undefined)
})

test('A seat never receives private fields, the log or another seat', () => {
  const s = start()
  s.log = ['SECRET-LOG-LINE']
  s.cast.a.notes = 'SECRET-NOTE'
  const text = JSON.stringify(seatScene(s, AVERY, knownRooms(s, [wholeFloor(s)])))
  for (const secret of ['SECRET', 'Hollow', 'sees', 'wallet', 'leads', '"log"', 'notes'])
    assert.ok(!text.includes(secret), secret + ' leaked')
})

test('Knowledge survives a restart of the store', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cns-seats-'))
  try {
    const file = join(dir, 'seats.sqlite')
    let store = knowledgeStore(file)
    store.set(AVERY, 'annex#1', true)
    store.set(AVERY, 'annex#5', true)
    store.set(AKI, 'annex#*', true)
    store.close()
    store = knowledgeStore(file)
    assert.deepEqual(store.of(AVERY), ['annex#1', 'annex#5'])
    store.set(AKI, 'annex#*', false)
    assert.deepEqual(store.of(AKI), [])
    store.close()
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('Host: only the table may post, and each stream gets its own character', async (t) => {
  const app = server()
  await new Promise((done) => app.listen(0, '127.0.0.1', done))
  t.after(() => app.close())
  const root = 'http://127.0.0.1:' + app.address().port
  const s = start()
  const post = (path, body, headers = { 'content-type': 'application/json', 'x-cns-dm': '1' }) =>
    fetch(root + path, { method: 'POST', headers, body: JSON.stringify(body) })
  assert.equal((await fetch(root + '/play')).status, 200)
  assert.equal((await fetch(root + '/play?as=b')).status, 200)
  assert.equal((await fetch(root + '/arena/seat.mjs')).status, 200)
  assert.equal((await post('/api/table', { state: s }, { 'content-type': 'text/plain' })).status, 403)
  assert.equal((await post('/api/knowledge', { character: 'b', place: 'annex#1', known: true }, {})).status, 403)
  assert.equal((await post('/api/table', { state: s })).status, 200)
  assert.equal((await post('/api/knowledge', { character: 'b', place: place(s, 1), known: true })).status, 200)
  assert.equal((await post('/api/knowledge', { character: 'b', place: '../x', known: true })).status, 400)
  assert.deepEqual(await (await fetch(root + '/api/seats')).json(), [
    { id: 'a', name: 'Aki' },
    { id: 'b', name: 'Avery' },
  ])
  async function first(as) {
    const ctl = new AbortController()
    const res = await fetch(root + '/api/seat?as=' + as, { signal: ctl.signal })
    const reader = res.body.getReader()
    let text = ''
    while (!text.includes('\n\n')) text += new TextDecoder().decode((await reader.read()).value)
    ctl.abort()
    return JSON.parse(text.slice(text.indexOf('data: ') + 6, text.indexOf('\n\n')))
  }
  const avery = await first('b')
  assert.equal(avery.frame.state.me, 'b')
  assert.ok(avery.frame.state.known.includes(1))
  const aki = await first('a')
  assert.deepEqual(aki.frame.state.known, [])
  assert.ok((await first('c')).absent, 'a curse has no seat')
  await post('/api/table', { state: s, curtain: true })
  assert.ok((await first('b')).curtain)
})

// ---------- player tools ----------
const row = (y, ...xs) => xs.map((x) => cell(x, y))

test('A traced route is walked exactly, so two routes to one square differ', () => {
  const s = start()
  // Avery at (5,7) to (8,7): straight along the row, or dipping down to row 8 and back.
  const straight = walk(s, AVERY, row(7, 5, 6, 7, 8))
  const around = walk(s, AVERY, [cell(5, 7), cell(6, 8), cell(7, 8), cell(8, 7)])
  assert.equal(straight.state.cast.b.at, cell(8, 7))
  assert.equal(around.state.cast.b.at, cell(8, 7))
  assert.deepEqual(around.action.path, [cell(6, 8), cell(7, 8), cell(8, 7)])
  assert.notDeepEqual(straight.action.path, around.action.path)
  assert.equal(straight.state.cast.a.at, s.cast.a.at, 'nobody else moves')
  assert.throws(() => walk(s, AVERY, [cell(5, 7), cell(7, 7)]), /skips/)
  assert.throws(() => walk(s, AVERY, [cell(6, 7), cell(7, 7)]), /moved/)
})

test('A closed door stops a route unless the DM approved it, then opens on arrival', () => {
  const s = start()
  // From (18,7) up through the store room door at (18,5) to (18,4).
  const go = [cell(18, 7), cell(18, 6), cell(18, 5), cell(18, 4)]
  const there = move(s, AVERY, cell(18, 7)).state
  assert.throws(() => walk(there, AVERY, go), /closed door/)
  const done = walk(there, AVERY, go, { openDoors: true })
  assert.equal(done.state.tiles[cell(18, 5)].solid, false)
  assert.ok(done.state.shown.includes(3))
  assert.ok(perceive(done.state, done.action).sees[AVERY].includes(3))
})

test('The seat checks routes against what that character can see', () => {
  const s = start()
  const v = seatScene(s, AVERY)
  assert.deepEqual(checkRoute(v, AVERY, row(7, 5, 6, 7)), { ok: true, needsDM: false, door: false })
  assert.equal(checkRoute(v, AVERY, [cell(5, 7), cell(5, 6), cell(5, 5)]).reason, 'A wall is in the way.')
  assert.equal(checkRoute(v, AVERY, [cell(5, 7), cell(7, 7)]).reason, 'The route skips a square.')
  assert.equal(checkRoute(v, AVERY, row(7, 6, 7)).reason, 'Start the route on your figure.')
  const there = perceive(move(s, AVERY, cell(4, 6)).state)
  const viaDoor = checkRoute(seatScene(there, AVERY), AVERY, [cell(4, 6), cell(4, 5), cell(4, 4)])
  assert.equal(viaDoor.ok, false, 'cannot plan into a room you have not seen')
  const toDoor = checkRoute(seatScene(there, AVERY), AVERY, [cell(4, 6), cell(4, 5)])
  assert.deepEqual(toDoor, { ok: true, needsDM: true, door: true })
})

test('A character card shows only that character', () => {
  const s = start()
  s.cast.b.notes = 'SECRET'
  const c = seatCard(s, AVERY)
  assert.equal(c.name, 'Avery')
  assert.equal(c.hp, s.cast.b.hp)
  assert.ok(!JSON.stringify(c).includes('SECRET'))
  assert.equal(seatCard(s, 'c'), null, 'a hidden curse has no card')
})

test('Host: player requests reach the DM, dice roll on the host, answers return', async (t) => {
  const app = server()
  await new Promise((done) => app.listen(0, '127.0.0.1', done))
  t.after(() => app.close())
  const root = 'http://127.0.0.1:' + app.address().port
  const dm = { 'content-type': 'application/json', 'x-cns-dm': '1' }
  const seat = { 'content-type': 'application/json', 'x-cns-seat': '1' }
  const post = (path, body, headers) =>
    fetch(root + path, { method: 'POST', headers, body: JSON.stringify(body) }).then(async (r) => ({
      status: r.status,
      ...(await r.json()),
    }))
  const s = start()
  assert.equal((await post('/api/seat/act?as=b', { kind: 'roll', sides: 20 }, seat)).status, 409, 'no table yet')
  await post('/api/table', { state: s }, dm)
  assert.equal((await post('/api/seat/act?as=b', { kind: 'roll', sides: 20 }, { 'content-type': 'text/plain' })).status, 403)
  for (let i = 0; i < 5; i++) assert.equal((await post('/api/seat/act?as=b', { kind: 'roll', sides: 20 }, seat)).ok, true)
  assert.equal((await post('/api/seat/act?as=b', { kind: 'roll', sides: 7 }, seat)).status, 409)
  assert.equal((await post('/api/seat/act?as=c', { kind: 'roll', sides: 6 }, seat)).status, 409, 'no curse seat')
  const walkOk = await post('/api/seat/act?as=b', { kind: 'move', path: row(7, 5, 6, 7) }, seat)
  assert.equal(walkOk.ok, true)
  assert.equal((await post('/api/seat/act?as=b', { kind: 'move', path: [cell(5, 7), cell(5, 6), cell(5, 5)] }, seat)).error, 'A wall is in the way.')
  const said = await post('/api/seat/act?as=b', { kind: 'say', text: 'I throw the book at the curse.' }, seat)
  const second = await post('/api/seat/act?as=b', { kind: 'move', path: row(7, 5, 4) }, seat)
  assert.equal((await post('/api/seat/act?as=a', { kind: 'cancel', id: second.id }, seat)).status, 409, "cannot cancel another player's move")
  assert.equal((await post('/api/seat/act?as=b', { kind: 'cancel', id: second.id }, seat)).ok, true)
  async function first(url) {
    const ctl = new AbortController()
    const res = await fetch(root + url, { signal: ctl.signal })
    const reader = res.body.getReader()
    let text = ''
    while (!text.includes('\n\n')) text += new TextDecoder().decode((await reader.read()).value)
    ctl.abort()
    return JSON.parse(text.slice(text.indexOf('data: ') + 6, text.indexOf('\n\n')))
  }
  const queue = await first('/api/table/requests')
  const rolls = queue.filter((r) => r.kind === 'roll')
  assert.equal(rolls.length, 5)
  assert.ok(rolls.every((r) => r.total >= 1 && r.total <= 20 && r.character === 'b'))
  const mv = queue.find((r) => r.kind === 'move')
  assert.equal(mv.status, 'replaced', 'a newer route replaces one still waiting')
  assert.equal(queue.find((r) => r.id === second.id).status, 'cancelled')
  assert.equal(mv.needsDM, true, 'every move waits for the DM')
  assert.equal((await post('/api/table/resolve', { id: said.id, status: 'taken' }, seat)).status, 403)
  await post('/api/table/resolve', { id: said.id, status: 'taken', note: 'The DM is ruling on it.' }, dm)
  const avery = await first('/api/seat?as=b')
  assert.equal(avery.mine.find((r) => r.id === said.id).status, 'taken')
  assert.equal(avery.card.name, 'Avery')
  const aki = await first('/api/seat?as=a')
  assert.deepEqual(aki.mine, [], "Aki never sees Avery's requests")
  const attempt = await post('/api/seat/act?as=b', {kind:'say', intercept:true, text:'Catch up'}, seat)
  for (let i=0;i<42;i++) await post('/api/seat/act?as=b',{kind:'roll',sides:6},seat)
  assert.equal((await first('/api/table/requests')).find(r=>r.id===attempt.id)?.status,'pending')
  assert.equal((await first('/api/seat?as=b')).mine.find(r=>r.id===attempt.id)?.status,'pending')
  await post('/api/table', { state: s, curtain: true }, dm)
  assert.equal((await post('/api/seat/act?as=b', { kind: 'roll', sides: 20 }, seat)).status, 409, 'paused')
})

test('Every route a seat accepts can be walked once the DM approves it', () => {
  // Random routes from several spots, including doorways next to wall corners.
  let seed = 7
  const rand = (n) => ((seed = (seed * 16807) % 2147483647) % n)
  const W = start().width
  let accepted = 0
  for (const spot of [cell(5, 7), cell(11, 5), cell(18, 7), cell(4, 6), cell(12, 8)]) {
    let s = perceive(door(door(start(), cell(11, 5)), cell(4, 5)))
    s = perceive(move(s, AVERY, spot, true).state)
    const v = seatScene(s, AVERY)
    for (let n = 0; n < 300; n++) {
      const path = [spot]
      for (let i = 0, len = 1 + rand(6); i < len; i++) {
        const d = [-1, 1, -W, W, -W - 1, -W + 1, W - 1, W + 1][rand(8)]
        path.push(path.at(-1) + d)
      }
      if (!checkRoute(v, AVERY, path).ok) continue
      accepted++
      assert.doesNotThrow(() => walk(s, AVERY, path, { openDoors: true }), 'route ' + path.join(','))
    }
  }
  assert.ok(accepted > 50, 'enough routes were tried')
})

test('Viewing hole reveals one square beyond the wall to adjacent witnesses only and undoes cleanly', () => {
  const map = interior({ type: 'clinic', id: 'peek-clinic', name: 'Peek Clinic' })
  const wallAt = map.tiles.find((t) => {
    if (t.kind !== 'wall' || !t.solid || t.border) return false
    const adj = [-1, 1, -map.width, map.width].map((d) => map.tiles[t.at + d])
    return adj.some((x) => x?.room === 0 && x.kind === 'floor') && adj.some((x) => x?.room === 1 && x.kind === 'floor')
  }).at
  const hallAt = [-1, 1, -map.width, map.width].map((d) => wallAt + d).find((k) => map.tiles[k]?.room === 0 && map.tiles[k].kind === 'floor')
  const across = wallAt + (wallAt - hallAt)
  assert.equal(map.tiles[across].room, 1)
  const otherRoom1 = map.tiles.find((t) => t.room === 1 && t.kind === 'floor' && t.at !== across && !map.objects.some((o) => o.at === t.at)).at
  reveal(map, 6)
  const room6At = map.tiles.find((t) => t.room === 6 && t.kind === 'floor' && !map.objects.some((o) => o.at === t.at)).at
  let base = transferParty(floor(), map, { a: hallAt, b: room6At }).to
  addFigure(base, across, { name: 'Scout', hostile: true, grade: 2, agility: 1, mind: 1, pool: 'Steady', hidden: false, seed: 21, color: '#cc7766', grants: [] })
  const scoutId = Object.keys(base.cast).at(-1)
  addFigure(base, otherRoom1, { name: 'HiddenInRoom1', hostile: true, grade: 2, agility: 1, mind: 1, pool: 'Steady', hidden: false, seed: 22, color: '#8866cc', grants: [] })
  const hiddenRoom1Id = Object.keys(base.cast).at(-1)
  base.objects.push({ id: 'peek-book', kind: 'book', at: across, count: 1 })
  base.objects.push({ id: 'deep-book', kind: 'book', at: otherRoom1, count: 1 })
  base = perceive(base)

  const book = session(base)
  const peeked = perceive(breakWall(base, 'a', wallAt, 'peek').state)
  book.commit(book.current, peeked, 'Viewing hole')

  const viewA = seatScene(book.current.s, 'a')
  assert.equal(viewA.tiles[wallAt].damage, 'peek')
  assert.equal(viewA.tiles[wallAt].solid, true)
  assert.equal(viewA.tiles[across].kind, 'floor')
  assert.ok(viewA.cast[scoutId])
  assert.ok(viewA.objects.some((o) => o.id === 'peek-book'))
  assert.equal(viewA.tiles[otherRoom1].kind, 'fog')
  assert.equal(viewA.cast[hiddenRoom1Id], undefined)
  assert.ok(!viewA.objects.some((o) => o.id === 'deep-book'))
  assert.equal(viewA.rooms[1], null)
  assert.equal(checkRoute(viewA, 'a', [hallAt, wallAt]).ok, false)

  const knownA = seatScene(book.current.s, 'a', knownRooms(book.current.s, [place(book.current.s, 1)]))
  assert.equal(knownA.tiles[across].known, undefined)
  assert.equal(knownA.tiles[otherRoom1].known, true)
  assert.ok(knownA.cast[scoutId])
  assert.equal(knownA.cast[hiddenRoom1Id], undefined)

  const viewB = seatScene(book.current.s, 'b')
  assert.equal(viewB.tiles[wallAt].kind, 'fog')
  assert.equal(viewB.tiles[across].kind, 'fog')
  assert.equal(viewB.cast[scoutId], undefined)

  const undone = book.undo()
  assert.deepEqual(undone.s.peek, [])
  assert.equal(seatScene(undone.s, 'a').tiles[across].kind, 'fog')
  assert.equal(seatScene(undone.s, 'a').cast[scoutId], undefined)
})

test('Room corner wall tiles are visible to clients without revealing hidden adjacent rooms', () => {
  const map = interior({ id: 'corner-vis-clinic', type: 'clinic', name: 'Corner Clinic' })
  const hallTiles = map.tiles.filter((t) => t.room === 0)
  const xs = hallTiles.map((t) => t.at % map.width)
  const ys = hallTiles.map((t) => Math.floor(t.at / map.width))
  const minX = Math.min(...xs),
    maxX = Math.max(...xs),
    minY = Math.min(...ys),
    maxY = Math.max(...ys)
  const state = perceive(transferParty(floor(), map, { a: hallTiles[0].at, b: hallTiles[1].at }).to)
  const viewA = seatScene(state, 'a')

  for (const [cx, cy] of [
    [minX - 1, minY - 1],
    [maxX + 1, minY - 1],
    [minX - 1, maxY + 1],
    [maxX + 1, maxY + 1],
  ]) {
    const k = cell(cx, cy, map.width)
    assert.equal(visible(state, k), true, `corner (${cx},${cy}) should be visible`)
    assert.equal(viewA.tiles[k].kind, 'wall', `corner (${cx},${cy}) should be wall on client seat`)
  }
  const hiddenFloor = map.tiles.find((t) => t.room === 1 && t.kind === 'floor').at
  assert.equal(viewA.tiles[hiddenFloor].kind, 'fog')
})
