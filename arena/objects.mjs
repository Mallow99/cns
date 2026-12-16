import { check, squares } from '../core/rules.mjs'
import { blocked } from '../core/encounter.mjs'

export const portable = ['rock', 'lamp', 'chair', 'shelf', 'book', 'crate']
export const palette = [...portable, 'desk', 'plant', 'sink', 'stall']
const solid = new Set(['desk', 'shelf', 'plant', 'sink', 'stall', 'crate'])
export const present = (o) => !o.removed && (o.count > 0 || o.kind === 'shelf')
export const onFloor = (s, at) => s.objects.filter((o) => present(o) && !o.carrier && o.at === at)
export const held = (s, id) => s.objects.filter((o) => o.carrier === id && o.count)
export const noun = (o) => o.contents?.at(-1)?.kind ?? o.kind
export const source = (o, a) => (o.carrier === a.id ? a.at : o.at)
export function reachable(s, a, o) {
  return (
    o?.count > 0 &&
    portable.includes(o.kind) &&
    !o.removed &&
    (o.carrier ? o.carrier === a.id : squares(a.at, o.at, s.width) <= 1 && !blocked(s, a.at, o.at, true))
  )
}
function append(s, item, at, carrier) {
  const o = { ...item, at, carrier, count: item.contents?.length ?? 1, id: s.objects.length }
  s.objects.push(o)
  if (!carrier && solid.has(item.kind)) s.tiles[at].solid = true
  return o
}
export function place(s, kind, at, count = 3) {
  check(palette.includes(kind) && s.tiles[at]?.kind === 'floor' && !s.tiles[at].solid, 'Choose clear floor.')
  const item = { kind, uid: ++s.sequence }
  if (kind === 'shelf')
    item.contents = Array.from({ length: count }, (_, i) => ({
      kind: 'book',
      uid: ++s.sequence,
      cover: ['#be5352', '#458a80', '#d2a759'][i % 3],
    }))
  return append(s, item, at)
}
export function remove(s, o) {
  o.removed = true
  o.count = 0
  if (o.carrier) return
  const tile = s.tiles[o.at]
  if (tile.wedge === o.uid) delete tile.wedge
  if (tile.kind === 'floor') tile.solid = onFloor(s, o.at).some((p) => solid.has(p.kind))
}

// A source slot can empty. The item itself keeps its uid through each transfer.
export function transfer(s, a, cmd, hit) {
  const o = s.objects[cmd.objectId]
  check(reachable(s, a, o) && !cmd.direct, 'Object out of reach.')
  const op = cmd.operation ?? 'throw'
  const at = cmd.scene ? cmd.at : s.cast[cmd.target].at
  const tile = s.tiles[at]
  const d = squares(a.at, at, s.width)
  const item = o.contents?.at(-1) ?? { kind: o.kind, uid: o.uid, ...(o.origin && { origin: o.origin }), off: o.off, note: o.note, cover: o.cover }
  const open = (k) => s.tiles[k] && !s.tiles[k].solid && !s.props.some((p) => p.at === k && p.wall)
  if (op !== 'throw') check(cmd.scene && d <= 1, 'Move beside the destination first.')
  if (op === 'take') check(!o.carrier && at === o.at, 'Already held or moved.')
  else if (op === 'drop') check(o.carrier === a.id && open(at), 'Choose open ground nearby.')
  else if (op === 'wedge')
    check(
      tile.kind === 'door' && !tile.solid && !tile.wedge && item.kind !== 'crate',
      'Choose an open door and a smaller item.',
    )
  else if (op === 'return')
    check(
      o.carrier && item.kind === 'book' && onFloor(s, at).some((p) => p.contents && p.count < 3),
      'Choose a shelf with an empty slot.',
    )
  else check(op === 'throw', 'Unknown transfer.')
  if (cmd.dc && hit.kind === 'miss') return
  let landing = at
  if (op === 'throw') {
    const step =
      Math.sign((at % s.width) - (a.at % s.width)) +
      s.width * Math.sign(Math.floor(at / s.width) - Math.floor(a.at / s.width))
    if (!open(at)) {
      const near = at - step
      landing = open(near) && !blocked(s, a.at, near) ? near : a.at
    } else if (['miss', 'phase'].includes(hit.kind) && open(at + step) && !blocked(s, at, at + step))
      landing += step
  }
  if (item.kind === 'crate' && op !== 'take') {
    check(
      s.tiles[landing].kind === 'floor' && !Object.values(s.cast).some((c) => c.at === landing),
      'A crate needs empty floor. Aim beside the figure.',
    )
  }
  if (o.contents) {
    o.contents.pop()
    o.count = o.contents.length
  } else remove(s, o)
  if (op === 'return') {
    const shelf = onFloor(s, at).find((p) => p.contents && p.count < 3)
    shelf.count = shelf.contents.push(item)
  } else if (op === 'take') {
    append(s, item, null, a.id)
    landing = a.at
  } else {
    append(s, item, landing)
    if (op === 'wedge') tile.wedge = item.uid
  }
  return { object: { ...item, id: o.id, at: source(o, a), held: !!o.carrier }, landing, operation: op }
}
