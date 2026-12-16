// Per-character player seats. Pure functions shared by the DM table and the host.
//
// Two separate kinds of knowledge:
//  · s.sees[id]  rooms whose contents this character has actually seen. Lives in the
//                scene, so undo and saves include it. Line of sight adds rooms the
//                DM has opened (s.shown); the DM can add or remove any room by hand.
//  · known       room layouts the character knows from outside play ("he knows X, Y, Z").
//                Stored by the host per character and place. Shows the room's shape and
//                name only: never furniture, figures or effects.
import { gap } from './court.mjs'
import { present } from './objects.mjs'

export const party = (s) => Object.values(s.cast).filter((a) => !a.curse && a.team !== 'curse')
// Older saves only had a template key. Keep their existing knowledge namespace.
export const placeId = (s) => s.placeId ?? s.key
export const samePlace = (a, b) => a.key === b.key && placeId(a) === placeId(b)
export const place = (s, room) => placeId(s) + '#' + room
export const wholeFloor = (s) => place(s, '*')

// Rooms are addressed by place and index. Index 0 is each plan's corridor or gallery.
export function places(s) {
  return s.rooms.map((r, i) => ({ place: place(s, i), room: i, name: r.name }))
}
export function knownRooms(s, entries) {
  const set = new Set(entries)
  if (set.has(wholeFloor(s))) return new Set(s.rooms.map((_, i) => i))
  return new Set(s.rooms.map((_, i) => i).filter((i) => set.has(place(s, i))))
}

const opaque = (s, k) => !!s.tiles[k]?.solid || s.props.some((p) => p.wall && p.at === k)

// Grid line of sight between two cell centres. Walls, closed doors and wall props block.
// The endpoints themselves never block, so a figure standing in a doorway can look out.
export function sight(s, from, to) {
  if (from === to) return true
  const W = s.width,
    ax = (from % W) + 0.5,
    ay = Math.floor(from / W) + 0.5,
    bx = (to % W) + 0.5,
    by = Math.floor(to / W) + 0.5
  const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 4)
  for (let i = 1; i < n; i++) {
    const x = ax + ((bx - ax) * i) / n,
      y = ay + ((by - ay) * i) / n
    const k = Math.floor(y) * W + Math.floor(x)
    if (k !== from && k !== to && opaque(s, k)) return false
  }
  return true
}

function cellsByRoom(s) {
  const rooms = s.rooms.map(() => [])
  for (const t of s.tiles) if (t.room != null && t.kind === 'floor') rooms[t.room].push(t.at)
  return rooms
}

// Rooms a character could see into from these cells. Only rooms the DM has opened
// (s.shown) are eligible: a concealed room never reveals itself through sight alone.
export function lookFrom(s, cells, rooms = cellsByRoom(s)) {
  const found = new Set()
  for (const r of s.shown) {
    if (!rooms[r]) continue
    if (cells.some((c) => s.tiles[c]?.room === r) || rooms[r].some((k) => cells.some((c) => sight(s, c, k))))
      found.add(r)
  }
  return found
}

// Add what each party member can now see. Never removes anything: memory of a room
// stays until the DM conceals it. The mover's whole path counts, not just the end.
export function perceive(s, action) {
  const rooms = cellsByRoom(s)
  const sees = { ...s.sees }
  let changed = !s.sees
  for (const a of party(s)) {
    if (a.hidden) continue
    const cells = [a.at, ...(action?.actor === a.id && action.path ? action.path : [])]
    const had = new Set(sees[a.id] ?? [])
    const add = [...lookFrom(s, cells, rooms)].filter((r) => !had.has(r))
    if (add.length) {
      sees[a.id] = [...had, ...add].sort((x, y) => x - y)
      changed = true
    } else if (!sees[a.id]) {
      sees[a.id] = [...had]
      changed = true
    }
  }
  return changed ? { ...s, sees } : s
}

export function setSees(s, id, room, on) {
  const had = (s.sees?.[id] ?? []).filter((r) => r !== room)
  s.sees = { ...s.sees, [id]: on ? [...had, room].sort((x, y) => x - y) : had }
}

