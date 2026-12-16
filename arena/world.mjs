import { check } from '../core/rules.mjs'
import { cost, spend, settle } from '../core/encounter.mjs'
import { passable, walk, gap, speed } from './court.mjs'
import { held, remove } from './objects.mjs'
import { party, perceive, placeId, samePlace, sight } from './seats.mjs'

// Only use this with a newly instantiated template, never a visited location.
export function destination(fresh) {
  const s = structuredClone(fresh)
  for (const a of party(s)) {
    check(!held(s, a.id).length, 'Assign starting inventory before travel.')
    delete s.cast[a.id]
  }
  s.active = null
  return s
}

// DM selects exact entry squares. No repacking figures or inferring exits.
export function transferParty(source, target, entries) {
  check(
    placeId(source) !== placeId(target) && Object.keys(entries).length,
    'Choose a different destination and travelers.',
  )
  const from = structuredClone(source),
    to = structuredClone(target)
  const travelers = new Set(party(from).map((a) => a.id))
  for (const [id, at] of Object.entries(entries)) {
    check(travelers.has(id) && !Object.hasOwn(to.cast, id), 'Missing traveler or duplicate character.')
    check(
      !from.combat || (!from.queue.includes(id) && !from.joining?.includes(id)),
      'Resolve departure from initiative first.',
    )
    check(
      !from.props.some((p) => p.held === id || p.owner === id) &&
        !from.prompts.some((p) => [p.actor, p.target, p.source].includes(id)),
      'Resolve local effects before leaving.',
    )
    check(
      Number.isInteger(at) && passable(to, at) && !Object.values(to.cast).some((a) => a.at === at),
      'Choose an unoccupied arrival square.',
    )
    to.cast[id] = {
      ...from.cast[id],
      seatOrigin: from.cast[id].seatOrigin ?? placeId(from),
      at,
      width: to.width,
    }
    if (from.outside?.[id] != null) {
      to.outside ??= {}
      to.outside[id] = from.outside[id]
      delete from.outside[id]
    } else if (to.outside) delete to.outside[id]
    delete from.cast[id]
    for (const item of held(from, id)) {
      // Object slots and wedge IDs are local. Preserve provenance across transfers.
      const origin = item.origin ?? { place: placeId(source), uid: item.uid }
      to.objects.push({ ...item, origin, uid: ++to.sequence, id: to.objects.length })
      remove(from, item)
    }
    if (!to.active) to.active = id
  }
  if (!from.cast[from.active]) from.active = party(from).find((a) => !a.hidden)?.id ?? null
  return { from, to: perceive(to) }
}

// Private prompt only. The DM decides hostility, surprise and initiative.
export function encounterHint(s) {
  if (s.combat) return ''
  let nearest
  for (const actor of party(s)) {
    if (actor.hidden || !actor.hp) continue
    for (const other of Object.values(s.cast)) {
      if (other.team === actor.team || !other.hp || !sight(s, actor.at, other.at)) continue
      const distance = gap(actor.at, other.at, s.width)
      if (distance > speed(s, other) || distance >= (nearest?.distance ?? Infinity)) continue
      nearest = { actor, other, distance }
    }
  }
  if (!nearest) return ''
  const { actor, other, distance } = nearest
  const surprise = other.hidden || !s.sees?.[actor.id]?.includes(s.tiles[other.at].room)
  return (
    'DM · ' +
    other.name +
    ' is ' +
    distance * 5 +
    ' ft from ' +
    actor.name +
    '. ' +
    (surprise
      ? 'Check for a surprise action before initiative.'
      : 'Consider initiative if either side engages.')
  )
}

