// A short score expands into ordinary, editable CNS Cinema JSON. The renderer
// never sees the shorthand. Time within each beat starts at zero.
import references from './references.mjs'
import { move } from './blocking.mjs'
import { shot } from './shots.mjs'
import { validate, monsters, poses, sounds } from './timeline.mjs'
const entries = Object.entries
const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
function check(v, msg) {
  if (!v) throw Error(msg)
}
function fields(v, allowed, label) {
  check(object(v), label + ' must be an object')
  for (const k of Object.keys(v)) check(allowed.includes(k), label + ' unknown field ' + k)
}
const pair = (a, b) => Number.isFinite(a) && Number.isFinite(b)
function put(track, key) {
  if (track.at(-1)?.[0] === key[0]) track.pop()
  track.push(key)
}
function bounds(at, count, label) {
  check(Number.isInteger(at) && at >= 0 && at < count, label + ' offset must be 0 to ' + (count - 1))
}

// Core gestures are relative to the two performers. No hardcoded cast or set.
const hits = {
  tap: { stop: 2, sound: 'hit' },
  heavy: { stop: 4, sound: 'thump', style: 'crush' },
  ink: { stop: 6, sound: 'thump', style: 'ink' },
}
function impact(out, at, count, hit) {
  check(Array.isArray(hit) && hit.length === 3, 'hit needs [attacker,receiver,tap|heavy|ink]')
  const [from, to, weight] = hit
  check(Object.hasOwn(hits, weight), 'Unknown hit weight ' + weight)
  const { stop, sound, style } = hits[weight]
  check(count >= stop + 2, 'Give the hit at least ' + (stop + 2) + ' frames')
  check(from !== to && [from, to].every((id) => Object.hasOwn(out.actors, id)), 'Check hit roles')
  const a = out.actors[from],
    b = out.actors[to]
  const [, x, , d] = a.keys.at(-1),
    [, y, , other] = b.keys.at(-1)
  const near = Math.abs(x - y)
  check(
    d * (y - x) > 0 &&
      near <= 12 * a.scale + 8 * b.scale &&
      near >= 5 * a.scale &&
      Math.abs(a.foot - b.foot) <= 12,
    'Bring the attacker into reach and face the receiver before contact',
  )
  const point = [Math.round(x + (y - x) * 0.64), Math.round(a.foot - a.scale * 9.5)]
  const punch = !monsters.includes(a.look) && weight === 'ink'
  put(a.keys, [at, x, punch ? 'drive' : 'strike', d, 'hold'])
  put(b.keys, [at, y, monsters.includes(b.look) && b.look !== 'hollow' ? 'buckle' : 'recoil', other, 'hold'])
  out.contacts.push([at, from, to])
  out.fx.push({ at, kind: 'stop', duration: stop }, { at, kind: 'pinch', point, duration: 1 })
  out.sound.push([at, sound])
  if (punch) out.fx.push({ at: at + 1, kind: 'knuckle', target: from, duration: 3 })
  if (style) {
    out.fx.push({ at: at + stop - 2, kind: 'impact', duration: 2, point, style })
    out.sound.push([at + stop - 2, weight === 'ink' ? 'rupture' : 'hit'])
  }
  out.fx.push({ at: at + stop, kind: style ? 'surge' : 'spark', duration: 10, point, direction: d })
  out.marks.push([at, 'Contact'], [at + stop, 'Release'])
}

