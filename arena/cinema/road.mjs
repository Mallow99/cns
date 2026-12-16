import { lens, smooth, clamp, mix } from './camera.mjs'
import { noise } from './sets.mjs'
import { rgb } from './volume.mjs'
const { sin, cos, round, PI } = Math
const ink = '#0a0c20',
  blue = '#32395b',
  edge = '#6495ac',
  red = '#ff373b',
  glow = '#ffbb6d'
function wagon(b, f, progress, x, y, scale) {
  const { poly, line, oval, light } = b
  // World x points down the highway. Each axle and cabin section shares the lens.
  const az = -48 + progress * 31,
    a = (az * PI) / 180
  const P = lens({ az, el: 10 - progress * 5, scale, origin: [x, y], distance: 13, center: [0, 0, 0] })
  const face = (points, c) =>
    poly(
      points.flatMap((p) => P(...p).slice(0, 2)),
      c,
    )
  const strip = (A, B, c, w = 1) => line(...P(...A).slice(0, 2), ...P(...B).slice(0, 2), c, w)
  const side = (z, p, c) =>
    face(
      p.map(([u, v]) => [u, z, v]),
      c,
    )
  const end = (x, p, c) =>
    face(
      p.map(([u, v]) => [x, u, v]),
      c,
    )
  face(
    [
      [-2.7, -1, 0],
      [2.7, -1, 0],
      [2.7, 1.25, 0],
      [-2.7, 1.25, 0],
    ],
    '#09071acf',
  )
  const bounce = 0.018 * sin(f * 0.87)
  const top = 1.51 + bounce
  face(
    [
      [-2.4, -1, 0.89],
      [2.26, -1, 0.89],
      [2.26, 1, 0.89],
      [-2.4, 1, 0.89],
    ],
    '#9fb5ba',
  )
  side(
    1,
    [
      [-2.4, 0.28],
      [2.36, 0.28],
      [2.35, 0.78],
      [2.1, 0.91],
      [1.3, 0.98],
      [0.5, top],
      [-1.59, top],
      [-2.4, 0.99],
    ],
    ink,
  )
  side(
    1,
    [
      [-2.36, 0.48],
      [2.26, 0.48],
      [2.26, 0.85],
      [-2.32, 0.99],
    ],
    '#35678b',
  )
  side(
    1,
    [
      [-2.37, 0.73],
      [2.28, 0.63],
      [2.25, 0.8],
      [-2.36, 0.92],
    ],
    '#61abc0',
  )
  side(
    1,
    [
      [-2.15, 1.01],
      [1.14, 0.96],
      [0.44, top - 0.06],
      [-1.57, top - 0.06],
    ],
    '#152139',
  )
  for (const off of [-1.34, -0.39, 0.49]) {
    strip([off, 1, 0.98], [off - 0.15, 1, top], ink, 3)
    strip([off, 1, 0.97], [off, 1, 0.44], blue)
  }
  for (const u of [-0.85, 0.07]) {
    side(
      1,
      [
        [u - 0.18, 1],
        [u - 0.15, 1.24],
        [u - 0.08, 1.33],
        [u + 0.06, 1.3],
        [u + 0.14, 1.18],
        [u + 0.1, 1.01],
      ],
      '#080b18',
    )
  }
  strip([-2.25, 1, 0.99], [1.3, 1, 0.94], edge, 2)
  const sky = '#6c98b1'
  face(
    [
      [-1.63, -0.94, top],
      [0.44, -0.94, top],
      [0.44, 1, top],
      [-1.63, 1, top],
    ],
    sky,
  )
  face(
    [
      [0.44, -0.94, top],
      [1.34, -0.97, 0.93],
      [1.34, 1, 0.93],
      [0.44, 1, top],
    ],
    blue,
  )
  face(
    [
      [-1.65, -0.94, top],
      [-1.65, 1, top],
      [-2.4, 1, 0.96],
      [-2.4, -1, 0.96],
    ],
    ink,
  )
  face(
    [
      [-1.72, -0.86, top - 0.05],
      [-1.72, 0.83, top - 0.05],
      [-2.33, 0.85, 1.03],
      [-2.33, -0.85, 1.03],
    ],
    '#4a4159',
  )
  strip([-1.61, -1, top], [-1.61, 1, top], glow, 2)
  strip([-1.61, 1, top], [0.49, 1, top], '#c2dfda', 2)
  end(
    -2.4,
    [
      [-1, 0.24],
      [1, 0.24],
      [1, 0.99],
      [-1, 0.99],
    ],
    '#1d294b',
  )
  end(
    -2.41,
    [
      [-1, 0.59],
      [1, 0.59],
      [1, 0.87],
      [-1, 0.87],
    ],
    ink,
  )
  end(
    -2.42,
    [
      [-0.28, 0.45],
      [0.28, 0.45],
      [0.28, 0.62],
      [-0.28, 0.62],
    ],
    '#e2cfb0',
  )
  for (const s of [-1, 1]) {
    strip([-2.44, s * 0.92, 0.74], [-2.44, s * 0.47, 0.74], red, 4)
    const [u, v] = P(-2.44, s * 0.8, 0.74)
    light(u, v, 18, '#ff2119ac')
    line(u, v, u - 31, v + 1, '#ff333857')
  }
  for (const u of [-1.48, 1.5]) {
    const [xx, yy, k] = P(u, 1.02, 0.37)
    for (const [size, col] of [
      [0.43, ink],
      [0.24, edge],
      [0.17, blue],
      [0.065, '#c7d9db'],
    ])
      oval(xx, yy, k * size * cos(a), k * size, col)
    for (let i = 0; i < 5; i++) {
      const th = (i * 2 * PI) / 5 - f * 0.69
      line(xx, yy, xx + cos(th) * k * 0.19 * cos(a), yy + sin(th) * k * 0.19, edge)
    }
  }
  strip([2.21, 1, 0.79], [2.38, 1, 0.73], '#fffbd1', 3)
  const [u, v] = P(2.32, 1, 0.79)
  poly([u, v, u + 135, v - 5, u + 135, v + 18, u, v + 3], '#fff6b82c')
  light(u, v, 19, '#fff9ccbb')
}

