import { stage } from './stage.mjs'
import { fieldAvatar, fieldCast } from '../actors.mjs'
import { clamp, smooth, mix } from './camera.mjs'
import { quay } from './quay.mjs'
import { shoreline } from './road.mjs'
import { noise } from './sets.mjs'
import { mixScene, rate } from './sound.mjs'
import { approach } from './approach.mjs'

const { sin, cos, round, PI, min, max, floor } = Math
const dark = '#100e22',
  ink = '#17132a',
  slate = '#343455',
  rim = '#646284',
  amber = '#ffab52',
  paper = '#fff5d7',
  hot = '#fa4629',
  red = '#962739',
  ice = '#65eced'
const ease = (f, a, b) => smooth((f - a) / (b - a))
export const length = 816
export const marks = [
  [8, 'Cornered'],
  [88, 'Hold'],
  [153, 'Keep driving'],
  [206, 'Resolve'],
  [279, 'Pressure'],
  [340, 'Last reserve'],
  [392, 'Quay'],
  [422, 'Fracture'],
  [466, 'Breach'],
  [504, 'Rising'],
  [554, 'Distance'],
  [631, 'Approach'],
  [698, 'Passenger'],
  [771, 'Looking back'],
]
const [aki, avery, violet] = fieldCast()
const leader = {
  ...violet,
  hair: ['#38304c', '#201933'],
  skin: '#fff0d2',
  cut: 'part',
  coat: '#702538',
  accent: '#ffae44',
  long: true,
  wrap: true,
}
const follower = {
  ...leader,
  hair: ['#46415e', '#181938'],
  coat: '#373056',
  cut: 'bob',
  accent: '#d34256',
  skin: '#c9bcd4',
}
export function sprites(createCanvas, c) {
  const tile = createCanvas(40, 40),
    ctx = tile.getContext('2d')
  return (person, x, y, k, angle, f, pose = {}, stride = 0) => {
    ctx.resetTransform()
    ctx.clearRect(0, 0, 40, 40)
    ctx.translate(20, 20)
    fieldAvatar(ctx, person, 'Pocket', angle, (1000 * f) / 24, { pocketPose: pose, stride })
    c.imageSmoothingEnabled = false
    c.drawImage(tile, round(x - 20 * k), round(y - 20 * k), round(40 * k), round(40 * k))
  }
}
function pinned(b, f) {
  const { sprite, light, line: L, oval: O, c } = b
  const reach = ease(f, 180, 238)
  const breath = round(0.8 * sin(0.09 * f))
  const power = ease(f, 243, 342)
  const height = 127 + breath
  const hx = 128 + 5 * round(3 + reach * 3),
    hy = height + 5 * round(6 - reach * 3)
  sprite(
    aki,
    128,
    height,
    5,
    0,
    f,
    {
      airborne: true,
      hand: [round(3 + 3 * reach), round(6 - 4 * reach)],
      speaking: ((f >= 141 && f < 154) || (f >= 163 && f < 181)) && floor(f / 4) % 2 === 1,
      blink: f < 38 || (f >= 130 && f < 135) || f >= 319,
    },
    0.26 * sin(f * 0.13),
  )
  sprite(leader, 198, 151, 5, PI, f, { hand: [-11, -2] })
  if (reach > 0.85) {
    b.box(hx - 5, hy - 5, 10, 10, aki.skin)
    b.box(hx - 5, hy - 5, 10, 3, '#ffdfb6')
  }
  if (power > 0) {
    c.save()
    c.globalAlpha = power
    for (let i = 0; i < 9; i++) {
      let x = hx,
        y = hy
      const a = i * 2.4 + floor(f / 3) * 0.16
      for (let j = 0; j < 6; j++) {
        const u = x + power * (cos(a) * 17 + noise(i * 40 + j + floor(f / 2)) * 18 - 9)
        const v = y + power * (sin(a) * 17 + noise(82 * i + j + floor(f / 2)) * 18 - 9)
        L(x, y, u, v, hot, 3)
        L(x, y, u, v, paper)
        x = u
        y = v
      }
    }
    light(hx, hy, 42 + power * 96, '#ff6021ce')
    light(hx, hy, 12 + power * 55, '#ffe342ee')
    O(hx, hy, 3 + power ** 4 * 14, 3 + power ** 4 * 14, paper)
    c.restore()
  }
}
function room(b, f) {
  const { c, box: B, poly: P, line: L, light, grad, sprite } = b
  const close = f >= 118 && f < 216
  const energy = ease(f, 243, 346)
  const push = ease(f, 0, 120)
  const k = close
    ? 1.86 + 0.16 * ease(f, 119, 216)
    : f >= 216
      ? 1.6 - 0.67 * ease(f, 216, 336)
      : 0.91 + push * 0.4
  const x = close ? mix(150, 159, ease(f, 170, 215)) : mix(178, 159, push)
  const y = close ? mix(119, 129, ease(f, 177, 215)) : 133
  grad(0, 225, '#0c142b', '#293655', '#151129')
  c.save()
  c.translate(200 + energy * 3 * sin(f * 9), 112 + energy * 2 * cos(f * 4))
  c.scale(k, k)
  c.translate(-x, -y)
  const parallax = push * 11 - energy * 15
  // The wall is fixed behind the player's shoulders. The window bays slide in depth.
  for (let i = 0; i < 7; i++) {
    const u = 147 + i * 55 - parallax
    B(u, 15, 52, 123, '#254565')
    B(u, 22, 51, 3, '#739eb6')
    for (let j = 0; j < 7; j++) {
      const v = 70 + noise(i * 9 + j) * 44
      B(u + 7 * j, v, 8, 140 - v, ink)
      B(u + 7 * j + 3, v + 3, 2, 2, j % 2 ? amber : ice)
    }
    B(u + 1, 64, 51, 4, dark)
    B(u + 1, 106, 51, 4, dark)
    L(u + 5, 59, u + 28, 32, '#577891', 2)
    B(u, 18, 3, 120, '#111731')
  }
  B(-170, 138, 750, 210, ink)
  for (let i = 0; i < 11; i++) L(-175, 142 + i * i * 2, 558, 142 + i * i * 2, slate)
  for (let j = -8; j <= 8; j++) L(180 + j * 22, 139, 171 + j * 142, 305, slate)
  B(-140, -25, 246, 215, '#272642')
  for (let i = -4; i < 3; i++)
    for (let j = 0; j < 6; j++)
      B(i * 42 - 25, j * 36 - 23, 41, 35, noise(i * 77 + j) > 0.5 ? '#383851' : '#30334d')
  B(94, -20, 11, 213, dark)
  B(99, -20, 5, 210, rim)
  B(100, 13, 3, 36, ice)
  light(101, 39, 43, '#33e2f868')
  B(-130, 120, 224, 10, red)
  B(-130, 132, 224, 2, amber)
  for (let i = 0; i < 9; i++) {
    let x = 104,
      y = 130
    for (let j = 0; j < 5; j++) {
      const u = x - noise(i * 27 + j) * 14,
        v = y + (i - 4) * 3 + noise(j * 6 + i) * 10 - 5
      L(x, y, u, v, dark, j ? 1 : 3)
      x = u
      y = v
    }
  }
  B(138, 15, 295, 8, dark)
  B(158, 20, 78, 3, paper)
  B(266, 20, 75, 3, ice)
  light(308, 36, 88, '#43cfff45')

  const retreat = ease(f, 281, 331)
  sprite(follower, 257 + retreat * 16, 117, 3.55, PI + 0.64, f, {}, retreat < 1 ? sin(19 * retreat) : 0)
  sprite(leader, 309 + retreat * 24, 129, 4, PI, f, {}, retreat < 1 ? sin(17 * retreat) : 0)
  b.oval(153, 196, 80, 7, '#08091b97')
  pinned(b, f)
  sprite(follower, 353 + push * 30, 205, 7.2, -2.48, f)
  sprite(follower, 19 - push * 38, 201, 7.5, -0.7, f)
  for (let i = 0; i < 105; i++) {
    const u = noise(25 * i) * 420 - 12,
      v = 215 - ((noise(i) * 187 + f * 0.09 + energy * noise(i + 2) * 110) % 210)
    B(u, v, 1, energy > 0 ? 3 : 1, i % 2 ? amber : '#c5ebfc87')
  }
  c.restore()
  if (f > 314) light(200, 116, 38 + ease(f, 315, 353) * 330, '#ff8328d8')
  if (f > 345) {
    c.globalAlpha = ease(f, 345, 360)
    B(0, 0, 400, 225, ink)
    c.globalAlpha = 1
  }
}

