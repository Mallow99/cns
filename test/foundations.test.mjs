import test from 'node:test'
import assert from 'node:assert/strict'
import {
  floor,
  startCombat,
  actions,
  perform,
  ruling,
  transferPlan,
  scenePlan,
  areaFigures,
  shortcut,
} from '../arena/fight.mjs'
import { gap, move, passable, door, reveal, visible, breakWall } from '../arena/court.mjs'
import { onFloor, held, present } from '../arena/objects.mjs'
import { publicFrame, publicScene } from '../arena/projection.mjs'
import { paint, addRoom, addFigure, prepareMove, adjustFigure } from '../arena/editor.mjs'
import { place, wholeFloor, knownRooms } from '../arena/seats.mjs'
import { arrival, session } from '../arena/session.mjs'
import { context, proposal } from '../arena/advice.mjs'

const at = (x, y) => 19 * y + x
const entrance = at(7, 9),
  shelfAt = at(5, 8),
  end = at(10, 9)
function library() {
  const s = door(floor('stacks'), entrance)
  return move(s, 'a', at(5, 9)).state
}
const shelf = (s) => onFloor(s, shelfAt)[0]
const take = (s, o = shelf(s)) => perform(s, transferPlan(s, o, 'take', o.at).cmd).state
const send = (s, o, at, op = 'throw') => perform(s, transferPlan(s, o, op, at).cmd)
test('Revisiting a library retains its books and keeps the other copy private after reload', () => {
  const west = library(), east = library()
  const book = session(west)
  const grants = [place(west, 1), wholeFloor(west)]
  assert.equal(knownRooms(east, grants).size, 0)
  const picked = take(west)
  book.commit(book.current, picked)
  book.open(book.current, arrival(east))
  assert.equal(shelf(book.current.s).count, 3)
  for (let i = 0; i < 55; i++) book.commit(book.current, { ...east, round: i })
  const copy = session(null, structuredClone(book.snapshot()))
  assert.equal(copy.locations.length, 1)
  const returned = copy.revisit(copy.current, west.placeId)
  assert.deepEqual(returned.s, picked)
  assert.equal(shelf(returned.s).count, 2)
  assert.equal(knownRooms(returned.s, grants).size, west.rooms.length)
  assert.ok(!JSON.stringify(publicScene(returned.s)).includes(west.placeId))
  assert.equal(copy.undo(copy.current).s.round, 54)
  assert.equal(copy.redo(copy.current).s.placeId, west.placeId)
  assert.equal(copy.revisit(copy.current, east.placeId).s.round, 54)
  assert.ok(copy.current.away.every((v) => !('away' in v)))
})

test('A breach survives a visit elsewhere, and loading a different save swaps the location list', () => {
  const first = move(floor(), 'a', 3 + 6 * 23).state
  const book = session(first)
  const wall = 3 + 5 * 23
  book.commit(book.current, breakWall(first, 'a', wall, 'breach'))
  book.open(book.current, arrival(floor()))
  assert.equal(passable(book.current.s, wall), false)
  const copy = session(null, structuredClone(book.snapshot()))
  assert.equal(passable(copy.revisit(copy.current, first.placeId).s, wall), true)
  const legacy = floor()
  delete legacy.placeId
  copy.load(copy.current, arrival(legacy))
  assert.equal(copy.locations.length, 0)
  assert.equal(wholeFloor(copy.current.s), 'annex#*')
  copy.undo(copy.current)
  assert.equal(copy.locations.length, 1)
  assert.equal(passable(copy.current.s, wall), true)
})

