// Camera targets follow role positions rather than scene-specific marks.
import { clamp } from './camera.mjs'
import { monsters } from './timeline.mjs'
function check(v, msg) {
  if (!v) throw Error(msg)
}
export function shot(s, b, put) {
  const row = b.shot
  check(Array.isArray(row) && row.length <= 3, 'Use shot [type,subject,optional partner]')
  const [kind, id, other] = row
  const t = s.frames,
    end = t + b.frames
  check(!b.camera, 'Use either shot or camera on one beat')
  if (kind === 'orbit') {
    check(
      !s.orbit && s.set === 'street' && s.camera.length === 1,
      'Use one orbit in a street scene without side camera moves',
    )
    check(b.frames >= 24, 'Give the orbit at least 24 frames')
    s.orbit = [t, end - 1, id ?? -24, other ?? -164]
    return
  }
  check(!s.orbit, 'Orbit keeps its final angle for the rest of the take')
  const anchor = (role) => {
    check(typeof role === 'string' && Object.hasOwn(s.actors, role), 'Unknown shot role ' + role)
    const a = s.actors[role],
      [, x, , dir] = a.keys.at(-1)
    const tall = (monsters.includes(a.look) ? 34 : 20) * a.scale
    return { x, y: a.foot, dir, top: a.foot - tall, half: (monsters.includes(a.look) ? 17 : 7) * a.scale }
  }
  const a = anchor(id)
  let center = a.x,
    top = a.top,
    floor = a.y,
    z,
    curve = 'smooth'
  if (kind === 'pair' || kind === 'pullback') {
    const q = anchor(other)
    check(id !== other, 'Choose two separate roles')
    const left = Math.min(a.x - a.half, q.x - q.half),
      right = Math.max(a.x + a.half, q.x + q.half)
    center = (left + right) / 2
    top = Math.min(top, q.top)
    floor = Math.max(floor, q.y)
    check(right - left <= 398, 'Pair too wide. Reduce spacing or use follow.')
    z = Math.min(kind === 'pair' ? 1.56 : 1.06, 352 / (right - left), 182 / (floor - top))
    if (kind === 'pullback') curve = 'out'
  } else {
    check(
      ['push', 'follow', 'reveal'].includes(kind) && other === undefined,
      'Choose follow, push, reveal, pair, pullback or orbit',
    )
    if (kind === 'follow') {
      center += a.dir * 47
      curve = 'linear'
    }
    z = Math.min(kind === 'push' ? 2.05 : kind === 'follow' ? 1.32 : 1.13, 181 / (floor - top))
  }
  const y = (top + floor) / 2 - 6
  const prev = s.camera.at(-1)
  put(s.camera, [t, ...prev.slice(1, 4), curve])
  put(s.camera, [end, center, y, clamp((z - 1) / 2.5) * 2.5 + 1, 'hold'])
}
