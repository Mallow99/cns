// Public scene data is declarative. Never execute an authored string.
import { smooth, mix } from './camera.mjs'
import { district } from './district.mjs'
import { validateEnvironment } from '../scenery.mjs'
import { look } from './cast.mjs'
import { creatures, facePoint } from './creatures.mjs'
export const monsters = ['hollow', ...creatures]

export const poses = [
  'idle',
  'guard',
  'run',
  'walk',
  'lean',
  'dash',
  'strike',
  'recoil',
  'skid',
  'kneel',
  'down',
  'rise',
  'turn',
  'coil',
  'drive',
  'plant',
  'buckle',
  'tumble',
  'grip',
  'caught',
  'brace',
  'fallen',
]
export const effects = [
  'charge',
  'rush',
  'spark',
  'impact',
  'ring',
  'debris',
  'scar',
  'dust',
  'echo',
  'eye',
  'caption',
  'fade',
  'rain',
  'stop',
  'train',
  'surge',
  'streak',
  'fracture',
  'knuckle',
  'tilt',
  'pinch',
  'aftershock',
  'grimace',
]
export const sounds = [
  'bell',
  'step',
  'wind',
  'rise',
  'hit',
  'crash',
  'pulse',
  'chime',
  'hiss',
  'load',
  'snap',
  'thump',
  'rupture',
  'rumble',
  'chip',
]
const curves = { linear: (t) => t, hold: () => 0, in: (t) => t * t, out: (t) => 1 - (1 - t) ** 2, smooth }
const ok = (v, label) => {
  if (!v) throw Error('Check ' + label)
}
const obj = (v) => v && typeof v === 'object' && !Array.isArray(v)
const range = (v, a, b) => Number.isFinite(v) && v >= a && v <= b
const pair = (v) => Array.isArray(v) && v.length === 2 && v.every((n) => range(n, -2000, 2000))
function fields(o, list, where) {
  ok(obj(o), where)
  for (const k of Object.keys(o)) ok(list.includes(k), where + ' · unknown field ' + k)
}
export function validate(s) {
  fields(
    s,
    [
      'title',
      'frames',
      'set',
      'actors',
      'camera',
      'fx',
      'sound',
      'marks',
      'music',
      'contacts',
      'orbit',
      'environment',
    ],
    'scene',
  )
  ok(typeof s.title === 'string' && s.title.trim() && s.title.length <= 70, 'title')
  ok(Number.isInteger(s.frames) && range(s.frames, 2, 2880), 'frames (2–2880 at 24 fps)')
  ok(['platform', 'street', 'roof', 'interior'].includes(s.set), 'set')
  if (s.environment !== undefined) {
    validateEnvironment(s.environment)
    ok(!s.orbit, 'Custom sets currently use a side view. Use a separate scene for the district orbit.')
  }
  const time = (n) => Number.isInteger(n) && range(n, 0, s.frames - 1)
  if (s.orbit !== undefined) {
    ok(
      Array.isArray(s.orbit) && s.orbit.length === 4 && s.set === 'street' && s.camera?.length === 1,
      'orbit requires street and a single camera',
    )
    const [start, end, az, sweep] = s.orbit
    ok(
      time(start) &&
        time(end) &&
        end - start >= 23 &&
        range(az, -360, 360) &&
        range(sweep, -360, 360) &&
        Math.abs(sweep) > 0,
      'orbit [start frame,end frame,azimuth,sweep]',
    )
  }
  const list = (a, name, max = 200) => ok(Array.isArray(a) && a.length <= max, name)
  const keys = (a, name, check) => {
    list(a, name)
    ok(a.length && a[0]?.[0] === 0, name + ' must start at frame 0')
    a.forEach((k, i) => {
      const at = name + ' key ' + i
      ok(Array.isArray(k) && time(k[0]) && (!i || k[0] > a[i - 1][0]), at + ' frame order')
      ok(k.length >= 4 && k.length <= 5 && (k.length === 4 || Object.hasOwn(curves, k[4])), at + ' curve')
      check(k, at)
    })
  }
  keys(s.camera, 'camera', ([, x, y, z], at) => ok(pair([x, y]) && range(z, 1, 3.5), at + ' center / zoom'))
  ok(obj(s.actors) && range(Object.keys(s.actors).length, 1, 12), 'actors')
  const has = (id) => typeof id === 'string' && Object.hasOwn(s.actors, id)
  for (const [id, a] of Object.entries(s.actors)) {
    ok(/^[a-z][a-z0-9_-]{0,30}$/.test(id), 'role ' + id)
    fields(a, ['look', 'foot', 'scale', 'keys', 'visible', 'cadence', 'flight'], id)
    for (const key of ['cadence', 'flight']) {
      const rows = a[key] ?? []
      list(rows, id + ' ' + key)
      rows.forEach((r, i) => {
        const prev = rows[i - 1]
        ok(Array.isArray(r) && time(r[0]) && (!i || r[0] > prev[0]), id + ' ' + key + ' frame order')
        if (key === 'cadence')
          ok(r.length === 2 && Number.isInteger(r[1]) && range(r[1], 1, 12), id + ' cadence')
        else
          ok(
            r.length === 4 &&
              time(r[1]) &&
              r[1] - r[0] >= 2 &&
              (!i || r[0] >= prev[1]) &&
              range(r[2], 1, 200) &&
              range(r[3], -1.6, 1.6),
            id + ' flight',
          )
      })
    }
    if (!monsters.includes(a.look)) {
      ok(typeof a.look === 'string', id + ' look')
      look(a.look)
    }
    ok(range(a.foot, 80, 224) && range(a.scale, 0.5, 6), id + ' foot or scale')
    if (a.visible !== undefined)
      ok(pair(a.visible) && a.visible.every(time) && a.visible[1] >= a.visible[0], id + ' visible range')
    keys(a.keys, id, ([, x, p, d], at) =>
      ok(
        range(x, -1600, 1600) &&
          poses.includes(p) &&
          [1, -1].includes(d) &&
          (!monsters.includes(a.look) || !['grip', 'caught', 'brace', 'fallen'].includes(p)),
        at + ' position, pose or direction',
      ),
    )
  }
  for (const k of ['fx', 'sound', 'marks', 'contacts']) list(s[k] ?? [], k, k === 'marks' ? 24 : 200)
  for (const [i, e] of (s.fx ?? []).entries()) {
    const tag = 'fx ' + i
    fields(
      e,
      ['at', 'kind', 'duration', 'target', 'point', 'offset', 'color', 'text', 'direction', 'anchor', 'style'],
      tag,
    )
    if (e.anchor !== undefined)
      ok(has(e.target) && ['face', 'feet', 'torso'].includes(e.anchor), tag + ' anchor')
    ok(
      time(e.at) &&
        effects.includes(e.kind) &&
        Number.isInteger(e.duration) &&
        range(e.duration, 1, s.frames - e.at),
      tag + ' kind or time',
    )
    if (e.target !== undefined) ok(has(e.target) && e.point === undefined, tag + ' target')
    if (e.point !== undefined) ok(pair(e.point), tag + ' point')
    if (e.offset !== undefined) ok(pair(e.offset), tag + ' offset')
    if (e.color !== undefined) ok(/^#[\da-fA-F]{6}$/.test(e.color), tag + ' color')
    if (e.direction !== undefined) ok([1, -1].includes(e.direction), tag + ' direction')
    if (e.kind === 'caption')
      ok(typeof e.text === 'string' && /^[A-Z0-9 !?.-]{1,24}$/.test(e.text), tag + ' caption')
    if (e.style !== undefined) ok(e.kind === 'impact' && ['crush', 'ink'].includes(e.style), tag + ' style')
    if (['echo', 'eye', 'knuckle'].includes(e.kind))
      ok(has(e.target) && !monsters.includes(s.actors[e.target].look), tag + ' needs a human')
    if (['aftershock', 'grimace'].includes(e.kind))
      ok(has(e.target) && monsters.includes(s.actors[e.target].look), tag + ' needs a curse')
    if (e.kind === 'train') ok(s.set === 'platform', tag + ' needs platform')
    if (e.kind === 'impact') ok(e.duration <= 4, tag + ' impact lasts at most 4 frames')
    if (e.target && s.actors[e.target].visible) {
      const [a, b] = s.actors[e.target].visible
      ok(e.at >= a && e.at + e.duration - 1 <= b, tag + ' target outside visible range')
    }
  }
  for (const row of s.marks ?? [])
    ok(
      Array.isArray(row) &&
        row.length === 2 &&
        time(row[0]) &&
        typeof row[1] === 'string' &&
        row[1].length <= 35,
      'storyboard mark',
    )
  for (const row of s.sound ?? [])
    ok(Array.isArray(row) && row.length === 2 && time(row[0]) && sounds.includes(row[1]), 'sound cue')
  for (const row of s.contacts ?? [])
    ok(
      Array.isArray(row) && row.length === 3 && time(row[0]) && has(row[1]) && has(row[2]) && row[1] !== row[2],
      'contact',
    )
  if (s.music !== undefined) ok(['drive', 'suspense', 'off'].includes(s.music), 'music')
  return s
}

function segment(keys, f) {
  const i = keys.findLastIndex((k) => k[0] <= f),
    a = keys[i],
    b = keys[i + 1] ?? a
  const t = b === a ? 0 : (f - a[0]) / (b[0] - a[0])
  return [a, b, curves[a[4] ?? 'smooth'](t)]
}
export function compile(input) {
  const scene = validate(structuredClone(input))
  const scripts = scene.fx ?? []
  const stops = scripts.filter((e) => e.kind === 'stop')
  function sample(frame) {
    ok(Number.isInteger(frame) && frame >= 0 && frame < scene.frames, 'frame')
    const active = (e) => frame >= e.at && frame < e.at + e.duration
    const f = stops.find(active)?.at ?? frame
    const [a, b, t] = segment(scene.camera, f)
    const [cx, cy, zoom] = [1, 2, 3].map((i) => mix(a[i], b[i], t))
    const actors = {}
    for (const [id, role] of Object.entries(scene.actors)) {
      if (role.visible && (f < role.visible[0] || f > role.visible[1])) continue
      // Exposure is local to the drawing. Never quantize the camera or miss a pose key.
      const [start, step] = role.cadence?.findLast((r) => r[0] <= f) ?? [0, 1]
      const base = Math.max(start, role.keys.findLast((k) => k[0] <= f)[0])
      const tick = f - ((f - base) % step)
      const [k, n, u] = segment(role.keys, tick)
      const flight = role.flight?.find(([from, to]) => f >= from && f < to)
      const progress = flight ? (f - flight[0]) / (flight[1] - flight[0]) : 0
      const lift = flight ? 4 * progress * (1 - progress) * flight[2] : 0
      const x = mix(k[1], n[1], u)
      actors[id] = {
        id,
        x,
        y: role.foot,
        scale: role.scale,
        look: role.look,
        dir: k[3],
        pose: k[2],
        tick,
        lift,
        roll: flight ? Math.sin(Math.PI * progress) * flight[3] : 0,
        age: tick - k[0],
        next: n[2],
        span: n[0] - k[0],
      }
      // A landing key changes the trajectory without restarting the roll.
      if (k[2] === 'tumble') {
        const first = role.keys.findLastIndex(([at, , pose]) => at <= tick && pose !== 'tumble') + 1
        const startRoll = role.keys[first][0]
        const endRoll = role.keys.find(([at, , pose]) => at > tick && pose !== 'tumble')?.[0] ?? scene.frames
        actors[id].turn = (tick - startRoll) / (endRoll - startRoll)
      }
    }
    for (const e of scripts) {
      if (e.kind === 'aftershock' && active(e) && actors[e.target]) {
        actors[e.target].shock = frame - e.at
      }
    }
    const fx = scripts.filter(active).map((e) => {
      const p = actors[e.target]
      const [x, y] =
        e.point ??
        (!p
          ? [cx, cy]
          : e.anchor === 'face'
            ? facePoint(p, p.tick)
            : [p.x, p.y - (e.anchor === 'feet' ? 0 : 9 * p.scale)])
      return {
        ...e,
        x: x + (e.offset?.[0] ?? 0),
        y: y + (e.offset?.[1] ?? 0) - (p?.lift ?? 0),
        age: frame - e.at,
        u: (frame - e.at) / Math.max(1, e.duration - 1),
      }
    })
    const shot = {
      frame,
      f,
      cx,
      cy,
      zoom,
      actors,
      fx,
      project: (x, y) => [200 + (x - cx) * zoom, 112.5 + (y - cy) * zoom],
    }
    return scene.orbit ? district(shot, scene.orbit) : shot
  }
  return { scene, sample }
}

// Review hints for the director. Offscreen entrances and deliberate cuts are legal.
export function inspect(take) {
  const { scene, sample } = take,
    warnings = []
  const warn = (frame, message) => warnings.push({ frame, message })
  let last,
    empty = 0
  for (let f = 0; f < scene.frames; f++) {
    const shot = sample(f),
      { actors, project, zoom, fx } = shot
    for (const e of fx)
      if (e.age === 0 && e.kind === 'grimace' && actors[e.target]?.look !== 'mire')
        warn(f, 'Mire portrait skipped. Supply matching art or use the stylized ending.')
    const insert = fx.some((e) => ['eye', 'grimace', 'impact', 'fade'].includes(e.kind))
    if (
      !insert &&
      last &&
      !last.fx.some((e) => e.kind === 'grimace') &&
      (Math.abs(zoom / last.zoom - 1) > 0.18 || Math.abs(shot.cx - last.cx) * zoom > 65)
    )
      warn(f, 'Check the camera cut')
    const visible = Object.values(actors).some((a) => {
      const [x, y] = project(a.x, a.y)
      return x >= 0 && x <= 400 && y > 0 && y <= 225
    })
    empty = visible || insert ? 0 : empty + 1
    if (empty === 8) warn(f, 'No feet in frame for 8 frames')
    for (const e of fx)
      if (e.age === 0 && ['impact', 'ring', 'spark'].includes(e.kind)) {
        const [x, y] = project(e.x, e.y)
        if (!range(x, 10, 390) || !range(y, 10, 215)) warn(f, e.kind + ' near or beyond frame edge')
      }
    for (const [at, id, other] of scene.contacts ?? [])
      if (at === f) {
        const p = actors[id],
          q = actors[other]
        if (!p || !q) {
          warn(f, 'Missing actor at contact')
          continue
        }
        const [x, y] = project((p.x + q.x) / 2, (p.y + q.y) / 2 - 8 * p.scale)
        if (!range(x, 0, 400) || !range(y, 0, 225)) warn(f, 'Contact outside frame')
        const source = shot.district?.ground ?? actors
        const a = source[id],
          b = source[other]
        if (
          Math.abs(a.y - b.y) > 12 ||
          Math.abs(a.x - b.x) > 12 * a.scale + 8 * b.scale ||
          a.dir * (b.x - a.x) < 0
        )
          warn(f, 'Check spacing and facing at contact')
      }
    last = shot
  }
  return warnings
}
