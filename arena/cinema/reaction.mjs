// A held reaction insert on the creature's own clock. The mouth opens before
// the central pupil contracts. Final palette is the same dusk teal as the rig.
import { noise } from './sets.mjs'
import { smooth } from './camera.mjs'
const black = '#100d1d',
  ivory = '#ffebbe',
  pink = '#ff264d'
const { sin, cos, PI, floor } = Math
export function discharge(b, e) {
  const { x, y, age } = e
  const early = age < 16
  if (!early && age % 17 > 3) return
  const size = early ? 1 : 0.37
  for (let j = 0; j < (early ? 5 : 2); j++) {
    let X = x + 13,
      Y = y - 12
    for (let i = 0; i < 5; i++) {
      const a = j * 1.26 + noise(age * 31 + i) * 1.7
      const u = X + cos(a) * 14 * size,
        v = Y + sin(a) * 11 * size
      b.line(X, Y, u, v, black, early ? 4 : 2)
      b.line(X, Y, u, v, pink, early ? 2 : 1)
      if ((age + i) % 3 === 0) b.line(X, Y, u, v, ivory)
      X = u
      Y = v
    }
  }
  b.light(x + 13, y - 12, early ? 52 : 23, early ? '#ff163e86' : '#ff143252')
}
export function grimace(b, e, a) {
  const { c, box, poly, oval, line, light } = b
  const tick = floor(e.age / 2),
    q = smooth(e.u),
    shock = sin(PI * e.u) ** 2
  const gasp = smooth(e.age / 6) * (1 - 0.55 * smooth((e.u - 0.6) / 0.4))
  const shiver = tick % 2 === 0 ? -1 : 1
  c.save()
  if (a.dir > 0) {
    c.translate(400, 0)
    c.scale(-1, 1)
  }
  box(0, 0, 400, 225, black)
  c.translate(196 + shiver * shock, 96 + 6 * (1 - q))
  c.scale(1.03 + q * 0.11, 1.03 + q * 0.11)
  c.rotate(-0.095 + 0.046 * shock)
  c.translate(-196, -96)
  oval(209, 123, 254, 208, '#22334a')
  oval(173, 73, 218, 149, '#517681')
  oval(191, 45, 185, 103, '#76a198')
  for (let i = 0; i < 104; i++) {
    const x = noise(907 * i) * 440 - 10,
      y = noise(41 * i) * 146
    oval(x, y, noise(46 * i) * 6 + 1, noise(i) * 3 + 1, i % 2 ? '#2b405144' : '#bbccb939')
  }
  // Lower face. The top row of teeth is fixed to the skull.
  const jaw = 23 * gasp + shiver
  oval(151, 212, 202, 76, black)
  oval(149, 211, 197, 70, '#733b55')
  oval(148, 213, 192, 62, black)
  for (let i = 0; i < 15; i++) {
    const x = -9 + 23 * i,
      y = 151 + sin(i * 0.22) * 16
    const h = [15, 21, 26, 14, 4, 8, 22][i % 7]
    poly([x, y, x + 19, y + 1, x + 17, y + h - 2, x + 5, y + h, x + 2, y + h - 4], '#ac7067')
    poly([x + 2, y, x + 18, y + 1, x + 16, y + h - 5, x + 5, y + h - 4], ivory)
    const v = y + 26 + jaw
    poly([x - 6, v + 22, x - 4, v + 1, x + 10, v - 1, x + 14, v + 20], i % 3 ? '#dcc19d' : '#ab7869')
  }
  oval(147, 265 + jaw, 200, 57, '#693047')
  for (let i = 0; i < 6; i++) {
    const x = 10 + i * 55
    line(x, 165, x + 2, 187 + jaw * 0.8, '#a2ccbe')
    oval(x + 2, 188 + jaw * 0.8, 2, 3, '#c9e7d9')
  }
  // Three sockets, each with a separate eyelid response.
  const sockets = [
    [57, 68, 39],
    [176, 41, 52],
    [301, 82, 61],
  ]
  for (const [i, [x, y, r]] of sockets.entries()) {
    const closed = i === 2 ? 1 - smooth(e.u * 4) : i === 0 ? smooth((e.u - 0.42) * 2.5) : 0
    const h = r * (0.81 + 0.11 * shock) * (1 - closed * 0.93)
    oval(x + 1, y + 5, r + 18, h + 16, '#3b5866')
    oval(x, y + 4, r + 10, h + 10, '#253045')
    oval(x, y, r + 5, h + 5, black)
    if (closed < 0.95) {
      oval(x, y, r, h, '#c9774f')
      oval(x + 1, y + 3, r - 3, h * 0.9, '#ffd878')
      oval(x - 3, y + 3, r * 0.81, h * 0.79, '#ffefae')
      for (let k = 0; k < 16; k++) {
        const angle = (k * PI) / 8
        line(
          x + cos(angle) * r * 0.87,
          y + sin(angle) * h * 0.87,
          x + cos(angle + 0.05) * r * 0.68,
          y + sin(angle + 0.05) * h * 0.68,
          '#c56649',
        )
      }
      const X = x - 8 + shiver * shock * 2 - 5 * q,
        Y = y + h * 0.08
      const rad = 1 - 0.62 * smooth((e.u - 0.13) / 0.22)
      oval(X, Y, r * 0.44 * rad, h * 0.77 * rad, '#af2136')
      oval(X, Y, r * 0.33 * rad, h * 0.66 * rad, black)
      oval(X - 4, Y - h * 0.18, 4, 3, ivory)
      if (h > 13) oval(x - r * 0.48, y - h * 0.47, 8, 3, '#fffce6')
    }
    for (let j = 0; j < 7; j++) {
      const X = x - r + 9 * j
      line(X, y - h - 7, X - 11, y - h - 20 - noise(j) * 12, '#2f4356', 1 + (j % 2))
    }
  }
  // A jagged scorch splits the right cheek, then fades back to charcoal.
  const scar = [
    [384, -25],
    [345, 21],
    [355, 46],
    [330, 70],
    [339, 82],
    [310, 118],
    [316, 124],
    [272, 147],
    [282, 151],
    [254, 194],
  ]
  for (let i = 1; i < scar.length; i++) {
    const A = scar[i - 1],
      B = scar[i]
    line(...A, ...B, black, 10)
    line(...A, ...B, shock > 0.25 ? pink : '#873049', 5)
    if (shock > 0.64) line(...A, ...B, ivory, 2)
    if (i % 2 === 1) {
      const x = B[0] + 12 + i,
        y = B[1] - i
      line(...B, x, y, black, 3)
      line(x, y, x + 6, y + 10, black, 2)
      line(x + 6, y + 10, x + 14 + i, y + 13, black)
    }
  }
  for (let i = 0; i < 13; i++)
    line(299 + 6 * i, 143 + noise(i) * 23, 313 + 6 * i, 137 + noise(i) * 23, black, 2)
  light(300, 88, 105, '#ff173752')
  if (shock > 0.56) light(274, 140, 110, '#ef0b3250')
  c.restore()
}