test('Different widths, room links, vertical doors, ray tests and distances agree', () => {
  const s = floor('stacks')
  assert.equal(s.width, 19)
  assert.equal(s.tiles.length, 247)
  assert.equal(gap(at(3, 9), at(3, 2), s.width), 7)
  assert.equal(s.tiles[entrance].vertical, true)
  assert.throws(() => move(s, 'a', shelfAt + 19))
  const n = library()
  assert.ok(visible(n, shelfAt))
  assert.equal(n.cast.a.width, 19)
  assert.deepEqual(n.cast.b, s.cast.b)
  const cmd = transferPlan(n, shelf(n), 'throw', end).cmd
  assert.throws(() => perform(door(n, entrance), cmd), /visible/)
  assert.equal(perform(n, cmd).action.landing, end)
  assert.equal(context(n, 'Study the door', null, entrance).site.squares, 2)
})
test('An empty fixture still blocks movement, can be inspected and refilled, with persistent item identities', () => {
  let s = library()
  const fixture = shelf(s).uid,
    items = shelf(s).contents.map((o) => o.uid)
  for (let i = 0; i < 3; i++) {
    const n = take(s)
    assert.equal(shelf(n).count, 2 - i)
    assert.equal(shelf(s).count, 3 - i)
    s = n
  }
  assert.equal(shelf(s).uid, fixture)
  assert.deepEqual(
    held(s, 'a').map((o) => o.uid),
    items.reverse(),
  )
  assert.equal(passable(s, shelfAt), false)
  assert.throws(() => move(s, 'a', shelfAt))
  assert.match(ruling(s, 'inspect shelf', null, null, shelfAt).reason, /0 books/)
  for (const o of held(s, 'a')) s = send(s, o, shelfAt, 'return').state
  assert.equal(shelf(s).count, 3)
  assert.deepEqual(
    shelf(s).contents.map((o) => o.uid),
    items,
  )
  assert.equal(held(s, 'a').length, 0)
})
test('Take, walk, wedge a door, remove wedge, land, pick up again and drop the same item', () => {
  let s = take(library())
  const uid = held(s, 'a')[0].uid
  s = move(s, 'a', at(6, 9)).state
  const cmd = ruling(s, 'wedge the door with my book', null, null, entrance).cmd
  const failure = perform(s, { ...cmd, dc: 12 }, { a: { check: 11 } })
  assert.deepEqual(failure.state.objects, s.objects)
  assert.equal(failure.state.tiles[entrance].wedge, undefined)
  assert.equal(failure.action.object, undefined)
  s = perform(s, cmd).state
  assert.throws(() => door(s, entrance), /wedge/)
  s = take(s, onFloor(s, entrance)[0])
  assert.ok(door(s, entrance).tiles[entrance].solid)
  s = send(s, held(s, 'a')[0], end).state
  assert.equal(onFloor(s, end)[0].uid, uid)
  s = move(s, 'a', end - 1).state
  s = take(s, onFloor(s, end)[0])
  s = send(s, held(s, 'a')[0], end, 'drop').state
  assert.equal(onFloor(s, end)[0].uid, uid)
  assert.equal(s.objects.filter((o) => present(o) && o.uid === uid).length, 1)
})
test('Another portable type passes the same flow, retains light state and a failed DC never spends the item', () => {
  let s = library()
  const lamp = onFloor(s, at(6, 10))[0]
  s = perform(s, ruling(s, 'switch lamp', null, null, lamp.at).cmd).state
  assert.equal(s.objects[lamp.id].off, true)
  s = take(s, s.objects[lamp.id])
  const o = held(s, 'a')[0]
  assert.equal(o.uid, lamp.uid)
  const cmd = { ...transferPlan(s, o, 'throw', end).cmd, dc: 13, condition: 'Landed' }
  const fail = perform(s, cmd, { a: { check: 5 } })
  assert.deepEqual(s.objects, fail.state.objects)
  assert.equal(fail.state.tiles[end].note, undefined)
  const ok = perform(s, cmd, { a: { check: 13 } })
  assert.equal(ok.state.tiles[end].note, 'Landed')
  assert.equal(onFloor(ok.state, end)[0].off, true)
  assert.equal(ok.action.object.uid, lamp.uid)
})
test('Miss travels beyond a visible figure, contact damages once, doorway keeps blocking when shut', () => {
  let s = take(library())
  s.cast.b.at = at(9, 9)
  s = startCombat(s, { a: 19, b: 4 })
  const initial = structuredClone(s)
  const plan = ruling(s, 'throw my book at Avery', 'b')
  const miss = perform(s, plan.cmd, { b: { hit: 1 } })
  assert.equal(miss.action.landing, end)
  assert.equal(miss.state.cast.b.hp, s.cast.b.hp)
  const hit = perform(s, plan.cmd, { b: { hit: 15, damage: 4 } })
  assert.equal(hit.action.landing, s.cast.b.at)
  assert.equal(hit.state.cast.b.hp, s.cast.b.hp - 4)
  assert.equal(hit.state.cast.a.wallet, 'SC')
  assert.deepEqual(s, initial)
  assert.throws(() => perform(hit.state, plan.cmd, { b: { hit: 1 } }), /reach/)
  assert.throws(() => perform(door(s, entrance), plan.cmd, { b: { hit: 1 } }), /blocked/)
  const book = session(s)
  const before = book.current
  const rev = book.revision
  const after = book.commit(before, hit, undefined, rev)
  assert.throws(() => book.commit(before, hit, undefined, rev), /changed/)
  const copy = session(floor(), structuredClone(book.snapshot()))
  assert.deepEqual(copy.current, after)
  assert.deepEqual(copy.current.last.action.rolls, { b: { hit: 15, damage: 4 } })
  assert.deepEqual(copy.undo(copy.current), before)
  assert.deepEqual(copy.redo(copy.current), after)
})
test('Area maneuvers and self notes have no attack target, limit effects to visible occupants, and roll back on failure', () => {
  const s = floor()
  s.cast.c.at = s.cast.b.at
  const cmd = scenePlan(s, 'Trip over a moving shadow', s.cast.a.at + 1, {
    aimKind: 'area',
    radius: 1,
    posture: 'down',
    condition: 'Stumbled',
    dc: 11,
  }).cmd
  assert.equal(cmd.target, undefined)
  assert.deepEqual(
    areaFigures(s, cmd).map((t) => t.id),
    ['a', 'b'],
  )
  assert.deepEqual(perform(s, cmd, { a: { check: 10 } }).state.cast, s.cast)
  const { state } = perform(s, cmd, { a: { check: 11 } })
  assert.ok(state.cast.a.prone && state.cast.b.prone && !state.cast.c.prone)
  assert.deepEqual(state.cast.b.conditions, ['Stumbled'])
  assert.equal(shortcut(cmd).at, undefined)
  assert.equal(shortcut(cmd).aim, 'area')
  const noEnemies = startCombat(s, { a: 19, b: 3 })
  assert.ok(actions(noEnemies).some((item) => item.cmd.move === 'backburn' || item.name === 'Backburn'))
})
test('An authored room, door, shelf and figure are playable, reversible and concealed independently', () => {
  const s = floor('studio')
  const k = (x, y) => y * s.width + x
  addRoom(s, k(1, 1), k(7, 6), 'Sound', 'brick', 'east')
  paint(s, k(4, 3), 'shelf')
  addFigure(s, k(5, 3), {
    name: 'Mina',
    grade: 1,
    agility: 2,
    mind: 1,
    pool: 'Lean',
    hidden: true,
    seed: 43,
    grants: ['pitch'],
  })
  const id = Object.keys(s.cast).at(-1)
  assert.equal(publicScene(s).rooms[1], null)
  const n = door(s, k(7, 3))
  assert.equal(publicScene(n).rooms[1].name, 'Sound')
  assert.equal(publicScene(n).cast[id], undefined)
  n.cast[id].hidden = false
  assert.equal(publicScene(n).cast[id].name, 'Mina')
  assert.equal(onFloor(n, k(4, 3))[0].count, 3)
  assert.equal(passable(n, k(4, 3)), false)
  assert.throws(() => paint(n, k(5, 3), 'crate'))
  paint(n, k(4, 3), 'erase')
  assert.equal(passable(n, k(4, 3)), true)
  assert.ok(publicScene(n).objects.every((o) => o.kind !== 'shelf'))
})
test('Stage projection excludes concealed geometry, private prose, status, draft rolls, paths and cameras', () => {
  const s = library()
  s.tiles[entrance].note = 'private-note'
  s.cast.c.name = 'private-curse'
  s.cast.a.conditions = ['private-condition']
  s.rooms[3].name = 'private-room'
  const result = send(s, shelf(s), end)
  result.action.title = 'private-title'
  const frame = publicFrame({
    state: result.state,
    motion: { before: s, action: result.action, start: 10 },
    zoom: s.cast.c.at,
  })
  assert.equal(frame.zoom, null)
  assert.equal(frame.motion.action.object.kind, 'book')
  assert.doesNotMatch(JSON.stringify(frame), /private-|rolls|conditions|shortcuts|contents|queue|wallet/)
  assert.equal(frame.state.tiles[s.cast.c.at].kind, 'fog')
  const hidden = move(s, 'c', at(9, 7), true)
  assert.equal(
    publicFrame({ state: hidden.state, motion: { before: s, action: hidden.action } }).motion,
    undefined,
  )
  reveal(result.state, 2, false)
  assert.equal(
    publicFrame({ state: result.state, motion: { before: s, action: result.action } }).motion,
    undefined,
  )
  assert.doesNotMatch(JSON.stringify(context(s, 'look around', null, s.cast.c.at)), /private-/)
})
test('Model draft, local shortcut and manual transfer use the same check, price and inventory path', () => {
  const s = library(),
    item = shelf(s),
    ctx = context(s, 'pick up a book', null, shelfAt)
  const draft = {
    kind: 'take',
    object: item.id,
    title: 'Take book',
    token: 'C',
    ce: 0,
    condition: '',
    dc: 0,
    travel: 'throw',
    impact: 'ring',
  }
  const ai = perform(s, proposal(s, ctx, draft, shelfAt).cmd)
  const local = perform(s, ruling(s, 'take a book', null, item.id).cmd)
  assert.deepEqual(ai.state.objects, take(s).objects)
  assert.deepEqual(ai.state.objects, local.state.objects)
  assert.ok(context(ai.state, 'throw it').objects.some((o) => o.held))
  assert.throws(() => proposal(s, ctx, { ...draft, object: 9999 }))
})
test('Partial wall outcomes restore exact visibility on undo', () => {
  const s = move(floor(), 'a', 3 + 6 * 23).state
  const book = session(s)
  for (const degree of ['chip', 'peek', 'breach']) {
    const before = book.current
    const r = breakWall(s, 'a', 3 + 5 * 23, degree)
    book.commit(before, r)
    assert.equal(passable(r.state, 3 + 5 * 23), degree === 'breach')
    assert.equal(visible(r.state, 3 + 4 * 23), degree !== 'chip')
    assert.deepEqual(book.undo(book.current), before)
  }
})

