import { rules as R } from '../content/rules.mjs'
import {
  check,
  integer,
  impact,
  pay,
  trade,
  value,
  attack,
  toolStrike,
  roll,
  wavering,
  distance,
} from './rules.mjs'

export function scene(...actors) {
  const cast = Object.fromEntries(actors.map((a) => [a.id, structuredClone(a)]))
  check(Object.keys(cast).length === actors.length, 'Duplicate actor')
  return { cast, active: null, props: [], serial: 0, prompts: [], events: [] }
}
export function actor(s, id) {
  check(Object.hasOwn(s.cast, id), 'Unknown actor')
  return s.cast[id]
}
export function available(a) {
  check(a.hp > 0 && !a.dead, 'Actor is down')
}
export function settle(s) {
  for (const p of s.props) {
    const owner = p.owner && actor(s, p.owner)
    if (
      owner &&
      p.phase === 'liquid' &&
      ((p.releaseOnEmpty && wavering(owner)) || distance(owner, p) > p.reach)
    )
      p.phase = 'set'
  }
  for (const a of Object.values(s.cast)) {
    if (wavering(a)) a.effects = a.effects.filter((e) => !e.sustained)
  }
}
export function spend(a, amount) {
  integer(amount)
  if (!amount) return
  check(a.ce !== null && a.ce >= amount, 'Not enough CE')
  a.ce -= amount
}
export function cost(s, a, { tokens = '', ce = 0, window, once, heavy = false }) {
  available(a)
  if (window) {
    check(s.active !== a.id && s.active !== null, 'Outside reaction window')
    for (const t of tokens) {
      check(a.bank.includes(t), 'Missing banked token')
      a.bank = a.bank.replace(t, '')
    }
  } else {
    check(s.active === a.id, 'Not your turn')
    a.wallet = pay(a.wallet, tokens)
  }
  for (const key of [once, heavy && 'heavy'].filter(Boolean)) {
    check(!a.used.includes(key), 'Already used this turn')
    a.used.push(key)
  }
  spend(a, ce)
}
export function blocked(s, from, to, touch = false) {
  if (s.width) {
    const w = s.width,
      x = from % w,
      y = Math.floor(from / w),
      dx = (to % w) - x,
      dy = Math.floor(to / w) - y
    const solid = (k) => s.tiles[k].solid || s.props.some((p) => p.wall && p.at === k)
    let last = from
    const count = Math.max(Math.abs(dx), Math.abs(dy)) * 3
    for (let j = 1; j <= count; j++) {
      const k = Math.round(x + (dx * j) / count) + w * Math.round(y + (dy * j) / count)
      if (k === last) continue
      if (solid(k) && !(touch && k === to)) return true
      if (
        k % w !== last % w &&
        Math.floor(k / w) !== Math.floor(last / w) &&
        (solid(last + Math.sign(dx)) || solid(last + Math.sign(dy) * w))
      )
        return true
      last = k
    }
    return false
  }
  return s.props.some((p) => p.wall && (p.at - from) * (p.at - to) < 0)
}
export function injure(s, t, n) {
  integer(n)
  check(!t.dead, 'Already dead')
  if (!n) return
  if (t.hp <= 0 || t.hp - n <= -t.hpMax) t.dead = true
  else if (t.hp <= n && t.mind >= R.brink && !t.curse && t.ceMax !== null && !t.awakened) {
    s.prompts.push({ kind: 'brink', actor: t.id, dc: t.dc })
  }
  t.hp = Math.max(0, t.hp - n)
}
export function land(s, a, t, result, physical = false) {
  const { kind } = result
  let damage = result.damage
  const i = s.prompts.findIndex((p) => p.kind === 'modifyIncoming' && p.target === t.id && p.source === a.id)
  if (i >= 0) {
    const [effect] = s.prompts.splice(i, 1)
    damage = Math.floor(damage * effect.factor)
  }
  if (kind === 'flash') {
    a.zone = Math.min(R.flash.depth, a.zone + 1)
    a.flashed = true
    a.quiet = 0
    a.burnout = 0
    a.ce = Math.min(a.ceMax, a.ce + Math.ceil(a.ceMax / R.flash.refund))
  }
  if (!damage && !t.hp && !['miss', 'effect'].includes(kind)) t.dead = true
  else injure(s, t, damage)
  const force = impact(damage, physical, t.focus === 'domain' || t.focus === 'finisher')
  if (force.dc || force.steps) s.prompts.push({ kind: 'impact', actor: t.id, ...force, wallDie: a.punch })
  s.events.push({ actor: a.id, target: t.id, kind, damage })
}
function start(s, a, drop = []) {
  check(!s.active && !a.dead, 'Cannot start turn')
  s.active = a.id
  a.turn++
  a.bank = ''
  a.wallet = a.tokens
  a.used = []
  a.flashed = false
  a.effects = a.effects.filter((e) => !drop.includes(e.id))
  for (const effect of [...a.effects]) {
    if (!effect.sustained || !a.effects.includes(effect)) continue
    if (a.ce < effect.ce) a.effects = a.effects.filter((e) => e !== effect)
    else spend(a, effect.ce)
    settle(s)
  }
}
function end(s, a, bank) {
  check(s.active === a.id, 'Not your turn')
  s.prompts = s.prompts.filter((p) => p.kind !== 'modifyIncoming' || p.source !== a.id)
  a.bank = a.hp > 0 ? trade(a.wallet, bank ?? a.wallet) : ''
  a.wallet = ''
  if (a.zone && !a.flashed && ++a.quiet >= R.flash.quiet) a.zone = 0
  a.resources = a.resources.filter((r) => r.expires > a.turn)
  a.burnout = Math.max(0, a.burnout - 1)
  s.active = null
}
function heal(s, a, t, c) {
  const mode = a.curse ? 'regen' : a === t ? 'self' : 'output'
  check(!t.dead && (a.curse ? a === t : a.rct && (a === t || a.rct === 'output')), 'Cannot heal')
  const [tokens, ce, count] = R.healing[mode]
  cost(s, a, { tokens, ce, once: 'heal' })
  const dice = Array(count).fill(a.curse ? a.punch : R.punch[a.grade])
  if (a !== t && t.curse) {
    const hit = attack(a, t, { dice }, c.rolls)
    land(s, a, t, { ...hit, damage: hit.damage * R.outputDamage })
  } else t.hp = Math.min(t.hpMax, t.hp + roll(dice, c.rolls.damage))
}
export function meleeFlags(s, a, direct) {
  return direct ? s.props.filter((p) => p.held === a.id && p.holdPenalty).map((p) => p.holdPenalty) : []
}
function basic(s, a, c) {
  const t = actor(s, c.target)
  const tool = c.unarmed ? undefined : a.tool
  check(a !== t && !t.dead, 'Invalid target')
  check(distance(a, t) <= (tool?.reach ?? 0), 'Out of reach')
  check(!blocked(s, a.at, t.at), 'Blocked')
  const reactive = !!c.window
  if (reactive) check(['before', 'miss'].includes(c.window) && c.source === s.active, 'Invalid window')
  cost(s, a, {
    tokens: reactive ? (c.window === 'before' ? 'G' : 'S') : s.width && !s.combat ? '' : R.strike,
    window: c.window,
  })
  const flags = [...(c.attackFlags ?? [])]
  flags.push(...meleeFlags(s, a, !tool?.ranged))
  const hit = toolStrike(a, t, tool, c.rolls, {
    hitBonus: tool?.hitBonus ?? 0,
    attackFlags: flags,
    damageFlags: c.damageFlags,
  })
  land(s, a, t, hit, !tool?.ranged)
}
export function reduceBasic(s, a, c) {
  switch (c.type) {
    case 'start':
      return start(s, a, c.drop)
    case 'end':
      return end(s, a, c.bank)
    case 'strike':
      return basic(s, a, c)
    case 'swap':
      cost(s, a, { tokens: R.swap })
      check(c.slot === null || a.inventory?.[c.slot], 'Missing tool')
      a.tool = c.slot === null ? null : a.inventory[c.slot]
      return
    case 'heal':
      return heal(s, a, actor(s, c.target), c)
    case 'stand':
      check(a.prone, 'Already standing')
      cost(s, a, { tokens: R.stand })
      a.prone = false
      return
    case 'move': {
      const to = integer(c.to, -10000, 10000)
      check(Math.abs(to - a.at) <= a.speed && to !== a.at, 'Invalid step')
      check(!s.props.some((p) => p.held === a.id), 'Held')
      const between = (p) => (p.at - a.at) * (p.at - to) <= 0
      check(!s.props.some((p) => p.wall && between(p)), 'Blocked')
      const surface = s.props.find(
        (p) =>
          p.phase === 'liquid' &&
          p.exitCost &&
          p.at === a.at &&
          p.owner !== a.id &&
          (!p.attractedToCE || a.ceMax !== null),
      )
      cost(s, a, { tokens: R.move + (surface?.exitCost ?? '') })
      for (const other of Object.values(s.cast)) {
        if (other.hp > 0 && other.bank.includes('S') && (other.at - a.at) * (other.at - to) < 0)
          s.prompts.push({ kind: 'passing', actor: other.id, target: a.id })
      }
      a.at = to
      return
    }
    case 'breathe':
      check(
        a.ceMax !== null && a.ce < a.ceMax / R.breather && value(a.wallet) === value(a.tokens),
        'Cannot take breather',
      )
      cost(s, a, { tokens: a.wallet })
      a.ce += Math.ceil(a.ceMax / R.breather)
      return end(s, a)
    default:
      throw new Error('Unknown action')
  }
}