// Advice for the DM, never applied until the stop ruling is accepted.
export function overrun(route) {
  const { state: s, action } = route.result
  const actor = s.cast[action.actor]
  let steps = 0
  const notes = []
  const limit = action.path.length >= 4 ? 2 : 1
  for (const k of route.remaining.slice(1, 1 + limit)) {
    if (!passable(s, k) || Object.values(s.cast).some((a) => a.id !== actor.id && a.at === k)) {
      notes.push('The next square is blocked. Decide how the runner stops.')
      break
    }
    steps++
    const near = Object.values(s.cast).find(
      (a) => a.hp && a.team !== actor.team && !a.hidden && gap(a.at, k, s.width) <= 1,
    )
    if (near) notes.push('Within reach of ' + near.name + '. No automatic hit.')
    const slick = s.props.some((p) => p.at === k && p.phase === 'liquid')
    if (slick) notes.push('Liquid underfoot. Consider a fall.')
    if (near || slick) break
  }
  return {
    steps,
    reason:
      notes.join(' ') || (steps ? 'Clear ground ahead. Allow for momentum.' : 'No further declared steps.'),
  }
}

// Only inspect a prefix. A blocked or hidden step after discovery must not
// invalidate or disclose anything about the portion already traveled.
export function traceRoute(
  state,
  actor,
  path,
  { intent = 'cautious', openDoors = false, notice, timed = false } = {},
) {
  check(
    ['cautious', 'committed'].includes(intent) && Array.isArray(path) && path.length > 1,
    'Check route intent.',
  )
  const seen = new Set(perceive(state).sees[actor])
  let result
  for (let i = 1; i < path.length; i++) {
    result = walk(state, actor, path.slice(0, i + 1), { openDoors, timed })
    const next = perceive(result.state, result.action)
    const discovery = next.sees[actor]?.some((r) => !seen.has(r)) || notice?.(next, path[i])
    result.state = next
    if (discovery)
      return { result, remaining: path.slice(i), decision: intent === 'committed' ? 'ruling' : 'stop' }
  }
  return { result, remaining: [], decision: 'arrived' }
}

// The DM decides perception, feasibility, costs and the outcome. Only the
// revision-checked commit can spend resources. A late declaration invalidates
// any earlier review, including one made by a slow assistant.
export function resolution(book, previous, intent) {
  const revision = book.revision
  const id = crypto.randomUUID()
  const attempts = new Map()
  const remote = new Map()
  for (const floor of book.liveFloors ?? []) {
    for (const a of party(floor)) if (!previous.s.cast[a.id]) remote.set(a.id, floor)
  }
  let version = 0,
    closed = false
  function live() {
    check(!closed && revision === book.revision, 'Outcome already resolved or table changed.')
  }
  return {
    intercept(id, action) {
      live()
      const a = previous.s.cast[id] ?? remote.get(id)?.cast[id]
      check(a?.hp && !a.hidden && typeof action === 'string' && action.trim(), 'Check interceptor.')
      attempts.set(id, action.trim())
      version++
    },
    review() {
      live()
      return {
        id,
        revision,
        version,
        intent,
        attempts: [...attempts].map(([id, action]) => ({ id, action })),
      }
    },
    approve(review, rulings, resolve, title = intent) {
      live()
      check(
        review.id === id && review.revision === revision && review.version === version,
        'Review the new interception.',
      )
      let s = structuredClone(previous.s)
      const departures = new Map()
      for (const id of attempts.keys()) {
        const ruling = rulings[id]
        check(typeof ruling?.allowed === 'boolean', 'Rule on every interception.')
        if (!ruling.allowed) continue
        check(ruling.perceived && ruling.reachable, 'Confirm perception and reach.')
        const { tokens = '', ce = 0 } = ruling
        if (remote.has(id)) {
          const origin = remote.get(id)
          const key = placeId(origin)
          check(Number.isInteger(ruling.entry), 'Choose an open arrival square for the interceptor.')
          const { from, to } = transferParty(departures.get(key) ?? origin, s, { [id]: ruling.entry })
          departures.set(key, from)
          s = to
        }
        const a = s.cast[id]
        if (tokens) cost(s, a, { tokens, ce, window: id !== s.active })
        else spend(a, ce)
      }
      settle(s)
      const result = resolve(s, structuredClone(rulings))
      check(result && !result.then && samePlace(previous.s, result.state ?? result), 'Resolve on this floor.')
      live()
      check(version === review.version, 'Review the new interception.')
      const view = book.commit(previous, result, title, revision, departures)
      closed = true
      return view
    },
    cancel() {
      closed = true
    },
  }
}
