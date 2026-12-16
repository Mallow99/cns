// Contact inserts and the expanding, broken contours of a discharge.
// Geometry is measured from the contact point, independent of camera zoom.
import { noise } from './sets.mjs'
import { look } from './cast.mjs'
const ink = '#080610',
  red = '#ff1639',
  wine = '#93082b',
  white = '#fff4da'
const { sin, cos, PI, abs, max, min, floor } = Math
function spike(b, x, y, X, Y, r, c) {
  const d = Math.hypot(X - x, Y - y) || 1,
    u = ((Y - y) * r) / d,
    v = ((x - X) * r) / d
  b.poly([x - u, y - v, x + u, y + v, X, Y], c)
}
// Width and direction change at each joint. A bright rim is painted
// before the deep black core so the branches survive against a dark set.
function thorn(b, x, y, angle, len, w, seed) {
  const points = [[x, y]]
  for (let i = 1; i <= 7; i++) {
    const a = angle + (noise(seed + i) - 0.48) * 1.7
    x += (cos(a) * len) / 7
    y += (sin(a) * len) / 7
    points.push([x, y])
  }
  for (const [pad, col] of [
    [1.8, red],
    [0, ink],
  ]) {
    for (let j = 1; j <= 7; j++) {
      const [u, v] = points[j - 1],
        [X, Y] = points[j]
      const r = w * (1 - j / 8) * (j % 2 ? 1 : 0.71) + pad
      spike(b, u, v, X + (X - u) * 0.42, Y + (Y - v) * 0.42, r, col)
      spike(b, X, Y, u, v, r * 0.67, col)
      if (j === 3 || j === 5)
        spike(b, u, v, u + len * 0.25 * cos(angle + j), v + len * 0.25 * sin(angle + j), r * 0.52, col)
    }
  }
}
export function impactMat(b, e) {
  const { x, y, age } = e,
    heavy = e.style === 'crush'
  const paper = heavy ? false : age === 1
  const base = paper ? white : ink
  b.box(x - 800, y - 600, 1600, 1200, base)
  const tint = heavy ? wine : paper ? ink : red
  if (heavy) {
    for (let i = 0; i < 45; i++) {
      const a = i * 2.4,
        r = 32 + noise(i) * 110
      spike(
        b,
        x + cos(a) * 277,
        y + sin(a) * 277,
        x + cos(a) * r,
        y + sin(a) * r,
        noise(i + age) * 4,
        i % 4 ? tint : white,
      )
    }
    b.oval(x, y, age ? 82 : 54, age ? 86 : 57, age ? white : red)
    return
  }
  for (let j = 0; j < 88; j++) {
    const a = 2.4 * j + 0.49 * age,
      margin = 15 + noise(j + 63) * 200
    spike(
      b,
      x + cos(a) * 419,
      y + sin(a) * 419,
      x + cos(a) * margin,
      y + sin(a) * margin,
      (j % 3 === 0 ? 23 : 4) * noise(j + 3),
      j % 7 === 0 ? red : tint,
    )
  }
  for (let j = 0; j < 13; j++) {
    const a = j * 2.399 + age * 0.64
    spike(
      b,
      x,
      y,
      x + cos(a) * (90 + noise(j) * 180),
      y + sin(a) * 160,
      7 + noise(j) * 31,
      j % 2 ? red : paper ? ink : white,
    )
  }
}
export function inkWash(b, e) {
  const { c } = b,
    raw = c.getImageData(0, 0, 400, 225),
    d = raw.data
  const heavy = e.style === 'crush'
  for (let j = 0; j < d.length; j += 4) {
    const r = d[j],
      g = d[j + 1],
      v = d[j + 2]
    if (r > 205 && g < 68) continue
    const level = (r * 2 + g * 3 + v) / 6
    const col =
      level > 177 || (!heavy && level > 99)
        ? [255, 241, 214]
        : level > (heavy ? 98 : 58)
          ? [222, 20, 51]
          : [7, 4, 14]
    d[j] = col[0]
    d[j + 1] = col[1]
    d[j + 2] = col[2]
  }
  c.save()
  c.resetTransform()
  c.putImageData(raw, 0, 0)
  c.restore()
}
export function pinch(b, e) {
  const { x, y, age } = e
  b.light(x, y, 16 + age * 3, '#ff081db3')
  for (let j = 0; j < 6; j++) {
    const angle = j * 1.047 + age * 0.1,
      len = 10 + age * (3 + noise(j) * 5)
    spike(b, x, y, x + cos(angle) * len, y + sin(angle) * len, 1 + (j % 2), j % 2 ? white : red)
  }
  if (age > 1) thorn(b, x, y, -0.89, 16 + age * 6, 3, 14)
}
export function lightning(b, e) {
  const { x, y, age, u } = e,
    burst = e.kind === 'impact',
    large = e.style === 'ink'
  const t = burst ? 1 : 1 - (1 - u) ** 4
  const { c } = b
  c.save()
  c.globalAlpha = burst ? 1 : min(1, 1.5 * (1 - u))
  const scale = burst ? (large ? 1.28 : 0.59) : 0.3 + 0.93 * t
  const seed = burst ? age * 31 : floor(age / 2) * 13
  for (const [i, a] of [-1.91, -1.12, -0.42, 0.2, 0.94, 1.89, 2.84, 3.78].entries()) {
    const len = scale * [150, 230, 280, 219, 140, 111, 236, 204][i]
    const phase = a + noise(seed + i) * 0.31
    const start = burst ? 0 : t * 0.45
    thorn(
      b,
      x + cos(phase) * len * start,
      y + sin(phase) * len * start,
      phase,
      len * (1 - start),
      scale * (i % 3 === 0 ? 10 : 5),
      seed + i * 77,
    )
  }
  if (!burst) {
    for (let j = 0; j < 2; j++) {
      const r = 10 + 177 * t + 14 * j
      for (let i = 0; i < 48; i++) {
        if ((i + 2 * j) % 7 === 0) continue
        const a = (i * PI) / 24
        const pt = (n) => [x + r * (0.42 * cos(n) + 0.24 * sin(n)), y + r * sin(n)]
        spike(b, ...pt(a), ...pt(a + 0.18), j ? 1 : 4 * (1 - u), j ? red : white)
      }
    }
  }
  for (let j = 0; j < 45; j++) {
    const a = j * 2.4,
      r = noise(j + 10) * 148 * scale + 9
    const X = x + r * cos(a),
      Y = y + r * sin(a)
    spike(b, X, Y, X + cos(a) * 32, Y + sin(a) * 22, j % 3 ? 1 : 3, j % 2 ? white : red)
  }
  b.light(x, y, 29, '#ff3153af')
  spike(b, x, y, x + 52, y - 5, 4, white)
  spike(b, x, y, x - 29, y + 4, 3, white)
  c.restore()
}

