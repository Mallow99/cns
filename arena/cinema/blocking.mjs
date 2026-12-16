// Native sprite beats. Clip times are relative, endpoints stay attached to the
// performers. A grab uses the Stride hand already painted into the sprite.
import { monsters } from './timeline.mjs'
function requireCue(v, message) {
  if (!v) throw Error(message)
}
export function move(out, beat, put) {
  const row = beat.move
  requireCue(
    Array.isArray(row) && row.length >= 2 && row.length <= 4,
    'Use move [name,role,optional partner or distance]',
  )
  const [name, id, arg, extra] = row
  const t = out.frames,
    n = beat.frames
  const role = (key) => {
    requireCue(typeof key === 'string' && Object.hasOwn(out.actors, key), 'Unknown move role ' + key)
    requireCue(
      !Object.hasOwn(beat.act ?? {}, key) && !beat.hit?.slice(0, 2).includes(key),
      'Only one movement per role per beat for ' + key,
    )
    return out.actors[key]
  }
  const a = role(id),
    [, x, , d] = a.keys.at(-1)
  const human = !monsters.includes(a.look)
  const tick = (p) => t + Math.round(p * n)
  const cue = (actor, p, pos, pose, face, curve = 'hold') => put(actor.keys, [tick(p), pos, pose, face, curve])
  const pose = (p, pos, tag, curve = 'hold', dir = d) => cue(a, p, pos, tag, dir, curve)
  const sound = (p, s) => out.sound.push([tick(p), s])
  const minimum = (k) => requireCue(n >= k, name + ' needs at least ' + k + ' frames')
  const distance = (fallback) => {
    const delta = arg ?? fallback
    requireCue(Number.isFinite(delta) && delta !== 0 && extra === undefined, 'Use a signed move distance')
    return delta
  }
  const rhythm = (actor, step) => {
    const prev = actor.cadence.at(-1)[1]
    put(actor.cadence, [t, step])
    if (prev !== step) put(actor.cadence, [t + n, prev])
  }
  if (name === 'recover' || name === 'struggle') {
    minimum(name === 'struggle' ? 42 : 19)
    requireCue(arg === undefined, 'Recovery uses the current ground position')
    rhythm(a, 2)
    const low = human ? 'fallen' : 'down'
    pose(0, x, low)
    if (name === 'struggle') {
      pose(0.11, x, human ? 'brace' : 'rise')
      pose(0.26, x, 'kneel')
      pose(0.36, x, low)
      sound(0.11, 'step')
      sound(0.36, 'thump')
      out.fx.push({
        at: tick(0.36),
        kind: 'dust',
        point: [x, a.foot],
        duration: Math.min(12, Math.floor(n * 0.22)),
      })
    }
    const start = name === 'struggle' ? 0.49 : 0.12
    pose(start, x, human ? 'brace' : 'kneel')
    sound(start, 'step')
    pose(start + (1 - start) * 0.31, x, 'rise')
    pose(0.95, x, 'guard')
    return
  }
  if (name === 'evade' || name === 'vault') {
    minimum(12)
    const dx = distance((name === 'vault' ? 1 : -1) * d * 88)
    const leap = name === 'vault',
      face = leap ? Math.sign(dx) : d
    rhythm(a, 1)
    pose(0, x, leap ? 'lean' : 'guard', 'hold', face)
    pose(0.16, x, leap ? 'run' : 'skid', 'out', face)
    pose(0.79, x + dx * 0.93, 'skid', 'out', face)
    pose(1, x + dx, 'guard', 'hold', face)
    ;(a.flight ??= []).push([
      tick(0.16),
      tick(0.79),
      leap ? Math.min(62, Math.abs(dx) * 0.38) : 11,
      leap ? face * 0.18 : -face * 0.16,
    ])
    sound(0.16, 'wind')
    sound(0.79, 'step')
    return
  }
  requireCue(['rush', 'grab', 'shove'].includes(name), 'Unknown move ' + name)
  const b = role(arg),
    [, y, , other] = b.keys.at(-1)
  requireCue(
    id !== arg && Math.abs(a.foot - b.foot) <= 10 && x !== y,
    'Place the partners on one baseline with room between them',
  )
  const dir = Math.sign(y - x),
    gap = Math.abs(y - x)
  const people = human && !monsters.includes(b.look)
  const reach = people ? 11 * a.scale + 4 * b.scale : 10 * a.scale + 7 * b.scale
  if (name === 'rush') {
    minimum(12)
    requireCue(gap >= reach + 10, 'Start rush farther from the partner')
    const dest = y - dir * reach
    rhythm(a, 1)
    pose(0, x, 'lean', 'hold', dir)
    pose(0.13, x, 'run', 'linear', dir)
    pose(0.84, dest - 6 * dir, 'skid', 'out', dir)
    pose(1, dest, 'guard', 'hold', dir)
    for (let k = tick(0.13); k < tick(0.84); k += 7) out.sound.push([k, 'step'])
    return
  }
  minimum(name === 'grab' ? 6 : 12)
  requireCue(people, 'Grab and shove use human Stride hands')
  requireCue(Math.abs(gap - reach) < a.scale * 2, 'Move into hand range with rush first')
  rhythm(a, 1)
  rhythm(b, 1)
  const hand = y - dir * reach
  pose(0, x, 'grip', 'out', dir)
  cue(b, 0, y, 'caught', other)
  out.contacts.push([t, id, arg])
  if (name === 'grab') {
    pose(0.36, hand, 'grip', 'hold', dir)
    sound(0, 'step')
  } else {
    const dx = extra ?? 64
    requireCue(Number.isFinite(dx) && dx >= 24 && dx <= 160, 'Shove distance is 24 to 160 pixels')
    pose(0.18, hand + dir * 7, 'grip', 'hold', dir)
    cue(b, 0.18, y + dir * 7, 'recoil', other, 'out')
    pose(0.32, hand + dir * 7, 'plant', 'hold', dir)
    cue(b, 0.78, y + dir * (dx - 4), 'skid', other, 'out')
    cue(b, 1, y + dir * dx, 'kneel', other)
    pose(0.8, hand + dir * 7, 'guard', 'hold', dir)
    sound(0.18, 'hit')
    sound(0.78, 'step')
  }
}
