// Private resolved-event study. The decision has already been made at f=0.
import { stage } from './stage.mjs'
import { smooth, clamp, mix } from './camera.mjs'
import { noise } from './sets.mjs'
import { quay } from './quay.mjs'
import { mixScene, rate } from './sound.mjs'
import { road, shoreline } from './road.mjs'
const { sin, cos, PI, round, floor, max, min } = Math
const dark = '#100e22',
  ink = '#17132a',
  slate = '#343455',
  rim = '#646284',
  amber = '#ffab52',
  paper = '#fff5d7',
  hot = '#fa4629',
  red = '#962739',
  ice = '#65eced'
const skin = '#ffba86',
  shade = '#b75650'
const ease = (f, a, b) => smooth((f - a) / (b - a))
export const length = 456
export const marks = [
  [0, 'Pinned'],
  [55, 'Decision'],
  [102, 'Last words'],
  [150, 'Contact'],
  [195, 'Vow'],
  [224, 'Release'],
  [245, 'Quay'],
  [269, 'Pressure front'],
  [295, 'Pull away'],
  [341, 'Highway'],
  [386, 'Getaway'],
  [440, 'Distance'],
]

function hood(b, x, y, k, f, leader = false) {
  const { poly: P, line: L, box: B, local } = b
  local(
    x,
    y,
    k,
    () => {
      P([-26, 0, -21, -62, -15, -74, -13, -89, -7, -100, 7, -102, 17, -90, 16, -72, 26, -61, 29, 0], dark)
      P(
        [-25, -2, -19, -61, -12, -71, 15, -69, 24, -59, 20, -31, 24, -4, 7, -13, -3, -40, -8, -12],
        leader ? '#343056' : '#24203e',
      )
      P([-19, -65, -6, -79, 13, -77, 19, -66, 0, -53], red)
      P([-22, -59, -9, -63, -4, -44, -22, -52], ink)
      L(-17, -61, 4, -53, amber)
      L(5, -52, 13, -66, '#ef5640', 2)
      P([-14, -71, -12, -89, -5, -99, 8, -99, 16, -88, 13, -71, 2, -66], slate)
      P([-15, -80, -8, -93, 4, -94, 7, -78, -2, -70, -11, -73], dark)
      P([-14, -85, -8, -91, 2, -90, 0, -79, -7, -72, -13, -78], leader ? paper : '#9992a5')
      L(-12, -85, -8, -83, ink, 2)
      L(-5, -83, 0, -86, ink, 2)
      L(-8, -81, -7, -75, red)
      L(-1, -94, 6, -98, amber)
      if (leader) {
        L(4, -92, 11, -100, amber, 3)
        L(11, -100, 9, -109, amber, 2)
        L(-12, -89, -17, -99, amber, 2)
        L(-17, -99, -16, -104, amber)
        L(-10, -84, -8, -83, hot)
        L(-4, -83, -2, -84, hot)
      }
      L(16, -65, 25, -57, rim, 2)
      L(-21, -54, -23, -19, '#494061', 3)
    },
    0.03 * sin(f * 0.05),
  )
}

