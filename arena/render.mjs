import { appearance, pixels, fieldAvatar, fieldCast, platformArt } from './actors.mjs'

// Live figures use the Pocket sprites from the Annex field study (Mallow's choice,
// 13 December 2026). Named roster members keep their study look. Anyone else gets a
// Pocket look from their appearance seed. Curses use the study's creatures.
const POCKET = 'Pocket'
const cuts = ['crop', 'bob', 'part', 'knot']
let study = null
function pocketArt() {
  if (!study) {
    const art = platformArt()
    study = { art, people: new Map(fieldCast().map((p) => [p.name, p])), curses: [10, 11, 12, 13] }
  }
  return study
}
export function pocketPerson(c) {
  const known = pocketArt().people.get(c.name)
  if (known) return known
  const lk = appearance(c.look)
  return {
    name: c.name,
    hair: [lk.hair, lk.hair2],
    accent: lk.acc,
    cut: cuts[(c.look?.seed ?? 1) % cuts.length],
    skin: lk.skin,
    coat: '#333952',
    long: !!lk.scarf,
  }
}
export function pocketCurse(c) {
  const { curses } = pocketArt()
  return curses[(c.look?.seed ?? 0) % curses.length]
}
const curseSize = { 10: 40, 11: 36, 12: 52, 13: 44 }
import { W, H, T, point as center, cell, visible, doorVertical } from './court.mjs'
import { render25dFrame, windowInwardDir, furnitureYaw } from './render25d.mjs'
import { present, held } from './objects.mjs'
import { region } from './editor.mjs'

const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n))
const ease = (t) => 1 - (1 - t) ** 3
const mix = (a, b, t) => a + (b - a) * t
const point = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) })
const angle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x)
const offset = (o, theta, r) => ({ x: o.x + Math.cos(theta) * r, y: o.y + Math.sin(theta) * r })
const TAU = Math.PI * 2
const atX = (at) => 36 + 36 * at
export function layout(s) {
  if (s.width) return Object.fromEntries(Object.values(s.cast).map((a) => [a.id, center(a.at, s.width)]))
  const out = {}
  for (const a of Object.values(s.cast)) {
    const x = atX(a.at),
      y = 48 + 80 * a.lane
    const free = (v) => Object.values(out).every((p) => Math.abs(p.x - x) >= 30 || Math.abs(p.y - v) >= 33)
    const choices = [y, 88, 54, 122, 38, 138].filter(free).sort((u, v) => Math.abs(u - y) - Math.abs(v - y))
    out[a.id] = { x, y: choices[0] ?? y }
  }
  return out
}

const recipes = {
  strike: ['dash', 'impact', '#ffe9ac'],
  ember: ['orb', 'fire', '#ff893a', 0.65],
  flare: ['orb', 'fire', '#ff7626'],
  wave: ['wave', 'fire', '#ff6026', 1.5],
  whip: ['lash', 'slash', '#9981d9'],
  rise: ['ground', 'shards', '#a08bdb'],
  pool: ['ground', 'ring', '#8176ca'],
  shell: ['ground', 'ring', '#adc6fa'],
  crush: ['ground', 'shards', '#aa8cf6'],
  heal: ['ground', 'ring', '#83ffb2'],
  lantern: ['throw', 'shards', '#ffc363'],
  tear: ['dash', 'shards', '#d4cac3'],
  volt: ['beam', 'lightning', '#7ae6ff'],
  cleave: ['dash', 'slash', '#ff647e'],
  toll: ['wave', 'ring', '#c89bff'],
  frost: ['orb', 'shards', '#8ef0ff'],
}
export const travels = ['dash', 'leap', 'orb', 'beam', 'swarm', 'lash', 'wave', 'ground', 'throw']
export const impacts = ['impact', 'slash', 'fire', 'lightning', 'shards', 'ring', 'smoke']
export function recipe(a) {
  const [travel, impact, color, size = 1] = recipes[a.cue] ?? ['ground', 'ring', '#a7e4ff']
  return {
    travel: travels.includes(a.travel) ? a.travel : travel,
    impact: impacts.includes(a.impact) ? a.impact : impact,
    color: /^#[0-9a-f]{6}$/i.test(a.color) ? a.color : color,
    size: clamp(a.size ?? size, 0.5, 2),
  }
}
export const duration = (a) =>
  a.path
    ? Math.min(2200, 200 + a.path.length * 145)
    : a.object
      ? a.operation && a.operation !== 'throw'
        ? 720
        : 1460
      : a.cue === 'move'
        ? 425
        : a.flash
          ? 1180
          : 840
export const contact = (a) => (a.object ? 0.72 : a.cue === 'move' ? 0.5 : a.flash ? 0.34 : 0.47)
// The board samples a pose. No timers, state changes or random rolls during drawing.
export function beat(action, t) {
  const hit = contact(action),
    { travel } = recipe(action)
  const walk = action.cue === 'move',
    rush = ['dash', 'leap'].includes(travel)
  const load = clamp(t / 0.18),
    send = clamp((t - 0.18) / (hit - 0.18))
  const recover = clamp((t - hit - (action.flash ? 0.14 : 0.046)) / 0.31)
  const strike = action.cue === 'strike' || (rush && action.direct)
  const snap = strike ? clamp((send - 0.44) / 0.56) ** 2 : ease(send)
  const drive = rush ? (strike ? send ** 3 : send ** 2) : 0
  const phase = clamp((t - hit) / (1 - hit))
  return {
    load,
    send,
    phase,
    recover,
    walk,
    rush,
    reach: drive * (1 - ease(recover)),
    arm: (1 - recover) * (-0.7 * load + 1.9 * snap),
    crouch: load * (1 - send),
    progress: walk ? t * t * (3 - 2 * t) : ease(recover),
    recoil: Math.sin(Math.PI * clamp(phase * 2.2)),
    dodge: Math.sin(Math.PI * clamp((t - hit + 0.14) / 0.4)),
  }
}
const idle = () => ({ arm: 0, arm2: 0, crouch: 0, walk: 0, h: 0 })
function effects(b, fx, A, B, beat, flash, now) {
  const { disc, seg, ringPx, R } = b,
    { color: c, size: k, travel, impact } = fx
  const { load, send: q, phase: f } = beat,
    theta = angle(A, B)
  const line = (a, z, color, w = 1) => seg(a.x, a.y, z.x, z.y, color, w)
  const dot = (p, r, color) => disc(p.x, p.y, r, color)
  const ring = (p, r, color) => ringPx(p.x, p.y, r, color)
  if (q === 0 && load > 0 && !beat.rush) ring(A, 12 - load * 7, c)
  if (q > 0 && q < 1) {
    if (travel === 'orb' || travel === 'throw') {
      for (let i = 7; i >= 0; i--) {
        const u = clamp(q - i * 0.032),
          p = point(A, B, u)
        p.y -= Math.sin(Math.PI * u) * (travel === 'throw' ? 22 : 6)
        dot(p, (1 - i / 9) * (travel === 'throw' ? 5 : 3.8) * k, i === 0 ? '#fff9d9' : i < 4 ? c : '#853841')
        if (travel === 'throw' && i === 0) {
          R(p.x - 4, p.y - 4, 8, 8, '#696271')
          R(p.x - 2, p.y - 2, 4, 4, c)
        }
      }
    } else if (travel === 'beam') {
      const p = point(A, B, ease(q))
      line(A, p, c, 5 * k)
      line(A, p, '#fff9df', 2 * k)
    } else if (travel === 'swarm') {
      for (let i = 0; i < 12; i++) {
        const u = q ** (1 + i * 0.075),
          p = point(A, B, u)
        const z = offset(p, TAU * (i * 0.38 + q), Math.sin(u * Math.PI) * (12 + i))
        dot(z, 1.6 * k, c)
        R(z.x, z.y, 1, 1, '#fff')
      }
    } else if (travel === 'lash') {
      let prev = A
      for (let i = 1; i <= 30; i++) {
        const u = i / 30,
          p = offset(
            point(A, B, u * q),
            theta + TAU / 4,
            Math.sin(u * 8 - q * 9) * Math.sin(u * Math.PI) * 10,
          )
        line(prev, p, c, 5 * k * (1 - u * 0.8))
        line(prev, p, '#130e20', 3 * k * (1 - u * 0.8))
        prev = p
      }
    } else if (travel === 'wave') {
      const p = point(A, B, q)
      for (let j = -6; j <= 6; j++)
        dot(offset(p, theta + TAU / 4, j * 3 * q), 2 + Math.sin(j + q * 9), j % 2 ? c : '#ffe269')
    } else if (travel === 'ground') ring(B, (1 - q) * 16 + 3, c)
  }
  if (f <= 0 || f >= 1) return
  const r = 18 * k * ease(f)
  if (flash) {
    if (f < 0.28) dot(B, 17 * (1 - f), '#08030b')
    for (let j = 0; j < 9; j++) {
      let prev = B
      for (let i = 1; i <= 5; i++) {
        const p = offset(B, j * 2.4 + 0.2 * Math.sin(i * 13 + j + Math.floor(f * 8)), i * 10 * (1 - f))
        line(prev, p, '#ff143f', 3)
        line(prev, p, '#08050b', 1.7)
        prev = p
      }
    }
  }
  if (impact === 'impact' && beat.rush && !flash) {
    const hit = offset(B, theta, -5)
    for (let j = -4; j <= 4; j++) {
      const a = theta + j * 0.37,
        dist = (12 + (j % 2 === 0 ? 9 : 0)) * ease(f)
      const tail = offset(hit, a, dist * f),
        tip = offset(hit, a, dist)
      if (f < 0.69) line(tail, tip, j % 2 === 0 ? '#fff4db' : c, f < 0.22 ? 2 : 1)
    }
    if (f < 0.2) dot(hit, 5 * (1 - f * 5), '#fff')
    return
  }
  if (impact === 'slash') {
    const a = offset(B, theta - 1.1, r * 1.6),
      z = offset(B, theta + 2.04, r * 1.6)
    line(a, z, c, 4 * (1 - f))
    line(a, z, '#fffee8')
  } else if (impact === 'lightning') {
    for (let i = 0; i < 6; i++) {
      const p = offset(B, i * 1.04, r * 0.52)
      line(B, p, '#fff', 2)
      line(p, offset(p, i * 1.04 + 0.6, r * 0.87), c)
    }
  } else if (impact === 'ring' || impact === 'impact' || flash) {
    ring(B, r, c)
    if (f < 0.5) ring(B, r * 0.8, '#fff3d8')
  }
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4 + theta,
      p = offset(B, a, r * (0.4 + ((i * 7) % 19) / 17))
    if (impact === 'fire' || impact === 'smoke') p.y -= f * ((i % 7) + 6)
    if (impact === 'shards') p.y -= Math.sin(f * Math.PI) * ((i % 6) + 4)
    const shade =
      impact === 'fire'
        ? ['#fffbc0', '#ffca32', c, '#ec4323'][i % 4]
        : impact === 'smoke'
          ? '#686378'
          : i % 4
            ? c
            : '#fff'
    const size = impact === 'smoke' ? 4 : impact === 'fire' || impact === 'shards' ? 2 : 1
    if (f < 0.55 + (i % 5) * 0.11) dot(p, size * k * (1 - f * 0.6), shade)
  }
  if (f < 0.23) dot(B, (1 - f / 0.23) * 7, '#fff')
}

