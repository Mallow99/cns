// Authored exterior reverse angle. Its origin is the visible opening, not
// the player. No interior or adjoining room is sampled by this camera.
import { color, space, tint, cloud } from './volume.mjs'
import { clamp, smooth } from './camera.mjs'
import { noise } from './sets.mjs'
const { sin, cos, abs, floor, max, min } = Math
const night = color('#10142b'),
  steel = color('#354261'),
  rim = color('#889db4')
const teal = color('#49dce0'),
  gold = color('#ffbb5c'),
  white = color('#fff3c2')
const red = color('#ff374d')
function district(d, heat, t, collapse) {
  const box = d.box
  // Quayside road, alternate concrete bays, lit clerestory and service gantry.
  for (let x = -22; x <= 22; x += 4)
    for (let z = -14; z <= 10; z += 4) box(x, z, -0.35, 4.01, 4.01, 0.34, night, heat * 0.18)
  for (let i = -11; i <= 11; i++) {
    box(i, 1, -0.01, 0.98, 1.95, 0.1, steel, heat * 0.54)
    box(i, 5, 0, 0.6, 0.11, 0.02, gold, heat)
    box(i, 2, 0.01, 0.95, 0.14, 0.14, rim, heat)
    if (i % 3 === 0) box(i, 6.4, 0, 0.15, 0.15, 0.67, steel, heat)
  }
  for (let i = -8; i <= 8; i++) {
    const age = t - 4 - abs(i) * 0.86
    const l = heat * max(0, 1 - abs(i) / 9)
    if (collapse && age > 0) {
      for (let j = 0; j < 13; j++) {
        const s = age / 18,
          id = i * 117 + j
        const h = 1 + noise(id) * 2.4 + s * noise(id + 87) * 5 - 4.9 * s * s
        if (h > 0)
          box(
            i + s * (noise(id + 53) - 0.5) * 5,
            0.2 + s * (2 + 7 * noise(id + 31)),
            h,
            0.065,
            0.09,
            0.16,
            j % 2 ? white : teal,
            l,
          )
      }
      if (abs(i) < 6) {
        const drop = clamp((age - 3) / (10 + noise(i) * 7))
        const step = drop * drop
        box(i, -2.36, 0, 0.99, 4.9, 2.45 - 2.28 * step, steel, l)
        box(i, -2.2 + step, 2.45 - 2.22 * step, 0.99, 5.2, 0.25, rim, l)
        box(i + 0.28 * step, -2.3 + step, 2.7 - 2.2 * step, 0.99, 4.8, 1.08 - 0.9 * step, steel, l)
        box(i + 0.28 * step, -2 + step, 3.78 - 3.1 * step, 0.99, 5, 0.2, rim, l)
        continue
      }
    }
    if (i !== 0 || t < 4) {
      box(i, -2.56, 0, 0.99, 5, 2.48, steel, l)
      box(i, -0.03, 0.54, 0.91, 0.12, 1.54, night, l * 0.65)
      for (const a of [-0.21, 0.21]) {
        box(i + a, 0.05, 0.64, 0.39, 0.09, 1.24, noise(i + 6) > 0.67 ? gold : color('#286787'), l * 0.9)
        box(i + a, 0.11, 1.65, 0.36, 0.03, 0.12, teal, l)
      }
      box(i, 0.09, 0.48, 0.99, 0.18, 0.1, rim, l)
      if (i === 0 && t >= 2) box(i, 0.14, 0.6, 0.91, 0.05, 1.4, t === 2 ? gold : white)
    }
    box(i, -2.48, 2.41, 1, 5.3, 0.21, rim, l)
    box(i, -2.45, 2.62, 1, 4.9, 1.12, steel, l)
    box(i, 0.05, 2.86, 0.88, 0.18, 0.58, noise(55 + i) > 0.37 ? teal : night, l)
    box(i, -2.4, 3.74, 1, 5.4, 0.16, rim, l)
    if (i % 4 === 0 && i !== 0) box(i, 0.25, 0, 0.27, 0.42, 3.93, steel, l)
  }
  for (const s of [-1, 1]) {
    box(s * 6, -1.8, 3.9, 2, 2, 1.1, steel, heat * 0.24)
    for (let j = 0; j < 5; j++) box(s * 6, -0.79, 4 + j * 0.18, 1.6, 0.1, 0.067, night)
    box(s * 6, -1, 5, 0.08, 0.08, 2.4, rim)
    box(s * 6, -1, 7.4, 0.18, 0.18, 0.18, red)
    box(s * 4.6, 2, 0, 0.11, 0.11, 3.5, steel, heat * 0.4)
    box(s * 4.6, 2, 3.5, 1, 0.16, 0.1, white)
  }
  for (let i = 0; i < 35; i++) {
    const x = i - 17,
      h = 3 + noise(i * 9) * 8
    box(x * 1.7, -10, 0, 1.65, 1.85, h, night)
    for (let j = 1; j < h - 1; j += 0.65)
      for (let n = 0; n < 3; n++)
        if (noise(i * 234 + floor(j * 24) + n) > 0.58)
          box(
            x * 1.7 + n * 0.46 - 0.46,
            -9.02,
            j,
            0.31,
            0.05,
            0.19,
            noise(i * 9 + j * 9) > 0.6 ? gold : steel,
          )
  }
}

