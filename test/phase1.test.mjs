import test from 'node:test'
import assert from 'node:assert/strict'
import { appearance, drawChar, pixels } from '../arena/actors.mjs'
import { recipe, beat, contact, travels, impacts } from '../arena/render.mjs'
import { stageAction, fresh, perform, needs } from '../arena/fight.mjs'
import { scene } from '../core/encounter.mjs'
import { fighter, toolStrike, threat } from '../core/rules.mjs'
import { resolve } from '../core/resolve.mjs'
import { student } from '../host/prelude.mjs'
import { fire, pitch } from '../content/techniques.mjs'
import { validate } from '../core/format.mjs'
import { corner } from '../demo.mjs'
import { opportunities } from '../host/desk.mjs'

test('Procedural bodies depend on data, pose and facing, never a roster name', () => {
  const look = appearance({ seed: 711, tail: true })
  assert.deepEqual(appearance({ seed: 711, tail: true }), look)
  assert.notDeepEqual(appearance({ seed: 2302 }), look)
  const raster = (id, face, arm, profile = look) => {
    const ops = []
    const brush = pixels({
      fillRect(...args) {
        assert.ok(args.every(Number.isFinite))
        ops.push([...args, this.fillStyle])
      },
    })
    drawChar(
      brush,
      { id, hp: 30, face, look: profile },
      26,
      26,
      { h: 0, crouch: 0, walk: 1.5, arm, arm2: 0 },
      600,
    )
    return ops
  }
  const rest = raster('new', 0, 0)
  assert.ok(rest.length > 20)
  assert.deepEqual(rest, raster('unknown', 0, 0))
  assert.notDeepEqual(rest, raster('new', Math.PI / 2, 0))
  assert.notDeepEqual(rest, raster('new', 0, 1))
  assert.notDeepEqual(rest, raster('new', 0, 0, appearance({ body: 'beast' })))
})

test('Every movement and impact combine, freeze extends through contact and replay is deterministic', () => {
  for (const travel of travels)
    for (const impact of impacts) {
      const visual = { travel, impact, color: '#51a2ff', size: 1.5 }
      assert.deepEqual(recipe(visual), visual)
      for (const t of [0, 0.12, 0.35, 0.5, 0.75, 1])
        assert.deepEqual(beat(visual, t), beat(structuredClone(visual), t))
    }
  const hit = { cue: 'strike', flash: true }
  assert.ok(beat(hit, 0.15).arm < 0)
  assert.equal(beat(hit, contact(hit) + 0.1).reach, 1)
  assert.equal(beat(hit, 1).reach, 0)
  assert.equal(beat(hit, 1).arm, 0)
  assert.equal(recipe({ cue: 'unknown' }).impact, 'ring')
})

test('Visual style never grants Flash or changes a ruling and private text never goes to the stage', () => {
  const s = fresh()
  const cmd = {
    actor: 'a',
    target: 'c',
    type: 'custom',
    title: 'private',
    tokens: 'C',
    ce: 0,
    die: 5,
    condition: 'private',
    travel: 'dash',
    impact: 'fire',
  }
  const play = (c) => perform(s, c, { c: { hit: 20 } })
  const x = play(cmd),
    y = play({ ...cmd, travel: 'beam', impact: 'smoke' })
  assert.deepEqual(x.state.cast, y.state.cast)
  assert.equal(x.action.flash, false)
  assert.equal(x.state.cast.c.hp, 65)
  assert.throws(() => play({ ...cmd, direct: true }))
  assert.doesNotMatch(JSON.stringify(stageAction(x.action)), /private|rolls|condition|title/)
  assert.equal(s.cast.c.hp, 70)
})

test('Direct tagged techniques, fixed riders, Heavy and renaming work together', () => {
  const book = structuredClone(fire)
  book.id = 'other'
  const m = book.moves[0]
  Object.assign(m, {
    id: 'contact',
    direct: true,
    physical: true,
    heavy: true,
    hitBonus: 1,
    fixed: 2,
    range: 0,
    visual: { travel: 'leap', impact: 'ring', color: '#88aabb', size: 1 },
  })
  const s = resolve(scene(student('aki', { grants: ['other'] }), student('avery')), {
    type: 'start',
    actor: 'aki',
  })
  const c = {
    type: 'cast',
    actor: 'aki',
    target: 'avery',
    book: 'other',
    move: 'contact',
    rolls: { avery: { hit: 20, confirm: 7 } },
  }
  const next = resolve(s, c, [book])
  assert.equal(next.events[0].kind, 'flash')
  assert.equal(next.events[0].damage, 10)
  assert.deepEqual(next.events[1].visual, m.visual)
  assert.throws(() => resolve(next, c, [book]), /Already used/)
  m.visual.size = 20
  assert.throws(() => validate(book), /visual/)
})