export const treatments = {
  lantern: {
    name: 'Lantern',
    stone: '#424353',
    oak: '#835540',
    slate: '#38566a',
    tile: '#5c787a',
    brick: '#64434c',
    wall: '#575467',
    light: '#ffaf50',
  },
  morning: {
    name: 'Daylight',
    stone: '#858684',
    oak: '#b48b5a',
    slate: '#728586',
    tile: '#84a499',
    brick: '#a86a56',
    wall: '#586570',
    light: '#fff3ae',
  },
  violet: {
    name: 'After hours',
    stone: '#242842',
    oak: '#583555',
    slate: '#21355b',
    tile: '#2b5062',
    brick: '#492743',
    wall: '#3b3457',
    light: '#ff5878',
  },
}
export function renderer(canvas, trial, surface = () => document.createElement('canvas')) {
  let w = W * T,
    h = H * T,
    width = W
  const center = (k) => ({ x: ((k % width) + 0.5) * T, y: (Math.floor(k / width) + 0.5) * T })
  const layer = surface()
  const L = layer.getContext('2d', { willReadFrequently: true }),
    ctx = canvas.getContext('2d', { willReadFrequently: true }),
    b = pixels(L)
  const { disc, seg, R, ringPx } = b
  function resize(s) {
    width = s.width
    w = width * T
    h = s.height * T
    if (layer.width !== w || layer.height !== h || canvas.width !== w * 2 || canvas.height !== h * 2) {
      layer.width = w
      layer.height = h
      canvas.width = 2 * w
      canvas.height = 2 * h
    }
  }
  function label(x, y, text, color = '#ffefd8', size = 10) {
    ctx.textAlign = 'center'
    ctx.font = 'bold ' + size * 2 + 'px Consolas,monospace'
    ctx.lineWidth = 5
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#111017'
    ctx.strokeText(text, x * 2, y * 2)
    ctx.fillStyle = color
    ctx.fillText(text, x * 2, y * 2)
  }
  function shade(x, y, r, color, alpha) {
    L.globalAlpha = alpha
    disc(x, y, r, color)
    L.globalAlpha = 1
  }
  function item(kind, x, y, count = 1, off = false, cover, covers, yaw = 0) {
    const box = (u, v, a, d, c) => R(x + u, y + v, a, d, c)
    const wood = '#97654b',
      dark = '#211d26',
      cream = '#ded0ae'
    if (!count && kind !== 'shelf') return
    shade(x + 1, y + 2, kind === 'rock' || kind === 'book' ? 5 : 9, '#0a0913', 0.45)
    const rot =
      kind === 'chair'
        ? yaw + Math.PI
        : ['shelf', 'desk', 'sink', 'stall', 'book'].includes(kind)
          ? yaw
          : 0
    if (rot) {
      L.save()
      L.translate(x, y)
      L.rotate(rot)
      L.translate(-x, -y)
    }
    switch (kind) {
      case 'lamp':
        if (off) {
          disc(x, y, 6, dark)
          disc(x, y, 4, '#79747c')
          break
        }
        for (let i = 1; i <= 4; i++) shade(x, y, 6 * i, '#ffb158', 0.08)
        disc(x, y, 6, dark)
        disc(x, y, 5, '#b77c43')
        disc(x, y, 4, '#ffbb59')
        disc(x, y, 2, '#fffcd4')
        for (const u of [-1, 1]) for (const v of [-1, 1]) box(3 * u, 3 * v, 1, 1, dark)
        break
      case 'rock':
        disc(x, y, 4, '#292632')
        disc(x, y - 1, 3.6, '#998c84')
        disc(x - 1, y - 2, 2, '#d0c5ab')
        box(2, -1, 2, 2, '#706272')
        break
      case 'book':
        box(-4, -5, 8, 10, cream)
        box(-4, -5, 8, 9, cover ?? '#b84940')
        box(-3, -5, 1, 9, '#79323d')
        box(-1, -3, 4, 2, cream)
        break
      case 'shelf':
        box(-10, -7, 20, 14, wood)
        box(-9, -6, 18, 12, dark)
        for (let i = 0; i < count; i++) {
          box(-8 + i * 6, -5, 5, 10, covers?.[i] ?? ['#be5352', '#458a80', '#d2a759'][i % 3])
          box(-8 + i * 6, -3, 5, 1, cream)
        }
        break
      case 'crate':
        box(-9, -9, 18, 18, dark)
        box(-8, -8, 16, 16, '#b27d52')
        box(-6, -6, 12, 12, '#715040')
        seg(x - 6, y - 6, x + 6, y + 6, '#c68b58', 2)
        seg(x - 6, y + 6, x + 6, y - 6, '#c68b58', 2)
        break
      case 'chair':
        box(-7, -7, 14, 14, dark)
        box(-6, -6, 12, 12, '#407171')
        box(-5, -5, 10, 10, '#568681')
        box(-7, 5, 14, 3, '#26484f')
        box(-6, 5, 12, 1, '#8eb5a0')
        break
      case 'plant':
        disc(x, y, 8, wood)
        for (let i = 0; i < 10; i++)
          disc(
            x + 5 * Math.cos(i * 2.4),
            y + 5 * Math.sin(i * 2.4),
            4,
            ['#235042', '#36674a', '#58805d'][i % 3],
          )
        disc(x, y, 4, '#71905c')
        break
      case 'sink':
      case 'stall':
        box(-9, -9, 18, 18, '#a1b6b1')
        disc(x, y, 6, '#465c63')
        disc(x, y, 4, '#7c999c')
        box(-1, -8, 2, 6, cream)
        if (kind === 'stall') box(-11, -11, 2, 22, dark)
        break
      case 'desk':
        box(-11, -10, 22, 20, '#4c322c')
        box(-10, -9, 21, 18, wood)
        box(-10, -9, 21, 1, '#bd8a5b')
        for (let i = -6; i < 9; i += 4) box(-9, i, 19, 1, '#87533d')
        if (x % 3) {
          box(-6, -5, 8, 10, cream)
          box(-5, -3, 6, 1, '#978b7e')
          box(4, -5, 3, 7, '#432e30')
        } else {
          disc(x, y, 4, dark)
          disc(x, y, 3, '#b2a891')
          disc(x, y, 2, '#492e2e')
        }
    }
    if (rot) L.restore()
  }
  const scratch = surface()
  scratch.width = scratch.height = 64
  const sc = scratch.getContext('2d')
  // One figure on the 1× layer. Sprite poses replace bent limbs: walking uses the
  // Pocket step, strikes and throws the extended pose, combat the ready stance.
  function pocket(c, x, y, face, pose, now, flash, combat, acting) {
    const lying = c.hp <= 0 || c.prone
    const X = Math.round(x),
      Y = Math.round(y - (pose.h || 0) + (pose.crouch > 0.5 ? 1 : 0))
    if (c.curse) {
      const id = pocketCurse(c),
        d = curseSize[id]
      sc.clearRect(0, 0, 64, 64)
      sc.save()
      sc.translate(32, 32)
      pocketArt().art.figure(sc, id, 0, now, acting ? 'Signature' : pose.walk ? 'Move' : 'Idle')
      sc.restore()
      L.save()
      L.imageSmoothingEnabled = false
      L.translate(X, Y)
      // A downed curse lies on its side. Quarter turns keep the pixels square.
      if (lying) L.rotate(Math.PI / 2)
      L.drawImage(scratch, -d / 2, -d / 2, d, d)
      L.restore()
    } else {
      const stride = pose.walk ? Math.sin(pose.walk) : 0
      const extend = Math.max(-0.5, Math.min(1.2, Math.max(pose.arm || 0, pose.arm2 || 0)))
      L.save()
      L.translate(X, Y)
      if (lying) L.rotate(Math.PI / 2)
      fieldAvatar(L, pocketPerson(c), POCKET, lying ? Math.PI / 2 : face, now, {
        stride,
        ready: combat && !lying ? 1 : 0,
        extend: lying ? 0 : extend,
      })
      L.restore()
    }
    if (flash) shade(X, Y - 2, 9, '#ffffff', 0.55)
  }
  let view = { x: 0, y: 0, z: 1 },
    activeMode = 'flat',
    lastCamera = null,
    blendedTheme = null,
    lastThemeAt = 0
  const hexByte = (n) => Math.min(255, Math.max(0, Math.round(n))).toString(16).padStart(2, '0')
  const unpackHex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]
  function smoothTheme(targetTheme, now, hq) {
    const keys = ['stone', 'oak', 'slate', 'tile', 'brick', 'wall', 'light']
    if (!blendedTheme || !hq || now <= 1 || !lastThemeAt) {
      blendedTheme = { name: targetTheme.name }
      for (const k of keys) blendedTheme[k] = targetTheme[k]
      lastThemeAt = now
      return blendedTheme
    }
    const dt = Math.min(0.25, Math.max(0.016, (now - lastThemeAt) / 1000))
    lastThemeAt = now
    const step = Math.min(1, dt * 6)
    blendedTheme.name = targetTheme.name
    for (const k of keys) {
      const a = unpackHex(blendedTheme[k]),
        b = unpackHex(targetTheme[k])
      blendedTheme[k] = '#' + hexByte(a[0] + (b[0] - a[0]) * step) + hexByte(a[1] + (b[1] - a[1]) * step) + hexByte(a[2] + (b[2] - a[2]) * step)
    }
    return blendedTheme
  }
  function draw(
    now,
    {
      state: s,
      publicView = false,
      cinematic = false,
      zoom,
      grid = true,
      viewMode = 'flat',
      camOpts = null,
      quality = 'high',
      domain = null,
      domainOutside = false,
      target,
      focus,
      paths,
      hover,
      motion,
      drag,
      range,
      outline,
      routes = [],
    },
  ) {
    resize(s)
    const W = width,
      height = Math.round(h / T)
    activeMode = viewMode === 'tilt' || viewMode === 'angle' ? viewMode : 'flat'
    const style = trial?.style ?? s.treatment
    const hq = quality !== 'low'
    const theme = smoothTheme(treatments[style], now, hq)
    const act = motion?.action,
      before = motion?.before ?? s
    const u = act ? clamp((now - motion.start) / duration(act)) : 0
    const world = act && u < contact(act) ? before : s
    const can = (k) =>
      !!world.tiles[k] && (!publicView || (world.peek ? visible(world, k) : world.tiles[k].kind !== 'fog'))
    const visList = world.tiles.map((t) => (can(t.at) ? t : null))
    const visAt = (k) => (k >= 0 && k < visList.length ? visList[k] : null)
    const visAt2d = (gx, gy) => (gx >= 0 && gx < W && gy >= 0 && gy < height ? visList[gy * W + gx] : null)
    visAt2d.width = W

    const actor = act?.actor ?? s.active
    const start = center(before.cast[actor]?.at ?? 0)
    const end = center(
      act?.point || act?.path
        ? act.at
        : (before.cast[act?.target ?? target]?.at ?? act?.at ?? before.cast[actor]?.at ?? 0),
    )
    const theta = angle(start, end),
      p = act ? beat(act, u) : null
    const allowed = (a) => a && can(a.at) && (!publicView || !a.hidden)
    const showAct =
      act && allowed(world.cast[actor]) && (!act.target || allowed(world.cast[act.target])) && can(act.at)

    const seen = new Map(),
      actorEntries = []
    for (const c of Object.values(world.cast)) {
      if (!allowed(c)) continue
      const id = c.id,
        e = showAct && act.events.find((v) => v.target === id),
        pose = idle()
      let pos = center(c.at),
        face = c.face ?? (c.curse ? Math.PI / 2 : 0)
      const overlap = seen.get(c.at) ?? 0
      seen.set(c.at, overlap + 1)
      if (!publicView && drag?.id === id) pos = drag
      else if (id === actor && showAct) {
        face = theta
        if (act.path) {
          const route = [before.cast[id].at, ...act.path],
            f = u * act.path.length,
            j = Math.min(Math.floor(f), act.path.length - 1)
          const a = center(route[j]),
            d = center(route[j + 1])
          pos = point(a, d, f - j)
          face = angle(a, d)
          pose.walk = f * TAU
        } else if (act.object) {
          const source = act.object.held ? start : center(act.object.at),
            reach = Math.min(13, Math.hypot(start.x - source.x, start.y - source.y) * 0.5)
          const load = Math.sin(Math.PI * clamp(u / 0.34))
          pos = offset(start, angle(start, source), reach * load)
          face = u < 0.24 ? angle(start, source) : theta
          pose.arm =
            act.operation !== 'throw'
              ? Math.sin(u * Math.PI)
              : u < 0.31
                ? load
                : u < 0.44
                  ? -0.85
                  : 1.25 * (1 - clamp((u - 0.5) / 0.36))
          pose.crouch = load
        } else {
          pose.arm = p.arm
          pose.arm2 = -p.arm * 0.45
          pose.crouch = p.crouch
          pos = offset(
            start,
            theta,
            Math.max(0, Math.hypot(end.x - start.x, end.y - start.y) - 13) * p.reach - p.crouch * 3,
          )
          if (recipe(act).travel === 'leap') pose.h = Math.sin(p.send * Math.PI) * 12
        }
      } else if (e) {
        pos = point(center(before.cast[id].at), center(s.cast[id].at), p.progress)
        if (e.kind === 'miss') pos = offset(pos, theta + 1.57, p.dodge * 10)
        else if (e.damage) pos = offset(pos, theta, p.recoil * (trial?.recoil ?? 7))
        pose.crouch = p.recoil
      } else if (id === s.active && target && allowed(world.cast[target])) face = theta
      if (id === actor && showAct && p.rush && !act.object) {
        face += 0.48 * p.crouch - 0.22 * p.reach
        pose.arm2 = 0.38 * p.crouch - 0.36 * p.reach
      }
      const { x, y } = pos
      if (publicView && !can(cell(Math.floor(x / T), Math.floor(y / T), width))) continue
      const carry = held(world, id).filter((o) => !(act?.object?.id === o.id && u > 0.17))
      const hitText =
        e && !act.scene && p.phase > 0
          ? e.kind === 'miss'
            ? 'MISS'
            : e.kind === 'phase'
              ? 'PHASE'
              : e.damage
                ? '−' + e.damage
                : '✓'
          : null
      actorEntries.push({
        c,
        id,
        e,
        x,
        y,
        face,
        pose,
        now,
        flash: !!(e?.damage && p.phase > 0 && p.phase < 0.19),
        combat: s.combat,
        acting: id === actor && showAct,
        carry,
        overlap,
        hitText,
        hitPhase: p?.phase ?? 0,
      })
    }

    if (activeMode !== 'flat') {
      const drawPocketSprite = (targetCtx, entry, sx, sy, k, boardAz) => {
        const lying = entry.c.hp <= 0 || entry.c.prone
        sc.clearRect(0, 0, 64, 64)
        sc.save()
        sc.imageSmoothingEnabled = false
        const liftY = entry.pose.h ? entry.pose.h : 0
        const crouchY = entry.pose.crouch > 0.5 ? 1 : 0
        sc.translate(32, 36 + crouchY)
        if (entry.c.curse) {
          const id = pocketCurse(entry.c),
            d = curseSize[id]
          if (lying) sc.rotate(Math.PI / 2)
          else if (Math.cos(entry.face + boardAz) < 0) sc.scale(-1, 1)
          pocketArt().art.figure(sc, id, 0, entry.now, entry.acting ? 'Signature' : entry.pose.walk ? 'Move' : 'Idle')
          sc.restore()
          const pxScale = Math.max(0.55, (k / T) * 1.12)
          const drawW = 64 * pxScale
          targetCtx.save()
          targetCtx.imageSmoothingEnabled = false
          targetCtx.drawImage(scratch, Math.round(sx - drawW / 2), Math.round(sy - (36 + d * 0.25) * pxScale), drawW, drawW)
          targetCtx.restore()
        } else {
          const stride = entry.pose.walk ? Math.sin(entry.pose.walk) : 0
          const extend = Math.max(-0.5, Math.min(1.2, Math.max(entry.pose.arm || 0, entry.pose.arm2 || 0)))
          if (lying) sc.rotate(Math.PI / 2)
          fieldAvatar(sc, pocketPerson(entry.c), POCKET, lying ? Math.PI / 2 : entry.face + boardAz, entry.now, {
            stride,
            ready: entry.combat && !lying ? 1 : 0,
            extend: lying ? 0 : extend,
          })
          sc.restore()
          const pxScale = Math.max(0.55, (k / T) * 1.22)
          const drawW = 64 * pxScale
          targetCtx.save()
          targetCtx.imageSmoothingEnabled = false
          targetCtx.drawImage(scratch, Math.round(sx - drawW / 2), Math.round(sy - 45 * pxScale - liftY), drawW, drawW)
          targetCtx.restore()
        }
        if (entry.flash) {
          targetCtx.save()
          targetCtx.globalAlpha = 0.5
          targetCtx.fillStyle = '#ffffff'
          targetCtx.beginPath()
          targetCtx.arc(sx, sy - k * 0.45, k * 0.35, 0, TAU)
          targetCtx.fill()
          targetCtx.restore()
        }
        if (entry.carry.length) {
          const heldItem = entry.carry.at(-1)
          targetCtx.fillStyle = heldItem.kind === 'lamp' && !heldItem.off ? '#ffbb59' : '#d8914a'
          targetCtx.fillRect(Math.round(sx + k * 0.2), Math.round(sy - k * 0.4), Math.max(4, Math.round(k * 0.18)), Math.max(4, Math.round(k * 0.18)))
        }
      }
      const drawEffectsAt =
        showAct && !act.path
          ? (pStart, pEnd, cam) => {
              const fx = recipe(act),
                miss = act.events[0]?.kind === 'miss'
              const A = act.origin != null ? cam.project((act.origin % W) + 0.5, Math.floor(act.origin / W) + 0.5, 0.35) : pStart
              const B = pEnd
              if (act.object) {
                const landP = cam.project((act.landing % W) + 0.5, Math.floor(act.landing / W) + 0.5, 0.15)
                if (u > 0.17 && u < 0.72) {
                  const q = clamp((u - 0.17) / 0.55)
                  const ox = mix(A.sx, landP.sx, q),
                    oy = mix(A.sy, landP.sy, q) - (act.operation === 'throw' ? Math.sin(q * Math.PI) * 32 : 0)
                  ctx.fillStyle = act.object.kind === 'lamp' && !act.object.off ? '#ffbb59' : '#d8914a'
                  ctx.fillRect(Math.round(ox - 6), Math.round(oy - 6), 12, 12)
                }
                if (u > 0.72 && act.operation === 'throw') {
                  ctx.save()
                  ctx.scale(2, 2)
                  effects(pixels(ctx), fx, { x: A.sx / 2, y: A.sy / 2 }, { x: landP.sx / 2, y: landP.sy / 2 }, p, false, now)
                  ctx.restore()
                }
                return
              }
              ctx.save()
              ctx.scale(2, 2)
              effects(
                pixels(ctx),
                fx,
                { x: A.sx / 2, y: A.sy / 2 },
                miss ? offset({ x: B.sx / 2, y: B.sy / 2 }, angle({ x: A.sx, y: A.sy }, { x: B.sx, y: B.sy }) - 1.57, 9) : { x: B.sx / 2, y: B.sy / 2 },
                p,
                act.flash,
                now,
              )
              ctx.restore()
            }
          : null

      lastCamera = render25dFrame(ctx, {
        world,
        width: W,
        height,
        T,
        theme,
        style,
        can,
        publicView,
        cinematic,
        grid,
        zoom,
        viewMode: activeMode,
        camOpts,
        quality,
        domain,
        domainOutside,
        now,
        act,
        before,
        u,
        contact,
        hover,
        focus,
        paths,
        range,
        outline,
        region,
        routes,
        drag,
        target,
        s,
        poseData: { allowed, actors: actorEntries, start, end },
        drawPocketSprite,
        drawEffectsAt,
        drawLabel: label,
      })
      if (showAct && act.flash && p.phase > 0) label(w / 2, 20, 'BLACK FLASH', '#ff4868', 13)
      return
    }
    lastCamera = null
    const wallLike = (k) => {
      const z = visAt(k)
      return !!z && (z.kind === 'wall' || z.kind === 'door')
    }
    const matOf = (n) => (n && n.kind !== 'wall' && n.kind !== 'door' ? n.material ?? world.rooms[n.room]?.material : null)
    const paintQuadMat = (qx, qy, qw, qh, material, k, gx, gy) => {
      R(qx, qy, qw, qh, theme[material])
      if (material === 'oak') {
        for (let j = 0; j < 2; j++) {
          const y0 = qy + j * 5
          R(qx, y0, qw, 1, '#130e2124')
          if ((k + j) % 2 === 0) R(qx + ((j * 3 + gx) % 5), y0 + 2, Math.min(5, qw), 1, '#351a2824')
        }
      } else if (material === 'brick') {
        R(qx, qy + 5, qw, 1, '#130e2124')
      } else if (material === 'tile' && (gx + gy) % 2 === 0) {
        R(qx, qy, qw, qh, '#b9eee810')
      }
    }
    const paintWallQuadrants = (t, x, y, gx, gy) => {
      const k = t.at
      const nN = visAt(k - W),
        nS = visAt(k + W),
        nW = gx > 0 ? visAt(k - 1) : null,
        nE = gx < W - 1 ? visAt(k + 1) : null
      const pick = (cands) => {
        for (const n of cands) {
          const m = matOf(n)
          if (m) return m
        }
        return null
      }
      const qNW = pick([nN, nW, gx > 0 ? visAt(k - W - 1) : null])
      const qNE = pick([nN, nE, gx < W - 1 ? visAt(k - W + 1) : null])
      const qSW = pick([nS, nW, gx > 0 ? visAt(k + W - 1) : null])
      const qSE = pick([nS, nE, gx < W - 1 ? visAt(k + W + 1) : null])
      if (qNW) paintQuadMat(x, y, 11, 11, qNW, k, gx, gy)
      if (qNE) paintQuadMat(x + 11, y, 11, 11, qNE, k + 1, gx, gy)
      if (qSW) paintQuadMat(x, y + 11, 11, 11, qSW, k + 2, gx, gy)
      if (qSE) paintQuadMat(x + 11, y + 11, 11, 11, qSE, k + 3, gx, gy)
    }
    const paintFloorTile = (t, x, y, gx, gy) => {
      const k = t.at
      const material = matOf(t) ?? 'stone'
      R(x, y, T, T, theme[material])
      if (material === 'oak') {
        for (let j = 0; j < 4; j++) {
          const y0 = y + Math.floor((j * T) / 4)
          R(x, y0, T, 1, '#130e2124')
          if (j % 2 === 0) R(x, y0 + 1, T, 1, '#ffd68712')
          if ((gx + j) % 3 === 0) R(x + ((j * 7 + gx * 5) % 18), y0, 1, 5, '#100c2128')
          if ((k + j) % 2 === 0) R(x + ((j * 5 + k) % 13), y0 + 3, 6, 1, '#351a2824')
        }
      } else if (material === 'brick') {
        for (let j = 0; j < 4; j++) {
          const y0 = y + Math.floor((j * T) / 4)
          const seam = (x + j * 11 + gx * 3) % 21
          R(x, y0, T, 1, '#130e2128')
          R(x + seam, y0, 1, 5, '#100c2128')
          if ((k + j) % 2 === 0) R(x, y0 + 1, seam, 4, '#d54e4314')
        }
      } else if (material === 'tile') {
        if ((gx + gy) % 2 === 0) R(x, y, T, T, '#b9eee812')
        R(x + 1, y + 1, T - 2, 1, '#ffeed410')
      } else {
        if ((k * 7) % 5 === 0) R(x + 2, y + 2, 18, 18, '#ffffff07')
        if ((k * 11) % 7 === 0) R(x + 4, y + 4, 14, 14, '#0c112214')
      }
      if (visAt(k - W)?.kind === 'wall' && visAt(k - W)?.solid) R(x, y, T, 4, '#08061a38')
      if (gx > 0 && visAt(k - 1)?.kind === 'wall' && visAt(k - 1)?.solid) R(x, y, 3, T, '#07041b30')
      if (hq) {
        if (visAt(k + W)?.kind === 'wall' && visAt(k + W)?.solid) R(x, y + T - 3, T, 3, '#08061a24')
        if (gx < W - 1 && visAt(k + 1)?.kind === 'wall' && visAt(k + 1)?.solid) R(x + T - 3, y, 3, T, '#07041b22')
      }
      for (let j = 1; j < 5; j++)
        R(
          x + ((k * j * 31) % 20),
          y + ((k * 7 + j * j * 5) % 20),
          (j % 2) + 1,
          1,
          j % 2 ? '#ffffff08' : '#0c112218',
        )
    }

    R(0, 0, w, h, '#0d1018')
    for (let y = 0; y < h; y += 8)
      for (let x = 0; x < w; x += 8) if ((x + y) % 16 === 0) R(x, y, 8, 8, '#131623')
    for (const t of world.tiles) {
      if (!can(t.at)) continue
      const { x: X, y: Y } = center(t.at),
        x = X - 11,
        y = Y - 11
      const k = t.at,
        gx = k % W,
        gy = Math.floor(k / W)
      if (t.kind === 'wall' && t.solid) {
        if (!t.border) paintWallQuadrants(t, x, y, gx, gy)
        const cW = gx > 0 && wallLike(k - 1),
          cE = gx < W - 1 && wallLike(k + 1),
          cN = wallLike(k - W),
          cS = wallLike(k + W)
        const cap = t.border ? '#424050' : '#6f6c80'
        const core = t.border ? '#2c2b38' : t.cladding ?? (t.facade && world.site ? world.site.cladding : theme.wall)
        if (!cS) R(x + (cW ? 0 : 6), y + 14, T - (cW ? 0 : 6) - (cE ? 0 : 6), 5, '#09071444')
        // Thin architectural wall core (8px wide centered) + connected arms
        R(x + 6, y + 6, 10, 10, '#171721')
        if (cW) R(x, y + 6, 7, 10, '#171721')
        if (cE) R(x + 15, y + 6, 7, 10, '#171721')
        if (cN) R(x + 6, y, 10, 7, '#171721')
        if (cS) R(x + 6, y + 15, 10, 7, '#171721')

        R(x + 7, y + 7, 8, 8, cap)
        if (cW) R(x, y + 7, 8, 8, cap)
        if (cE) R(x + 14, y + 7, 8, 8, cap)
        if (cN) R(x + 7, y, 8, 8, cap)
        if (cS) R(x + 7, y + 14, 8, 8, cap)

        R(x + 8, y + 8, 6, 6, core)
        if (cW) R(x, y + 8, 8, 6, core)
        if (cE) R(x + 14, y + 8, 8, 6, core)
        if (cN) R(x + 8, y, 6, 8, core)
        if (cS) R(x + 8, y + 14, 6, 8, core)

        if (!cS && !t.border) {
          const fw = (cE ? 22 : 16) - (cW ? 0 : 6),
            fx = x + (cW ? 0 : 6)
          R(fx, y + 14, fw, 4, core)
          R(fx, y + 14, fw, 1, '#d8c8b355')
          R(fx, y + 17, fw, 1, '#171421aa')
        }
        if (t.facade) {
          const trimCol = t.trim ?? world.site?.trim ?? '#779ab4'
          R(x + 10, y + 10, 2, 2, trimCol)
          if (cW) R(x, y + 10, 11, 2, trimCol)
          if (cE) R(x + 11, y + 10, 11, 2, trimCol)
          if (cN) R(x + 10, y, 2, 11, trimCol)
          if (cS) R(x + 10, y + 11, 2, 11, trimCol)
        }
        if (t.window) {
          if ((cN || cS) && !(cW || cE)) {
            R(x + 7, y + 3, 8, 16, '#17252e')
            R(x + 8, y + 4, 6, 14, '#598390')
            R(x + 8, y + 10, 6, 2, '#18222d')
          } else {
            R(x + 3, y + 7, 16, 8, '#17252e')
            R(x + 4, y + 8, 14, 6, '#598390')
            R(X - 1, y + 8, 2, 6, '#18222d')
          }
        }
        if (t.damage === 'peek') {
          if ((cN || cS) && !(cW || cE)) R(x + 6, y + 8, 10, 6, '#0d1018')
          else R(x + 8, y + 6, 6, 10, '#0d1018')
          R(X - 1, Y - 1, 2, 2, '#ffe69c88')
        } else if (t.damage) {
          for (let j = 0; j < 4; j++)
            seg(X, Y, X + Math.cos(j * 1.4) * 5, Y + Math.sin(j * 1.4) * 5, '#171822')
          disc(X, Y, 2, '#0d1018')
        }
        continue
      }
      if (t.kind === 'door' || t.kind === 'wall') paintWallQuadrants(t, x, y, gx, gy)
      else paintFloorTile(t, x, y, gx, gy)
      if (t.kind === 'wall')
        for (let j = 0; j < 11; j++)
          disc(X + Math.cos(j * 8) * 8, Y + Math.sin(j * 3) * 7, (j % 2) + 1, '#8d8180')
      if (t.kind === 'door') {
        L.save()
        if (doorVertical(visList, W, t)) {
          L.translate(X, Y)
          L.rotate(Math.PI / 2)
          L.translate(-X, -Y)
        }
        R(x, y + 6, 4, 10, '#171721')
        R(x + 18, y + 6, 4, 10, '#171721')
        R(x, y + 7, 3, 8, '#74728a')
        R(x + 19, y + 7, 3, 8, '#74728a')
        R(x + 4, y + 9, 14, 4, '#a08a6a44')
        if (t.solid) {
          R(x + 3, y + 9, 16, 4, '#d8914a')
          R(x + 4, y + 9, 14, 1, '#ffce84')
          R(x + 15, y + 10, 2, 2, '#fff1b2')
        } else {
          R(x + 5, y + 2, 2, 2, '#6dc0a566')
          R(x + 8, y + 4, 2, 2, '#6dc0a566')
          L.save()
          L.translate(x + 4, y + 10)
          L.rotate(-1.12)
          R(0, -1, 14, 3, '#6dc0a5')
          R(0, -1, 14, 1, '#b8f5dc')
          L.restore()
        }
      }
      if (t.braced) {
        R(x + 3, y + 13, 16, 3, '#462932')
        R(x + 3, y + 13, 16, 1, '#ffe681')
        for (const i of [4, 15]) R(x + i, y + 12, 3, 5, '#9994a3')
      }
      if (t.kind === 'door') {
        if (t.wedge) R(x + 5, y + 6, 4, 7, '#fff776')
        L.restore()
      }
      if (!publicView && t.note) R(x + 16, y + 2, 4, 4, '#80ffd4')
      if (t.stairs) {
        for (let j = 0; j < 4; j++) {
          R(x, y + 5 * j, T, 4, '#696371')
          R(x, y + 5 * j, T, 1, '#9895a1')
        }
      }
      if (grid) {
        R(x, y, 1, T, '#f2dfbf14')
        R(x, y, T, 1, '#f2dfbf14')
        R(x, y, 2, 1, '#f2dfbf42')
        R(x, y, 1, 2, '#f2dfbf42')
      }
      if (!publicView && paths?.has(k) && s.combat) R(x + 1, y + 1, 21, 21, '#63e8cc20')
    }
    const visObjMap = new Map()
    for (const o of world.objects) {
      if (!o.carrier && can(o.at) && present(o)) visObjMap.set(o.at, o)
    }
    const lights = []
    for (const o of world.objects) {
      if (o.carrier || !can(o.at) || !present(o)) continue
      const moving = act?.object?.id === o.id && u > 0.17 && u < contact(act)
      if (moving && o.kind !== 'shelf') continue
      const { x, y } = center(o.at)
      const yaw = furnitureYaw(visAt2d, visObjMap, o, o.at % W, Math.floor(o.at / W))
      item(
        o.kind,
        x,
        y,
        o.count - Number(moving),
        o.off,
        o.cover,
        o.covers ?? o.contents?.map((c) => c.cover),
        yaw,
      )
      if (o.kind === 'lamp' && !moving && !o.off) lights.push({ x, y })
    }
    for (const o of world.objects)
      if (o.carrier && o.count && o.kind === 'lamp' && !o.off && world.cast[o.carrier])
        lights.push(center(world.cast[o.carrier].at))
    if (style !== 'morning') R(0, 0, w, h, style === 'violet' ? '#08041f66' : '#15143130')
    function glow(x, y, r, c, power) {
      const g = L.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, c)
      g.addColorStop(1, c + '00')
      L.globalAlpha = power
      L.fillStyle = g
      L.fillRect(x - r, y - r, r * 2, r * 2)
      L.globalAlpha = 1
    }
    L.globalCompositeOperation = 'screen'
    for (const { x, y } of lights) {
      if (hq) {
        glow(x, y, style === 'morning' ? 36 : 68, theme.light, 0.31 + 0.022 * Math.sin(now / 540 + x))
        glow(x, y, 22, theme.light, 0.48)
      } else {
        glow(x, y, style === 'morning' ? 30 : 54, theme.light, 0.32)
      }
    }
    const labels = []
    for (const t of visList) {
      if (!t) continue
      if (t.window && t.solid) {
        const { x, y } = center(t.at)
        const gx = t.at % W,
          gy = Math.floor(t.at / W)
        const { dx, dy } = windowInwardDir(visAt2d, world.site?.outside ?? null, gx, gy)
        const drift = hq ? 0.88 + 0.12 * Math.sin(now / 2400 + gx * 0.7 + gy * 0.4) : 1
        const glowCol = style === 'morning' ? '#fff3b8' : style === 'violet' ? '#7d92ff' : '#7eb6ff'
        glow(x + dx * 12, y + dy * 12, (hq ? 46 : 36) * drift, glowCol, (style === 'morning' ? 0.32 : 0.25) * drift)
      }
    }
    L.globalCompositeOperation = 'source-over'
    for (const o of world.props)
      if (can(o.at)) {
        const { x, y } = center(o.at)
        if (o.wall) R(x - 10, y - 10, 20, 20, '#1c142d')
        else {
          disc(x, y, 10, '#181125')
          ringPx(x, y, 8 + Math.sin(now / 300), '#8868b6')
        }
      }
    for (const t of world.tiles)
      if (t.haze && can(t.at)) {
        const clue = center(t.at)
        for (let i = 0; i < 10; i++)
          shade(
            clue.x + 7 * Math.sin(i * 2 + now / 600),
            clue.y - ((i * 7 + now / 110) % 14),
            3,
            '#ab60ff',
            0.42,
          )
      }
    if (outline != null && hover != null && !publicView) {
      for (const { at, edge } of region(s, outline, hover).cells) {
        const p = center(at)
        R(p.x - 11, p.y - 11, T, T, edge ? '#8af6dc88' : '#8af6dc33')
      }
    }
    if (!publicView) {
      if (hover != null && paths?.get(hover))
        for (const k of paths.get(hover)) {
          const { x, y } = center(k)
          disc(x, y, 2, '#87e6c3')
        }
      for (const k of [hover, focus])
        if (k != null) {
          const { x, y } = center(k)
          L.strokeStyle = k === focus ? '#fbc26f' : '#b3ddd3'
          L.strokeRect(x - 10.5, y - 10.5, 21, 21)
        }
      if (range !== undefined) {
        const { x, y } = center(s.cast[s.active].at),
          r = (range * 3 + 1.5) * T
        L.strokeStyle = '#e0b662'
        L.strokeRect(x - r, y - r, r * 2, r * 2)
      }
    }
    for (const entry of actorEntries) {
      const { c, id, x, y, face, pose, flash, combat, acting, carry, overlap, hitText, hitPhase } = entry
      shade(x + 1, y + 3, 8, '#090916', 0.55)
      if (id === s.active && !publicView) ringPx(x, y, 10, '#6df3c0')
      if (!publicView && id === target) ringPx(x, y, 10, '#ffbd68')
      if (acting && p.rush && !act.object && p.send > 0.58 && p.phase === 0) {
        for (const side of [-1, 1]) {
          const tip = offset({ x, y }, theta + side * 1.57, 6)
          const trail = offset(tip, theta, -(5 + 9 * p.reach))
          seg(trail.x, trail.y, tip.x, tip.y, '#ffdf9988')
        }
      }
      pocket(c, x, y, face, pose, now, flash, combat, acting)
      if (carry.length) {
        const heldItem = carry.at(-1)
        item(heldItem.kind, x + 8, y + 5, 1, heldItem.off, heldItem.cover)
      }
      if (s.combat && !cinematic) {
        R(x - 8, y - 13, 16, 2, '#120d17')
        R(x - 8, y - 13, Math.round((16 * c.hp) / c.hpMax), 2, '#f75467')
      }
      const caption = c.name + (c.hidden ? ' • hidden' : '')
      let baseline = y + 17 + overlap * 10
      const below = Object.values(world.cast).some(
        (other) =>
          other !== c &&
          allowed(other) &&
          center(other.at).y > y + 9 &&
          center(other.at).y < y + 29 &&
          Math.abs(center(other.at).x - x) < 24,
      )
      if (
        below ||
        (showAct &&
          Math.abs(start.y - y - T) < 5 &&
          Math.abs(end.y - y - T) < 5 &&
          x >= Math.min(start.x, end.x) &&
          x <= Math.max(start.x, end.x))
      )
        baseline = y - (s.combat ? 20 : 16)
      const half = caption.length * 2.7 + 2
      const left = x - 14 - half,
        right = x + 14 + half
      // Keep the name close even when furniture fills both neighboring cells.
      const choices = [
        [x, baseline],
        [x, y - (s.combat ? 21 : 16)],
        [left, y + 3],
        [right, y + 3],
        [x, y + 29],
        [x, y - 31],
        [x, y - 39],
        [x, y + 40],
      ]
      const anchor = choices.find(
        ([u, v]) =>
          u >= half &&
          u <= w - half &&
          v >= 9 &&
          v < h &&
          !visList.some((t) => t && (t.window || t.damage || t.kind === 'door') &&
            Math.abs(center(t.at).x - u) < half + 7 && Math.abs(center(t.at).y - v) < 13) &&
          !labels.some(
            ([lx, ly, text]) => Math.abs(lx - u) < text.length * 2.7 + half && Math.abs(ly - v) < 10,
          ) &&
          !world.objects.some(
            (o) =>
              !o.carrier &&
              present(o) &&
              can(o.at) &&
              Math.abs(center(o.at).x - u) < half + 5 &&
              Math.abs(center(o.at).y - v) < 10,
          ) &&
          !Object.values(world.cast).some(
            (other) =>
              other !== c &&
              allowed(other) &&
              Math.abs(center(other.at).x - u) < half + 7 &&
              Math.abs(center(other.at).y - v) < 12,
          ),
      )
      labels.push([...(anchor ?? [x, baseline]), caption, c.color, 9])
      if (hitText) labels.push([x, y - 16 - 10 * hitPhase, hitText, '#fff4ce', 10])
    }
    if (showAct && !act.path) {
      const fx = recipe(act),
        miss = act.events[0]?.kind === 'miss'
      if (act.radius && u > 0.16) {
        const r = (act.radius + 0.5) * T * ease(clamp((u - 0.16) / 0.4))
        L.strokeStyle = miss ? '#88778d' : fx.color
        L.strokeRect(
          Math.round(end.x - r) + 0.5,
          Math.round(end.y - r) + 0.5,
          Math.round(r * 2),
          Math.round(r * 2),
        )
      }
      if (act.scene && !act.object && act.events[0]?.kind === 'miss') {
        if (p.phase > 0 && p.phase < 0.6) ringPx(end.x, end.y, 6 + p.phase * 6, '#8b8090')
      } else if (act.object) {
        const origin = act.object.held ? { x: start.x + 8, y: start.y + 5 } : center(act.object.at),
          hand = offset(start, theta + Math.PI * 0.75, 9),
          release = offset(start, theta + 0.24, 13),
          land = center(act.landing)
        const q = clamp((u - 0.44) / 0.28),
          a = point(release, land, q)
        if (u > 0.17 && u < 0.72) {
          let o =
            u < 0.34
              ? point(origin, hand, (u - 0.17) / 0.17)
              : u < 0.44
                ? point(hand, release, (u - 0.34) / 0.1)
                : a
          if (
            act.operation === 'take' ||
            act.operation === 'drop' ||
            act.operation === 'return' ||
            act.operation === 'wedge'
          ) {
            const dest = act.operation === 'take' ? { x: start.x + 8, y: start.y + 5 } : land
            o = point(origin, dest, ease(clamp((u - 0.17) / 0.55)))
          } else if (q > 0) {
            shade(o.x, o.y, 4, '#090912', 0.5)
            o.y -= Math.sin(q * Math.PI) * 15
            seg(o.x, o.y, o.x - 8 * Math.cos(theta), o.y - 8 * Math.sin(theta), '#dbc6a4')
          }
          item(act.object.kind, o.x, o.y, 1, act.object.off, act.object.cover)
        }
        if (u > 0.72 && act.operation === 'throw') effects(b, fx, start, land, p, false, now)
      } else if (miss && p.rush) {
        if (p.phase < 0.25 && p.send > 0.78) {
          const z = offset(end, theta, 8)
          seg(end.x, end.y, z.x, z.y, '#dce7f4')
        }
      } else
        effects(
          b,
          fx,
          act.origin != null ? center(act.origin) : start,
          miss ? offset(end, theta - 1.57, 9) : end,
          p,
          act.flash,
          now,
        )
    }
    if (publicView)
      for (const tile of world.tiles)
        if (tile.kind === 'fog') {
          const { x, y } = center(tile.at)
          R(x - 11, y - 11, T, T, '#10131f')
        } else if (tile.known) {
          // A remembered floor plan: the shape is there, the light and contents are not.
          const { x, y } = center(tile.at)
          R(x - 11, y - 11, T, T, '#10131fcc')
          if (tile.kind === 'floor' && (x + y) % 44 === 0) R(x - 1, y - 1, 2, 2, '#aaa4b455')
        }
    // Planned routes: pixel footprints from the figure to a see-through copy of it.
    // Mint while a player drags, amber while the DM decides.
    for (const r of routes) {
      const c = world.cast[r.id]
      if (!c || !r.path || r.path.length < 2) continue
      const color = r.state === 'drawing' ? '#8ddbc8' : '#ffd384'
      const blink = r.state === 'drawing' || Math.floor(now / 450) % 2 === 0
      for (let i = 1; i < r.path.length; i++) {
        const a = center(r.path[i - 1]),
          d = center(r.path[i]),
          th = angle(a, d)
        for (const [q, side] of [
          [0.3, 1],
          [0.75, -1],
        ]) {
          const f = offset(point(a, d, q), th + Math.PI / 2, side * 3)
          R(Math.round(f.x) - 1, Math.round(f.y) - 1, 3, 3, '#0d0c1c')
          R(Math.round(f.x), Math.round(f.y), 2, 2, color)
        }
      }
      const e = center(r.path.at(-1)),
        prev = center(r.path.at(-2))
      if (blink)
        for (const i of [-1, 1])
          for (const j of [-1, 1]) {
            R(e.x + 10 * i - (i > 0 ? 4 : 0), e.y + 10 * j, 5, 1, color)
            R(e.x + 10 * i, e.y + 10 * j - (j > 0 ? 4 : 0), 1, 5, color)
          }
      L.save()
      L.globalAlpha = r.state === 'drawing' ? 0.6 : 0.45
      pocket(c, e.x, e.y, angle(prev, e), idle(), now, false, s.combat, false)
      L.restore()
      labels.push([e.x, e.y - 15, (r.path.length - 1) * 5 + ' ft', color, 8])
    }
    camera(zoom)
    const z = view.z
    ctx.save()
    ctx.scale(z, z)
    ctx.translate(-2 * view.x, -2 * view.y)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(layer, 0, 0, w * 2, h * 2)
    if (hq && !cinematic) {
      ctx.save()
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      const cw = ctx.canvas.width,
        ch = ctx.canvas.height
      const vig = ctx.createRadialGradient(cw * 0.5, ch * 0.5, Math.min(cw, ch) * 0.36, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.72)
      vig.addColorStop(0, 'rgba(5,6,12,0)')
      vig.addColorStop(1, 'rgba(5,6,12,0.18)')
      ctx.fillStyle = vig
      ctx.fillRect(0, 0, cw, ch)
      ctx.restore()
    }
    if (cinematic) {
      ctx.restore()
      return
    }
    for (const [r, room] of world.rooms.entries()) {
      if (room?.label == null || !can(room.label) || (publicView && !world.shown.includes(r) && !world.known?.includes(r)))
        continue
      const pos = center(room.label)
      if (
        !labels.some(([x, y]) => Math.abs(x - pos.x) < 38 && Math.abs(y - pos.y) < 19) &&
        !world.objects.some((o) => present(o) && o.at === room.label)
      )
        label(pos.x, pos.y + 3, room.name.toUpperCase(), world.shown.includes(r) ? '#b5f2da' : '#aaa4b4', 7)
    }
    if (!publicView)
      for (const t of world.tiles)
        if (t.kind === 'door') {
          const p = center(t.at)
          label(p.x, p.y - 4, t.solid ? '＋' : '−', '#ffda8f', 7)
        }
    for (const args of labels) label(...args)
    ctx.restore()
    if (showAct && act.flash && p.phase > 0) label(w / 2, 20, 'BLACK FLASH', '#ff4868', 13)
  }
  function camera(zoom) {
    const z = zoom != null ? 2 : 1
    const anchor = center(zoom ?? 0)
    view = {
      x: clamp(anchor.x - w / (2 * z), 0, w - w / z),
      y: clamp(anchor.y - h / (2 * z), 0, h - h / z),
      z,
    }
  }
  function hit(ev) {
    const r = canvas.getBoundingClientRect()
    if (activeMode !== 'flat' && lastCamera) {
      const sx = ((ev.clientX - r.left) / r.width) * canvas.width
      const sy = ((ev.clientY - r.top) / r.height) * canvas.height
      const { wx, wy } = lastCamera.unproject(sx, sy)
      const gx = Math.max(0, Math.min(width - 1, Math.floor(wx)))
      const gy = Math.max(0, Math.min(lastCamera.height - 1, Math.floor(wy)))
      return { x: clamp(wx * T, 0, w - 1), y: clamp(wy * T, 0, h - 1), at: cell(gx, gy, width) }
    }
    const x = clamp(view.x + (((ev.clientX - r.left) / r.width) * w) / view.z, 0, w - 1),
      y = clamp(view.y + (((ev.clientY - r.top) / r.height) * h) / view.z, 0, h - 1)
    return { x, y, at: cell(Math.floor(x / T), Math.floor(y / T), width) }
  }
  // Canvas pixel position of a cell centre under the current camera, for overlays.
  function screen(k) {
    if (activeMode !== 'flat' && lastCamera) {
      const p = lastCamera.project((k % width) + 0.5, Math.floor(k / width) + 0.5, 0)
      return { x: p.sx, y: p.sy, size: p.k }
    }
    const c = center(k)
    return { x: (c.x - view.x) * 2 * view.z, y: (c.y - view.y) * 2 * view.z, size: T * 2 * view.z }
  }
  return { draw, hit, resize, camera, screen }
}