function billows(t, palette, cooling = t) {
  const q = clamp((t - 3) / 16),
    push = 1 - (1 - q) ** 3
  const radius = 0.36 + push * 4.9 + t * 0.035
  const height = 1.4 + push * 4 + t * 0.125
  const cool = smooth((cooling - 18) / 36)
  const ramp = [
    '#171526',
    '#2c2538',
    '#514051',
    '#985051',
    ...palette.slice(0, 2),
    '#ff631b',
    '#ff9219',
    palette[2],
    '#ffe78d',
    palette[3],
  ].map(color)
  // Staggered radial lobes, a low jet and rising, wind-sheared secondaries.
  const lobes = []
  function add(x, z, y, r, w) {
    lobes.push([x, z, y, 1 / (r * r), w])
  }
  add(0, 1.9 * push, 1.25 + height * 0.22, radius * 0.61, 1)
  add(0.6 * push, 2 * push, 1 + height * 0.57, radius * 0.5, 0.78)
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4,
      p = smooth((t - 3 - i * 0.51) / 13),
      s = (0.38 + noise(i) * 0.36) * radius * p
    if (p > 0.02)
      add(
        s * cos(a),
        push * 2.6 + s * sin(a),
        1.3 + p * height * noise(39 + i) * 0.64,
        (0.23 + noise(i + 71) * 0.21) * radius * p,
        0.84,
      )
  }
  return {
    radius: radius * 1.4 + 3,
    top: height + 3,
    sample(x, z, y) {
      if (z < -0.1 && y < 3.9) return 0
      let body = -1,
        hot = 0
      for (let i = 0; i < lobes.length; i++) {
        const l = lobes[i],
          a = x - l[0],
          b = z - l[1],
          c = y - l[2]
        const n = 1 - (a * a + b * b + c * c) * l[3]
        if (n > body) {
          body = n
          hot = l[4]
        }
      }
      if (body < -0.38) return 0
      const f = 4.9 / radius
      const X = x * f,
        Z = z * f,
        Y = y * f - t * 0.085
      const curl = cloud(X + 6, Z, Y)
      const n =
        curl * 0.52 + cloud(X * 2.7 + curl, Z * 2.7, Y * 2.7) * 0.31 + cloud(X * 7, Z * 7, Y * 7) * 0.17
      const density = body + (n - 0.5) * 1.6
      if (density <= 0) return 0
      const heat = hot - (0.36 * y) / height + 0.46 * density + (0.5 - n) * 2.6 - cool * 0.98
      const idx = max(0, min(10, floor(max(heat * 10, (1 - n) * 7 - 1.8))))
      const opacity = min(1, density * 3)
      return (ramp[idx] & 0xffffff) | (floor(opacity * 255) << 24)
    },
  }
}

export function quay(out, t, palette, camera) {
  const drift = smooth((t - 3) / 51),
    jolt = t < 4 ? 0 : 6 * (1 - smooth((t - 4) / 16))
  const pull = 1 - (1 - clamp((t - 4) / 23)) ** 3
  const shot = {
    az: -34 + 69 * drift,
    el: 3 + 12 * drift,
    scale: 34 - 17 * pull,
    distance: 27,
    center: [0, 0, 1.7 + pull * 2.6],
    origin: [200 + jolt * sin(8 * t), 113 + jolt * cos(11 * t)],
  }
  const d = space(out, camera ?? shot)
  const heat = t < 4 ? 0.15 : 1.36 * (1 - smooth((t - 9) / 34))
  district(d, heat, t, camera?.collapse)
  if (t >= 4) {
    for (let i = 0; i < 290; i++) {
      const age = (t - 4) / 24,
        speed = 3 + noise(i) * 10
      const x = sin(i * 2.4) * age * speed,
        z = 0.3 + age * speed * (0.3 + noise(6 * i) * 0.6)
      const h = 1.34 + age * noise(i + 18) * 10 - 4.9 * age * age
      if (h < 0 || z > 16) continue
      if (i % 5 === 0) {
        const r = 0.055 + 0.2 * noise(17 * i)
        d.box(x, z, h, r, r * 0.6, r * 1.1, i % 2 ? steel : night)
      } else
        for (let j = 0; j < 6; j++)
          d.dot(
            x * (1 - 0.018 * j),
            z * (1 - 0.018 * j),
            h * (1 - 0.012 * j),
            0.025,
            j ? tint(gold, 1 - 0.1 * j) : white,
          )
    }
    d.march(billows(t, palette, camera?.cooling))
  }
  return d.finish()
}
