import { library } from '../content/techniques.mjs'
import { validate } from './format.mjs'
import { integer, check, attack, distance, sensed, wavering } from './rules.mjs'
import { actor, blocked, cost, land, settle, reduceBasic, meleeFlags } from './encounter.mjs'

function useReserve(a, book, move, requested) {
  const units = a.resources.filter((r) => r.scope === book.id).sort((x, y) => x.expires - y.expires)
  const limit = book.reserve ? Math.max(0, move.ce - book.reserve.minimum) : 0
  const available = units.reduce((sum, r) => sum + r.amount, 0)
  const used = integer(requested ?? Math.min(available, limit), 0, Math.min(available, limit))
  let left = used
  for (const r of units) {
    const n = Math.min(left, r.amount)
    r.amount -= n
    left -= n
  }
  a.resources = a.resources.filter((r) => r.amount)
  return move.ce - used
}
function drain(a, t, book, n) {
  if (!sensed(t)) return
  const lost = Math.min(n, t.ce)
  t.ce -= lost
  const reserve = book.reserve
  if (!reserve || a.team === t.team || !lost) return
  const stored = a.resources.filter((r) => r.scope === book.id).reduce((sum, r) => sum + r.amount, 0)
  const amount = Math.min(lost, a.ceMax - stored)
  if (amount > 0)
    a.resources.push({ scope: book.id, key: reserve.key, amount, expires: a.turn + reserve.lifetime })
}
// A wall occupies an otherwise inaccessible spot. Touch it from either boundary.
function touches(a, p) {
  return distance(a, p) <= (p.wall ? 1 : 0)
}
function matAction(s, a, c, books) {
  const p = s.props.find((x) => x.id === c.prop)
  check(p && p.phase, 'Unknown material')
  const m = books.find((b) => b.id === p.scope)?.material
  check(m, 'Unknown definition')
  switch (c.type) {
    case 'set':
      check(a.id === p.owner && p.phase === 'liquid', 'Cannot set')
      cost(s, a, {})
      p.phase = 'set'
      break
    case 'remelt':
      check(a.id === p.owner && p.phase === 'set' && touches(a, p) && !wavering(a), 'Must touch with CE')
      capacity(s, a, p.scope, m)
      cost(s, a, { tokens: m.remelt })
      p.phase = 'liquid'
      p.wall = false
      break
    case 'escape':
      check(p.held === a.id, 'Not held')
      cost(s, a, { tokens: m.escape[p.phase] })
      delete p.held
      break
    case 'tear':
      check(p.phase === 'set' && (touches(a, p) || p.held === a.id), 'Cannot tear')
      cost(s, a, { tokens: m.tear })
      s.props = s.props.filter((x) => x !== p)
      break
    case 'impact':
      if (p.phase === 'set' && integer(c.damage) >= m.breakAt) s.props = s.props.filter((x) => x !== p)
      break
  }
}
function capacity(s, a, id, m) {
  const count = s.props.filter((p) => p.scope === id && p.owner === a.id && p.phase === 'liquid').length
  check(count < m.cap[a.grade], 'At capacity')
}
function cast(s, a, c, books) {
  const book = books.find((b) => b.id === c.book)
  check(book && a.grants.includes(book.id), 'Missing grant')
  validate(book)
  const move = book.moves.find((m) => m.id === c.move)
  check(move && !a.burnout && !wavering(a), 'Move unavailable')
  if (move.window)
    check(c.window === move.window && c.source === s.active && c.against === a.id, 'Wrong trigger')
  const own = s.props.filter((p) => p.scope === book.id && p.owner === a.id && p.phase === 'liquid')
  const patch = own.find((p) => p.id === c.prop)
  let targets = [],
    at
  if (['point', 'empty', 'spot'].includes(move.target)) {
    at = integer(c.at, -10000, 10000)
    const occupants = Object.values(s.cast).filter((t) => t.at === at && !t.dead)
    if (move.target === 'empty') check(!occupants.length && !s.props.some((p) => p.at === at), 'Occupied')
    if (move.target === 'spot') targets = occupants
  } else {
    const t = actor(s, move.target === 'source' ? c.source : move.target === 'self' ? a.id : c.target)
    check(!t.dead && (!move.requiresCE || sensed(t)), 'Invalid target')
    if (move.target === 'held') check(patch?.held === t.id, 'Need liquid hold')
    targets = [t]
    at = t.at
  }
  const origin = move.origin === 'patch' || (move.origin === 'either' && c.prop) ? patch : a
  check(origin, 'Need a liquid patch')
  if (move.range !== undefined) {
    check(distance(origin, { at }) <= move.range, 'Out of range')
    check(!blocked(s, origin.at, at), 'Blocked')
  }
  cost(s, a, { ...move, ce: useReserve(a, book, move, c.use) })
  for (const t of targets) {
    if (move.dice) {
      const [count, ladder] = move.dice
      const hit = attack(
        a,
        t,
        {
          auto: move.test === 'auto',
          dice: Array(count).fill(ladder[a.grade]),
          direct: move.direct,
          hitBonus: move.hitBonus,
          bonus: move.bonus,
          fixed: move.fixed,
          attackFlags: [...(c.attackFlags ?? []), ...meleeFlags(s, a, move.direct)],
          damageFlags: c.damageFlags,
        },
        c.rolls?.[t.id],
      )
      land(s, a, t, hit, move.physical)
      if (hit.kind === 'miss') continue
    }
    for (const e of move.steps) {
      if (e.op === 'drain') drain(a, t, book, e.amount)
      if (e.op === 'hold') {
        check(!patch.held, 'Already holding someone')
        patch.held = t.id
      }
      if (e.op === 'scale')
        s.prompts.push({ kind: 'modifyIncoming', target: t.id, factor: e.factor, source: c.source })
    }
  }
  for (const e of move.steps) {
    if (e.op === 'place') {
      const m = book.material
      if (e.phase === 'liquid') capacity(s, a, book.id, m)
      s.props.push({
        id: 'p' + ++s.serial,
        owner: a.id,
        width: s.width,
        scope: book.id,
        at,
        reach: m.reach,
        releaseOnEmpty: m.releaseOnEmpty,
        exitCost: m.exitCost,
        attractedToCE: m.attractedToCE,
        holdPenalty: m.holdPenalty,
        phase: e.phase,
        wall: !!e.wall,
      })
    }
    if (e.op === 'clear')
      s.props = s.props.filter((p) => p.at !== at || !p.tags?.some((tag) => e.tags.includes(tag)))
  }
  s.events.push({ kind: 'cue', actor: a.id, at, cue: move.cue, visual: move.visual })
}

// Trusted host commands only. The DM supplies reaction facts at this gate.
export function resolve(state, command, books = library) {
  const s = structuredClone(state)
  const a = actor(s, command.actor)
  switch (command.type) {
    case 'cast':
      cast(s, a, command, books)
      break
    case 'set':
    case 'remelt':
    case 'escape':
    case 'tear':
    case 'impact':
      matAction(s, a, command, books)
      break
    default:
      reduceBasic(s, a, command)
  }
  settle(s)
  return s
}
