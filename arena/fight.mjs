import { plans } from './plans.mjs'
import { portable, transfer, reachable, noun, source, onFloor } from './objects.mjs'
export { portable }
import { publicScene } from './projection.mjs'
import { cell, building, gap, push, passable, visible } from './court.mjs'
import { blocked } from '../core/encounter.mjs'
import { initiative } from '../core/rules.mjs'
// Local training encounter. No host imports or private campaign state.
import {
  fighter,
  check,
  integer,
  attackGrade,
  distance,
  keepMode,
  value,
  roll,
  wavering,
} from '../core/rules.mjs'
import { scene, cost, land, settle, meleeFlags } from '../core/encounter.mjs'
import { attack } from '../core/rules.mjs'
import { resolve } from '../core/resolve.mjs'
import { library } from '../content/techniques.mjs'
import { rules } from '../content/rules.mjs'

export const stage = {
  min: 0,
  max: 6,
  seed: 11,
  cast: [
    {
      id: 'a',
      name: 'Aki',
      spawn: cell(3, 7),
      initialCE: 96,
      at: 1,
      grade: 1,
      mind: 0,
      agility: 0,
      pool: 'Bottomless',
      grants: ['fire'],
      team: 'class',
      look: {
        seed: 42,
        hair: '#ec6d30',
        hair2: '#a83816',
        acc: '#fcb448',
        scarf: true,
        tail: true,
        tufts: false,
      },
      color: '#ff9456',
      lane: 0.72,
    },
    {
      id: 'b',
      name: 'Avery',
      spawn: cell(5, 7),
      initialCE: 31,
      at: 3,
      grade: 2,
      mind: 2,
      agility: 0,
      pool: 'Steady',
      grants: ['pitch'],
      team: 'class',
      look: {
        seed: 12,
        hair: '#efeae2',
        hair2: '#aaa5b4',
        acc: '#72dfca',
        tail: false,
        tufts: true,
        band: true,
      },
      color: '#75ecdc',
      lane: 0.27,
      tool: { tier: 'typical', name: 'Cursed wraps' },
    },
    {
      id: 'c',
      name: 'Hollow',
      spawn: cell(18, 3),
      initialCE: 5,
      at: 4,
      grade: 0,
      mind: 1,
      agility: 1,
      pool: 'Lean',
      curse: true,
      team: 'curse',
      look: { seed: 92, body: 'beast' },
      color: '#ff647e',
      lane: 0.54,
    },
  ],
}
export const roster = Object.fromEntries(stage.cast.map((a) => [a.id, a]))
export const active = (s) => s.cast[s.active]
export const order = Object.keys(roster)
// Local display mirror. Only public training actors and their visible geometry.
// Campaign seats will have separate host-side authorization and projections.
export function stageView(s) {
  if (s.width) return publicScene(s)
  const cast = {}
  for (const id of order) {
    const { at, hp, hpMax, lane, prone } = s.cast[id]
    const { name, team, curse } = roster[id]
    cast[id] = { id, at, hp, hpMax, lane, team, name, curse, prone: !!prone, lookSeed: s.cast[id].lookSeed }
  }
  return {
    active: order.includes(s.active) ? s.active : null,
    cast,
    lantern: s.lantern,
    rubble: s.rubble,
    winner: s.winner,
    props: s.props
      .filter((p) => order.includes(p.owner) && library.some((b) => b.id === p.scope && b.material))
      .map(({ at, wall, held, phase }) => ({
        at,
        wall,
        held: order.includes(held) ? held : undefined,
        phase,
      })),
  }
}
// Do not send titles, rolls, conditions or drafts to the mirrored canvas.
export function stageAction(a) {
  const { cue, actor, target, at, flash, point, origin, travel, impact, color, size } = a
  return {
    cue,
    actor,
    target,
    at,
    flash,
    point,
    origin,
    travel,
    impact,
    color,
    size,
    events: a.events.map(({ kind, damage, target }) => ({ kind, damage, target })),
  }
}
export function fresh() {
  let s = scene(...stage.cast.map((spec) => ({ ...fighter(spec), tool: spec.tool, lane: spec.lane })))
  s.round = 1
  s.lantern = 1
  for (const spec of stage.cast) {
    const actor = s.cast[spec.id]
    if (spec.initialCE != null) actor.ce = integer(spec.initialCE, 0, actor.ceMax)
  }
  s.log = []
  return resolve(s, { type: 'start', actor: order[0] })
}
export const opponents = (s, a = active(s)) =>
  Object.values(s.cast).filter((t) => t.team !== a.team && t.hp > 0)