export function streak(b, e) {
  const d = e.direction ?? 1,
    { x, y } = e
  for (let j = 0; j < 48; j++) {
    const h = (noise(j + 14) - 0.5) * 84,
      l = 40 + noise(j - 9) * 142
    spike(
      b,
      x - d * (abs(h) * 0.68 + 14),
      y + h,
      x - d * l,
      y + h * 1.34,
      1 + noise(j * 5) * 4,
      [ink, wine, red, '#ffdca2'][j % 4],
    )
  }
}
export function fracture(b, e) {
  const d = e.direction ?? 1,
    { x, y, age } = e
  // Tile fault runs outwards first. The rubble falls back into the channel.
  for (let j = 0; j < 19; j++) {
    const lag = age - floor(j / 3)
    if (lag < 0) break
    const q = min(1, lag / (9 + noise(j) * 8)),
      l = 9 + noise(j + 3) * 11
    const u = x + d * j * 14,
      v = y + noise(j * 9) * 8 - 4
    b.oval(u, v, l, 4 + noise(j) * 4, ink)
    b.line(u, v, u + d * l, v + 15 * noise(j) - 7, '#080312', 2)
    const h = 4 * q * (1 - q) * (4 + noise(j + 33) * 25)
    b.rock(u + d * 3, v - h, 3 + noise(j + 87) * 5, '#32253e', age < 15 ? red : '#735c78')
    if (age < 20) b.line(u, v, u + d * 7, v - 1, age < 9 ? red : wine)
  }
}

