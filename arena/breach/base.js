const $ = (id) => document.getElementById(id),
  canvas = document.querySelector('canvas'),
  c = canvas.getContext('2d', { willReadFrequently: true })
const { sin, cos, PI, round: R, floor: F, min, max, abs } = Math,
  ink = '#100f22',
  gold = '#ffbd69',
  cyan = '#82ffed',
  red = '#ff4761',
  white = '#fff4dc'
const clamp = (x) => min(1, max(0, x)),
  mix = (a, b, u) => a + (b - a) * u
function ease(a, b, t) {
  let u = clamp((t - a) / (b - a))
  return u * u * (3 - 2 * u)
}
function rand(i) {
  let v = sin(i * 70.53 + 1.2) * 9973
  return v - F(v)
}
function rect(x, y, w, h, k) {
  c.fillStyle = k
  c.fillRect(R(x), R(y), max(1, R(x + w) - R(x)), max(1, R(y + h) - R(y)))
}
function line(x, y, X, Y, k, w = 1) {
  c.strokeStyle = k
  c.lineWidth = w
  c.beginPath()
  c.moveTo(R(x), R(y))
  c.lineTo(R(X), R(Y))
  c.stroke()
}
function poly(p, k) {
  c.beginPath()
  for (let i = 0; i < p.length; i += 2) c.lineTo(R(p[i]), R(p[i + 1]))
  c.closePath()
  c.fillStyle = k
  c.fill()
}
function oval(x, y, w, h, k, stroke = 0) {
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, PI * 2)
  if (stroke) {
    c.strokeStyle = k
    c.lineWidth = stroke
    c.stroke()
  } else {
    c.fillStyle = k
    c.fill()
  }
}
function glow(x, y, r, k) {
  let g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, k)
  g.addColorStop(1, k.slice(0, 7) + '00')
  rect(x - r, y - r, r * 2, r * 2, g)
}
function label(s, x, y, k = white, size = 10, align = 'center') {
  c.fillStyle = k
  c.font = 'bold ' + size + 'px monospace'
  c.textAlign = align
  c.fillText(s, R(x), R(y))
}
const split = document.querySelector('main').dataset.edition === '07'
const cinema = split || document.querySelector('main').dataset.edition === '06'
const impact = split ? 6.1 : cinema ? 5.5 : 4.4
let end = 9.5
let time = 0,
  playing = false,
  shield = false,
  tower = false,
  unlocked = false,
  walk = null,
  now = 0
