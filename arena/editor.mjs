import { check, fighter, integer } from '../core/rules.mjs'
import { onFloor, place, remove } from './objects.mjs'
import { xy, cell, passable } from './court.mjs'

export const materials = ['oak', 'slate', 'brick', 'stone', 'tile']
export function region(s, from, to) {
  const a = xy(from, s.width),
    b = xy(to, s.width)
  const left = Math.min(a.x, b.x),
    top = Math.min(a.y, b.y)
  const right = Math.max(a.x, b.x),
    bottom = Math.max(a.y, b.y)
  const cells = []
  for (let y = top; y <= bottom; y++)
    for (let x = left; x <= right; x++)
      cells.push({ at: cell(x, y, s.width), edge: x === left || x === right || y === top || y === bottom })
  return { left, top, right, bottom, cells }
}

function clear(s, at) {
  return (
    !onFloor(s, at).length &&
    !s.props.some((p) => p.at === at) &&
    !Object.values(s.cast).some((a) => a.at === at)
  )
}
export function addRoom(s, from, to, name, material, side) {
  check(!s.combat, 'End combat before remodeling.')
  check(
    name.trim() && name.length <= 24 && materials.includes(material),
    'Give the room a short name and a floor.',
  )
  const { left, top, right, bottom, cells } = region(s, from, to)
  check(right - left >= 3 && bottom - top >= 3, 'Choose at least 4 × 4 squares, including walls.')
  check(
    cells.every(({ at }) => s.tiles[at]?.room === 0 && clear(s, at)),
    'Draw on empty main floor. Leave figures and props outside.',
  )
  const x = (left + right) >> 1,
    y = (top + bottom) >> 1
  const [dx, dy, step] = {
    north: [x, top, -s.width],
    south: [x, bottom, s.width],
    west: [left, y, -1],
    east: [right, y, 1],
  }[side]
  const entrance = cell(dx, dy, s.width)
  check(passable(s, entrance + step), 'Choose a door side facing open space.')
  const id = s.rooms.length
  s.rooms.push({ name: name.trim(), material, label: cell(x, y, s.width) })
  for (const { at, edge } of cells)
    s.tiles[at] = { at, room: edge ? null : id, solid: edge, kind: edge ? 'wall' : 'floor' }
  Object.assign(s.tiles[entrance], { kind: 'door', leads: id, vertical: Math.abs(step) === 1 })
}
export function paint(s, at, kind) {
  check(!s.combat, 'Finish the fight before building.')
  const t = s.tiles[at]
  check(t && !t.border, 'Choose an interior tile.')
  if (kind === 'erase') {
    const o = onFloor(s, at).at(-1)
    check(o, 'Select an object to remove.')
    return remove(s, o)
  }
  check(clear(s, at), 'Choose an empty square.')
  if (kind === 'door') {
    check(t.kind === 'wall', 'Place doors on interior walls.')
    const step = [1, s.width].find((d) =>
      [at + d, at - d].every((k) => s.tiles[k].room != null && passable(s, k)),
    )
    check(step, 'A doorway needs open floor on opposite sides.')
    s.tiles[at] = {
      at,
      room: null,
      kind,
      solid: true,
      vertical: step === 1,
      leads: s.tiles[at + step].room || s.tiles[at - step].room,
    }
  } else if (kind === 'wall') {
    check(t.kind === 'floor' || t.kind === 'door', 'Choose floor or a door.')
    s.tiles[at] = { at, room: null, kind, solid: true, former: t.room }
  } else if (kind === 'floor') {
    check(t.kind === 'wall' && t.former != null, 'Choose a wall you painted over floor.')
    s.tiles[at] = { at, room: t.former, kind, solid: false }
  } else place(s, kind, at)
}
export function addFigure(s, at, spec) {
  check(!s.combat && passable(s, at), 'Choose open ground during exploration.')
  const name = spec.name.trim()
  check(
    name &&
      name.length <= 22 &&
      !Object.values(s.cast).some((a) => a.name.toLowerCase() === name.toLowerCase()),
    'Choose a unique name up to 22 characters.',
  )
  // Per-floor object counters can coincide. Seat identities must survive travel.
  const id = 'npc' + crypto.randomUUID().replaceAll('-', '')
  s.sequence++
  const a = fighter({ ...spec, name, id, at, team: spec.curse || spec.hostile ? 'curse' : 'class' })
  s.cast[id] = {
    ...a,
    width: s.width,
    hidden: spec.hidden,
    color: spec.color,
    look: { seed: spec.seed, body: spec.curse ? 'beast' : 'human', acc: spec.color },
  }
}

export function prepareMove(s, spec) {
  const { actor, title, aim, die, dc, push, tokens, ce, radius, posture, direct, travel, impact, color } =
    spec
  check(s.cast[actor] && title.trim() && title.length <= 60, 'Give the move a short name.')
  check(['self', 'figure', 'area', 'square'].includes(aim), 'Choose an aim.')
  check(['', 'C', 'S', 'G'].includes(tokens), 'Choose a token cost.')
  integer(ce, 0, 1000)
  integer(dc, 0, 20)
  integer(push, 0, 3)
  integer(die, 0, 100)
  check(die !== 1 && !(die && dc), 'Use a damage die of at least 2 sides or a check.')
  check(aim === 'figure' || !(die || push || direct), 'Choose a figure for a strike or push.')
  check(!posture || (aim !== 'square' && ['up', 'down'].includes(posture)), 'Invalid posture.')
  if (aim === 'area') integer(radius, 1, 6)
  check(/^#[a-f0-9]{6}$/i.test(color), 'Choose a color.')
  check(travel && impact, 'Choose a visual.')
  s.shortcuts = s.shortcuts.filter((q) => q.actor !== actor || q.title !== title)
  s.shortcuts.push({ ...spec })
}
export function adjustFigure(s, id, changes) {
  const a = s.cast[id]
  const name = changes.name.trim()
  check(
    name &&
      name.length <= 22 &&
      !Object.values(s.cast).some((c) => c !== a && c.name.toLowerCase() === name.toLowerCase()),
    'Use a unique name, up to 22 characters.',
  )
  a.name = name
  a.hp = integer(changes.hp, 0, a.hpMax)
  if (a.hp) a.dead = false
  a.ce = integer(changes.ce, 0, a.ceMax)
  a.conditions = changes.conditions.map((x) => x.trim()).filter(Boolean)
  a.prone = !!changes.prone
  a.color = changes.color
  a.look = { ...a.look, acc: changes.color }
  if (changes.hair) a.look.hair = changes.hair
}