export function nextTarget(s, preferred) {
  const a = active(s),
    list = opponents(s).sort((x, y) => distance(a, x) - distance(a, y))
  return list.find((t) => t.id === preferred) ?? list[0]
}
export function advance(s, bank) {
  check(!s.winner, 'Fight over')
  const a = active(s)
  let n = resolve(s, { type: 'end', actor: a.id, bank })
  for (let i = 1; i <= order.length; i++) {
    const j = (order.indexOf(a.id) + i) % order.length
    if (!j) n.round++
    const id = order[j]
    if (n.cast[id].hp > 0) return resolve(n, { type: 'start', actor: id })
  }
  throw Error('No active fighter')
}
export function bankOptions(a) {
  const n = value(a.wallet),
    out = new Set([a.wallet])
  for (let g = Math.floor(n / 4); g >= 0; g--)
    for (let silver = Math.floor((n - 4 * g) / 2); silver >= 0; silver--)
      out.add('G'.repeat(g) + 'S'.repeat(silver) + 'C'.repeat(n - 4 * g - 2 * silver))
  return [...out]
}
const findBook = (id) => library.find((b) => b.id === id)
export function actions(s, t) {
  const untargeted = !t
  t ??= active(s)
  const a = active(s),
    gap = distance(a, t),
    held = s.props.find((p) => p.held === a.id)
  const list = []
  for (const key of a.grants) {
    const book = findBook(key)
    if (!book) continue
    const patches = s.props.filter((p) => p.owner === a.id && p.scope === key && p.phase === 'liquid')
    for (const m of book.moves.filter((m) => !m.window)) {
      const patch =
        m.target === 'held'
          ? patches.find((p) => p.held === t.id)
          : m.origin && (m.origin === 'patch' || gap > m.range)
            ? patches.find(
                (p) => distance(p, t) <= m.range && (!m.steps.some((e) => e.op === 'hold') || !p.held),
              )
            : undefined
      const point = ['point', 'empty'].includes(m.target)
      const at = s.width ? t.at : point ? a.at + Math.sign(t.at - a.at) * Math.min(gap, m.range) : t.at
      const reserve = a.resources.filter((r) => r.scope === key).reduce((n, r) => n + r.amount, 0)
      const price = m.ce - Math.min(reserve, Math.max(0, m.ce - (book.reserve?.minimum ?? 0)))
      const p = {
        type: 'cast',
        actor: a.id,
        book: key,
        move: m.id,
        target: point || m.target === 'spot' ? undefined : m.target === 'self' ? a.id : t.id,
        at,
        prop: patch?.id,
      }
      const reason =
        (m.origin === 'patch' || m.target === 'held') && !patch
          ? m.target === 'held'
            ? 'Hold first'
            : 'Pour first'
          : !point && m.target !== 'spot' && !patch && gap > m.range
            ? 'Out of range'
            : ''
      list.push({
        name: m.name,
        tokens: m.tokens,
        ce: price,
        cmd: p,
        point,
        reason,
        detail:
          (m.dice ? m.dice[0] + 'd' + m.dice[1][a.grade] + ' · ' : '') +
          (m.target === 'held' ? 'held' : m.range + ' step' + (m.range === 1 ? '' : 's')),
      })
    }
    for (const p of patches)
      list.push({
        name: 'Set ' + book.name,
        tokens: '',
        cmd: { type: 'set', actor: a.id, prop: p.id },
        detail: s.width ? 'Material' : 'Spot ' + p.at,
      })
  }
  list.push({
    name: a.tool ? 'Tool strike' : 'Punch',
    tokens: 'S',
    reason: gap ? 'Close in' : '',
    detail: 'd' + a.punch + (a.tool ? ' + d' + rules.tools[a.tool.tier] : '') + ' · melee',
    cmd: { type: 'strike', actor: a.id, target: t.id },
  })
  if (a.prone)
    list.push({ name: 'Stand', tokens: rules.stand, cmd: { type: 'stand', actor: a.id }, detail: 'Get up' })
  if (held)
    list.push({
      name: 'Break free',
      tokens: findBook(held.scope).material.escape[held.phase],
      cmd: { type: 'escape', actor: a.id, prop: held.id },
      detail: held.phase,
    })
  for (const p of s.props.filter((p) => p.wall && distance(p, a) <= 1))
    list.push({
      name: 'Break wall',
      tokens: 'G',
      cmd: { type: 'tear', actor: a.id, prop: p.id },
      detail: s.width ? 'Material' : 'Spot ' + p.at,
    })
  for (const p of s.props.filter(
    (p) => p.phase === 'set' && p.owner === a.id && distance(p, a) <= (p.wall ? 1 : 0),
  ))
    list.push({
      name: 'Remelt',
      tokens: findBook(p.scope).material.remelt,
      cmd: { type: 'remelt', actor: a.id, prop: p.id },
      detail: s.width ? 'Material' : 'Spot ' + p.at,
    })
  if (a.curse && a.hp < a.hpMax && !a.used.includes('heal'))
    list.push({
      name: 'Regenerate',
      tokens: 'S',
      ce: 3,
      cmd: { type: 'heal', actor: a.id, target: a.id },
      detail: 'd' + a.punch + ' HP',
    })
  return list
    .filter(
      ({ cmd: c }) =>
        !untargeted ||
        !c.target ||
        c.type === 'heal' ||
        ['self', 'empty', 'point', 'spot'].includes(moveDef(c)?.target),
    )
    .map((item) => {
      const reason =
        item.reason || (value(item.tokens) > value(a.wallet) ? 'No tokens' : item.ce > a.ce ? 'Low CE' : '')
      return { ...item, reason }
    })
}
export const moveDef = (c) => findBook(c.book)?.moves.find((m) => m.id === c.move)
export function targets(s, c) {
  const m = moveDef(c)
  if (c.scene) return c.dc ? [s.cast[c.actor]] : []
  if (m?.target === 'spot') return Object.values(s.cast).filter((t) => t.at === c.at && !t.dead)
  if (m && !m.dice) return []
  return c.target ? [s.cast[c.target]] : []
}
export function diceFor(s, c) {
  const a = s.cast[c.actor],
    m = moveDef(c)
  if (c.type === 'heal') return [a.punch]
  if (c.type === 'custom' && !c.phase && !c.die && c.dc) return [20]
  if (c.type === 'custom') return c.phase ? [] : c.die ? [integer(c.die, 2, 100)] : []
  if (m) return m.dice ? Array(m.dice[0]).fill(m.dice[1][a.grade]) : []
  if (c.type === 'strike') return a.tool && !c.unarmed ? [a.punch, rules.tools[a.tool.tier]] : [a.punch]
  return []
}
export function needs(s, c, t, rolls = {}) {
  const a = s.cast[c.actor],
    dice = diceFor(s, c)
  if (!dice.length) return []
  if (c.type === 'custom' && !c.die && c.dc) return [{ key: 'check', sides: [20], count: 1 }]
  const auto = moveDef(c)?.test === 'auto' || c.type === 'heal' || c.auto
  const direct = (c.type === 'strike' && (c.unarmed || !a.tool?.ranged)) || !!moveDef(c)?.direct || !!c.direct
  const flags = meleeFlags(s, a, direct),
    hitMode = keepMode(flags)
  const list = []
  let dirty = false
  if (!auto) {
    list.push({ key: 'hit', sides: [20], count: hitMode ? 2 : 1, mode: hitMode })
    if (rolls.hit === undefined) return list
    const hitBonus = c.type === 'strike' && !c.unarmed ? a.tool?.hitBonus : moveDef(c)?.hitBonus
    const grade = attackGrade(a, t, roll([20], rolls.hit, flags), { direct, hitBonus })
    if (grade === 'confirm') list.push({ key: 'confirm', sides: [20], count: 1 })
    if (grade !== 'hit' && grade !== 'dirty') return list
    dirty = grade === 'dirty'
  }
  const mode = keepMode([
    dirty ? 'adv' : '',
    direct && c.type === 'strike' && (c.unarmed || !a.tool) && wavering(a) ? 'dis' : '',
  ])
  list.push({ key: 'damage', sides: dice, count: mode ? 2 : 1, mode })
  return list
}
export function randomDie(d) {
  const n = new Uint32Array(1)
  do {
    crypto.getRandomValues(n)
  } while (n[0] >= Math.floor(2 ** 32 / d) * d)
  return (n[0] % d) + 1
}
export function rollAll(s, c, random = randomDie) {
  const rolls = {}
  for (const t of targets(s, c)) {
    const row = (rolls[t.id] = {})
    for (let i = 0; i < 3; i++) {
      const spec = needs(s, c, t, row)[i]
      if (!spec) break
      const one = () => spec.sides.reduce((n, d) => n + random(d), 0)
      row[spec.key] = spec.count === 2 ? [one(), one()] : one()
    }
  }
  return rolls
}
function custom(s, c) {
  let motion
  const n = structuredClone(s),
    a = n.cast[c.actor],
    t = n.cast[c.target]
  check(c.title?.trim(), 'Describe the action first')
  if (n.width && !n.combat) cost(n, a, { ce: c.ce })
  else cost(n, a, c)
  if (c.direct) check(!c.lantern && c.objectId == null, 'Thrown props cannot Black Flash')
  if (n.width) {
    integer(c.push ?? 0, 0, 3)
    check(['', 'C', 'S', 'G'].includes(c.tokens ?? '') && !c.window, 'Invalid cost')
    integer(c.ce ?? 0, 0, 1000)
    integer(c.dc ?? 0, 0, 20)
    check(!(c.dc && c.die) && !(c.phase && (c.dc || c.die)), 'Choose a check or damage.')
    check(!c.operation || c.objectId != null, 'Choose an item.')
    check(!c.posture || ['up', 'down'].includes(c.posture), 'Unknown posture.')
    check(!c.aimKind || c.scene, 'Choose either a location or a figure.')
    check(!c.brace || (c.scene && c.objectId == null), 'Brace a door separately.')
    check(c.switchId == null || (c.scene && c.objectId == null), 'Switch a lamp separately.')
    if (!c.scene) {
      check(t && !t.dead && !t.hidden && visible(s, t.at), 'Select a revealed target.')
      check(!blocked(n, a.at, t.at), 'The path is blocked.')
    }
    if (c.objectId != null) {
      const o = n.objects[c.objectId]
      check(o && visible(n, source(o, a)) && reachable(n, a, o), 'Object out of reach.')
    }
  }
  if (c.direct) check(t && !distance(a, t), 'Direct attacks need an engaged target')
  if (c.lantern) {
    check(n.lantern === a.at, 'Move beside the lantern')
    n.lantern = null
    n.rubble = t.at
  }
  const failed = !c.phase && !c.die && c.dc && integer(c.rolls?.check, 1, 20) < integer(c.dc, 1, 20)
  const hit = failed
    ? { kind: 'miss', damage: 0 }
    : c.phase
      ? { kind: 'phase', damage: 0 }
      : c.die
        ? attack(
            a,
            t,
            { dice: diceFor(s, c), auto: c.auto, direct: c.direct, attackFlags: meleeFlags(s, a, c.direct) },
            c.rolls,
          )
        : { kind: 'effect', damage: 0 }
  if (c.scene) {
    check(
      !c.target && !c.die && !c.push && !c.direct && !c.phase,
      'Scene actions use a check, without attack damage.',
    )
    check(visible(n, c.at) && !blocked(n, a.at, c.at, true), 'Choose a visible spot with a clear path.')
    const tile = n.tiles[c.at]

    if (c.brace) {
      check(
        tile.kind === 'door' && tile.solid && gap(a.at, c.at, s.width) <= 1,
        'Stand beside a closed door to brace it.',
      )
      if (!failed) tile.braced = true
    }
    if (c.switchId != null) {
      const lamp = onFloor(n, c.at).find((o) => o.kind === 'lamp' && o.id === c.switchId)
      check(lamp && gap(a.at, c.at, n.width) <= 1, 'Move beside the lamp first.')
      if (!failed) lamp.off = !lamp.off
    }
    if (c.aimKind === 'area') {
      const group = areaFigures(n, c)
      if (!failed)
        for (const subject of group) {
          if (c.condition?.trim()) subject.conditions.push(c.condition.trim())
          if (c.posture) subject.prone = c.posture === 'down'
        }
    } else if (!failed && c.condition?.trim()) {
      if (c.aimKind === 'self' && a.at === c.at) a.conditions.push(c.condition.trim())
      else tile.note = c.condition.trim()
    }
    n.events.push({ ...hit, actor: a.id, at: c.at })
  } else land(n, a, t, hit)
  if (n.width && c.objectId != null) motion = transfer(n, a, c, hit)
  if (hit.kind !== 'miss' && hit.kind !== 'phase') {
    if (!c.scene && c.condition?.trim()) t.conditions.push(c.condition.trim())
    if (c.posture && c.aimKind !== 'area') {
      const subject = c.scene ? a : t
      check(
        ['down', 'up'].includes(c.posture) && (!c.scene || (c.aimKind === 'self' && a.at === c.at)),
        'Choose a figure or self for posture.',
      )
      subject.prone = c.posture === 'down'
    }
    if (c.push && n.width) push(n, a, t, integer(c.push, 0, 3))
    else if (c.push)
      t.at = Math.max(
        stage.min,
        Math.min(stage.max, t.at + (Math.sign(t.at - a.at) || 1) * integer(c.push, 0, 3)),
      )
  }
  settle(n)
  return { state: n, motion }
}
export function perform(s, c, rolls = {}, options = {}) {
  check(!s.winner, 'Fight over')
  const m = moveDef(c),
    a = s.cast[c.actor],
    target = s.cast[c.target]
  const command = { ...c, rolls: c.type === 'cast' ? rolls : rolls[c.scene ? c.actor : c.target] }
  if (s.width) {
    if (c.type === 'move') throw Error('Choose a route.')
    if (m?.range !== undefined) integer(c.at ?? target?.at, 0, s.tiles.length - 1)
    if (['point', 'empty', 'spot'].includes(m?.target)) {
      check(visible(s, c.at) && passable(s, c.at), 'Choose a visible open square.')
      check(
        !Object.values(s.cast).some((f) => f.at === c.at && f.hidden),
        'Review concealed occupants before resolving.',
      )
    }
    if (target && !c.scene && target !== a)
      check(visible(s, target.at) && !target.hidden, 'Reveal the target before acting.')
  } else if (c.type === 'move' || m?.range !== undefined)
    integer(c.to ?? c.at ?? target?.at, stage.min, stage.max)
  const { state: n, motion } = c.type === 'custom' ? custom(s, command) : { state: resolve(s, command) }
  if (n.width && c.target && n.cast[c.target]?.hidden) throw Error('Reveal the target before acting.')
  const events = n.events.slice(s.events.length).filter((e) => e.kind !== 'cue')
  const force = n.prompts.filter((p) => p.kind === 'impact')[
    s.prompts.filter((p) => p.kind === 'impact').length
  ]
  if (force && target && !options.hold) {
    const direction = Math.sign(target.at - a.at) || Math.sign(target.lane - a.lane) || (a.curse ? -1 : 1)
    const t = n.cast[target.id]
    if (force.prone) t.prone = true
    if (n.width) push(n, a, t, force.steps)
    else
      for (let i = 0; i < force.steps; i++) {
        const to = t.at + direction
        if (to < stage.min || to > stage.max || n.props.some((p) => p.wall && p.at === to)) break
        t.at = to
      }
    settle(n)
  }
  const title =
    m?.name ??
    c.title ??
    {
      strike: a.tool && !c.unarmed ? 'Tool strike' : 'Punch',
      move: 'Move',
      escape: 'Break free',
      tear: 'Break wall',
      stand: 'Stand',
      heal: 'Regenerate',
      set: 'Set material',
      remelt: 'Remelt',
    }[c.type]
  const cue = m?.cue ?? (c.lantern ? 'lantern' : (c.cue ?? c.type))
  const prop = s.props.find((o) => o.id === c.prop)
  const at =
    c.to ??
    (m?.target === 'source' ? c.source && s.cast[c.source].at : c.at) ??
    prop?.at ??
    target?.at ??
    a.at
  const point = !!c.scene || ['spot', 'empty', 'point'].includes(m?.target) || (!!prop && !target)
  const action = {
    title,
    cue,
    scene: !!c.scene,
    radius: c.aimKind === 'area' ? c.radius : undefined,
    check: !!c.dc,
    direct: c.type === 'strike' ? c.unarmed || !a.tool?.ranged : !!(m?.direct || c.direct),
    actor: a.id,
    target: c.target,
    at,
    point,
    origin: m?.origin ? prop?.at : undefined,
    travel: c.travel,
    impact: c.impact,
    color: c.color,
    size: c.size,
    ...motion,
    ...m?.visual,
    events,
    rolls,
    flash: events.some((e) => e.kind === 'flash'),
    round: s.round,
    force,
  }
  n.log.push(action)
  const teams = new Set(
    Object.values(n.cast)
      .filter((t) => t.hp > 0)
      .map((t) => t.team),
  )
  if (!n.width && teams.size < 2) n.winner = [...teams][0] ?? 'draw'
  return { state: n, action }
}
// Written example rolls are only for the separate opening replay.
export const opening = [
  [
    { type: 'cast', actor: 'a', book: 'fire', move: 'shot', target: 'c', at: 4 },
    { c: { hit: 16, damage: 7 } },
  ],
  [
    { type: 'cast', actor: 'a', book: 'fire', move: 'tap', target: 'c', at: 4 },
    { c: { hit: 13, damage: 4 } },
  ],
  [{ type: 'move', actor: 'a', to: 2 }],
  null,
  [{ type: 'move', actor: 'b', to: 4 }],
  [{ type: 'strike', actor: 'b', target: 'c' }, { c: { hit: 20, confirm: 15 } }],
  null,
  [{ type: 'move', actor: 'c', to: 4 }],
  [{ type: 'strike', actor: 'c', target: 'b' }, { b: { hit: 16, damage: 6 } }],
  null,
]