const hit = () => time >= impact
function tag(x, y, name, k) {
  let w = name.length * 6 + 14
  rect(x - w / 2, y - 11, w, 14, ink)
  rect(x - w / 2, y + 2, w, 1, k)
  label(name, x, y, k, 10)
}
function crack(x, y, r, seed) {
  for (let i = 0; i < 14; i++) {
    let a = i * 2.4,
      d = r * (0.34 + rand(i + seed) * 0.65),
      u = x,
      v = y
    for (let j = 1; j < 5; j++) {
      let X = x + (cos(a) * d * j) / 4 + rand(i * j) * 7,
        Y = y + (sin(a) * d * j) / 4 + rand(i * j + 7) * 6
      line(u, v, X, Y, '#101027', 2)
      line(u, v + 1, X, Y + 1, '#ab91a9', 0.6)
      u = X
      v = Y
    }
  }
}
function spray(x, y, s, age, k, n = 38) {
  if (age < 0 || age > 1.5) return
  c.save()
  c.globalAlpha = 1 - clamp(age / 1.5)
  for (let i = 1; i <= n; i++) {
    let a = rand(i + 33) * PI * 2,
      l = rand(i + 11) * s,
      dx = (cos(a) * l + s * 0.43) * age,
      dy = sin(a) * l * age + s * 0.72 * age * age
    line(
      x + dx,
      y + dy,
      x + dx + cos(a) * l * 0.07,
      y + dy + sin(a) * l * 0.07,
      i % 3 ? k : white,
      1 + rand(i) * s * 0.016,
    )
  }
  c.restore()
}
// All horizontal positions are in metres. Positive z is toward the camera.
function camera(cx, cz, height, distance, pitch, yaw, focal=1024) {
  const u = cos(yaw),
    v = sin(yaw),
    a = cos(pitch),
    b = sin(pitch)
  return (x, z, y = 0) => {
    let across = (x - cx) * u - (z - cz) * v,
      depth = (z - cz) * u + (x - cx) * v
    const scale = focal / max(0.28, distance - depth * a - (y - height) * b)
    return [320 + across * scale, 180 + (depth * b - (y - height) * a) * scale, scale]
  }
}
function path(points, color, w = 1, close = false) {
  c.beginPath()
  for (const [x, y] of points) c.lineTo(R(x), R(y))
  if (close) c.closePath()
  c.strokeStyle = color
  c.lineWidth = w
  c.stroke()
}
function face(points, k) {
  poly(
    points.flatMap(([x, y]) => [x, y]),
    k,
  )
}
function sky(t, pan = 0, drop = 0) {
  const g = c.createLinearGradient(0, -drop * 0.25, 0, 300 - drop * 0.25)
  ;['#191939', '#453868', '#915376', '#f78b69', '#ffc476', '#b76e75'].forEach((k, i) =>
    g.addColorStop(i / 5, k),
  )
  rect(-8, -8, 656, 382, g)
  const sun = 420 - pan * 0.22,
    cy = 155 - drop * 0.17
  glow(sun, cy, 190, '#ffbc805a')
  glow(sun, cy, 78, '#ffb959a1')
  oval(sun, cy, 37, 37, '#fff2b2')
  for (let i = 0; i < 170; i++) {
    let x = rand(i) * 900 - 130 + t * 1.1 - pan * 0.11,
      y = rand(i + 99) * 208 - drop * 0.13
    rect(x, y, rand(i * 3) * 117 + 5, rand(i * 99) * 5, i % 4 ? '#ffab822e' : '#43275040')
    if (y < 72) rect(x, y, 1, 1, '#fff5db')
  }
  for (let l = 0; l < 3; l++) {
    const w = [19, 32, 51][l],
      d = pan * [0.23, 0.49, 0.82][l]
    for (let i = F((d - 15) / w); i < (d + 650) / w; i++) {
      const k = i + l * 78,
        x = i * w - d,
        y = 207 + l * 42 - 105 * rand(k) - drop * (0.16 + l * 0.2)
      let col = ['#9e5471', '#5b4064', '#292546'][l]
      rect(x, y, w - 1, 420, col)
      rect(x, y, w * 0.25, 420, '#fc917e59')
      rect(x, y, w - 1, 2, '#ffba936f')
      rect(x + 2, y - 6, w * 0.66, 6, col)
      rect(x + 3, y - 6, w * 0.15, 6, '#ffa58866')
      if (rand(k + 32) > 0.38) {
        rect(x + w * 0.35, y - 27, 1, 26, col)
        rect(x + w * 0.35, y - 28, 2, 2, red)
        rect(x + w * 0.24, y - 11, 2, 9, col)
      }
      for (let j = 0; j < min(42, (360 - y) / 6); j++)
        for (let h = 3; h < w - 4; h += 6) {
          let val = rand(k * 997 + j * 79 + h)
          if (val > 0.46) rect(x + h, y + 4 + j * 6, 3, 2, val > 0.85 ? '#ffda91' : '#e5949359')
        }
    }
  }
}
function roomSet(P, t, tilt, broken) {
  const flat = (x, z, w, d, y, k) => face([P(x, z, y), P(x + w, z, y), P(x + w, z + d, y), P(x, z + d, y)], k)
  const box = (x, z, w, d, h, color, side, lid, base = 0) => {
    const v = base + h
    for (const i of [x, x + w]) face([P(i, z, base), P(i, z + d, base), P(i, z + d, v), P(i, z, v)], side)
    face([P(x, z + d, base), P(x + w, z + d, base), P(x + w, z + d, v), P(x, z + d, v)], color)
    flat(x, z, w, d, v, lid)
  }
  const band = (x, z, X, Z, y, w, color) => path([P(x, z, y), P(X, Z, y)], color, w)
  const edge = split && tower && !shield && time>=exit
  if (tilt > 0) sky(t, 90 * sin(tilt * PI) + 60 * tilt, 0)
  if (tilt === 0 || edge && tilt < 0.8) {
    c.save()
    if (edge) c.globalAlpha=1-ease(0.22,0.8,tilt)
    rect(0, 0, 640, 360, '#11162b')
    for (let i = 0; i < 900; i++)
      rect(rand(i) * 640, rand(i + 5) * 360, rand(i + 6) * 4, 2, i % 3 ? '#343456' : '#eeab7899')
    c.restore()
  }
  // Bronze frame, reflected sunset, glazed stone tiles.
  face([P(-8.2, 4.7), P(8.2, 4.7), P(8.2, 4.7, -6), P(-8.2, 4.7, -6)], '#141329')
  flat(-8.2, -4.7, 16.4, 9.4, 0, ink)
  for (let j = 0; j < 9; j++)
    for (let i = 0; i < 16; i++) {
      const x = i - 8,
        z = j - 4.5
      let col = ['#333451', '#383854', '#393955', '#353652'][F(rand(i * 71 + j) * 4)]
      flat(x, z, 1, 1, 0, col)
      band(x, z, x + 1, z, 0, 1, '#191d36')
      band(x, z, x, z + 1, 0, 1, '#151e34')
      band(x, z + 0.03, x + 1, z + 0.03, 0, 1, '#8183a83d')
      if ((i + j) % 2 === 0) flat(x - 0.04, z - 0.04, 0.08, 0.08, 0, '#b69887')
    }
  for (let j of [0.12, 0.23]) {
    for (let i of [-1, 1]) {
      band(-8 + j, i * (4.5 - j), 8 - j, i * (4.5 - j), 0.008, 1, '#b79681')
      band(i * (8 - j), -4.5 + j, i * (8 - j), 4.5 - j, 0.008, 1, '#b79681')
    }
  }
  for (let j = 0; j < 9; j++) {
    let x = -8 + j * 1.8
    face([P(x, -4.5), P(x + 1.55, -4.5), P(x - 1.4, 4.4), P(x - 3, 4.4)], '#f9957533')
  }
  const centre = (a, r) => P(cos(a) * r, sin(a) * r, 0.01)
  for (let r of [1.69, 1.77, 2.63, 2.72])
    path(
      Array.from({ length: 65 }, (_, j) => centre((j * PI) / 32, r)),
      '#c598798c',
      1,
    )
  for (let i = 0; i < 16; i++) {
    let a = (i * PI) / 8
    path([centre(a - 0.16, 1.79), centre(a, i % 2 ? 2.21 : 2.57), centre(a + 0.16, 1.79)], '#e9c3958a')
    path([centre(a, 2.73), centre(a, 2.86)], gold, 2)
  }
  for (let j = 0; j < 190; j++) {
    let x = rand(j * 21) * 13 - 7,
      z = rand(j + 3) * 6 - 3
    let k = j % 4 ? '#141427' : '#a07877'
    flat(x, z, 0.025 + rand(j + 35) * 0.12, 0.043, 0, k)
  }
  for (let i = 0; i < 15; i++) {
    let a = i * 2.4,
      d = rand(i + 9) * 1.7
    path(
      [
        P(-3, 0),
        P(-3 + cos(a) * d * 0.42, sin(a) * d * 0.34),
        P(-3 + cos(a + 0.28) * d * 0.68, sin(a + 0.28) * d * 0.55),
        P(-3 + cos(a) * d, sin(a) * d),
      ],
      '#0e1121',
      1.6,
    )
  }
  // Windows and mullions rise from the actual back wall. Cut away the two near walls.
  if (tilt > 0.82) {
    for (let i = 0; i < 13; i++) {
      const a = P(i - 6.5, 4.64),
        b = P(i - 5.5, 4.64)
      face([a, b, [b[0], 370], [a[0], 370]], i % 2 ? '#1c1e34' : '#20213b')
      path([a, b], '#ad7b68', 2)
      path(
        [
          [a[0], a[1] + 4],
          [b[0], b[1] + 4],
        ],
        '#674c54',
        1,
      )
    }
  }
  let H = mix(0.18, steady ? 3.6 : 4.2, tilt)
  for (let j = -4; j < 4; j++) {
    let x = j * 2
    face([P(x, -4.5), P(x + 2, -4.5), P(x + 2, -4.5, H), P(x, -4.5, H)], j % 2 ? '#cf969b15' : '#94abed1c')
    face(
      [P(x + 0.2, -4.5, H), P(x + 0.36, -4.5, H), P(x + 1.5, -4.5, 0.14), P(x + 1.08, -4.5, 0.14)],
      '#ffe5d11a',
    )
    box(x, -4.53, 0.095, 0.18, H, ink, '#ae7478', '#ffca94')
    box(x + 0.09, -4.53, 0.028, 0.19, H, '#dd9272', ink, '#ffe2a2')
  }
  for (let h of [0.02, 0.19, H * 0.29, H * 0.88, H]) {
    box(-8, -4.5, 16, 0.14, 0.08, '#19172e', '#19172e', '#c88d7a', h)
  }
  for (let j of [-8, 8])
    for (let z = -4; z < 5; z++) {
      if (broken && j === 8 && abs(z) < 1) continue
      box(j - 0.07, z - 0.42, 0.14, 0.84, 0.12, '#514268', ink, '#ffc292')
    }
  for (let i of [-6.2, 6.2]) {
    box(i - 0.32, -4.3, 0.64, 0.76, H, '#252238', ink, '#74556a')
    box(i - 0.2, -3.51, 0.4, 0.04, H, '#56384a', ink, '#b69383')
    box(i - 0.04, -3.42, 0.08, 0.04, H, '#ffca78', ink, white)
  }
  // Standing work tables and ledgers at the perimeter.
  for (let x of [-7.42, 4.68])
    for (let z of [-3.38, 2.6]) {
      if (tilt > 0.8 && z > 0) continue
      c.save()
      if (edge && z>0) c.globalAlpha=1-ease(0.55,0.8,tilt)
      for (let i of [x, x + 2.36]) box(i, z, 0.14, 0.88, 0.75, ink, ink, '#806276')
      box(x - 0.06, z, 2.61, 0.94, 0.16, '#49263b', ink, '#99604d', 0.75)
      box(x, z + 0.92, 2.51, 0.04, 0.03, gold, ink, gold, 0.84)
      for (let i = 0; i < 5; i++)
        box(
          x + 0.1 + i * 0.1,
          z + 0.12,
          0.09,
          0.36,
          0.23 + rand(i) * 0.08,
          ['#362347', '#ab4551', '#254c55'][i % 3],
          ink,
          '#e9cfa6',
          0.91,
        )
      flat(x + 1.05, z + 0.2, 0.45, 0.6, 0.92, '#fbe4bd')
      for (let j = 0; j < 4; j++)
        band(x + 1.1, z + 0.3 + j * 0.07, x + 1.42, z + 0.3 + j * 0.07, 0.93, 1, '#966872')
      box(x + 2, z + 0.15, 0.09, 0.12, 0.34, ink, ink, gold, 0.91)
      box(x + 1.89, z + 0.08, 0.32, 0.26, 0.19, '#ffcb82', '#fa805b', white, 1.22)
      let lamp = P(x + 2, z, 1.27)
      glow(lamp[0], lamp[1], max(1, lamp[2] * 0.66), '#ff995348')
      c.restore()
    }
  if (broken)
    for (let i = 0; i < 36; i++) {
      const [x, y] = P(7 + rand(i) * 1.6, rand(33 + i) * 1.78 - 1)
      rect(x, y, 3, 1, cyan)
    }
}