export function road(b, f) {
  const { c, box: B, line: L, light, poly: P } = b
  const progress = smooth((f - 291) / 56),
    speed = f - 295
  const top = round(235 - progress * 98)
  const x = mix(-141, 191, smooth((f - 305) / 71)) + 49 * smooth((f - 376) / 75)
  const k = 34 + 7 * sin(PI * clamp((f - 324) / 118))
  for (let layer = 0; layer < 2; layer++) {
    const off = speed * (0.24 + layer * 0.52)
    for (let i = -2; i < 39; i++) {
      const u = i * 16 - off,
        v = top - 5 - noise(i + layer * 82) * 23
      B(u, v, 17, 53, layer ? '#141831' : '#282342')
      for (let j = 0; j < 7; j++)
        if (noise(i * 12 + j) > 0.32)
          B(u + (j % 3) * 4, v + 3 + Math.floor(j / 3) * 5, 2, 1, j % 2 ? glow : edge)
    }
  }
  B(0, top, 400, 104, ink)
  for (let i = 0; i < 4; i++) {
    const v = top + i * 24
    B(0, v, 400, 22, i % 2 ? '#242940' : '#1b213a')
    const off = (speed * (10 + 6 * i)) % 140
    for (let j = -1; j < 5; j++) B(j * 140 - off, v, 75, 2, '#a59d9a')
  }
  for (let i = 0; i < 56; i++)
    B(
      ((((noise(i) * 400 - speed * (11 + (i % 15))) % 490) + 490) % 490) - 80,
      top + noise(i + 7) * 91,
      noise(i + 32) * 72,
      1,
      '#55669154',
    )
  B(0, top - 9, 400, 10, blue)
  B(0, top - 10, 400, 2, edge)
  for (let i = 0; i < 10; i++) B(i * 60 - ((speed * 8) % 60), top - 8, 6, 2, glow)
  for (let i = 0; i < 3; i++) {
    const u = i * 328 - ((speed * 5) % 328)
    B(u, top - 84, 3, 75, ink)
    L(u, top - 84, u + 18, top - 91, ink, 3)
    B(u + 10, top - 91, 12, 2, '#fff6c1')
    light(u + 17, top - 89, 23, '#fb9a3558')
  }
  if (f > 304) wagon(b, f, smooth((f - 308) / 140), x, top + 45 + sin(f * 0.25), k)
  const pole = 480 - ((speed * 24) % 1055)
  P([pole, 0, pole + 13, 0, pole - 12, 225, pole - 29, 225], ink)
  B(0, top + 77, 400, 26, ink)
  B(0, top + 76, 400, 2, edge)
  for (let j = 0; j < 6; j++) B(j * 120 - ((speed * 37) % 120), top + 80, 15, 2, '#e78653')
}

// Distant port skyline stays attached to the same shoreline as the terminal.
export function shoreline(f) {
  return (pixels, P) => {
    const [x, y, k] = P(0, 0, 0)
    const horizon = round(y)
    const drift = round(x * 0.41)
    for (let i = 0; i < 400; i++) {
      const n = i - drift + 600
      const h = round(8 + noise(Math.floor(n / 12)) * 23 + noise(Math.floor(n / 5)) * 6)
      for (let j = Math.max(0, horizon - h); j < Math.min(225, horizon); j++) {
        const lit = n % 4 < 2 && j % 4 === 1 && noise(n + 77 * j) > 0.76
        pixels[j * 400 + i] = lit ? rgb(156, 99, 94) : rgb(31, 24, 55)
      }
    }
    for (let j = Math.max(0, horizon); j < 225; j++) {
      const dist = j - horizon
      for (let i = 0; i < 400; i++) {
        const streak = noise(j * 93 + Math.floor((i + f * 0.28) / 11))
        const glint = Math.max(0, 1 - Math.abs(i - x) / (k * 8)) * streak ** 4
        pixels[j * 400 + i] = rgb(
          14 + glint * 217 + streak * 9,
          15 + glint * 74 + streak * 9,
          39 + glint * 22 + streak * 18,
        )
      }
    }
  }
}