function pinned(b, f) {
  const { c, box: B, poly: P, line: L, oval: O, light, local } = b
  const lift = ease(f, 109, 155),
    power = ease(f, 151, 220),
    breath = sin(f * 0.12)
  const settle = ease(f, 20, 65)
  const joint = (x, y, u, v, w, col) => {
    L(x, y, u, v, dark, w + 3)
    L(x, y, u, v, col, w)
  }
  // Weight hangs from a fixed grip. Both feet are clear of the floor.
  const swing = 4 * sin(0.092 * f) * Math.exp(-f / 65)
  for (const d of [-1, 1]) {
    const x = 115 + 7 * d + swing
    joint(117 + d * 5, 135, x - 4 * d, 157, 9, d < 0 ? ink : slate)
    joint(x - 4 * d, 157, x - 7, 175 + d * 2, 8, d < 0 ? ink : slate)
    B(x - 12, 174 + d * 2, 17, 6, dark)
    B(x - 7, 175 + d * 2, 9, 2, rim)
    B(x - 12, 179 + d * 2, 17, 1, '#c57d68')
  }
  P([103, 103, 114, 93, 130, 95, 136, 111, 130, 129, 135, 143, 102, 141, 107, 124], dark)
  P([105, 109, 118, 101, 132, 105, 125, 128, 130, 137, 106, 135, 111, 123], slate)
  L(113, 111, 122, 129, rim, 2)
  L(109, 136, 131, 137, amber, 2)
  B(114, 88, 13, 15, shade)
  // Dialogue profile. The chin lifts out of shadow before the line.
  local(
    120,
    93,
    1,
    () => {
      P([-16, -25, -10, -34, 10, -33, 16, -24, 16, -15, 20, -10, 16, -9, 14, 0, 5, 3, -9, -3, -16, -12], dark)
      P([-12, -22, 4, -29, 15, -22, 15, -15, 18, -11, 15, -10, 13, -1, 6, 1, -8, -4], skin)
      P([-10, -22, 12, -22, 4, -16, 0, -7, 6, 0, -9, -3], shade)
      P(
        [
          -17, -9, -21, -21, -17, -19, -20, -28, -13, -27, -12, -36, -6, -33, 1, -39, 4, -35, 13, -38, 12,
          -33, 21, -31, 17, -26, 21, -22, 15, -23, 11, -18, 10, -23, 4, -15, 2, -20, -4, -9, -8, -13, -9, -4,
          -13, -8, -14, -4,
        ],
        dark,
      )
      P(
        [
          -17, -13, -18, -20, -14, -19, -17, -26, -11, -25, -11, -33, -5, -31, 1, -37, 3, -33, 11, -36, 10,
          -32, 18, -30, 14, -26, 18, -24, 12, -25, 11, -22, 9, -25, 4, -19, 2, -23, -5, -13, -8, -17, -12, -8,
        ],
        '#eb542c',
      )
      P([-13, -23, -8, -27, 0, -27, 5, -32, 1, -23, -6, -17, -10, -19, -14, -12], '#ab3030')
      L(-9, -31, -4, -29, amber, 2)
      L(4, -33, 10, -34, amber, 2)
      L(11, -31, 16, -29, paper)
      B(-8, -14, 5, 6, skin)
      B(-6, -12, 2, 2, shade)
      const eye = settle > 0.65 && !(f >= 75 && f <= 78) && f < 211
      if (eye) {
        B(7, -15, 7, 3, paper)
        B(11, -15, 2, 3, ink)
        B(12, -15, 1, 1, paper)
      }
      L(6, -16, 14, -15, dark, 1)
      L(6, -19, 14, -17, dark, 2)
      L(4, -11, 7, -9, red)
      L(4, -9, 5, -8, red)
      const talk = (f >= 84 && f < 94) || (f >= 99 && f < 116)
      if (talk) {
        B(10, -6, 5, 2 + round(sin(f)), dark)
        B(10, -6, 4, 1, paper)
      } else L(10, -5 - (f > 116 ? 1 : 0), 14, -5, red)
      L(13, -1, 15, -8, amber)
      if (power > 0.3) light(12, -14, 7, '#ffb02985')
    },
    0.26 * (1 - settle) - 0.1 * settle + 0.025 * breath,
  )
  // Masked curse user. An articulated arm connects shoulder, elbow and collar.
  hood(b, 202, 200, 1.16, f, true)
  const elbow = 162 + 2 * power
  joint(187, 126, elbow, 113, 15, slate)
  joint(elbow, 113, 132, 99, 12, '#43395c')
  L(183, 120, 163, 106, rim, 2)
  L(163, 106, 134, 94, rim, 2)
  for (let i = 0; i < 3; i++) L(146 + 5 * i, 99 + 2 * i, 141 + 5 * i, 109 + 2 * i, amber, 2)
  P([136, 94, 129, 90, 126, 93, 115, 94, 111, 98, 116, 104, 128, 105, 135, 109, 140, 98], dark)
  for (let i = 0; i < 3; i++) L(116 + i * 2, 95 + 3 * i, 129 + i, 96 + 3 * i, '#a49db1', 2)
  L(128, 94, 134, 99, rim, 4)
  const ex = 101 + lift * 15,
    ey = 129 + lift * 2
  const hx = 99 + lift * 41,
    hy = 148 - lift * 45
  joint(111, 109, ex, ey, 10, slate)
  joint(ex, ey, hx, hy, 8, slate)
  L(ex - 3, ey, hx - 3, hy, rim, 2)
  L(hx - 4, hy + 2, hx + 4, hy - 1, amber, 3)
  if (lift < 0.55) {
    B(hx - 3, hy + 3, 7, 8, shade)
    B(hx - 2, hy + 3, 5, 6, skin)
  } else {
    O(hx, hy, 6, 6, dark)
    O(hx, hy, 5, 5, skin)
    for (let i = 0; i < 4; i++) {
      const y = hy - 8 + Math.abs(i - 1)
      L(hx - 4 + i * 3, hy, hx - 3 + i * 3, y, shade, 3)
      L(hx - 4 + i * 3, hy - 2, hx - 3 + i * 3, y, skin, 2)
    }
  }
  if (power > 0) {
    c.save()
    c.globalAlpha = power
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + floor(f / 2) * 0.21
      let x = hx,
        y = hy
      for (let j = 0; j < 6; j++) {
        const u = x + power * (cos(a) * 13 + noise(i * 40 + j + f) * 13 - 6)
        const v = y + power * (sin(a) * 13 + noise(82 * i + j + f) * 13 - 6)
        L(x, y, u, v, hot, 3)
        L(x, y, u, v, paper)
        x = u
        y = v
      }
    }
    light(hx, hy, 22 + power * 90, '#ff6021ce')
    light(hx, hy, 12 + power * 44, '#ffe342ee')
    O(hx, hy, 3 + power ** 4 * 16, 3 + power ** 4 * 16, paper)
    c.restore()
  }
}