function street() {
  rect(0, 0, 640, 360, '#30314a')
  for (let i = 0; i < 980; i++) rect(rand(i) * 640, rand(i + 23) * 360, rand(i + 6) * 10, 1, '#1a192e65')
  for (let y of [50, 307]) {
    rect(0, y, 640, 5, '#a19290')
    rect(0, y + 4, 640, 4, '#12182b')
    for (let i = 0; i < 640; i += 34) {
      rect(i, y, 1, 4, ink)
      rect(i, y === 50 ? 67 : 293, 27, 2, '#f4be77')
    }
    for (let i = 0; i < 7; i++) {
      let x = i * 95
      rect(x, y === 50 ? 0 : 313, 93, 47, '#16152c')
      rect(x + 3, y === 50 ? 0 : 322, 87, 36, '#3d3851')
      for (let j = 0; j < 5; j++)
        rect(x + 3 + j * 18, y === 50 ? 43 : 316, 14, 3, i % 3 ? '#ffbd79' : '#9be2e6')
    }
  }
  for (let j = 0; j < 9; j++) rect(475, 76 + j * 24, 73, 11, '#9e9aab')
  for (let x of [84, 579])
    for (let y of [55, 302]) {
      glow(x, y, 107, '#ffb36472')
      rect(x - 6, y - 5, 12, 9, ink)
      rect(x - 4, y - 2, 8, 4, '#ffe9b7')
    }
  oval(315, 180, 46, 34, '#232137')
  crack(315, 180, 90, 23)
  for (let i = 0; i < 46; i++) {
    let a = i * 4
    rect(315 + cos(a) * (44 + rand(i) * 23), 180 + sin(a) * (31 + rand(i + 7) * 12), rand(i) * 8, 3, ink)
  }
  const v = walk ? clamp((now - walk.start) / walk.duration) : 0
  const x = walk ? mix(walk.x, walk.X, v) : 315,
    y = walk ? mix(walk.y, walk.Y, v) : 180
  oval(x, y, 16, 6, '#14132a')
  oval(x, y, 20, 13, cyan, 1)
  human(avery, x, y, 2.2, walk && walk.X > walk.x ? 0 : PI, walk && v < 1 ? sin((now - walk.start) * 16) : 0)
  tag(x, y - 55, 'AVERY', cyan)
}

