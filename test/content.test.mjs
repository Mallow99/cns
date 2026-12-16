import test from 'node:test'
import assert from 'node:assert/strict'
import { validate } from '../core/format.mjs'
import { scene } from '../core/encounter.mjs'
import { resolve } from '../core/resolve.mjs'
import { student } from '../host/prelude.mjs'
import { rules } from '../content/rules.mjs'
import { library, fire, pitch, volt, rend, resonance, mist } from '../content/techniques.mjs'
import { curses, curseById, cursesForGrade, cursesForVenue, spawnSpec } from '../content/curses.mjs'
import { addFigure } from '../arena/editor.mjs'
import { interior } from '../arena/locations.mjs'
import { floor } from '../arena/fight.mjs'
import { transferParty } from '../arena/world.mjs'

test('All expanded technique books pass schema validation and execute cleanly via resolve()', () => {
  assert.equal(library.length, 6)
  for (const book of [fire, pitch, volt, rend, resonance, mist]) {
    validate(book)
  }

  // Test Arc Static reserve drain + Bolt cast
  let s = scene(student('aki', { grants: ['volt'] }), student('avery'))
  s = resolve(s, { type: 'start', actor: 'aki' })
  s = resolve(s, {
    type: 'cast',
    actor: 'aki',
    book: 'volt',
    move: 'spark',
    target: 'avery',
    rolls: { avery: { hit: 14, damage: 4 } },
  })
  assert.ok(s.cast.aki.resources.some((r) => r.scope === 'volt' && r.key === 'Charge'))

  // Test Cold Shroud vapor place + Ice Lance cast
  let m = scene(student('avery', { grants: ['mist'] }), student('aki', { at: 2 }))
  m = resolve(m, { type: 'start', actor: 'avery' })
  m = resolve(m, { type: 'cast', actor: 'avery', book: 'mist', move: 'billow', at: 1 })
  assert.equal(m.props.length, 1)
  assert.equal(m.props[0].phase, 'liquid')
  m = resolve(m, {
    type: 'cast',
    actor: 'avery',
    book: 'mist',
    move: 'shard',
    target: 'aki',
    rolls: { aki: { hit: 15, damage: 5 } },
  })
  assert.equal(m.cast.aki.hp, 75)

  // Test Serrated Edge direct cleave + Bell Toll shatter
  let r = scene(student('aki', { grants: ['rend'], at: 1 }), student('avery', { grants: ['resonance'], at: 2 }))
  r = resolve(r, { type: 'start', actor: 'aki' })
  r = resolve(r, {
    type: 'cast',
    actor: 'aki',
    book: 'rend',
    move: 'nick',
    target: 'avery',
    rolls: { avery: { hit: 15, damage: 4 } },
  })
  assert.equal(r.cast.avery.hp, r.cast.avery.hpMax - 4)
  r = resolve(r, { type: 'end', actor: 'aki', bank: 'SS' })
  r = resolve(r, { type: 'start', actor: 'avery' })
  r = resolve(r, {
    type: 'cast',
    actor: 'avery',
    book: 'resonance',
    move: 'chime',
    target: 'aki',
    rolls: { aki: { hit: 15, damage: 3 } },
  })
  assert.equal(r.cast.aki.ce, 118)
})

test('Curse bestiary entries validate against rules and spawn onto generated locations', () => {
  assert.equal(curses.length, 8)
  const bookIds = new Set(library.map((b) => b.id))
  for (const c of curses) {
    assert.ok(c.grade >= 0 && c.grade < rules.grades.length)
    assert.ok(Object.hasOwn(rules.pools, c.pool))
    for (const g of c.grants) assert.ok(bookIds.has(g), `Unknown technique grant ${g} on ${c.id}`)
    assert.match(c.color, /^#[0-9a-f]{6}$/i)
    assert.ok(c.venues.length >= 2)
  }

  assert.equal(curseById('trench-sovereign')?.grade, 6)
  assert.ok(cursesForGrade(2).every((c) => c.grade <= 2))
  assert.ok(cursesForVenue('station').length >= 3)
  assert.ok(cursesForVenue('shrine').length >= 3)

  const station = interior({ id: 'station-test', type: 'station', name: 'Kobe Subway' })
  const shrine = interior({ id: 'shrine-test', type: 'shrine', name: 'Hillside Shrine' })
  assert.equal(station.rooms.length, 8)
  assert.equal(shrine.rooms.length, 8)

  const openCell = station.tiles.find((t) => t.room === 0 && t.kind === 'floor').at
  const { to } = transferParty(floor(), station, { a: openCell, b: openCell + 1 })
  const freeCell = station.tiles.find((t) => t.room === 1 && t.kind === 'floor' && !station.objects.some((o) => o.at === t.at)).at
  addFigure(to, freeCell, spawnSpec('siren-bell'))
  const spawned = Object.values(to.cast).find((a) => a.name === 'Siren Bell')
  assert.ok(spawned && spawned.curse && spawned.grants.includes('resonance'))
})