function play(out, b) {
  fields(
    b,
    ['frames', 'act', 'move', 'shot', 'camera', 'say', 'sound', 'fx', 'mark', 'hit', 'land', 'eye', 'step'],
    'beat',
  )
  const t = out.frames,
    n = b.frames,
    end = t + n
  check(Number.isInteger(n) && n >= 2 && end <= 2880, 'Use 2 or more frames per beat, up to 2880 in total')
  const act = b.act ?? {}
  check(object(act), 'act must name roles')
  check(Array.isArray(b.sound ?? []) && Array.isArray(b.fx ?? []), 'Use an array for sound and fx')
  if (b.hit !== undefined) check(Array.isArray(b.hit), 'hit needs [attacker,receiver,tap|heavy|ink]')
  const actor = (id) => {
    check(typeof id === 'string' && Object.hasOwn(out.actors, id), 'Unknown role ' + id)
    return out.actors[id]
  }
  for (const [id, action] of entries(act)) {
    const a = actor(id)
    const [, x, , dir] = a.keys.at(-1)
    const row = typeof action === 'string' ? [action] : action
    check(
      Array.isArray(row) && row.length >= 1 && row.length <= 5,
      'Use pose or [pose,toX,face,curve,lift] for ' + id,
    )
    const [pose, to = x, face = dir, curve = pose === 'run' || pose === 'walk' ? 'linear' : 'smooth', lift] =
      row
    check(
      poses.includes(pose) && Number.isFinite(to) && [1, -1].includes(face),
      'Check pose, destination or direction of ' + id,
    )
    check(!b.hit?.slice(0, 2).includes(id), 'Stage ' + id + ' before the hit, then move in the next beat')
    put(a.keys, [t, x, pose, face, curve])
    if (lift !== undefined) {
      check(Number.isFinite(lift) && lift > 0 && end < 2880, 'Check flight height')
      ;(a.flight ??= []).push([t, end, lift, 0])
    }
    // The next beat replaces this endpoint without resetting other tracks.
    if (to !== x || lift !== undefined) put(a.keys, [end, to, lift ? 'down' : 'idle', face, 'hold'])
  }
  if (b.step !== undefined) {
    check(Number.isInteger(b.step) && b.step >= 1 && b.step <= 12, 'step is 1–12 frames per drawing')
    for (const a of Object.values(out.actors)) put(a.cadence, [t, b.step])
  }
  if (b.move !== undefined) move(out, b, put)
  if (b.shot !== undefined) shot(out, b, put)
  if (b.camera !== undefined) {
    check(!out.orbit, 'Cannot pan a flat camera during an orbit')
    const cam = b.camera
    check(Array.isArray(cam) && cam.length === 3 && cam.every(Number.isFinite), 'camera needs [x,y,zoom]')
    const last = out.camera.at(-1)
    put(out.camera, [t, ...last.slice(1, 4), 'smooth'])
    put(out.camera, [end, ...cam, 'hold'])
  }
  if (b.hit !== undefined) impact(out, t, n, b.hit)
  if (b.land !== undefined) {
    const a = actor(b.land)
    const foot = a.keys.findLast((k) => k[0] <= t)
    const point = [foot[1], a.foot]
    out.fx.push(
      { at: t, kind: 'scar', point, duration: 1 },
      { at: t, kind: 'dust', point, duration: Math.min(n, 24) },
    )
    out.sound.push([t, 'crash'])
  }
  if (b.eye !== undefined) {
    check(!monsters.includes(actor(b.eye).look), 'eye needs a human role')
    check(!b.hit && !b.say, 'Keep the eye insert separate from the hit or caption')
    out.fx.push({ at: t, kind: 'eye', target: b.eye, duration: n })
    out.sound.push([t, 'hiss'])
  }
  if (b.say !== undefined) out.fx.push({ at: t, kind: 'caption', text: b.say, duration: n })
  for (const row of b.sound ?? []) {
    const [offset, cue] = typeof row === 'string' ? [0, row] : row
    bounds(offset, n, 'sound')
    check(sounds.includes(cue), 'Unknown sound ' + cue)
    out.sound.push([t + offset, cue])
  }
  for (const fx of b.fx ?? []) {
    const e = typeof fx === 'string' ? { kind: fx } : fx
    const start = e.at ?? 0
    bounds(start, n, 'fx')
    out.fx.push({ ...e, at: t + start, duration: e.duration ?? n - start })
  }
  if (b.mark !== undefined) {
    const [offset, label] = typeof b.mark === 'string' ? [Math.floor(n / 2), b.mark] : b.mark
    bounds(offset, n, 'mark')
    out.marks.push([t + offset, label])
  }
  out.frames = end
}

