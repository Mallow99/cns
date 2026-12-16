import { visible } from './court.mjs'
import { present } from './objects.mjs'

// Allow only drawing data into the player renderer. BroadcastChannel still carries pixels only.
export function publicScene(s) {
  const seen = (k) => Number.isInteger(k) && visible(s, k)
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
    rooms: s.rooms.map(({ name, material, label }, i) =>
      s.shown.includes(i) ? { name, material, label } : null,
    ),
    shown: [...s.shown],
    tiles: s.tiles.map((t) => {
      if (!seen(t.at)) return { at: t.at, kind: 'fog' }
      const { at, kind, room, border, window, stairs, haze, vertical, damage, braced } = t
      return {
        at,
        kind,
        room,
        border,
        window,
        ...(t.facade && s.site ? {facade:true,trim:s.site.trim,cladding:s.site.cladding} : {}),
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

// `project` turns a full scene into what one audience may see: the shared stage by
// default, or a single character's seat. Remembered layouts (tile.known) count as
// unseen here, so no motion inside them is ever sent.
export function publicFrame({ state, motion, grid, zoom }, project = publicScene) {
  const s = project(state)
  const visibleAt = (k) => s.tiles[k] && s.tiles[k].kind !== 'fog' && !s.tiles[k].known
  const frame = { state: s, publicView: true, grid, zoom: visibleAt(zoom) && s.active ? zoom : null }
  if (!motion) return frame
  const before = project(motion.before)
  const {
    actor,
    target,
    at,
    cue,
    point,
    origin,
    travel,
    impact,
    color,
    size,
    flash,
    scene,
    object,
    landing,
    operation,
    path,
    events,
    radius,
  } = motion.action
  const known = (id) => before.cast[id] && s.cast[id]
  if (
    !known(actor) ||
    (target && !known(target)) ||
    [at, origin, landing, object?.at, ...(path ?? [])].some(
      (k) => k != null && (!visibleAt(k) || before.tiles[k]?.kind === 'fog' || before.tiles[k]?.known),
    ) ||
    events.some((e) => e.target && !known(e.target))
  )
    return frame
  frame.motion = {
    start: motion.start,
    before,
    action: {
      actor,
      target,
      at,
      cue,
      point,
      origin,
      travel,
      impact,
      color,
      size,
      flash,
      scene,
      landing,
      operation,
      path,
      radius,
      object: object && {
        kind: object.kind,
        id: object.id,
        at: object.at,
        held: object.held,
        cover: object.cover,
        off: object.off,
      },
      events: events.map(({ kind, damage, target }) => ({ kind, damage, target })),
    },
  }
  return frame
}
