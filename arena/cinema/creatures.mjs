// The anatomy is drawn on a small, discrete pixel lattice. Each stroke is
// a chain of overlapping tapered ellipses. Far limbs precede the torso.
import { smooth, clamp } from './camera.mjs'
export const creatures = ['mire', 'lilt', 'wake']
const { sin, cos, round, abs, min, max, sqrt, PI } = Math
const ink = '#140f20',
  deep = '#271b33',
  ivory = '#ffe7bf',
  rose = '#e78176',
  gum = '#6c263e'
function pen(b, x, y, dir, k) {
  const tile = new Map()
  const dot = (x, y, c) => tile.set((round(y) + 120) * 256 + round(x) + 128, c)
  function oval(x, y, w, h, c) {
    for (let j = Math.ceil(y - h); j <= y + h; j++) {
      const dx = w * sqrt(max(0, 1 - ((j - y) / h) ** 2))
      for (let i = Math.ceil(x - dx); i <= x + dx; i++) dot(i, j, c)
    }
  }
  function path(col, ...keys) {
    for (let i = 1; i < keys.length; i++) {
      const [x, y, r = 0] = keys[i - 1],
        [u, v, s = 0] = keys[i]
      let n = Math.ceil(max(abs(x - u), abs(y - v), 1))
      for (let j = 0; j <= n; j++) {
        const t = j / n,
          k = r * (1 - t) + s * t
        if (k < 0.7) dot(x + (u - x) * t, y + (v - y) * t, col)
        else oval(x + (u - x) * t, y + (v - y) * t, k, k, col)
      }
    }
  }
  function flesh(colors, ...keys) {
    for (let i = 0; i < colors.length; i++) {
      const d = [0, 0.94, 1.93, 3.5][i]
      path(colors[i], ...keys.map(([x, y, w]) => [x - i * 0.36, y + i * 0.43, max(0, w - d)]))
    }
  }
  function draw(angle = 0) {
    const { c, box } = b
    c.save()
    c.translate(round(x), round(y))
    c.scale(dir * k, k)
    if (angle) {
      let floor = -Infinity
      for (const code of tile.keys()) {
        const px = (code & 255) - 128,
          py = 120 - (code >> 8)
        if (py <= 0) floor = max(floor, px * sin(angle) + (py + 21) * cos(angle))
      }
      c.translate(0, -floor)
      c.rotate(angle)
      c.translate(0, 21)
    }
    // Group adjacent pixels. The outline is part of each anatomical form.
    const rows = new Map()
    for (const [i, color] of tile) {
      const y = (i >> 8) - 120
      if (y < 0) continue
      if (!rows.has(y)) rows.set(y, [])
      rows.get(y)[i & 255] = color
    }
    for (const [row, p] of rows) {
      for (let i = 0; i < p.length; ) {
        const col = p[i],
          start = i
        while (i < p.length && p[i] === col) i++
        if (col) box(start - 128, -row - 1, i - start, 1, col)
      }
    }
    c.restore()
  }
  return { dot, oval, path, flesh, draw }
}
function grin(p, x, y, size, open) {
  const { oval, path, dot } = p
  oval(x, y, size + 1, open + 2, ink)
  oval(x, y, size, open + 1, gum)
  oval(x, y + 0.5, size - 0.4, open, ink)
  for (let j = -size + 1; j < size; j += 2) {
    const v = round(y + open * 0.45 + 2 * (j / size) ** 2)
    const len = j % 3 === 0 ? 2 : 1
    path(j < -size * 0.5 ? '#d1967c' : ivory, [x + j, v], [x + j, v - len])
    if (open > 2) dot(x + j - 1, y - open + 1, '#f6b692')
  }
}
function eye(p, x, y, w) {
  p.oval(x, y, w + 1.1, w * 0.84 + 1, ink)
  p.oval(x + 0.3, y, w, 0.8 * w, '#ffd984')
  p.oval(x + 1, y, 1, w * 0.7, gum)
  p.dot(x + 1, y + 1, '#fffad5')
}
function palm(p, x, y, tone, dir = 1, spread = 1) {
  p.oval(x, y, 3.6, 3.1, ink)
  p.oval(x - 0.4, y + 0.3, 2.7, 2.3, tone)
  for (let j = -1; j <= 1; j++) {
    const end = x + dir * (j * 2.2 * spread + 1)
    p.path(ink, [x + j * 2, y, 1.4], [end, y - 4 + abs(j), 1.2], [end + dir * 1.5, y - 5 + abs(j)])
    p.path(tone, [x + j * 2, y], [end, y - 3 + abs(j)])
  }
}
function motion(a, f) {
  const { pose, age } = a
  const flinch = pose === 'buckle' ? 0.48 : pose === 'tumble' ? 1 : pose === 'recoil' ? 1 - smooth(age / 14) : 0
  const low =
    pose === 'buckle'
      ? 0.75
      : pose === 'tumble'
        ? 0.38
        : pose === 'rise'
          ? 1 - smooth(age / 16)
          : pose === 'down' || pose === 'kneel'
            ? 1
            : pose === 'lean'
              ? 0.37 * smooth(age / 9)
              : pose === 'recoil' && a.next === 'down'
                ? smooth((age - 5) / max(1, a.span - 5))
                : 0
  const gait = ['run', 'walk', 'dash'].includes(pose) ? sin(f * (pose === 'walk' ? 0.28 : 0.57)) : 0
  const turn = pose === 'turn' ? sin(clamp(age / 14) * PI) : 0
  return { low, flinch, gait, turn, breath: sin(f * 0.103), reach: pose === 'strike' ? 1 : 0, a }
}
// Mire · a wet-backed beast dragging its belly between its forelimbs.
function mire(p, m, f) {
  if (m.a.shock !== undefined) return staggered(p, m, f)
  const { low, flinch, gait, breath, reach, turn } = m
  const skin = [ink, '#223046', '#39556a', '#618988'],
    cold = '#88afa0',
    dark = '#203349'
  const h = round(31 + 1.6 * breath - low * 13),
    x = round(2 - 10 * flinch + 3 * gait)
  const hx = x + round(13 - 12 * turn),
    hy = h + round(6 + sin(f * 0.125) + 7 * flinch)
  if (!p) return [hx + 8, hy + 5]
  const { path, oval, dot, flesh } = p
  for (const d of [-1, 1]) {
    const X = -16 + d * 8 + gait * 4 * d
    flesh(skin, [x - 13, h, 9], [X - 5, 15, 6], [X, 4, 4], [X + 5, 2, 2])
    path(cold, [X, 3], [X + 4, 3])
  }
  flesh([ink, dark, '#416578'], [x + 12, h, 7], [24, h - 8, 6], [29 + reach * 6, 8 + reach * 16, 4])
  palm(p, 29 + reach * 6, 6 + reach * 16, '#466078')
  // The hanging jowls compress before the darker mantle is painted over them.
  oval(x - 4, h, 25, 19, ink)
  oval(x - 4, h, 24, 18, '#29445c')
  oval(x - 8, h + 4, 20, 15, '#517786')
  oval(x - 2, h - 7, 17, 10, '#476576')
  for (let j = 0; j < 3; j++) path(dark, [x - 9, h - 6 - j * 3], [x - 1, h - 9 - j * 3], [x + 7, h - 8 - j * 3])
  for (let j = 0; j < 9; j++) {
    const u = x - 24 + j * 4,
      v = h + 12 + round(sin(j * 0.48) * 6)
    path(ink, [u, v - 5, 5], [u + 2, v + 2, 4], [u - 3, v + 8 + (j % 3)])
    path('#302138', [u, v - 4, 4], [u, v + 2, 2], [u - 2, v + 6])
    path('#734057', [u, v + 1], [u - 2, v + 5])
  }
  flesh(skin, [x - 12, h + 6, 10], [x - 21, h - 5, 8], [x - 15, 11, 5], [-11 + gait * 6, 6, 4])
  palm(p, -10 + gait * 6, 5, '#658587', 1, 1.3)
  path(dark, [x - 18, h + 6], [x - 14, h + 9], [x - 9, h + 9])
  oval(x - 18, h, 2.5, 2.5, dark)
  for (let j = 0; j < 16; j++) dot(x - 23 + (j % 9), h - 8 + ((j * 7) % 17), j % 3 ? dark : cold)
  oval(hx, hy, 15, 15, ink)
  oval(hx, hy, 14, 14, '#50727d')
  oval(hx + 3, hy - 5, 13, 11, ink)
  oval(hx + 3, hy - 6, 12, 9, '#855161')
  oval(hx + 2, hy + 2, 13, 10, '#719899')
  grin(p, hx + 4, hy - 7, 10, 3 + round(1 + breath))
  path(dark, [hx - 9, hy + 2], [hx - 4, hy], [hx + 6, hy + 1])
  for (const [dx, dy] of [
    [-4, 5],
    [3, 8],
    [8, 5],
  ]) {
    eye(p, hx + dx, hy + dy, 1.45)
    path(dark, [hx + dx - 3, hy + dy + 2], [hx + dx, hy + dy + 4], [hx + dx + 3, hy + dy + 4])
  }
  path('#bdd29c', [hx - 5, hy - 10], [hx - 5, hy - 14], [hx - 6, hy - 17 + sin(f * 0.19)])
  path(cold, [hx - 8, hy + 8], [hx - 5, hy + 11], [hx - 1, hy + 11])
}
// Mire folds around the contact, trails both wrists during the first turn,
// and has to take weight on the near hand twice before it can rise.
function staggered(p, { a, breath }, f) {
  const { pose, age, shock: t } = a
  const curl = pose === 'buckle',
    air = pose === 'tumble'
  const effort = pose === 'rise' ? smooth(age / Math.max(1, a.span)) : pose === 'guard' ? 1 : 0
  const effortTime = clamp(age / Math.max(1, a.span))
  const heave = pose === 'kneel' ? smooth(effortTime / 0.62) * (1 - smooth((effortTime - 0.8) / 0.2)) : 0
  const up = effort * 0.84 + heave * 0.63
  const shake = round(sin(f * 2.4) * (up > 0.08 ? 1.3 : 0.49))
  const h = curl ? 26 : air ? 24 : round(12 + up * 19 + breath * 1.2)
  const x = curl ? -6 : air ? -1 : round(-1 + 4 * heave) + shake
  const hx = x + (curl ? 15 : air ? 13 : 21) - round(4 * up)
  const hy = curl ? 29 : air ? 30 : round(13 + 21 * up + 1.6 * breath) + shake
  if (!p) return [hx + 7, hy + 4]
  const { oval, path, dot, flesh } = p
  const skin = [ink, '#213043', '#395269', '#658889']
  const shock = t < 12,
    hot = shock ? '#ff384d' : '#78334f',
    bright = shock ? '#fff5c3' : '#df6b6b'
  const lag = air ? sin(a.turn * 2 * PI) : 0
  for (const d of [-1, 1]) {
    const u = x - 19 + d * 6,
      v = air ? 10 + d * 4 : 2
    flesh(skin, [x - 12, h, 8], [u - 5, h * 0.5, 6], [u + 2, v, 3.8], [u + 9, v, 2])
  }
  const farX = curl ? 31 : air ? 36 - 17 * sin(a.turn * PI) : 32 - 5 * up,
    farY = curl ? 21 : air ? 14 + 5 * lag : 5
  flesh([ink, '#1b263a', '#3e5465'], [x + 10, h, 7], [farX - 10, farY + 6, 5], [farX, farY, 3])
  palm(p, farX, farY, '#34495b')
  // Shoulders rise as the midsection is forced in. No scaling of the rig.
  const w = curl ? 18 : air ? 21 : 28 - 4 * up
  oval(x - 5, h, w, curl ? 23 : air ? 17 : h * 0.4 + 6, ink)
  oval(x - 5, h, w - 1, curl ? 22 : air ? 16 : h * 0.4 + 5, '#29445c')
  oval(x - 7, h + 4, w - 4, curl ? 18 : air ? 13 : h * 0.32 + 4, '#557685')
  for (let i = 0; i < 9; i++) {
    const u = x - w + i * ((w * 1.55) / 9),
      y = h + (curl ? 17 : air ? 12 : h * 0.32 + 3) + round(sin(i * 0.52) * 5)
    path(ink, [u, y - 4, 5], [u + 1, y + 1, 3], [u - 3, y + 8 + (i % 3)])
    path('#472640', [u, y - 3, 4], [u, y + 2, 2], [u - 1, y + 5])
    path('#935768', [u, y + 2], [u - 2, y + 5])
  }
  // A crescent wound stays fixed to the flank through the roll and recovery.
  for (let i = 0; i < 4; i++) {
    path('#251d34', [x - 17 + i, h + 12 - i * 4], [x - 6, h + 4 - i * 3], [x + 7, h + 1 - i * 3])
  }
  const elbow = air ? 4 : curl ? -24 : -18
  const wristX = air ? 15 + 5 * lag : curl ? -16 : round(-6 + 13 * (1 - up)) + shake
  const wristY = air ? max(5, 10 + 5 * lag) : curl ? 10 : 5
  flesh(skin, [x - 14, h + 6, 9], [x + elbow, air ? 14 : curl ? 18 : h * 0.48 + 2, 6], [wristX, wristY, 3.9])
  palm(p, wristX, wristY, '#739589', 1, 1.36)
  oval(x - 14, h + 5, 3, 3, '#273349')
  path('#8dad9c', [x - 21, h + 8], [x - 16, h + 12], [x - 12, h + 12])
  for (const [[u, v], [q, r], [g, j]] of [
    [
      [-23, 12],
      [-15, 6],
      [-19, 5],
    ],
    [
      [-19, 5],
      [-10, 4],
      [-6, -4],
    ],
    [
      [-7, 1],
      [-5, 8],
      [5, 16],
    ],
    [
      [-16, 6],
      [-12, 15],
      [-14, 20],
    ],
  ]) {
    const points = [
      [x + u, h + v],
      [x + q, h + r],
      [x + g, h + j],
    ]
    path(ink, ...points.map(([a, b]) => [a, b, 1.7]))
    path(hot, ...points.map(([a, b]) => [a, b, 1]))
    if (shock || t % 17 < 4) path(bright, ...points)
  }
  oval(hx, hy, 15, 14, ink)
  oval(hx, hy, 14, 13, '#426274')
  oval(hx + 2, hy + 2, 13, 10, '#789d99')
  const gape = curl || air ? 6 : up > 0.15 ? 3 : 2
  oval(hx + 3, hy - 6, 12, gape + 2, ink)
  oval(hx + 3, hy - 6, 11, gape + 1, gum)
  oval(hx + 3, hy - 6, 10, gape, ink)
  for (let j = -6; j <= 12; j += 2) {
    if (j !== 4 && j !== 6) path(ivory, [hx + j, hy - 6 + gape], [hx + j, hy - 7 + gape - (j % 3) * 0.4])
    if (j % 4 !== 0) dot(hx + j, hy - 6 - gape + 1, '#ffb690')
  }
  for (const [dx, dy] of [
    [-5, 4],
    [2, 8],
    [8, 4],
  ]) {
    const X = hx + dx,
      Y = hy + dy
    if (!shock && (dx === -5 || (up < 0.08 && dx !== 8))) {
      path(ink, [X - 3, Y + 1], [X, Y], [X + 3, Y + 1])
      path('#982f50', [X, Y], [X - 1, Y - 3])
      continue
    }
    oval(X, Y, 3.6, 3.6, ink)
    oval(X, Y, 2.65, 2.5, '#ffdf92')
    oval(X + 1, Y, 1, 1.5, '#521331')
    dot(X + 1, Y + 1, '#ffede3')
  }
  path(ink, [hx - 11, hy + 8], [hx - 4, hy + 1], [hx - 5, hy - 3], [hx, hy - 8])
  path(hot, [hx - 11, hy + 9], [hx - 5, hy + 1], [hx - 6, hy - 2])
  if (shock) {
    path(bright, [hx - 11, hy + 7], [hx - 6, hy + 2], [hx - 7, hy], [hx - 4, hy - 4])
    path(redArc, [x + 3, h - 6], [x - 2, h + 3], [x + 4, h + 5], [x - 7, h + 14])
  }
}
const redArc = '#ff274c'
// Lilt · a narrow dancer whose rib cage and tilted skull move independently.
function lilt(p, m, f) {
  const { low, flinch, gait, breath, reach, turn } = m
  const skin = [ink, '#644258', '#ac7975', '#e3b288'],
    pale = '#ffe0af'
  const hip = round(27 - low * 17),
    x = round(-2 + gait * 2)
  const h = hip + round(21 + breath - 5 * low),
    s = x + round(4 - 11 * flinch - 2 * turn)
  if (!p) return [s + round(5 - 5 * turn + sin(f * 0.112)), h + 13]
  const { path, oval, dot, flesh } = p
  for (const d of [1, -1]) {
    const step = d * gait * 7,
      toe = d * 9 + step
    flesh(
      [ink, '#483043', '#754559'],
      [x, hip, 6],
      [d * 7 + 4 + step, hip * 0.53, 3.6],
      [toe - 2, 3, 2.6],
      [toe + 3, 1.5, 1.5],
    )
    path('#c18577', [toe - 1, 3], [toe + 2, 2])
  }
  const back = s + 13 + reach * 15
  flesh(
    [ink, '#734452', '#b27a6e'],
    [s + 3, h, 5],
    [s + 11, h - 9 + 11 * reach, 3.7],
    [back, h - 15 + reach * 17, 2.8],
  )
  palm(p, back, h - 16 + reach * 17, '#ac7975')
  flesh(skin, [x, hip, 6], [x + 2, hip + 7, 4.8], [s, h - 5, 8], [s, h, 8])
  oval(s - 2, h + 1, 7, 5, '#ebb991')
  oval(s + 5, h + 1, 4, 5, '#d9a083')
  path('#7b4a5b', [s + 2, h + 4], [s + 2, h - 1], [s, h - 4], [s, h - 8])
  path(pale, [s - 6, h + 3], [s - 1, h + 4], [s + 1, h + 4])
  for (let i = 0; i < 3; i++) {
    path('#794559', [s - 6 + i, h - 5 - i * 3], [s - 2, h - 7 - i * 3], [s + 1, h - 6 - i * 3])
    path('#f9c08e', [s - 5 + i, h - 5 - i * 3], [s - 1, h - 6 - i * 3])
  }
  // A dark sash knots at one hip.
  oval(x - 1, hip, 8, 5, ink)
  oval(x, hip + 1, 7, 3, '#7b294a')
  path('#cb555e', [x + 5, hip + 2], [x - 4, hip + 1], [x - 10, hip - 4], [x - 13, hip - 7 + sin(f * 0.15)])
  const elbow = s - 14 - 2 * breath,
    wrist = s - 19 + sin(f * 0.16) * 3
  flesh(skin, [s - 6, h + 1, 5.5], [s - 11, h - 4, 4.6], [elbow, h - 12, 3], [wrist, h - 22 + low * 4, 2.6])
  palm(p, wrist, h - 23 + low * 5, '#e9ac8e', -1)
  const j = s + round(5 - 5 * turn + sin(f * 0.112)),
    y = h + 12
  flesh(skin, [s + 1, h + 3, 3.8], [j, y - 2, 3.5])
  oval(j, y + 1, 7, 10, ink)
  oval(j + 0.5, y + 1, 6, 9, '#d9977d')
  oval(j + 2, y + 2, 5, 8, '#ffe5ba')
  // Hairline folds hide both eye sockets. A single eye opens in the throat.
  path('#752943', [j - 5, y + 7], [j - 2, y + 3], [j + 3, y + 2], [j + 5, y + 3])
  path('#a44a50', [j - 3, y + 9], [j + 1, y + 5], [j + 5, y + 5])
  grin(p, j + 2, y - 3, 4, 1.8)
  eye(p, s + 1, h + 5, 2)
  for (let n = 0; n < 3; n++)
    path('#c54a5f', [j - 4, y + 3 - n], [j - 9, y + 6 - n * 3], [j - 13 - n, y + 2 + sin(f * 0.1 + n) * 3])
}
// Wake · a sagging veil carried by three differently timed pairs of arms.
function wake(p, m, f) {
  const { low, flinch, gait, breath, reach, turn } = m
  const skin = [ink, '#75405a', '#ad5261', '#f0816e']
  const h = round(44 + 2 * breath - 17 * low),
    s = round(-flinch * 8 + 2 * gait)
  if (!p) return [s + round(4 - 4 * turn) + 3, h + 6]
  const { path, oval, dot, flesh } = p
  for (let d of [-1, 1]) {
    const x = d * 6 + gait * d * 5
    flesh(skin, [d * 5, h - 14, 4], [x, 8, 2.6], [x + 1, 3, 2.5], [x + 5, 1.5, 1.5])
  }
  function arm(j, d) {
    const lag = sin(f * 0.116 - j * 0.7 + d * 0.34),
      upper = j === 0
    const ex = s + d * [20, 24, 12][j],
      ey = h + [6, -9, -14][j] + lag * 3 + d * 1.4
    const wx = ex + d * ([7, 6, 3][j] + lag * 3) + reach * 9
    const wy = max(6, ey - [8, 9, 15][j] + lag * 2 + reach * 11)
    flesh(skin, [s + d * 4, h - j * 6, 4], [ex, ey, 3.2], [wx, wy, 2.4])
    palm(p, wx, wy, '#ed806e', d)
  }
  for (const d of [-1, 1]) {
    arm(0, d)
    arm(1, d)
  }
  // Rounded, heavy mantle, with uneven hanging folds and a knotted hem.
  oval(s, h + 1, 13, 15, ink)
  for (let j = -5; j <= 5; j++) {
    const tip = round(13 + sin(j * 2.3) * 4 + sin(f * 0.14 + j) * 1.6)
    const x = s * 0.3 + j * 3.2 + sin(f * 0.09 + j * 0.45) * 2
    const tone = j % 3 === 0 ? '#442f54' : j % 2 ? '#362541' : '#271d35'
    path(ink, [s + j * 1.6, h + 3, 4], [x, h - 11, 4], [x, tip, 3])
    path(tone, [s + j * 1.6, h + 4, 3], [x, h - 11, 3], [x, tip, 2])
    path('#765065', [s + j * 1.6, h + 3], [x, h - 11], [x, tip + 1])
  }
  arm(2, -1)
  arm(2, 1)
  const x = s + round(4 - 4 * turn)
  oval(x, h + 4, 12, 11, ink)
  oval(x, h + 4, 11, 10, '#a14153')
  oval(x + 1, h + 6, 10, 8, '#ec6d5b')
  oval(x - 3, h + 10, 5, 2, '#ffa56f')
  eye(p, x + 3, h + 6, 4.2)
  for (let j = -2; j <= 2; j++) {
    const a = x + j * 3
    const q = a + sin(j + f * 0.12) * 2
    path(ink, [a, h + 1, 2.1], [q, h - 6 + Math.abs(j), 1.7])
    path('#ec705f', [a, h + 1, 1.3], [q, h - 6 + Math.abs(j), 0.9])
    dot(q, h - 5 + abs(j), ivory)
  }
}
const anatomy = { mire, lilt, wake }
export function facePoint(a, f) {
  if (creatures.includes(a.look)) {
    const [x, y] = anatomy[a.look](null, motion(a, f), f)
    return [a.x + a.dir * x * a.scale * 0.5, a.y - y * a.scale * 0.5]
  }
  if (a.look === 'hollow') {
    const low = ['down', 'kneel'].includes(a.pose)
      ? 1
      : a.pose === 'rise'
        ? 1 - smooth(a.age / 19)
        : a.pose === 'lean'
          ? 0.38
          : 0
    const angle =
      -(a.pose === 'recoil' ? (1 - smooth(a.age / 22)) * 0.45 : 0) + low * 0.32 + 0.035 * sin(0.08 * f)
    const h = -13 + round(sin(f * 0.14) * 1.4) + low * 8
    return [
      a.x + a.dir * a.scale * (7 * cos(angle) + 13 * sin(angle)),
      a.y + a.scale * (h + 7 * sin(angle) - 13 * cos(angle)),
    ]
  }
  return [a.x + 2 * a.dir * a.scale, a.y - 14 * a.scale]
}
export function creature(b, a, f) {
  const k = a.scale * 0.5
  if (!a.lift) b.oval(a.x, a.y, { mire: 31, lilt: 14, wake: 18 }[a.look] * k, 2.5 * k, '#09071fa6')
  const p = pen(b, a.x, a.y, a.dir, k)
  anatomy[a.look](p, motion(a, f), f)
  const spinning = a.look === 'mire' && a.shock !== undefined && a.pose === 'tumble'
  p.draw(spinning ? -2 * PI * a.turn : 0)
}