test('Material behavior comes from the definition. A wall blocks passage but can be torn from its edge', () => {
  const book = structuredClone(pitch)
  book.id = 'wax'
  book.material.exitCost = ''
  book.material.releaseOnEmpty = false
  const a = student('avery', { grants: ['wax'] })
  a.ce = 2
  const s = resolve(scene(a, student('aki', { at: 1 })), { type: 'start', actor: 'avery' })
  const cast = { actor: 'avery', type: 'cast', book: 'wax', move: 'pour', at: 1 }
  const n = resolve(s, cast, [book])
  assert.equal(n.props[0].phase, 'liquid')
  const turn = resolve(resolve(n, { type: 'end', actor: 'avery' }), { type: 'start', actor: 'aki' })
  assert.equal(resolve(turn, { type: 'move', actor: 'aki', to: 2 }).cast.aki.wallet, 'SC')
  s.cast.avery.ce = 20
  const wall = resolve(s, { ...cast, move: 'wall', at: -1 }, [book])
  const ready = resolve(resolve(wall, { type: 'end', actor: 'avery' }), { type: 'start', actor: 'avery' })
  assert.throws(() => resolve(ready, { type: 'move', actor: 'avery', to: -1 }), /Blocked/)
  assert.equal(resolve(ready, { type: 'tear', actor: 'avery', prop: 'p1' }, [book]).props.length, 0)
})

test('Tool swap spends copper, tool tiers use the current punch and ranged crits never ask for confirmation', () => {
  const inventory = ['weak', 'typical', 'strong'].map((tier) => ({ tier }))
  const a = fighter({ id: 'x', grade: 3, agility: 1, mind: 0, pool: 'Steady', inventory })
  const b = student('aki')
  const s = resolve(scene(a, b), { type: 'start', actor: 'x' })
  for (const [slot, damage] of [28, 32, 36].entries()) {
    const next = resolve(s, { type: 'swap', actor: 'x', slot })
    assert.equal(next.cast.x.wallet, 'GS')
    assert.equal(
      resolve(next, { type: 'strike', actor: 'x', target: 'aki', rolls: { hit: 20, confirm: 8 } }).events[0]
        .damage,
      damage,
    )
  }
  const arena = fresh()
  arena.cast.a.tool = { tier: 'strong', ranged: true, reach: 4 }
  assert.deepEqual(
    needs(arena, { actor: 'a', type: 'strike' }, arena.cast.c, { hit: 20 }).map((s) => s.key),
    ['hit'],
  )
  assert.equal(toolStrike(a, b, { tier: 'weak', ranged: true }, { hit: 20 }).kind, 'max')
})

test('Sparks starts at 19, caps at 16. Confirms and pool refunds follow Basic Combat', () => {
  for (const [pool, refund] of Object.entries({
    Thin: 4,
    Lean: 6,
    Steady: 9,
    Deep: 12,
    Vast: 16,
    Bottomless: 24,
  })) {
    const a = student('avery', {
      pool: pool === 'Thin' ? 'Lean' : pool,
      traits: pool === 'Thin' ? ['partial', 'sparks'] : ['sparks'],
    })
    a.ce = 0
    const s = resolve(scene(a, student('aki')), { type: 'start', actor: 'avery' })
    assert.equal(threat(a), 19)
    const hit = resolve(s, { type: 'strike', actor: 'avery', target: 'aki', rolls: { hit: 19, confirm: 8 } })
    assert.equal(hit.cast.avery.ce, refund)
    assert.equal(threat({ ...a, zone: 3 }), 16)
  }
})

test('Private choices count repeated denominations exactly and never infer consent from a plea', () => {
  const s = corner(),
    link = s.bonds[0]
  link.tokens = 'GG'
  const options = opportunities(s, { target: link.dependent, kind: 'plea' })
  assert.equal(options[0].canPay, false)
  assert.equal(s.cast[link.agent].bank, 'GSS')
  assert.equal(s.cast[link.agent].form, undefined)
})