test('Prepare and edit a figure without playing a move, paying CE, or exposing private notes', () => {
  const s = floor(),
    initial = structuredClone(s)
  const spec = {
    actor: 'b',
    title: 'Glimmer',
    tokens: 'S',
    ce: 2,
    direct: false,
    aim: 'figure',
    push: 1,
    die: 7,
    dc: 0,
    travel: 'orb',
    impact: 'lightning',
    color: '#72dfca',
  }
  assert.throws(() => prepareMove(s, { ...spec, dc: 12 }))
  assert.throws(() => prepareMove(s, { ...spec, aim: 'self' }))
  prepareMove(s, spec)
  prepareMove(s, { ...spec, die: 8 })
  assert.equal(s.shortcuts.length, 1)
  assert.equal(s.shortcuts[0].die, 8)
  assert.deepEqual(s.cast, initial.cast)
  assert.deepEqual(s.events, initial.events)
  adjustFigure(s, 'b', { name: 'Arin', hp: 42, ce: 21, conditions: ['Private note'], color: '#ff9922' })
  assert.equal(s.cast.b.hp, 42)
  assert.equal(publicScene(s).cast.b.name, 'Arin')
  assert.doesNotMatch(JSON.stringify(publicScene(s)), /Private note|Glimmer/)
})
test('An unrelated description does not grab a nearby object, and scenery takes priority over an auto-selected opponent', () => {
  const s = floor()
  const attempt = ruling(s, 'I take a deep breath')
  assert.equal(attempt.cmd.objectId, undefined)
  assert.equal(attempt.cmd.aimKind, 'self')
  const aimed = ruling(s, 'throw a rock at the shelf', 'b')
  assert.equal(aimed.aim, true)
  assert.equal(s.objects[aimed.cmd.objectId].kind, 'rock')
})
test('A held item and private notes never follow a concealed figure into the public view or provider input', () => {
  const s = take(library())
  const id = held(s, 'a')[0].id
  s.cast.a.hidden = true
  s.active = 'b'
  assert.ok(!publicScene(s).objects.some((o) => o.id === id))
  assert.ok(!context(s, 'inspect').objects.some((o) => o.id === id))
  assert.throws(() => perform(s, transferPlan(s, s.objects[id], 'throw', end).cmd))
})
test('Stale approval after undo, branching history and price validation leave the previous snapshot intact', () => {
  const s = library()
  const book = session(s)
  const first = book.current
  const draft = send(s, shelf(s), end)
  const approved = book.commit(first, draft)
  book.undo(approved)
  assert.throws(() => book.commit(first, draft, undefined, 0), /changed/)
  assert.deepEqual(book.current, first)
  book.commit(first, move(s, 'a', at(6, 9)))
  assert.ok(!book.canRedo)
  const c = scenePlan(s, 'Listen').cmd
  assert.throws(() => perform(s, { ...c, ce: -1 }))
  assert.throws(() => perform(s, { ...c, tokens: 'SSG' }))
  assert.equal(s.cast.a.ce, 120)
})