export function floor(key = 'annex', plan = plans[key]) {
  const world = building(key, plan)
  const s = scene(
    ...stage.cast.map((spec, i) => {
      const [x, y] = plan.spawns[i]
      return {
        ...fighter(spec),
        tool: spec.tool,
        width: world.width,
        at: cell(x, y, world.width),
        hidden: !!spec.curse,
        look: spec.look,
        color: spec.color,
      }
    }),
  )
  return Object.assign(s, world, { active: order[0], placeId: crypto.randomUUID() })
}
export function startCombat(s, rolls, participants = Object.keys(s.cast)) {
  const actors = Object.values(s.cast).filter((a) => a.hp && !a.hidden && participants.includes(a.id))
  check(!s.combat && actors.length, 'Choose participants before starting combat.')
  const queue = initiative(actors, rolls)
  check(queue.order?.length, 'Tie. Reroll ' + queue.reroll.map((id) => s.cast[id].name).join(' and ') + '.')
  return resolve(
    { ...s, active: null, combat: true, round: 1, roundClock:s.clock ?? 0, queue: queue.order, initiativeRolls: { ...rolls }, joining: [], outside: {} },
    { type: 'start', actor: queue.order[0] },
  )
}
export function joinCombat(s, id, roll) {
  const a = s.cast[id]
  check(s.combat && a?.hp && !a.hidden && !s.queue.includes(id) && !s.joining?.includes(id),
    'Choose a visible newcomer.')
  const joining = [...(s.joining ?? []), id]
  const initiativeRolls = { ...s.initiativeRolls, [id]: integer(roll, 1, 20) }
  check(s.initiativeRolls, 'This older combat has no saved rolls. Restart initiative to add a participant.')
  const next = initiative([...s.queue, ...joining].map((k) => s.cast[k]), initiativeRolls)
  check(next.order, 'Tie. Reroll the newcomer.')
  return { ...s, joining, initiativeRolls }
}
export function nextTurn(s, bank) {
  const n = resolve(s, { type: 'end', actor: s.active, bank })
  const remaining = n.queue.slice(n.queue.indexOf(s.active) + 1)
  let id = remaining.find((k) => n.cast[k].hp > 0)
  if (!id) {
    n.round++
    // Two encounters can finish the same round at different table times.
    // Advancing the second must not grant everybody another movement budget.
    n.roundClock = (n.roundClock ?? n.clock ?? 0) + 1
    if (n.roundClock > (n.clock ?? 0)) {
      n.clock = n.roundClock
      n.outside = {}
    }
    if (n.joining?.length) {
      n.queue = initiative([...n.queue, ...n.joining].map((k) => n.cast[k]), n.initiativeRolls).order
      n.joining = []
    }
    id = n.queue.find((k) => n.cast[k].hp > 0)
  }
  return id ? resolve(n, { type: 'start', actor: id }) : { ...n, combat: false, active: s.active }
}

