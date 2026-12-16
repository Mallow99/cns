import { stage } from './stage.mjs'
import { interior, layer } from './scenery.mjs'
import { city } from '../beam-animation-04/city.mjs'
import { vehicles } from '../beam-animation-04/wreckage.mjs'
import { grimace, discharge } from './reaction.mjs'
import { clamp } from './camera.mjs'
import { backdrop, noise } from './sets.mjs'
import { perform, eye } from './perform.mjs'
import { impactMat, lightning, fracture, streak, knuckle, pinch, inkWash } from './impact.mjs'

const { PI, sin, cos, floor } = Math
const ink = '#0e0b19',
  paper = '#fff7d9',
  hot = '#ff2748'
function fork(b, x, y, angle, length, seed, col, w = 2) {
  const { line } = b
  for (let j = 0; j < 8; j++) {
    const a = angle + (noise(seed + j * 3) - 0.5) * 1.46
    const X = x + (cos(a) * length) / 8,
      Y = y + (sin(a) * length) / 8
    line(x, y, X, Y, ink, w + 3)
    line(x, y, X, Y, col, w)
    if (j === 3 || j === 6) line(X, Y, X + (cos(a + 1) * length) / 6, Y + (sin(a + 1) * length) / 6, col)
    x = X
    y = Y
  }
}
function effect(b, e, shot, take) {
  const { light, rock, poly, box, line, c } = b,
    { kind, x, y, u, age } = e
  const col = e.color ?? hot,
    seed = e.at * 91
  const rad = (j) => j * 2.39996 + age * 0.06
  if (kind === 'scar') {
    b.oval(x, y, 44, 5, '#100b23b9')
    for (let i = 0; i < 13; i++) {
      const dx = noise(i + seed) * 116 - 58,
        dy = noise(i * 29) * 19 - 9
      line(x, y, x + dx, y + dy, ink, 2)
      line(x + dx, y + dy, x + dx * 1.17, y + dy + 4, ink)
      rock(x + dx, y + dy, 1 + noise(i * 7) * 4)
    }
  }
  if (kind === 'echo') {
    for (let j = 3; j >= 1; j--) {
      const past = take.sample(Math.max(0, shot.frame - 2 * j))
      const a = past.actors[e.target]
      if (a) {
        c.save()
        c.globalAlpha = (0.38 - j * 0.085) * (1 - u * 0.4)
        perform(b, a, past.f)
        c.restore()
      }
    }
  }
  if (kind === 'charge' || kind === 'spark') {
    const size = kind === 'spark' ? 1 - u : 0.2 + 0.8 * u
    light(x, y, 18 + 54 * size, col + '91')
    for (let i = 0; i < 6; i++)
      fork(b, x, y, rad(i), size * (13 + noise(77 * i + age) * 35), age * 78 + i, col, 1)
    for (let j = 0; j < 34; j++) {
      const a = j * 2.4 + age * 0.025,
        q = (j * 0.273 + u * 2) % 1,
        r = 5 + q * 69
      line(
        x + cos(a) * r,
        y + sin(a) * r,
        x + cos(a) * (r + q * 6),
        y + sin(a) * (r + q * 6),
        j % 2 ? col : paper,
      )
    }
    b.oval(x, y, 1 + 5 * size, 1 + 5 * size, paper)
  }
  if (kind === 'ring') {
    const r = 8 + 205 * (1 - (1 - u) ** 3)
    c.save()
    c.globalAlpha = 1 - u
    for (let j = 0; j < 9; j++)
      fork(b, x, y, (j * PI * 2) / 9 + 0.21, r, seed + floor(age / 2) * 75 + j, col, 3)
    c.beginPath()
    c.ellipse(x, y, r, r * 0.65, -0.2, 0, PI * 2)
    c.strokeStyle = paper
    c.lineWidth = 1 + 5 * (1 - u) ** 3
    c.stroke()
    light(x, y, 145, col + '6a')
    c.restore()
  }
  if (kind === 'debris' || kind === 'dust') {
    const dust = kind === 'dust'
    for (let i = 0; i < 42; i++) {
      const t = clamp(u * (1 + noise(i + seed) * 0.85)),
        dx = (noise(i * 3 + seed) - 0.5 + (e.direction ?? 0) * 0.36) * 248
      const xx = x + dx * t,
        yy = y - 4 * t * (1 - t) * (14 + noise(i * 5 + 41) * 99) + t * (noise(i * 47) * 22 - 6)
      const size = 1 + noise(11 * i + seed) * 5
      if (dust) {
        c.save()
        c.globalAlpha = (1 - u) * 0.44
        b.oval(
          x + dx * t,
          y - 38 * t * noise(i * 5),
          size * (2 + t),
          size * (1 + t),
          i % 2 ? '#d8948f' : '#6e5a74',
        )
        c.restore()
      } else {
        rock(xx, yy, size, '#433854', i % 3 ? '#9681a2' : col)
        if (t < 0.7) line(xx, yy, xx - dx * 0.09, yy + 4, col)
      }
    }
  }
  if (kind === 'impact') {
    const neg = age === 0
    box(x - 700, y - 440, 1400, 880, neg ? paper : ink)
    for (let i = 0; i < 92; i++) {
      let a = rad(i),
        dx = cos(a),
        dy = sin(a),
        r = noise(i + 47) * 130,
        w = 1 + noise(i * 13) * 29
      poly(
        [
          x + dx * r,
          y + dy * r,
          x + dx * 520 - dy * w,
          y + dy * 520 + dx * w,
          x + dx * 520 + dy * w,
          y + dy * 520 - dx * w,
        ],
        i % 4 === 0 ? col : neg ? ink : paper,
      )
    }
    for (let i = 0; i < 15; i++)
      fork(b, x, y, rad(i), 90 + noise(i + 13) * 190, i * 37 + age, i % 2 ? col : neg ? ink : paper, 3)
    for (let j = 0; j < 9; j++) {
      let a = rad(j),
        r = j % 2 ? 142 : 79
      poly(
        [x, y, x + cos(a) * r, y + sin(a) * r, x + cos(a + 0.21) * 23, y + sin(a + 0.21) * 23],
        neg ? ink : col,
      )
    }
    light(x, y, 54, col + '84')
  }
}
function overlay(b, e, s) {
  if (e.kind === 'grimace' && s.actors[e.target]?.look === 'mire') grimace(b, e, s.actors[e.target])
  if (e.kind === 'knuckle') knuckle(b, e, s.actors[e.target])
  const { c, line, box, poly } = b
  if (e.kind === 'eye') eye(b, s.actors[e.target], e.u)
  if (e.kind === 'rush') b.rush((e.color ?? paper) + '87', 48, e.direction ?? 1)
  if (e.kind === 'rain')
    for (let i = 0; i < 180; i++) {
      const x = ((noise(i * 7) * 495 + 5000 - ((s.f * 2) % 470)) % 470) - 15,
        y = ((noise(i * 29) * 254 + s.f * 9) % 254) - 16
      line(x, y, x - 3, y + 11, i % 2 ? '#88deff55' : '#ffd8b369')
    }
  if (e.kind === 'caption') {
    c.save()
    c.translate(-350 * (1 - clamp(e.age / 3)), 0)
    c.font = 'bold 17px monospace'
    const w = c.measureText(e.text).width + 33
    poly([0, 10, w + 38, 5, w, 31, w + 9, 35, 0, 42], ink)
    line(0, 11, w + 26, 6, hot, 2)
    line(0, 42, w - 8, 35, '#4cceeb', 2)
    c.fillStyle = e.color ?? paper
    c.fillText(e.text, 13, 30)
    c.restore()
  }
  if (e.kind === 'fade') {
    c.save()
    c.globalAlpha = e.direction === -1 ? 1 - e.u : e.u
    box(0, 0, 400, 225, e.color ?? '#080611')
    c.restore()
  }
}

