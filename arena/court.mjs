import { squares, check, integer, value } from '../core/rules.mjs'
import { cost, settle, blocked } from '../core/encounter.mjs'
export const W = 23,
  H = 15,
  T = 22
export const cell = (x, y, width = W) => y * width + x
export const gap = (a, b, width = W) => squares(a, b, width)
export const xy = (k, width = W) => ({ x: k % width, y: Math.floor(k / width) })
export const point = (k, width = W) => ({ x: (k % width) * T + T / 2, y: Math.floor(k / width) * T + T / 2 })
import { plans } from './plans.mjs'
import { place } from './objects.mjs'
export const rooms = plans.annex.rooms.map((r) => r[0])

export function doorVertical(tiles, width, t) {
  const k = t.at,
    x = k % width
  const wallX = (x > 0 && tiles[k - 1]?.kind === 'wall') || (x < width - 1 && tiles[k + 1]?.kind === 'wall')
  const wallY = tiles[k - width]?.kind === 'wall' || tiles[k + width]?.kind === 'wall'
  if (wallY && !wallX) return true
  if (wallX && !wallY) return false
  return !!t.vertical
}
export function building(key = 'annex', plan = plans[key]) {
  check(plan, 'Unknown floor plan')
  const { width, height, name } = plan
  const index = (x, y) => cell(x, y, width)
  const tiles = Array.from({ length: width * height }, (_, at) => {
    const { x, y } = xy(at, width)
    return {
      at,
      room: null,
      kind: 'wall',
      solid: true,
      border: !x || !y || x === width - 1 || y === height - 1,
    }
  })
  function fill([left, top, right, bottom], values) {
    for (let y = top; y <= bottom; y++)
      for (let x = left; x <= right; x++) Object.assign(tiles[index(x, y)], values)
  }
  const rooms = plan.rooms.map(([name, material, x, y, right, bottom, lx, ly], room) => {
    fill([x, y, right, bottom], { room, kind: 'floor', solid: false })
    return { name, material, label: lx == null ? null : index(lx, ly) }
  })
  for (const [x, y, leads] of plan.doors) {
    const at = index(x, y)
    Object.assign(tiles[at], {
      kind: 'door',
      leads,
      vertical: (x > 0 && tiles[at - 1]?.room != null) || (x < width - 1 && tiles[at + 1]?.room != null),
    })
  }
  for (const region of plan.stairs ?? []) fill(region, { stairs: true })
  for (const [x, y] of plan.windows ?? []) tiles[index(x, y)].window = true
  for (const [x, y] of plan.haze ?? []) tiles[index(x, y)].haze = true
  const s = {
    key,
    name,
    width,
    height,
    rooms,
    tiles,
    objects: [],
    sequence: 0,
    shown: [0],
    peek: [],
    base: 4,
    combat: false,
    round: 0,
    log: [],
    queue: [],
    treatment: 'lantern',
    shortcuts: [],
  }
  plan.furnish((kind, points) => {
    for (const [x, y, count] of points) place(s, kind, index(x, y), count)
  })
  return s
}
export function reveal(s, id, show = true) {
  s.shown = s.shown.filter((r) => r !== id)
  if (show) s.shown.push(id)
  else {
    s.peek = s.peek.filter((k) => s.tiles[k].room !== id)
    // Concealing a room hides it from every player seat as well.
    if (s.sees)
      s.sees = Object.fromEntries(Object.entries(s.sees).map(([a, rooms]) => [a, rooms.filter((r) => r !== id)]))
  }
}
export function visible(s, k) {
  const t = s.tiles[k]
  if (!t) return false
  if (t.room !== null) return s.shown.includes(t.room) || s.peek.includes(k)
  const dirs =
    t.kind === 'wall'
      ? [-1, 1, -s.width, s.width, -s.width - 1, -s.width + 1, s.width - 1, s.width + 1]
      : [-1, 1, -s.width, s.width]
  return dirs.some((d) => gap(k, k + d, s.width) === 1 && s.shown.includes(s.tiles[k + d]?.room))
}
export function passable(s, k) {
  return !!s.tiles[k] && !s.tiles[k].solid && !s.props.some((p) => p.wall && p.at === k)
}
export const speed = (s, a) => s.base + a.initiative
export function routes(s, a, timed = false) {
  const paths = new Map([[a.at, []]])
  if (s.props.some((p) => p.held === a.id)) return paths
  const limit = (s.combat && !s.queue.includes(a.id)) || (!s.combat && timed)
    ? speed(s,a) - (s.outside?.[a.id] ?? 0)
    : s.combat ? (value(a.wallet) >= 2 ? speed(s, a) : 0) : Infinity
  for (const [k, path] of paths) {
    if (path.length >= limit) continue
    for (const d of [-1, 1, s.width, -s.width, s.width + 1, s.width - 1, 1 - s.width, -1 - s.width]) {
      const to = k + d
      if (paths.has(to) || gap(k, to, s.width) > 1 || !passable(s, to) || blocked(s, k, to)) continue
      paths.set(to, [...path, to])
    }
  }
  return paths
}
export function move(s, id, to, dm = false) {
  const n = structuredClone(s),
    a = n.cast[id]
  check(passable(n, to), 'Choose an open square.')
  const path = dm ? [to] : routes(s, a).get(to)
  check(path?.length, 'Beyond movement range or blocked.')
  if (!dm) {
    check(a.hp > 0, 'Actor is down')
    if (s.combat) {
      const sticky = n.props.some(
        (p) =>
          p.phase === 'liquid' &&
          p.owner !== id &&
          p.exitCost &&
          a.ceMax !== null &&
          [a.at, ...path.slice(0, -1)].includes(p.at),
      )
      cost(n, a, { tokens: sticky ? 'SC' : 'S' })
    }
    for (const k of path) {
      const r = n.tiles[k].room
      if (r != null && !a.curse && a.team !== 'curse') reveal(n, r)
      a.at = k
      settle(n)
    }
  } else {
    a.at = to
    settle(n)
  }
  return {
    state: n,
    action: {
      actor: id,
      cue: 'move',
      title: dm ? 'Reposition' : path.length * 5 + ' ft',
      path,
      at: to,
      events: [],
    },
  }
}
// Walk the exact route a player traced, not the shortest one. Two routes to the same
// square can differ (around a puddle or through it). `path` starts on the figure's
// square. Closed doors on the route open as the figure reaches them, only when the DM
// approved that (`openDoors`). In combat the route costs one Silver and must fit speed.
export function walk(s, id, path, { openDoors = false, timed = false } = {}) {
  const n = structuredClone(s),
    a = n.cast[id]
  check(a && !a.hidden, 'Unknown figure')
  check(Array.isArray(path) && path.length >= 2 && path.every(Number.isInteger), 'Trace a route first.')
  check(path[0] === a.at, 'The figure has moved since this route was traced.')
  check(a.hp > 0, 'Actor is down')
  check(!s.props.some((p) => p.held === a.id), 'Held in place')
  const steps = path.slice(1)
  if ((n.combat && !n.queue.includes(id)) || (!n.combat && timed)) {
    n.outside ??= {}
    const used = (n.outside[id] ?? 0) + steps.length
    check(used <= speed(n, a), 'Wait for the encounter clock to advance.')
    n.outside[id] = used
  } else if (n.combat) {
    check(value(a.wallet) >= 2 && steps.length <= speed(n, a), 'Beyond movement range or blocked.')
    const sticky = n.props.some(p => p.phase==='liquid' && p.owner!==id && p.exitCost &&
      a.ceMax!==null && path.slice(0,-1).includes(p.at))
    cost(n,a,{tokens:sticky?'SC':'S'})
  }
  let from = a.at
  for (const k of steps) {
    check(gap(from, k, n.width) === 1, 'The route skips a square.')
    const t = n.tiles[k]
    if (t?.kind === 'door' && t.solid) {
      check(openDoors, 'A closed door is in the way.')
      check(!t.braced, 'That door is braced shut.')
      t.solid = false
      reveal(n, t.leads)
      if(t.outside!=null)reveal(n,t.outside)
    }
    check(passable(n, k) && !blocked(n, from, k), 'Something blocks the route.')
    const r = t.room
    if (r != null && !a.curse && a.team !== 'curse') reveal(n, r)
    a.at = k
    settle(n)
    from = k
  }
  return {
    state: n,
    action: { actor: id, cue: 'move', title: steps.length * 5 + ' ft', path: steps, at: from, events: [] },
  }
}
export function door(s, k) {
  const n = structuredClone(s),
    t = n.tiles[k]
  check(t.kind === 'door', 'Select a door.')
  check(!t.wedge, 'Remove the wedge first.')
  check(!t.braced, 'Release the brace first.')
  check(t.solid || !Object.values(s.cast).some((a) => a.at === k), 'Doorway occupied.')
  t.solid = !t.solid
  if (!t.solid) {
    reveal(n, t.leads)
    if(t.outside!=null)reveal(n,t.outside)
  }
  return n
}
export function degree(a, roll, reinforced, existing) {
  integer(roll, 1, 20)
  const score =
    roll + 4 * (a.grade ?? 6) + (reinforced ? 0 : 6) + (existing === 'chip' ? 2 : existing === 'peek' ? 5 : 0)
  return score >= 23 ? 'breach' : score >= 16 ? 'peek' : 'chip'
}
export function breakWall(s, id, k, result) {
  const n = structuredClone(s),
    a = n.cast[id],
    t = n.tiles[k]
  check(t?.kind === 'wall' && !t.border && t.solid, 'Choose an intact interior wall.')
  check(gap(a.at, k, s.width) === 1, 'Move next to the wall first.')
  check(['chip', 'peek', 'breach'].includes(result), 'Unknown outcome')
  if (n.combat) cost(n, a, { tokens: 'S' })
  const across = k + (k - a.at)
  if (result === 'breach') t.solid = false
  if (t.damage !== 'peek' || result !== 'chip') t.damage = result
  if (t.damage === 'peek' && n.tiles[across]?.room != null) n.peek = [...new Set([...n.peek, across])]
  if (!t.solid)
    for (const d of [-s.width, s.width, 1, -1]) {
      const r = n.tiles[k + d]?.room
      if (r != null) reveal(n, r)
    }
  return {
    state: n,
    action: {
      actor: id,
      cue: 'strike',
      at: k,
      title: { chip: 'Chip concrete', peek: 'Viewing hole', breach: 'Breach' }[t.damage],
      events: [],
      point: true,
      impact: 'shards',
      color: '#cfbead',
    },
  }
}
export function push(s, a, t, count) {
  const dx = Math.sign((t.at % s.width) - (a.at % s.width)),
    dy = Math.sign(Math.floor(t.at / s.width) - Math.floor(a.at / s.width))
  for (let i = 0; i < count; i++) {
    const k = t.at + (dx || (!dy ? 1 : 0)) + dy * s.width
    if (!passable(s, k) || blocked(s, t.at, k)) break
    t.at = k
  }
  settle(s)
}