export function scenePlan(s, title, at = active(s).at, extra = {}) {
  const a = active(s)
  return {
    name: title,
    reason:
      'Scene action · ' +
      (at === a.at ? 'Self' : gap(a.at, at, s.width) * 5 + ' ft away') +
      ' · Adjust the check or add a condition if needed.',
    cmd: {
      type: 'custom',
      actor: a.id,
      scene: true,
      aimKind:
        at === a.at
          ? 'self'
          : s.tiles[at]?.kind === 'wall'
            ? 'wall'
            : onFloor(s, at).length
              ? 'object'
              : 'square',
      title,
      at,
      tokens: 'C',
      ce: 0,
      die: 0,
      dc: 0,
      travel: 'ground',
      impact: 'ring',
      color: '#89dfcd',
      ...extra,
    },
  }
}
export function ruling(s, text, target, selected, focus) {
  const a = active(s),
    words = text.toLowerCase()
  const t =
    Object.values(s.cast).find((t) => t.id !== a.id && !t.hidden && words.includes(t.name.toLowerCase())) ??
    s.cast[target]
  const material = /wall|concrete|plaster/.test(words)
  if (material && !/throw|toss|hurl|inspect|listen|search|lean|study|examine/.test(words))
    return { wall: true, reinforced: !/drywall|plaster|thin/.test(words) }
  const subject = words.split(/ at | toward | onto /)[0]
  const kind = /book|novel/.test(subject)
    ? 'book'
    : /stone|rock|pebble/.test(subject)
      ? 'rock'
      : /lantern/.test(subject)
        ? 'lamp'
        : portable.find((k) => subject.includes(k))
  const fire = /flame|fire|burn|ignit/.test(words),
    electric = /electric|lightning|thunder/.test(words)
  const thrown = /throw|toss|hurl|fling|threw|chuck/.test(words)
  const wedge = /wedge|prop .*open/.test(words) && /door/.test(words)
  const take = !thrown && !wedge && !!kind && /pick up|grab|take |carry /.test(words)
  const drop = !thrown && (!!kind || /drop it|put it down/.test(words)) && /drop |put (it )?down/.test(words)
  const item =
    thrown || wedge || take || drop
      ? s.objects
          .filter(
            (o) =>
              reachable(s, a, o) &&
              visible(s, source(o, a)) &&
              (!kind || o.kind === kind || noun(o) === kind) &&
              (!take || !o.carrier) &&
              (!drop || o.carrier),
          )
          .sort(
            (p, q) =>
              Number(q.id === selected) - Number(p.id === selected) ||
              Number(!!q.carrier) - Number(!!p.carrier) ||
              gap(a.at, source(p, a), s.width) - gap(a.at, source(q, a), s.width),
          )[0]
      : null
  if (thrown || take || wedge || drop) {
    if (!item) return { error: 'No matching object within reach. Move beside one or choose another action.' }
    if (!thrown) {
      const op = wedge ? 'wedge' : take ? 'take' : 'drop'
      const at = wedge
        ? s.tiles.find(
            (t) =>
              t.kind === 'door' &&
              !t.solid &&
              gap(a.at, t.at, s.width) <= 1 &&
              visible(s, t.at) &&
              (s.tiles[focus]?.kind !== 'door' || t.at === focus),
          )?.at
        : take
          ? item.at
          : a.at
      if (at == null) return { error: 'Stand beside an open door.' }
      return transferPlan(s, item, op, at)
    }
  }
  const melee = /punch|kick|slam|slash|strike|shove/.test(words)
  const valid = t && !t.hidden && t.hp && t.id !== a.id && visible(s, t.at)
  if (
    thrown &&
    (!valid ||
      /floor|ground|square|corner|hall|door|wall|spot|at (the |a )?(desk|shelf|chair|crate|lamp|plant)/.test(
        words,
      ))
  ) {
    return {
      ...scenePlan(s, text, a.at, {
        tokens: 'S',
        aimKind: 'square',
        objectId: item.id,
        travel: 'throw',
        impact: 'shards',
      }),
      aim: true,
    }
  }
  if (!thrown && !melee && !fire && !electric && !/swarm|orb|bolt|blast/.test(words)) {
    const brace = /brace|barricade|jam/.test(words) && /door/.test(words)
    const noun = words.match(/door|shelf|desk|chair|lamp|wall|crate|rock|book/)?.[0]
    const places = s.tiles
      .filter(
        (o) =>
          visible(s, o.at) &&
          !blocked(s, a.at, o.at, true) &&
          noun &&
          (o.kind === noun ||
            s.objects.some(
              (p) =>
                (p.count || (p.kind === 'shelf' && !p.removed)) &&
                p.at === o.at &&
                (p.kind === noun || (noun === 'book' && p.kind === 'shelf')),
            )),
      )
      .sort(
        (x, y) =>
          Number(y.at === focus) - Number(x.at === focus) ||
          gap(x.at, a.at, s.width) - gap(y.at, a.at, s.width),
      )
    if (!noun && t && valid && words.includes(t.name.toLowerCase())) return maneuver(s, text, t)
    const at = places[0]?.at ?? a.at
    if (noun === 'lamp' && places.length && /switch|turn|extinguish/.test(words)) {
      return scenePlan(s, text, at, { switchId: onFloor(s, at).find((o) => o.kind === 'lamp').id })
    }
    if (brace && (!places.length || gap(a.at, at, s.width) > 1))
      return { error: 'Move beside the closed door you want to brace.' }
    const plan = scenePlan(s, text, at, {
      brace,
      condition: brace ? 'Braced' : '',
      dc: /attempt|try|balance|sneak/.test(words) ? 12 : 0,
    })
    if (!noun && !brace) plan.reason = 'Manual cue · pick who or what changes, or keep this as narration.'
    if (noun && !places.length) plan.reason = 'No visible ' + noun + ' here. This is a manual scene cue only.'
    if (noun === 'shelf' && places.length)
      plan.reason += ' Shelf holds ' + onFloor(s, at).find((o) => o.kind === 'shelf').count + ' books.'
    return plan
  }
  if (!valid) return { aim: true, name: text, attack: true, text }
  const direct = !thrown && !fire && !electric && /punch|kick|slam|slash|strike|shove/.test(words)
  const phase = /pass(es)? through|phase|immune|no effect/.test(words)
  const weak = /resist|ineffective|barely|not very|weak against|little damage/.test(words)
  const kindName = item?.kind === 'shelf' ? 'book' : item?.kind
  const cmd = {
    actor: a.id,
    target: t.id,
    type: 'custom',
    title: text,
    tokens: 'S',
    ce: fire || electric ? 2 : thrown && t.curse && !phase ? 1 : 0,
    travel: thrown ? 'throw' : direct ? 'dash' : electric ? 'beam' : /swarm/.test(words) ? 'swarm' : 'orb',
    impact: fire
      ? 'fire'
      : electric
        ? 'lightning'
        : /slash/.test(words)
          ? 'slash'
          : thrown
            ? 'shards'
            : 'impact',
    color: fire ? '#ff8229' : electric ? '#8ddaff' : thrown ? '#c7ae91' : '#91dffc',
    direct,
    phase,
    objectId: item?.id,
    die: phase ? 0 : weak ? Math.ceil(a.punch / 2) : a.punch,
    push: /shove|knock back|push/.test(words) ? 1 : 0,
  }
  return {
    cmd,
    name:
      (kindName
        ? 'Throw ' + kindName
        : direct
          ? 'Melee'
          : fire
            ? 'Flame'
            : electric
              ? 'Lightning'
              : 'Improvised action') +
      ' → ' +
      t.name,
    reason: phase
      ? 'Passes through on contact. No damage.'
      : (thrown && t.curse ? 'Suggest 1 CE to reinforce the object against a curse. ' : '') +
        (weak
          ? 'Resistance halves the proposed die.'
          : direct
            ? 'Direct hit can trigger Black Flash.'
            : 'Uses the attacker’s grade die as a starting point.'),
  }
}