export function lastRide(createCanvas) {
  const out = createCanvas(400, 225),
    b = stage(out, createCanvas)
  b.sprite = sprites(createCanvas, b.c)
  return (f) => {
    b.begin(f)
    if (f < 360) room(b, f)
    else {
      const t = f < 394 ? 4 * ease(f, 366, 394) : 4 + min(7, (f - 394) * 0.78) + max(0, f - 403) * 0.225
      const pull = ease(f, 493, 574),
        travel = ease(f, 565, 816)
      const shake = f < 394 ? 0 : 10 * (1 - ease(f, 394, 433)) + 2 * (1 - ease(f, 437, 506))
      const away = 1 - (1 - clamp((f - 398) / 75)) ** 3
      const scale = mix(29, 15.5, away) * (1 - 0.655 * pull - 0.055 * travel)
      const camera = {
        az: -33 + 53 * ease(f, 367, 543) + travel * 11,
        el: 4 + 8 * ease(f, 402, 492) - 10 * pull,
        scale,
        distance: 29 + pull * 74 + travel * 52,
        center: [0, 0, 1.72 + 2.9 * ease(f, 398, 468)],
        origin: [
          200 + shake * sin(7 * f) - pull * 85 - travel * 44,
          113 + shake * cos(8 * f) - 45 * pull - travel * 8,
        ],
        collapse: true,
        backdrop: shoreline(f),
        cooling: t < 25 ? t : 25 + (t - 25) * 0.145,
      }
      quay(out, t < 32 ? t : 32 + (t - 32) * 0.256, ['#bf2621', '#ff551b', '#ffca52', '#fffde1'], camera)
      if (f >= 518) approach(b, f, avery, violet)
      if (f >= 790) {
        b.c.globalAlpha = ease(f, 790, 815)
        b.box(0, 0, 400, 225, dark)
        b.c.globalAlpha = 1
      }
    }
    return out
  }
}
export function audio() {
  const pcm = mixScene({
    frames: length,
    sound: [
      [1, 'wind'],
      [15, 'pulse'],
      [54, 'pulse'],
      [105, 'pulse'],
      [228, 'load'],
      [249, 'rise'],
      [277, 'rumble'],
      [312, 'rise'],
      [342, 'snap'],
      [394, 'rupture'],
      [396, 'thump'],
      [402, 'rumble'],
      [412, 'crash'],
      [428, 'chip'],
      [441, 'rumble'],
      [464, 'thump'],
      [468, 'crash'],
      [491, 'rumble'],
      [525, 'wind'],
      [577, 'rumble'],
      [663, 'wind'],
      [711, 'rumble'],
    ],
  })
  let hum = 0,
    engine = 0,
    low = 0
  for (let i = 0; i < pcm.length; i++) {
    const s = i / rate,
      f = s * 24,
      drive = ease(f, 537, 630)
    const n = noise(i) - 0.5
    hum = 0.945 * hum + 0.055 * n
    low = 0.988 * low + 0.012 * n
    engine +=
      (PI * 2 * (58 + 31 * ease(f, 545, 679) - 18 * ease(f, 679, 687) + 14 * ease(f, 687, 792))) / rate
    const roar =
      drive * (0.093 * sin(engine) + 0.042 * sin(engine * 2.01) + 0.03 * sin(engine * 4) + 0.84 * hum)
    let bed = 0
    for (const hz of [55, 82.41, 110, 164.81, 220.12])
      bed += 0.022 * sin(2 * PI * hz * s + 0.34 * sin(s * 1.7))
    const rise = ease(f, 238, 343)
    const air = (bed + 0.15 * hum + 0.06 * rise * sin(2 * PI * 330 * s)) * (1 - ease(f, 340, 357))
    const boom =
      ease(f, 393, 398) * (1 - ease(f, 451, 599)) * (low * 5 + 0.16 * sin(2 * PI * 43 * s) + hum * 0.68)
    const distant = ease(f, 454, 533) * (0.073 * sin(PI * 2 * 46 * s) + 0.35 * hum)
    const gain = ease(f, 0, 12) * (1 - ease(f, 785, 815))
    pcm[i] = round(29300 * gain * Math.tanh(pcm[i] / 26000 + air + roar + boom + distant))
  }
  return pcm
}