function room(b, f) {
  const { c, box: B, poly: P, line: L, light, grad } = b
  const close = f >= 60 && f < 158
  const energy = ease(f, 152, 221)
  const push = ease(f, 0, 60)
  const k = close
    ? 2.82 + 0.62 * ease(f, 60, 157)
    : f >= 158
      ? 1.65 - 0.78 * ease(f, 158, 212)
      : 1 + push * 0.46
  const x = close ? mix(135, 145, ease(f, 115, 155)) : mix(177, 150, push)
  const y = close ? mix(87, 96, ease(f, 115, 155)) : f >= 158 ? 108 : 119 - push * 17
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
      y = 98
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
  hood(b, 290 + ease(f, 176, 206) * 19, 162, 0.83, f, true)
  hood(b, 249, 155, 0.66, f)
  b.oval(150, 195, 82, 8, '#08091b9c')
  pinned(b, f)
  hood(b, 364 + push * 25, 257, 1.87, f)
  hood(b, -4 - push * 38, 270, 1.77, f)
  for (let i = 0; i < 98; i++) {
    const u = noise(25 * i) * 420 - 12,
      v = 215 - ((noise(i) * 187 + f * 0.19 + energy * noise(i + 2) * 110) % 210)
    B(u, v, 1, energy > 0 ? 3 : 1, i % 2 ? amber : '#c5ebfc87')
  }
  c.restore()
  if (f >= 214) light(184, 109, 60 + ease(f, 214, 232) * 390, '#ffa442ed')
  if (f >= 221) {
    c.globalAlpha = ease(f, 221, 234)
    B(0, 0, 400, 225, paper)
    c.globalAlpha = 1
  }
}

export function lastRide(createCanvas) {
  const out = createCanvas(400, 225),
    b = stage(out, createCanvas)
  return (f) => {
    b.begin(f)
    if (f < 232) room(b, f)
    else {
      const t = f < 244 ? (f - 232) / 3 : 4 + (f - 244) * 0.55
      const pull = ease(f, 271, 343)
      const travel = ease(f, 340, 456)
      const wobble = f < 244 ? 0 : 8 * (1 - ease(f, 244, 266))
      const scale = mix(31, 16, 1 - (1 - clamp((f - 244) / 38)) ** 3) * (1 - 0.665 * pull - 0.069 * travel)
      const camera = {
        az: -31 + 56 * ease(f, 236, 330) + travel * 10,
        el: 3 + 7 * ease(f, 246, 292) - 8 * pull,
        scale,
        distance: 29 + pull * 74 + travel * 55,
        center: [0, 0, 1.62 + 2.8 * ease(f, 239, 274)],
        origin: [
          200 + wobble * sin(17 * f) - pull * 46 - travel * 74,
          113 + wobble * cos(9 * f) - 31 * pull + travel * 10,
        ],
      }
      camera.backdrop = shoreline(f)
      camera.cooling = t < 27 ? t : 27 + (t - 27) * 0.125
      quay(out, t < 32 ? t : 32 + (t - 32) * 0.21, ['#bc2428', '#fc5319', '#ffb530', '#fffde1'], camera)
      if (f >= 292) road(b, f)
      if (f >= 440) {
        b.c.globalAlpha = ease(f, 440, 455)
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
      [2, 'wind'],
      [12, 'pulse'],
      [42, 'pulse'],
      [71, 'pulse'],
      [147, 'load'],
      [163, 'rise'],
      [189, 'rumble'],
      [201, 'rise'],
      [216, 'snap'],
      [244, 'rupture'],
      [246, 'thump'],
      [249, 'rumble'],
      [257, 'crash'],
      [265, 'chip'],
      [278, 'rumble'],
      [322, 'wind'],
      [356, 'rumble'],
      [393, 'wind'],
    ],
  })
  let hum = 0,
    engine = 0
  for (let i = 0; i < pcm.length; i++) {
    const s = i / rate,
      f = s * 24,
      drive = ease(f, 301, 351)
    hum = 0.945 * hum + 0.055 * (noise(i) - 0.5)
    engine +=
      (PI * 2 * (61 + 27 * ease(f, 300, 390) - 17 * ease(f, 390, 394) + 16 * ease(f, 395, 442))) / rate
    const roar =
      drive * (0.09 * sin(engine) + 0.042 * sin(engine * 2.01) + 0.03 * sin(engine * 4) + 0.9 * hum)
    let bed = 0
    for (const hz of [55, 82.41, 110, 164.81, 220.12])
      bed += 0.023 * sin(2 * PI * hz * s + 0.34 * sin(s * 1.7))
    const rise = ease(f, 155, 218)
    const air = (bed + 0.13 * hum + 0.07 * rise * sin(2 * PI * 330 * s)) * (1 - ease(f, 214, 222))
    const distant = ease(f, 281, 339) * (0.09 * sin(PI * 2 * 46 * s) + 0.42 * hum)
    const gain = ease(f, 0, 10) * (1 - ease(f, 438, 456))
    pcm[i] = round(29500 * gain * Math.tanh(pcm[i] / 26000 + air + roar + distant))
  }
  return pcm
}