export function transferPlan(s, item, operation, at) {
  const title = operation[0].toUpperCase() + operation.slice(1) + ' ' + noun(item)
  const plan = scenePlan(s, title, at, {
    operation,
    objectId: item.id,
    aimKind: 'object',
    tokens: operation === 'throw' ? 'S' : 'C',
    travel: 'throw',
    impact: operation === 'throw' ? 'shards' : 'ring',
  })
  plan.reason = active(s).name + ' · ' + title + ' · ' + gap(active(s).at, at, s.width) * 5 + ' ft'
  return plan
}
export function maneuver(s, title, t) {
  return {
    name: title,
    reason: 'Manual maneuver · edit what changes on success.',
    cmd: {
      type: 'custom',
      actor: s.active,
      target: t.id,
      title,
      tokens: 'C',
      ce: 0,
      die: 0,
      dc: 0,
      travel: 'ground',
      impact: 'ring',
    },
  }
}

export function areaFigures(s, c) {
  const radius = integer(c.radius, 1, 6)
  return Object.values(s.cast).filter(
    (t) =>
      !t.hidden &&
      !t.dead &&
      visible(s, t.at) &&
      gap(c.at, t.at, s.width) <= radius &&
      !blocked(s, c.at, t.at),
  )
}

// Presets keep mechanics, never a former figure ID, position, object, roll or target.
export function shortcut(c) {
  const {
    title,
    tokens,
    ce,
    die,
    dc,
    condition,
    posture,
    push,
    phase,
    direct,
    travel,
    impact,
    color,
    radius,
  } = c
  return {
    title,
    tokens,
    ce,
    die,
    dc,
    condition,
    posture,
    push,
    phase,
    direct,
    travel,
    impact,
    color,
    radius,
    actor: c.actor,
    aim: c.scene ? (['self', 'area'].includes(c.aimKind) ? c.aimKind : 'square') : 'figure',
  }
}