// Extreme insert. The dark cuff and native palette stay bound to the
// performer. The exposure changes from color to a brush-ink negative.
export function knuckle(b, e, a) {
  const { poly, line, c, box } = b,
    p = look(a.look)
  const neg = e.age === e.duration - 1 && e.duration > 1
  const base = neg ? white : ink,
    shadow = neg ? ink : '#bb6058',
    skin = neg ? white : p.skin
  c.save()
  if (a.dir < 0) {
    c.translate(400, 0)
    c.scale(-1, 1)
  }
  box(0, 0, 400, 225, base)
  for (let i = 0; i < 76; i++) {
    const v = noise(i + 6) * 294 - 32
    spike(b, 425, v, 233, 114 + (v - 114) * 0.32, i % 5 ? 5 : 15, i % 2 ? red : neg ? ink : '#533245')
  }
  const j = e.age
  c.translate(231, 119)
  c.rotate(-0.22 - j * 0.055)
  c.scale(1 + j * 0.07, 1 + j * 0.07)
  c.translate(-231, -119)
  // An irregular shock front rolls around the leading knuckles.
  for (let i = 0; i < 14; i++) {
    const t = -1.9 + i * 0.27
    const pt = (a, r) => [213 + cos(a) * r, 110 + sin(a) * r]
    spike(b, ...pt(t, 105), ...pt(t + 0.42, 117), 9, i % 2 ? red : neg ? ink : white)
  }
  poly([-70, 49, 124, 67, 150, 55, 187, 61, 190, 179, 166, 188, 124, 170, -80, 230], ink)
  poly([-55, 54, 154, 77, 162, 177, 30, 157, -54, 207], neg ? white : p.coat)
  poly([-65, 69, 159, 78, 46, 95, -28, 123], neg ? red : '#756986')
  poly([-20, 133, 148, 101, 51, 135, 129, 163, 11, 153], ink)
  poly([136, 72, 166, 64, 178, 177, 153, 183], p.accent)
  poly(
    [
      162, 68, 193, 51, 246, 38, 279, 47, 291, 63, 288, 96, 297, 115, 293, 139, 282, 156, 260, 167, 208, 174,
      171, 159,
    ],
    ink,
  )
  poly(
    [170, 72, 194, 57, 246, 45, 272, 51, 283, 64, 281, 88, 287, 113, 283, 141, 253, 158, 205, 165, 177, 152],
    shadow,
  )
  poly([171, 73, 231, 51, 265, 51, 279, 62, 271, 77, 235, 88, 192, 124, 175, 121], skin)
  for (let i = 0; i < 4; i++) {
    const u = 249 + [0, 7, 5, -6][i],
      v = 51 + i * 25
    poly([u - 9, v + 7, u + 19, v, u + 31, v + 9, u + 29, v + 22, u + 10, v + 28, u - 15, v + 22], ink)
    poly([u - 8, v + 9, u + 18, v + 3, u + 27, v + 11, u + 24, v + 20, u + 12, v + 23, u - 12, v + 21], skin)
    line(u + 3, v + 8, u + 16, v + 6, white, 3)
  }
  poly([183, 129, 201, 93, 236, 79, 250, 88, 238, 110, 227, 112, 220, 141, 204, 154, 177, 145], ink)
  poly([179, 133, 206, 98, 232, 85, 243, 89, 233, 104, 217, 107, 214, 137, 198, 148, 180, 142], skin)
  line(197, 134, 210, 108, shadow, 2)
  for (let i = 0; i < 95; i++) {
    const u = noise(i + 83) * 201,
      v = 75 + noise(78 * i) * 80
    line(u, v, u + noise(i) * 31, v - 5, i % 4 ? ink : '#ffbc8b')
  }
  for (const angle of [-2.5, -1.69, -0.71, 0.41, 1.18, 2.18])
    thorn(b, 284, 97, angle, 168, 11, roundSeed(angle) + j)
  c.restore()
}
function roundSeed(angle) {
  return Math.round(angle * 450)
}