// Graft a reviewed ending using its actual tracks, not a second transcription.
// All cues, landing points and camera keys move together with the two marks.
function finish(out, name) {
  check(['stylized', 'aftershock'].includes(name), 'Choose stylized or aftershock')
  const ref = structuredClone(references[name])
  const { runner, curse } = out.actors
  check(
    runner && curse && !monsters.includes(runner.look) && monsters.includes(curse.look),
    'Finale needs a human runner and a curse',
  )
  check(
    name !== 'aftershock' || curse.look === 'mire',
    'Aftershock needs Mire’s portrait and body. Use stylized for another curse.',
  )
  if (!out.frames) {
    ref.actors.runner.look = runner.look
    ref.actors.curse.look = curse.look
    ref.title = out.title
    ref.music = out.music
    ref.set = out.set
    if (out.environment) ref.environment = out.environment
    if (ref.set !== 'platform') {
      ref.fx = ref.fx.filter((e) => e.kind !== 'train')
      ref.sound = ref.sound.filter(([, cue]) => cue !== 'bell')
    }
    return ref
  }
  const start = out.frames,
    cut = ref.fx.find((e) => e.kind === 'charge').at,
    dt = start - cut
  const [, x, , d] = runner.keys.at(-1),
    [, y, , facing] = curse.keys.at(-1)
  const dx = x - ref.actors.runner.keys.find((k) => k[0] === cut)[1]
  const aim = ref.actors.curse.keys.findLast((k) => k[0] <= cut)[1] + dx
  check(
    d === 1 && facing === -1 && Math.abs(y - aim) <= 3,
    'Finish the lead-in with runner facing right and curse 245 pixels to its right facing left',
  )
  const shift = (rows, adjust = () => {}) =>
    rows
      .filter((r) => r[0] >= cut)
      .map((r) => {
        const k = [r[0] + dt, ...r.slice(1)]
        adjust(k)
        return k
      })
  for (const [id, a] of entries(ref.actors)) {
    const role = out.actors[id]
    if (id === 'curse') put(role.keys, [start, y, 'lean', -1])
    for (const k of shift(a.keys, (k) => (k[1] += dx))) put(role.keys, k)
    put(role.cadence, [start, a.cadence.findLast((r) => r[0] <= cut)[1]])
    for (const k of shift(a.cadence)) put(role.cadence, k)
    if (a.flight) role.flight = [...(role.flight ?? []), ...shift(a.flight, (k) => (k[1] += dt))]
  }
  for (const k of shift(ref.camera, (k) => (k[1] += dx))) put(out.camera, k)
  for (const e of ref.fx.filter((e) => e.at >= cut)) {
    e.at += dt
    if (e.point) e.point[0] += dx
    out.fx.push(e)
  }
  for (const key of ['marks', 'contacts', 'sound']) out[key].push(...shift(ref[key]))
  out.frames += ref.frames - cut
  return out
}
export function compose(score) {
  fields(score, ['title', 'set', 'music', 'cast', 'camera', 'beats', 'finale', 'environment'], 'score')
  const { title, set = 'roof', music = 'off', camera = [200, 112.5, 1], beats = [], finale } = score
  const cast = score.cast ?? (finale ? { runner: 'watcher', curse: 'mire' } : {})
  check(object(cast) && entries(cast).length > 0 && entries(cast).length <= 12, 'Provide a cast')
  check(Array.isArray(beats) && beats.length <= 100, 'Use up to 100 beats')
  check(Array.isArray(camera) && camera.length === 3, 'Opening camera needs [x,y,zoom]')
  const out = {
    title,
    set,
    music,
    actors: {},
    frames: 0,
    camera: [[0, ...camera, 'hold']],
    marks: [],
    sound: [],
    fx: [],
    contacts: [],
  }
  if (score.environment !== undefined) out.environment = structuredClone(score.environment)
  for (const [id, row] of entries(cast)) {
    check(/^[a-z][a-z0-9_-]{0,30}$/.test(id) && !(id in Object.prototype), 'Check cast name ' + id)
    if (typeof row === 'string')
      check(['runner', 'curse'].includes(id), 'Give ' + id + ' a position with [look,x,face]')
    const a = typeof row === 'string' ? [row, id === 'runner' ? 69 : 314, id === 'runner' ? 1 : -1] : row
    check(
      Array.isArray(a) && a.length >= 2 && a.length <= 6,
      'Cast ' + id + ' as [look,x,face,pose,foot,scale]',
    )
    const [look, x, face = 1, pose = 'idle', foot = id === 'curse' ? 186 : 187, scale = 3.65] = a
    check(pair(x, foot) && typeof look === 'string', 'Check ' + id + ' position and look')
    if (finale && ['runner', 'curse'].includes(id))
      check(foot === (id === 'curse' ? 186 : 187) && scale === 3.65, 'Use standard finale height and scale')
    out.actors[id] = { look, foot, scale, keys: [[0, x, pose, face, 'hold']], cadence: [[0, 2]] }
  }
  for (const [i, b] of beats.entries()) {
    try {
      play(out, b)
    } catch (e) {
      throw Error('Beat ' + (i + 1) + ' · ' + e.message)
    }
  }
  if (finale !== undefined) {
    if (!beats.length) {
      check(
        !score.camera && entries(cast).length === 2 && Object.values(cast).every((v) => typeof v === 'string'),
        'Reference replay takes two look names and its own camera',
      )
      return validate(finish(out, finale))
    }
    finish(out, finale)
  }
  check(out.frames > 0, 'Add beats or a finale')
  for (const track of [out.camera, ...Object.values(out.actors).map((a) => a.keys)]) {
    if (track.at(-1)[0] === out.frames) track.at(-1)[0]--
  }
  for (const a of Object.values(out.actors)) {
    if (a.cadence.at(-1)[0] === out.frames) a.cadence.pop()
    check((a.flight?.at(-1)?.[1] ?? -1) < out.frames, 'Add a landing beat after flight')
  }
  if (out.orbit)
    check(!score.camera && !score.finale, 'Orbit supplies its own camera. Use a separate take for the finale.')
  for (const e of out.fx) {
    if (e.kind === 'scar' || e.kind === 'fracture') e.duration = out.frames - e.at
    if (e.kind === 'surge' || e.kind === 'spark') e.duration = Math.min(e.duration, out.frames - e.at)
  }
  out.marks.sort((a, b) => a[0] - b[0])
  return validate(out)
}
export function expand(input) {
  return object(input) && ('beats' in input || 'finale' in input) ? compose(input) : input
}