// What one character's screen may contain. Built from primitive fields only, like
// publicScene. `known` is a Set of room indices whose layout this character knows.
export function seatScene(s, id, known = new Set()) {
  const me = s.cast[id]
  const sees = new Set(me && !me.hidden ? (s.sees?.[id] ?? []) : [])
  const near = (k, set) =>
    [-1, 1, -s.width, s.width].some(
      (d) => gap(k, k + d, s.width) === 1 && set.has(s.tiles[k + d]?.room),
    )
  const nearWall = (k, set) =>
    [-1, 1, -s.width, s.width, -s.width - 1, -s.width + 1, s.width - 1, s.width + 1].some(
      (d) => gap(k, k + d, s.width) === 1 && set.has(s.tiles[k + d]?.room),
    )
  const peeked = (k) =>
    (s.peek ?? []).includes(k) &&
    [-1, 1, -s.width, s.width].some((d) => {
      const w = s.tiles[k + d]
      return w && gap(k, w.at, s.width) === 1 && w.damage === 'peek' && near(w.at, sees)
    })
  const seen = (k) => {
    const t = s.tiles[k]
    if (!Number.isInteger(k) || !t) return false
    return t.room !== null ? sees.has(t.room) || peeked(k) : t.kind === 'wall' ? nearWall(k, sees) : near(k, sees)
  }
  const outline = (k) => {
    const t = s.tiles[k]
    if (!t || seen(k)) return false
    return t.room !== null ? known.has(t.room) : t.kind === 'wall' ? nearWall(k, known) : near(k, known)
  }
  const cast = {}
  for (const a of Object.values(s.cast)) {
    if (a.hidden || !seen(a.at)) continue
    const { id, name, at, hp, hpMax, prone, curse, look, color, face } = a
    cast[id] = { id, name, at, hp, hpMax, prone, curse, look, color, face }
  }
  return {
    width: s.width,
    height: s.height,
    combat: s.combat,
    treatment: s.treatment,
    cast,
    active: cast[s.active] ? s.active : null,
    me: cast[id] ? id : null,
    rooms: s.rooms.map(({ name, material, label }, i) =>
      sees.has(i) || known.has(i) ? { name, material, label } : null,
    ),
    shown: [...sees],
    known: [...known].filter((r) => !sees.has(r)),
    tiles: s.tiles.map((t) => {
      const visible = seen(t.at)
      if (!visible && !outline(t.at)) return { at: t.at, kind: 'fog' }
      // A remembered layout shows the shape of the room, never its current state:
      // no damage, wedges, braces or haze, and doors are drawn as plain doors.
      if (!visible) {
        const { at, kind, room, border, vertical } = t
        return {
          at,
          kind,
          room,
          border,
          vertical,
          known: true,
          solid: kind !== 'floor',
          material: s.rooms[room]?.material,
        }
      }
      const { at, kind, room, border, window, stairs, haze, vertical, damage, braced } = t
      return {
        at,
        kind,
        room,
        border,
        window,
        ...(t.facade && s.site ? {facade:true,trim:s.site.trim,cladding:s.site.cladding,wallHeight:s.site.height} : {}),
        stairs,
        haze,
        vertical,
        damage,
        braced,
        wedge: !!t.wedge,
        solid: kind !== 'floor' && t.solid,
        material: s.rooms[room]?.material,
      }
    }),
    objects: s.objects
      .filter((o) => present(o) && (o.carrier ? cast[o.carrier] : seen(o.at)))
      .map(({ id, at, kind, count, off, carrier, cover, contents }) => ({
        id,
        at,
        kind,
        count,
        off,
        carrier,
        cover,
        covers: contents?.map((o) => o.cover),
      })),
    props: s.props.filter((o) => seen(o.at)).map(({ at, wall, phase }) => ({ at, wall, phase })),
  }
}

// Furniture that blocks a square. Mirrors objects.mjs. The DM table checks again on approval.
const furniture = new Set(['desk', 'shelf', 'plant', 'sink', 'stall', 'crate'])

// Check a route a player traced against what that player can see. Used by the seat
// while dragging and by the host before anything reaches the DM. Returns whether the
// DM must approve: closed doors and every move in combat.
export function checkRoute(view, me, path) {
  const at = view.cast[me]?.at
  if (at == null) return { ok: false, reason: 'You are not on the map.' }
  if (!Array.isArray(path) || path.length < 2 || path.length > 61 || !path.every(Number.isInteger))
    return { ok: false, reason: 'Trace a route first.' }
  if (path[0] !== at) return { ok: false, reason: 'Start the route on your figure.' }
  if (new Set(path).size !== path.length) return { ok: false, reason: 'The route crosses itself.' }
  let door = false
  const W = view.width
  const furnished = (k) =>
    view.objects.some((o) => o.at === k && !o.carrier && furniture.has(o.kind) && (o.count || o.kind === 'shelf'))
  // Solid for corner cutting, as in core/encounter.mjs. A door the route has
  // already gone through is open by the time the figure reaches the corner.
  const solid = (k, i) => {
    const t = view.tiles[k]
    if (!t || t.kind === 'fog' || t.kind === 'wall') return true
    if (t.kind === 'door' && t.solid && !path.slice(0, i).includes(k)) return true
    return furnished(k)
  }
  for (let i = 1; i < path.length; i++) {
    const k = path[i],
      t = view.tiles[k],
      from = path[i - 1]
    if (gap(from, k, W) !== 1) return { ok: false, reason: 'The route skips a square.' }
    const dx = (k % W) - (from % W),
      dy = Math.floor(k / W) - Math.floor(from / W)
    if (dx && dy && (solid(from + dx, i) || solid(from + dy * W, i)))
      return { ok: false, reason: 'You cannot cut past a corner.' }
    if (!t || t.kind === 'fog' || t.known) return { ok: false, reason: 'You cannot see there.' }
    if (t.kind === 'wall') return { ok: false, reason: 'A wall is in the way.' }
    if (t.kind === 'door' && t.solid) door = true
    if (furnished(k)) return { ok: false, reason: 'Furniture blocks that square.' }
  }
  return { ok: true, needsDM: door || !!view.combat, door }
}

// One character's own sheet, for their screen only. No notes, traits or hidden state.
export function seatCard(s, id) {
  const a = s.cast[id]
  if (!a || a.hidden) return null
  return {
    name: a.name,
    hp: a.hp,
    hpMax: a.hpMax,
    ce: a.ce,
    ceMax: a.ceMax,
    ac: a.ac,
    tokens: a.wallet || '',
    conditions: [...(a.conditions ?? [])],
    prone: !!a.prone,
    down: a.hp <= 0,
    tool: a.tool?.name ?? null,
    held: s.objects.filter((o) => o.carrier === id && o.count).map((o) => o.kind),
    feet: (s.base + (a.initiative ?? 0)) * 5,
    combat: !!s.combat,
    round: s.combat ? s.round : null,
    yourTurn: !!s.combat && s.active === id,
  }
}