// West Library material study. The cached floor stays identical in both views.
export function studyRoom(s, grid) {
  const bg = document.createElement('canvas')
  bg.width = s.width * 48
  bg.height = s.height * 48
  const ctx = bg.getContext('2d')
  const { R, disc, seg } = pixels(ctx)
  const ink = '#12121f',
    timber = '#754334',
    gold = '#dca762'
  let seed = 200
  const rand = (n) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((n * seed) / 4294967296)
  }
  const pos = (k) => [(k % s.width) * 48, Math.floor(k / s.width) * 48]
  const glow = (x, y, r, c) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, c)
    g.addColorStop(1, c.slice(0, 7) + '00')
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
  R(0, 0, bg.width, bg.height, '#111320')
  for (const t of s.tiles) {
    if (t.solid && t.kind === 'wall') continue
    const [x, y] = pos(t.at)
    const wood = s.rooms[t.room]?.material === 'oak'
    const size = wood ? 8 : 24
    for (let j = 0; j < 48; j += size) {
      for (let i = 0; i < 48; i += wood ? 48 : size) {
        const u = x + i,
          v = y + j
        R(
          u,
          v,
          wood ? 48 : 24,
          size,
          wood
            ? ['#693e37', '#744439', '#83503f', '#794938'][rand(4)]
            : ['#394355', '#363e52', '#414c5a', '#3d4859'][rand(4)],
        )
        R(u, v, wood ? 48 : 24, 1, '#15122477')
        R(u, v + 1, wood ? 48 : 24, 1, '#ffe5bb1c')
        if (!wood || !rand(3)) R(u, v, 1, size, '#15122470')
        for (let k = 0; k < 9; k++)
          R(
            u + rand(wood ? 34 : 19),
            v + 2 + rand(size - 2),
            1 + rand(wood ? 14 : 5),
            1,
            rand(2) ? '#17102535' : '#ffce9117',
          )
      }
    }
  }
  // A worn woven runner, with alternating stitches and a small central rosette.
  function rug(x, y, w, h, base, thread) {
    R(x + 2, y + 4, w, h, '#0f0d1999')
    for (let i = 1; i < w - 2; i += 3) for (const v of [y - 4, y + h - 1]) R(x + i, v, 2, 3 + rand(5), thread)
    R(x, y, w, h, ink)
    R(x + 1, y + 1, w - 2, h - 2, base)
    for (const a of [3, 7, 10]) {
      R(x + a, y + a, w - a * 2, 1, thread)
      R(x + a, y + h - a - 1, w - a * 2, 1, thread)
      R(x + a, y + a, 1, h - a * 2, thread)
      R(x + w - a - 1, y + a, 1, h - a * 2, thread)
    }
    for (let i = 11; i < w - 10; i += 6) for (const v of [y + 5, y + h - 6]) R(x + i, v, 2, 1, thread)
    for (let i = 11; i < h - 10; i += 6) for (const v of [x + 5, x + w - 6]) R(v, y + i, 1, 2, thread)
    for (let i = 0; i < (w * h) / 14; i++)
      R(x + rand(w), y + rand(h), 1 + rand(3), 1, rand(3) ? '#1210232c' : '#f8d28324')
    for (const r of [6, 13, 16, 22]) {
      const u = x + w / 2,
        v = y + h / 2
      for (const i of [-1, 1]) for (const j of [-1, 1]) seg(u + i * r, v, u, v + j * r, thread)
    }
  }
  rug(3 * 48 + 8, 8 * 48 + 9, 174, 126, '#653144', '#bf7859')
  rug(8 * 48 + 30, 7 * 48 + 10, 84, 212, '#244550', '#a08156')
  for (const t of s.tiles) {
    if (t.kind !== 'wall') continue
    const [x, y] = pos(t.at)
    for (const [step, vertical, far] of [
      [1, true, true],
      [-1, true, false],
      [s.width, false, true],
      [-s.width, false, false],
    ]) {
      if (s.tiles[t.at + step]?.kind !== 'floor') continue
      ctx.save()
      ctx.translate(x + (vertical && far ? 48 : 0), y + (!vertical && far ? 48 : 0))
      if (vertical) ctx.transform(0, 1, 1, 0, 0, 0)
      if (!far) ctx.scale(1, -1)
      for (const [j, c] of [
        [-16, '#090914'],
        [-14, '#634033'],
        [-12, '#a96844'],
        [-11, '#563631'],
        [-6, '#362531'],
        [-4, '#a96e48'],
        [-3, '#e09854'],
        [-1, ink],
      ])
        R(0, j, 48, -j, c)
      R(0, -14, 2, 12, ink)
      R(3, -12, 1, 9, gold)
      R(0, 0, 48, 13, '#0d0a2033')
      R(0, 0, 48, 5, '#07062155')
      R(11, -9, 22, 1, '#714531')
      ctx.restore()
    }
  }
  for (const t of s.tiles)
    if (t.kind === 'door') {
      const [x, y] = pos(t.at)
      ctx.save()
      ctx.translate(x + 24, y + 24)
      if (!t.vertical) ctx.rotate(Math.PI / 2)
      for (const a of [-1, 1]) {
        R(-26, 20 * a - 3, 52, 7, ink)
        R(-25, 20 * a - 2, 50, 4, timber)
        R(-23, 20 * a - 2, 46, 1, gold)
        for (const i of [-25, 17]) {
          R(i, 20 * a - 4, 8, 9, ink)
          R(i + 1, 20 * a - 3, 6, 6, '#b98353')
          R(i + 2, 20 * a - 2, 4, 4, '#744431')
        }
      }
      R(-16, -16, 2, 32, '#201923')
      R(14, -16, 2, 32, '#201923')
      R(-14, -15, 28, 30, '#6b3f35')
      for (let i = -14; i < 14; i += 7) {
        R(i, -14, 1, 28, '#35212b')
        R(i + 1, -14, 1, 28, '#b37d54')
      }
      ctx.restore()
    }
  const lights = []
  for (const o of s.objects) {
    if (o.carrier || !present(o)) continue
    const [a, b] = pos(o.at),
      x = a + 24,
      y = b + 24
    const box = (i, j, w, h, c) => R(x + i, y + j, w, h, c)
    if (o.kind === 'shelf') {
      box(-20, -11, 45, 37, '#0b091c73')
      box(-22, -17, 44, 33, ink)
      box(-21, -16, 42, 30, '#874530')
      box(-20, -15, 40, 2, gold)
      box(-18, -11, 36, 20, '#271624')
      box(-18, 11, 36, 1, '#ce8050')
      for (let i = 0; i < o.count; i++) {
        const k = -16 + i * 11
        box(k, -9, 10, 17, '#dec99d')
        box(k, -9, 10, 15, o.contents[i].cover)
        box(k + 1, -9, 1, 15, '#140e2799')
        box(k + 3, -6, 6, 2, '#fae8ae')
      }
      for (const i of [-21, 17]) {
        box(i, -14, 4, 27, '#b26d40')
        box(i + 1, -14, 1, 27, '#e89b54')
      }
    } else if (o.kind === 'crate' || o.kind === 'desk') {
      box(-17, -13, 41, 39, '#11112687')
      box(-21, -21, 42, 42, ink)
      box(-19, -19, 38, 38, timber)
      for (let i = -18; i < 18; i += 7) {
        box(-17, i, 34, 1, '#442630')
        box(-17, i + 1, 34, 1, '#a46747')
      }
      if (o.kind === 'crate') {
        for (const i of [-1, 1]) {
          box(i * 16 - 2, -18, 5, 36, '#cc8254')
          box(-18, i * 16 - 2, 36, 5, '#ba704a')
          seg(x - 14, y + 14 * i, x + 14, y - 14 * i, '#522929', 6)
          seg(x - 14, y + 14 * i - 1, x + 14, y - 14 * i - 1, '#bd7346', 4)
          for (const j of [-1, 1]) box(i * 16 - 1, j * 16 - 1, 2, 2, '#4e3030')
        }
        if (o.id % 2) {
          box(-7, -9, 14, 11, '#e2bb8e')
          for (let j = 0; j < 3; j++) box(-4, -7 + j * 2, 6 + rand(4), 1, '#966648')
        }
      }
    } else if (o.kind === 'chair') {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(-0.22)
      R(-10, -7, 30, 29, '#0c081f88')
      R(-15, -14, 31, 30, ink)
      R(-13, -12, 27, 26, '#8c5037')
      R(-11, -11, 23, 22, '#246062')
      R(-9, -10, 19, 18, '#42857b')
      R(-9, -10, 19, 2, '#73b19b')
      R(-15, 9, 31, 7, '#562f2c')
      R(-15, 10, 31, 3, '#d28952')
      ctx.restore()
    } else if (o.kind === 'lamp') {
      lights.push([x, y])
      disc(x + 3, y + 5, 12, '#19142599')
      disc(x, y, 11, ink)
      disc(x, y, 9, '#955032')
      disc(x, y, 7, '#ff9936')
      disc(x, y, 5, '#fff8a9')
      for (const i of [-1, 1]) for (const j of [-1, 1]) box(i * 5 - 1, j * 5 - 1, 3, 3, '#653527')
      box(-2, -2, 4, 4, '#ffffeb')
    } else if (o.kind === 'plant') {
      disc(x + 4, y + 4, 19, '#10102477')
      disc(x, y, 14, '#8d4940')
      for (let i = 0; i < 17; i++) {
        const a = i * 2.4,
          r = 20 - i * 0.6,
          u = x + r * Math.cos(a),
          v = y + r * Math.sin(a)
        seg(x, y, u, v, '#153439', 9)
        seg(x, y, u, v, ['#2b6a51', '#438961', '#589965'][i % 3], 6)
        seg(x, y, u, v, '#90b975')
      }
    } else if (o.kind === 'rock') {
      disc(x, y + 2, 7, ink)
      disc(x, y, 6, '#716675')
      disc(x - 1, y - 2, 4, '#a69991')
      box(-3, -5, 4, 2, '#dbb9a4')
    }
  }
  R(0, 0, bg.width, bg.height, '#1314322f')
  ctx.globalCompositeOperation = 'screen'
  for (const [x, y] of lights) {
    glow(x, y, 132, '#ff83287a')
    glow(x, y, 55, '#ff88254f')
    glow(x, y, 19, '#ffbf4699')
  }
  glow(154, 428, 172, '#508dff43')
  ctx.globalCompositeOperation = 'source-over'
  if (grid)
    for (const t of s.tiles) {
      if (t.kind !== 'floor') continue
      const [x, y] = pos(t.at)
      R(x, y, 48, 1, '#fdf4cf46')
      R(x, y, 1, 48, '#fdf4cf46')
      R(x - 1, y - 1, 3, 3, '#fff4dcaa')
    }
  return bg
}

