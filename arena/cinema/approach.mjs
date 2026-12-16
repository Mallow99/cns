import { lens, smooth, mix } from './camera.mjs'
import { noise } from './sets.mjs'
const { sin, cos, PI, round, abs } = Math
const ink = '#090d20',
  navy = '#1a2540',
  teal = '#367390',
  highlight = '#86c6da',
  warm = '#ff9553',
  white = '#fff8cf'
const ease = (f, a, b) => smooth((f - a) / (b - a))

// Camera faces backwards along the highway. Lane markers and lights recede
// towards the vanishing point while the camera car gradually slows down.
export function approach(b, f, passenger, driver, frontal = false) {
  const { c, box: B, poly: P, line: L, light, oval: O, sprite } = b
  const join = ease(f, 518, 581),
    close = ease(f, 656, 739),
    travel = f - 518
  const horizon = round(247 - join * 141 + close * 5)
  const van = 201 + 54 * close
  if (frontal && horizon > 224) return
  P([0, horizon, 400, horizon, 400, 235, 0, 235], '#22233e')
  const road = (u, v) => [van + (u * 420) / v, horizon + 190 / v]
  for (const d of [-1, 1]) {
    const edge = road(3 * d, 1.46)
    P([van, horizon, ...edge, edge[0], 235, d < 0 ? 0 : 400, 235, d < 0 ? 0 : 400, horizon], navy)
    for (let j = 35; j >= 0; j--) {
      const z = 1 + ((travel * 0.48) % 6) + j * 6
      const [x, y] = road(d * 1.54, z)
      const [X, Y] = road(d * 1.54, z + 2.55)
      L(x, y, X, Y, '#d3c7ac', Math.max(1, 12 / z))
      const [u, v] = road(d * 2.65, z)
      if (u < -45 || u > 445) continue
      B(u, v - 82 / z, 1 + 18 / z, 82 / z, ink)
      B(u, v - 74 / z, 2 + 22 / z, 2, warm)
    }
    const near = road(d * 2.65, 2)
    L(van, horizon, ...near, highlight, 2)
    L(van, horizon, near[0], near[1] - 40, teal, 3)
    for (let j = 6; j >= 0; j--) {
      const z = 2 + ((travel * 0.48) % 18) + j * 18
      const [x, y] = road(d * 2.65, z)
      if (x < -50 || x > 450) continue
      const tip = y - 716 / z
      L(x, y, x, tip, ink, Math.max(1, 27 / z))
      L(x, tip, x - (d * 112) / z, tip - 35 / z, ink, Math.max(1, 23 / z))
      B(x - (d * 115) / z - 30 / z, tip - 35 / z, 75 / z, 2, white)
      light(x - (d * 100) / z, tip - 35 / z, 172 / z, '#ffaf588b')
    }
  }
  for (let i = 0; i < 70; i++) {
    const z = 1.45 + ((noise(i) * 22 + travel * 0.48) % 22)
    const x = (noise(i + 52) - 0.5) * 4
    L(...road(x, z), ...road(x, z + 0.38), i % 3 ? '#43527c55' : '#d8a1984a')
  }
  if (f < 551) return
  const near = ease(f, 551, 669)
  const scale = 16 + near * 49 + close * 88
  const camera = {
    az: frontal ? -2 - 5 * near - 22 * close : -5 - 13 * near - 38 * close,
    el: 4 + 2 * near - 3 * close,
    scale,
    distance: 14 - 6 * near,
    center: [0, 0, 0],
    origin: [0, 0],
  }
  const focus = lens(camera)(-0.95, 0.44, 1.16)
  camera.origin = [
    mix(218 + near * 20, 258 - focus[0], close),
    mix(horizon + 19 + 68 * near, 155 - focus[1], close) + sin(f * 0.42) * 0.7,
  ]
  const project = lens(camera)
  const face = (points, col) =>
    P(
      points.flatMap((v) => project(...v).slice(0, 2)),
      col,
    )
  const strip = (a, z, col, w = 1) => L(...project(...a).slice(0, 2), ...project(...z).slice(0, 2), col, w)
  const side = (pairs, col) =>
    face(
      pairs.map(([z, h]) => [-1, z, h]),
      col,
    )
  const front = (z, a, r, h, t, col) =>
    face(
      [
        [a, z, h],
        [r, z, h],
        [r, z, t],
        [a, z, t],
      ],
      col,
    )
  const roof = 1.59 + 0.006 * sin(f * 0.8)
  face(
    [
      [-1.2, -2.6, 0],
      [1.2, -2.6, 0],
      [1.2, 2.6, 0],
      [-1.2, 2.6, 0],
    ],
    '#08081cf0',
  )
  for (const x of [-1, 1])
    for (const z of [-1.56, 1.56]) {
      const [u, v, k] = project(x * 0.9, z, 0.32)
      O(u, v, k * 0.19, k * 0.34, ink)
      if (x < 0) {
        const [X, Y] = project(-1.03, z, 0.32)
        O(X, Y, k * 0.16, k * 0.31, ink)
        O(X, Y, k * 0.105, k * 0.205, highlight)
        O(X, Y, k * 0.073, k * 0.159, navy)
        L(X, Y, X + k * 0.09 * cos(f), Y + k * 0.18 * sin(f), highlight)
      }
    }
  side(
    [
      [-2.29, 0.3],
      [2.31, 0.3],
      [2.28, 0.84],
      [1.34, 0.92],
      [0.57, roof],
      [-1.51, roof],
      [-2.3, 0.95],
    ],
    ink,
  )
  side(
    [
      [-2.29, 0.45],
      [2.31, 0.45],
      [2.3, 0.86],
      [-2.28, 0.89],
    ],
    teal,
  )
  side(
    [
      [-2.22, 0.75],
      [2.28, 0.69],
      [2.3, 0.8],
      [-2.22, 0.86],
    ],
    highlight,
  )
  side(
    [
      [-2.1, 1],
      [-0.71, 1],
      [-0.71, 1.52],
      [-1.45, 1.52],
    ],
    '#422e46',
  )
  side(
    [
      [-0.59, 0.94],
      [1.15, 0.94],
      [0.5, 1.53],
      [-0.59, 1.53],
    ],
    navy,
  )
  strip([-1, -0.66, 0.37], [-1, -0.66, roof], ink, 2)
  strip([-1, -2.19, 0.9], [-1, 1.33, 0.9], warm, 2)
  face(
    [
      [-1, -1.51, roof],
      [1, -1.51, roof],
      [1, 0.57, roof],
      [-1, 0.57, roof],
    ],
    teal,
  )
  strip([-1, -1.51, roof], [-1, 0.57, roof], warm, 2)
  face(
    [
      [-1, 0.57, roof],
      [1, 0.57, roof],
      [1, 1.32, 0.91],
      [-1, 1.32, 0.91],
    ],
    '#14213a',
  )
  // Near window masks the far edge of the roof as the lens passes the pillar.
  side(
    [
      [-0.61, 0.94],
      [1.2, 0.94],
      [0.53, roof - 0.04],
      [-0.61, roof - 0.04],
    ],
    navy,
  )
  side(
    [
      [-2.16, 0.96],
      [-0.72, 0.96],
      [-0.72, roof - 0.04],
      [-1.48, roof - 0.04],
    ],
    '#37253f',
  )
  strip([-1, -0.65, 0.89], [-1, -0.65, roof], ink, Math.max(2, scale * 0.056))
  const turn = ease(f, 667, 749)
  for (const [p, x, z, angle] of [
    [driver, 0.48, 0.57, PI / 2],
    [passenger, -0.48 - 0.61 * ease(f, 626, 677), 0.45, PI / 2 + turn * 1.77],
  ]) {
    const [u, v, k] = project(x, z, 1.098 + (frontal && x < 0 ? 0.09 * turn : 0))
    c.save()
    c.beginPath()
    if (x > 0) {
      for (const [xx, zz, yy] of [
        [-1, 0.57, roof],
        [1, 0.57, roof],
        [1, 1.32, 0.91],
        [-1, 1.32, 0.91],
      ])
        c.lineTo(...project(xx, zz, yy).slice(0, 2))
      c.closePath()
      c.clip()
      c.beginPath()
    }
    c.rect(0, 0, 400, v + (frontal ? 0.19 : 0.14) * k)
    c.clip()
    if (frontal) {
      B(u - 0.18*k, v + k*0.03, 0.36*k, 0.23*k, p.coat)
      B(u - 0.06*k, v + k*0.05, 0.12*k, 0.15*k, p.accent)
    }
    sprite(p, u, v, k * 0.039, frontal && x < 0 ? angle + turn * 0.95 : angle, f, { airborne: true, blink: f >= 763 && f < 768 })
    c.restore()
    if (x < 0) {
      light(u - 0.29 * k, v - 0.17 * k, 0.42 * k, '#ff67285e')
      if (close > 0.25) {
        strip([-1.06, 0.13, 0.95], [-1.06, 0.48, 0.95], passenger.coat, 8)
        strip([-1.06, 0.13, 0.95], [-1.06, 0.23, 0.95], passenger.skin, 7)
      }
    }
  }
  for (const x of [-1, 1]) strip([x, 0.57, roof], [x, 1.33, 0.88], ink, Math.max(2, scale * 0.052))
  strip([-1, 0.57, roof], [1, 0.57, roof], highlight, 2)
  strip([-1, 1.29, 0.92], [1, 1.29, 0.92], ink, 4)
  face(
    [
      [-1, 1.3, 0.92],
      [1, 1.3, 0.92],
      [1, 2.31, 0.82],
      [-1, 2.31, 0.82],
    ],
    teal,
  )
  front(2.31, -1, 1, 0.24, 0.84, ink)
  front(2.32, -0.99, 0.99, 0.34, 0.48, teal)
  front(2.33, -0.21, 0.21, 0.3, 0.44, '#ede0b6')
  for (let i = 0; i < 4; i++) front(2.33, -0.45, 0.45, 0.54 + i * 0.067, 0.557 + i * 0.067, teal)
  strip([-1, 2.31, 0.84], [1, 2.31, 0.84], highlight, 2)
  for (const d of [-1, 1]) {
    front(2.34, d * 0.48, d * 0.92, 0.55, 0.77, white)
    front(2.34, d * 0.92, d * 0.99, 0.55, 0.77, warm)
    const [u, v, k] = project(d * 0.71, 2.34, 0.66)
    P([u - k * 0.2, v, u + k * 0.2, v, u + k * 0.9, 225, u - k * 0.68, 225], '#fff2c126')
    light(u, v, k * 0.62, '#ffcb6790')
    L(u - k * 0.57, v, u + k * 0.57, v, '#ffffd294')
    strip([d, 1.34, 0.94], [d * 1.22, 1.34, 0.97], ink, 5)
    strip([d * 1.09, 1.34, 0.98], [d * 1.26, 1.34, 0.98], teal, 6)
  }
}