export function painter(take, createCanvas, background) {
  const canvas = createCanvas(400, 225),
    b = stage(canvas, createCanvas),
    { c } = b
  let plate, previous
  return (frame) => {
    const s = take.sample(frame),
      fx = s.fx
    b.begin(frame)
    c.save()
    c.translate(200, 112.5)
    const tilt = fx.find((e) => e.kind === 'tilt')
    if (tilt) c.rotate((tilt.direction ?? -1) * 0.145 * (1 - tilt.u ** 3))
    c.scale(s.zoom, s.zoom)
    c.translate(-s.cx, -s.cy)
    if (s.district) {
      const { camera, P } = s.district
      const { az, el, scale, roll } = camera
      if (previous !== az) {
        plate ??= createCanvas(400, 225)
        const ctx = plate.getContext('2d')
        ctx.clearRect(0, 0, 400, 225)
        // Sample the intact street. A camera move never triggers Beam's story.
        city(ctx, P, az, el, scale, roll, 0, false, vehicles(0), 2.5)
        previous = az
      }
      c.drawImage(plate, 0, 0)
    } else if (background) background(c, frame)
    else if (take.scene.set === 'interior') interior(c, s.cx, take.scene.environment?.theme)
    else backdrop(b, take.scene.set, s)
    layer(c, take.scene.environment)
    function localEffect(e) {
      if (!e.ratio || !['scar', 'dust', 'debris', 'spark', 'charge'].includes(e.kind))
        return effect(b, e, s, take)
      c.save()
      c.translate(e.x, e.y)
      c.scale(e.ratio, e.ratio)
      effect(b, { ...e, x: 0, y: 0 }, s, take)
      c.restore()
    }
    for (const e of fx) {
      if (['scar', 'echo'].includes(e.kind)) localEffect(e)
      if (e.kind === 'fracture') fracture(b, e)
      if (e.kind === 'streak') streak(b, e)
    }
    const impact = fx.find((e) => e.kind === 'impact')
    if (impact?.style) impactMat(b, impact)
    else if (impact) effect(b, impact, s, take)
    for (const a of Object.values(s.actors).sort((a, b) => (a.depth ?? a.y) - (b.depth ?? b.y)))
      perform(b, a, s.f)
    layer(c, take.scene.environment, true)
    if (impact?.style) {
      inkWash(b, impact)
      lightning(b, impact)
    }
    for (const e of fx) if (e.kind === 'pinch') pinch(b, e)
    for (const e of fx) if (e.kind === 'surge') lightning(b, e)
    for (const e of fx) if (e.kind === 'aftershock') discharge(b, e)
    for (const e of fx) if (!['scar', 'echo', 'impact'].includes(e.kind)) localEffect(e)
    c.restore()
    for (const e of fx) overlay(b, e, s)
    return canvas
  }
}