// Two small palettes for the West Library trial. Floor, furniture, and pieces
// share a 24px tile. The live renderer continues to use its own material pass.
export function pieceRoom(s, grid, night) {
  const bg = document.createElement('canvas')
  bg.width = s.width * 48
  bg.height = s.height * 48
  const c = bg.getContext('2d')
  c.scale(2, 2)
  const { R, disc, seg } = pixels(c)
  const ink = night ? '#090e1d' : '#392031',
    edge = night ? '#446987' : '#eda55e'
  const wood = night ? '#23334a' : '#904631',
    shade = night ? '#111d30' : '#5a2e2a'
  const shine = night ? '#79edd3' : '#ffda88'
  const point = (i) => [24 * (i % s.width), 24 * Math.floor(i / s.width)]
  const box = (x, y, w, h, a, b, n = 1) => {
    R(x, y, w, h, a)
    R(x + n, y + n, w - n * 2, h - n * 2, b)
  }
  const diamond = (x, y, r, col) => {
    for (let i = -r; i <= r; i++) {
      const d = r - Math.abs(i)
      R(x - d, y + i, 1 + 2 * d, 1, col)
    }
  }
  R(0, 0, bg.width, bg.height, ink)
  for (const t of s.tiles) {
    const [x, y] = point(t.at)
    if (t.kind === 'wall') {
      for (const [step, v, f] of [
        [1, true, true],
        [-1, true, false],
        [s.width, false, true],
        [-s.width, false, false],
      ]) {
        if (s.tiles[t.at + step]?.kind !== 'floor') continue
        c.save()
        c.translate(x + (f && v ? 24 : 0), y + (f && !v ? 24 : 0))
        if (v) c.transform(0, 1, 1, 0, 0, 0)
        if (!f) c.scale(1, -1)
        R(0, -9, 24, 8, shade)
        R(0, -8, 24, 5, wood)
        R(0, -2, 24, 1, edge)
        R(0, -9, 1, 8, ink)
        if (!night) R(1, -8, 23, 1, '#bd6842')
        R(2, -5, 2, 2, edge)
        c.restore()
      }
      continue
    }
    const oak = s.rooms[t.room]?.material === 'oak'
    if (night) {
      R(x, y, 24, 24, oak ? '#1b3246' : ['#232943', '#242b46'][t.at % 2])
      R(x, y, 1, 1, '#45516b')
    } else {
      const plank = oak ? ['#884639', '#9c5341', '#a55842'] : ['#ad6146', '#b46849', '#bc734e']
      R(x, y, 24, 24, '#844236')
      for (let i = 0; i < 3; i++) {
        const v = y + i * 8,
          a = (t.at * 7 + i * 11) % 17
        R(x, v, 24, 7, plank[(a + i) % 3])
        R(x, v, 24, 1, '#ffca8136')
        R(x + a, v, 1, 7, '#75313265')
        R(x + ((a + 6) % 16), v + 4, 5, 1, '#7438244f')
      }
    }
  }
  const rug = (x, y, w, h, col, trim) => {
    if (!night) for (let i = 2; i < w; i += 3) R(x + i, y - 2, 1, h + 4, trim)
    box(x, y, w, h, ink, col)
    box(x + 3, y + 3, w - 6, h - 6, trim, col)
    if (!night) for (let i = 8; i < w - 6; i += 6) for (const j of [6, h - 7]) diamond(x + i, y + j, 1, trim)
    for (const u of [7, w - 8])
      for (const v of [7, h - 8]) {
        diamond(x + u, y + v, 3, col)
        diamond(x + u, y + v, 2, trim)
      }
    if (!night)
      for (const r of [10, 9, 6, 5, 2])
        diamond(x + Math.floor(w / 2), y + Math.floor(h / 2), r, r % 2 ? col : trim)
  }
  rug(74, 195, 90, 66, night ? '#302946' : '#35656b', night ? '#5e4b77' : '#82b3a0')
  rug(207, 172, 42, 102, night ? '#123345' : '#953843', night ? '#316070' : '#da865c')
  for (const t of s.tiles) {
    const [x, y] = point(t.at)
    if (t.kind === 'floor') {
      if (s.tiles[t.at - 1]?.kind === 'wall') R(x, y, 4, 24, '#120c262f')
      if (s.tiles[t.at - s.width]?.kind === 'wall') R(x, y, 24, 5, '#120c263d')
    }
    if (t.kind === 'door') {
      c.save()
      c.translate(x + 12, y + 12)
      if (!t.vertical) c.rotate(Math.PI / 2)
      box(-12, -12, 24, 24, ink, wood)
      for (const i of [-10, 9]) {
        R(-12, i, 24, 1, edge)
        for (const j of [-12, 9]) box(j, i - 1, 3, 3, shade, shine)
      }
      for (const i of [-7, 0, 7]) R(i, -8, 1, 16, shade)
      c.restore()
    }
  }
  const lights = []
  for (const o of s.objects) {
    if (o.carrier || !present(o)) continue
    const [a, b] = point(o.at),
      x = a + 12,
      y = b + 12
    c.save()
    c.translate(x, y)
    if (o.kind === 'crate' || o.kind === 'desk') {
      R(-8, -6, 20, 19, '#130d2588')
      box(-10, -10, 20, 20, ink, wood)
      box(-9, -9, 18, 18, edge, shade)
      if (o.kind === 'crate')
        for (const i of [-1, 1]) {
          seg(-7, i * 7, 7, -i * 7, wood, 3)
          seg(-7, i * 7, 7, -i * 7, edge)
        }
      if (!night) for (const i of [-8, 6]) for (const j of [-8, 6]) R(i, j, 2, 2, wood)
    } else if (o.kind === 'shelf') {
      R(-9, -5, 22, 17, '#130d2599')
      box(-11, -9, 22, 18, ink, edge)
      box(-10, -7, 20, 15, wood, ink)
      R(-9, 6, 18, 1, edge)
      for (let i = 0; i < o.count; i++) {
        const u = -8 + i * 6
        R(u, -5, 5, 10, '#ffefbe')
        R(u, -5, 5, 9, o.contents[i].cover)
        R(u + 1, -3, 3, 1, '#fff2b7')
      }
    } else if (o.kind === 'chair') {
      R(-6, -4, 16, 15, '#130d2566')
      box(-8, -8, 16, 16, ink, wood)
      box(-6, -6, 12, 12, shade, night ? '#43567a' : '#bf4e41')
      R(-5, -5, 10, 1, night ? edge : '#f17a4d')
      box(-8, 4, 16, 5, ink, edge)
    } else if (o.kind === 'plant') {
      disc(1, 2, 10, '#0b132378')
      for (let i = 0; i < 8; i++) {
        const u = Math.round(6 * Math.cos((i * Math.PI) / 4)),
          v = Math.round(6 * Math.sin((i * Math.PI) / 4))
        seg(0, 0, u, v, ink, 8)
        seg(0, 0, u, v, night ? ['#195360', '#247078'][i % 2] : ['#2f6853', '#3b8761'][i % 2], 6)
        seg(0, 0, u, v, night ? '#4e9895' : '#85bf68')
      }
      diamond(0, 0, 3, night ? '#56bab0' : '#bbd665')
    } else if (o.kind === 'lamp') {
      lights.push([x, y])
      diamond(0, 0, 7, ink)
      diamond(0, 0, 5, edge)
      diamond(0, 0, 4, shine)
      diamond(0, 0, 2, '#fffde2')
    } else if (o.kind === 'rock') {
      disc(0, 1, 4, ink)
      disc(0, 0, 3, night ? edge : '#94737a')
      R(-2, -2, 3, 1, '#cbb3a5')
    }
    c.restore()
  }
  c.globalCompositeOperation = 'screen'
  for (const [x, y] of lights) {
    for (const r of [55, 21, 8]) {
      const glow = c.createRadialGradient(x, y, 0, x, y, r)
      glow.addColorStop(0, night ? '#27dcd994' : '#ff9d4099')
      glow.addColorStop(1, night ? '#27dcd900' : '#ff9d4000')
      R(x - r, y - r, r * 2, r * 2, glow)
    }
  }
  if (grid)
    for (const t of s.tiles) {
      if (t.kind !== 'floor') continue
      const [x, y] = point(t.at)
      R(x, y, 1, 24, '#e8fff239')
      R(x, y, 24, 1, '#e8fff239')
    }
  return bg
}
