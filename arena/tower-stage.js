// All horizontal positions are in metres. Positive z is toward the camera.
function camera(cx, cz, height, distance, pitch, yaw) {
  const u = cos(yaw),
    v = sin(yaw),
    a = cos(pitch),
    b = sin(pitch)
  return (x, z, y = 0) => {
    let across = (x - cx) * u - (z - cz) * v,
      depth = (z - cz) * u + (x - cx) * v
    const scale = 1024 / max(0.28, distance - depth * a - (y - height) * b)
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
  if (tilt > 0) sky(t, 90 * sin(tilt * PI) + 60 * tilt, 0)
  else {
    rect(0, 0, 640, 360, '#11162b')
    for (let i = 0; i < 900; i++)
      rect(rand(i) * 640, rand(i + 5) * 360, rand(i + 6) * 4, 2, i % 3 ? '#343456' : '#eeab7899')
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
  let H = mix(0.18, 4.2, tilt)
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
    }
  if (broken)
    for (let i = 0; i < 36; i++) {
      const [x, y] = P(7 + rand(i) * 1.6, rand(33 + i) * 1.78 - 1)
      rect(x, y, 3, 1, cyan)
    }
}

function shot(t) {
  const descent = ease(2.15, 4.32, t)
  const focus = ease(4.46, 5.68, t) * (1 - ease(7.45, 8.68, t))
  const tight = ease(9.72, 10.46, t),
    back = ease(10.83, 11.19, t)
  const release = tower && !shield ? ease(11.24, 12.88, t) : shield ? ease(11.55, 13.35, t) : 0
  const tilt = descent * (1 - release)
  const yaw = (0.16 * sin(PI * descent) - 0.07 * focus + 0.053 * sin(t * 1.8) * descent) * (1 - release)
  const scale = 34 + tilt * (31 + 44 * focus + 70 * tight - 58 * back)
  const cx = tilt * (-3.05 * focus + tight * 2.35 + (!shield ? back * 3.62 : 0))
  const h = tilt * (0.86 + 0.24 * focus + 0.25 * tight)
  const p = mix(PI / 2, 0.105, tilt) - 0.048 * tight * tilt
  return { P: camera(cx, 0, h, 1024 / scale, p, yaw), tilt }
}
function stagePose(t) {
  const fold = 1 - ease(5.83, 7.3, t),
    beat = ease(4.64, 5.58, t)
  const coil = ease(8.54, 9.28, t) * (1 - ease(9.69, 9.89, t))
  const travel = ease(9.7, 10.29, t)
  const run = ease(9.69, 9.84, t) * (1 - ease(10.14, 10.3, t))
  const thrust = ease(10.29, 10.5, t) * (1 - ease(10.96, 11.55, t))
  const kick = shield ? ease(10.82, 11.37, t) : 0
  const boss = -3 + travel * (shield ? 4.24 : 4.59) - kick * 0.75
  const k = travel * 4,
    feet = [0, 1].map((i) => {
      // Feet have fixed positions during stance. Each swing moves past the support leg.
      const a = i === 0 ? -1 : 1
      let pos = -3 + a * 0.25,
        lift = 0
      for (let j = i; j < 4; j += 2) {
        const q = clamp((k - j) / 0.98),
          next = j === 3 ? (shield ? 1.77 : 2.12) : j === 2 ? (shield ? 0.75 : 1.1) : -3 + (j + 1.21) * 1.12
        pos = mix(pos, next, ease(0, 1, q))
        if (q > 0 && q < 1) lift += sin(q * PI) * 6
      }
      return [(pos - boss - kick * 0.75) / 0.048, -2 - lift]
    })
  const push = ease(10.83, 11.25, t)
  const target = 3 + (shield ? 0.25 : 5.64) * push
  return {
    boss,
    target,
    enemy: { fold, beat, coil, run, reach: thrust, step: sin(k * PI - PI / 2), feet },
    student: {
      low: 0.12 + 0.05 * sin(t * 4) + ease(8.8, 10, t) * 0.46,
      recoil: ease(10.46, 10.57, t) * (shield ? 0.25 : 1) * (1 - ease(10.84, 11.35, t)),
      air: shield ? 0 : ease(10.81, 11.08, t),
      roll: shield ? 0 : -push * 0.64,
    },
  }
}
function projectCast(t, P) {
  const action = stagePose(t)
  return [
    { person: mask, name: 'CURSE', at: P(action.boss, 0), h: 1.92, o: action.enemy, dir: 1 },
    { person: avery, name: 'AVERY', at: P(action.target, 0), h: 1.76, o: action.student, dir: -1 },
    {
      person: medic,
      name: 'HEALER',
      at: P(-0.62, 2),
      h: 1.76,
      o: { front: 0.4 + 0.21 * sin(t * 3), low: 0.08 + ease(9, 10, t) * 0.3 },
      dir: t < 9.99 ? -1 : 1,
    },
  ].map((b) => ({ ...b, x: b.at[0], y: b.at[1], s: (b.at[2] * b.h) / 40 }))
}
function body(b, solid) {
  return actor(b.person, b.x, b.y, b.s, b.dir, { ...b.o, solid })
}
function motes(x, y, s, t, k) {
  for (let i = 0; i < 19; i++) {
    let a = i * 2.4 + t,
      v = (t * 0.73 + rand(i)) % 1
    let X = x + s * (13 + rand(i + 3) * 9) * cos(a),
      Y = y - s * (v * 37 + 3)
    rect(X, Y, s * 0.75, s * (1.4 - v), k)
    if (i % 6 === 0) rect(X - s, Y, s * 2.5, 1, k)
  }
}
function room(t) {
  const { P, tilt } = shot(t),
    cast = projectCast(t, P)
  const [boss, student, healer] = cast
  const { x, y, s, o } = boss
  const broken = t > 11.19 && !shield
  roomSet(P, t, tilt, broken)
  for (let b of cast) {
    if (b === student && broken) continue
    const u = b.s
    oval(b.x, b.y, 11 * u, u * (4 - tilt * 2), '#0b0b22ae')
    oval(b.x, b.y, 7 * u, u * 1.25, '#090916bd')
    if (tilt < 0.7) {
      const k = b.person === mask ? red : b.person.accent
      oval(b.x, b.y, 16 * u, u * (12 - tilt * 7), k, 1.3)
    }
  }
  if (t > 8.05 && t < 9.36) {
    const z = sin(((t - 8.05) * PI) / 1.31)
    c.save()
    c.globalAlpha = 0.44 * z
    const g = c.createRadialGradient(
      student.x,
      student.y - student.s * 24,
      15,
      student.x,
      student.y - student.s * 24,
      402,
    )
    g.addColorStop(0, '#21163100')
    g.addColorStop(1, '#170e21')
    rect(0, 0, 640, 360, g)
    c.restore()
  }
  const surge = ease(5.55, 6.51, t) * (1 - ease(6.72, 7.5, t))
  glow(x, y - 19 * s, (35 + surge * 30) * s, '#ed154745')
  if (surge > 0) {
    for (let i = 0; i < 33; i++) {
      let q = (rand(i) + t * 1.58) % 1,
        X = x + s * (rand(i + 87) - 0.5) * 46
      poly([X, y, X + 3 * s, y - q * 53 * surge * s, X + s * 3, y], i % 3 ? '#ef224882' : '#ffbc8666')
    }
    spray(x, y - 17 * s, s * 76, t - 6.59, red, 52)
  }
  if (o.run > 0.16) {
    for (let j = 3; j > 0; j--) {
      const echo = projectCast(t - j * 0.032, P)[0]
      c.save()
      c.globalAlpha = (4 - j) * 0.085 * o.run
      body(echo)
      c.restore()
    }
  }
  const ep = body(boss)
  if (o.fold > 0.98 && o.beat < 0.99) glow(ep.far[0], ep.far[1] - 6 * s, 12 * s, '#ff365ba6')
  if (t > 5.45 && t < 6.21) glow(ep.head[0] + 4 * s, ep.head[1] + 4 * s, 15 * s, '#fc10399d')
  if (t > 7.14 && t < 9.4) {
    let eye = ep.head,
      v = ease(7.14, 7.67, t) * (1 - ease(8.42, 9.4, t))
    glow(eye[0] + 4 * s, eye[1], s * 11 * v + 0.1, '#ff184aae')
    rect(eye[0] + s, eye[1], s * 36 * v, 1, '#ff636a')
  }
  if (t > 9.68 && t < 10.39) {
    for (let i = 0; i < 39; i++) {
      let X = x - (rand(i) * 67 + 12) * s,
        Y = y - rand(i + 8) * 32 * s
      rect(X, Y, s * rand(i + 28) * 22, rand(i + 1) * 2, i % 3 ? '#ff646987' : '#ffc69388')
    }
    spray(...P(-3, 0).slice(0, 2), s * 42, t - 9.71, gold)
  }
  if (!broken) body(student)
  body(healer)
  motes(healer.x, healer.y, healer.s, t, medic.accent)
  if (tilt < 0.48) {
    for (let b of cast) {
      if (b === student && broken) continue
      const XX = b.x,
        YY = b.y - (b === boss ? 55 : 49) * b.s
      tag(XX, YY, b.name, b === boss ? '#ff8793' : b.person.accent)
      rect(XX - 19, YY + 5, 38, 4, ink)
      rect(
        XX - 18,
        YY + 6,
        b === boss ? (t < 6 ? 6 : 29) : b === student ? 10 : 5,
        2,
        b === boss ? red : b.person.accent,
      )
    }
  }
  if (shield && t > 9.96 && t < 12) {
    const [sx, sy] = P(2.44, 0, 0.88),
      u = ease(9.96, 10.41, t) * (1 - ease(11.4, 12, t))
    barrier(sx, sy, s * u, t)
  }
  if (t >= impact && t < 10.84) contact(t, cast, ep.fist)
  if (t >= 10.84 && t < 11.66)
    spray(...P(2.79, 0, 0.88).slice(0, 2), s * 56, t - 10.84, shield ? cyan : gold, 55)
  if (!shield && t > 10.89 && !broken) {
    const [ex, ey, q] = P(8, 0, 1.02)
    rect(ex - 5, ey - 3 * q, 8, 4 * q, ink)
    rect(ex - 4, ey - 3 * q, 2, 4 * q, '#d1fff4')
    rect(ex + 3, ey - 3 * q, 15, 4 * q, '#c2e3ec77')
    if (t > 11.075) {
      const d = ease(11.075, 11.19, t)
      for (let j = 0; j < 22; j++) {
        let a = rand(j) * PI * 2
        path(
          [
            [ex, ey],
            [ex + cos(a) * d * 40, ey + sin(a) * d * 40],
            [ex + cos(a + 0.13) * d * 86, ey + sin(a + 0.13) * d * 86],
          ],
          '#e0fafa',
          1,
        )
      }
    }
  }
  if (broken) spray(...P(8, 0, 1.1).slice(0, 2), 146, t - 11.19, cyan, 80)
}
function barrier(x, y, s, t) {
  glow(x, y, 28 * s, '#3dffd862')
  for (let i = 0; i < 4; i++) oval(x, y, (3 + i) * s, (19 + i) * s, i % 2 ? cyan : white, 1 + i * 0.45)
  for (let i = 0; i < 16; i++) {
    let a = t * 4 + (i * PI) / 8,
      u = x + cos(a) * s * 5,
      v = y + sin(a) * s * 21
    rect(u - s / 2, v - s / 2, s, s, white)
  }
}
function contact(t, cast, [x, y]) {
  const age = t - impact
  const color = shield ? cyan : '#ff3e46'
  const graphic = age < 0.145
  if (graphic) {
    const paper = age < 0.06 ? '#fff2d1' : '#140d21',
      k = age < 0.06 ? '#130f23' : white
    rect(-10, -10, 670, 390, paper)
    for (let i = 0; i < 184; i++) {
      let a = rand(i) * PI * 2,
        d = 134 + rand(i + 5) * 252,
        w = rand(i + 41) * 0.022
      poly(
        [
          x + cos(a) * d,
          y + sin(a) * d,
          x + cos(a - w) * 570,
          y + sin(a - w) * 570,
          x + cos(a + w) * 570,
          y + sin(a + w) * 570,
        ],
        i % 6 ? k : color,
      )
    }
    for (let b of cast.slice(0, 2)) body(b, k)
    for (let i = 0; i < 9; i++) {
      let a = rand(i + 6) * PI * 2,
        pt = [x, y]
      for (let j = 0; j < 8; j++) {
        let r = j * 52 + 23,
          a2 = a + rand(i * 73 + j) * 0.24
        let next = [x + cos(a2) * r, y + sin(a2) * r]
        path([pt, next], color, 5 - j * 0.5)
        pt = next
      }
    }
    oval(x, y, 32, 109, color, 3)
  }
  const u = clamp(age / 0.34)
  if (!graphic) glow(x, y, 155 * (1 - u) + 1, '#ffb777c9')
  for (let i = 0; i < 31; i++) {
    let a = i * 2.4 + rand(i) * 0.4,
      d = (0.35 + rand(i * 9)) * 146 * (0.55 + u),
      w = rand(i + 5) * 5 + 1,
      q = age < 0.155 ? 0 : d * ease(0.155, 0.34, age)
    let X = x + cos(a) * q,
      Y = y + sin(a) * q
    poly(
      [X - sin(a) * w, Y + cos(a) * w, x + cos(a) * d, y + sin(a) * d, X + sin(a) * w, Y - cos(a) * w],
      i % 3 ? color : white,
    )
  }
  if (shield) barrier(x, y, cast[0].s, t)
  if (graphic) poly([x - 178, y + 12, x - 9, y - 8, x + 157, y - 32, x + 11, y + 7], white)
}

function draw() {
  c.save()
  c.imageSmoothingEnabled = false
  rect(0, 0, 640, 360, '#000000')
  if (waiting()) label('Please wait for DM readiness', 320, 183, white, 14)
  else if (unlocked) street()
  else {
    const t = time
    const shake =
      ease(10.61, 10.65, t) * (1 - ease(10.65, 11.14, t)) * 7 +
      (!shield && !tower ? max(0, 1 - abs(t - 16.5) * 3.6) * 5 : 0)
    c.translate(R(cos(t * 114) * shake), R(sin(t * 152) * shake))
    if (shield || tower || t < 11.19) room(t)
    else flight(t)
    if (!shield && !tower && t > 17.75) {
      c.globalAlpha = ease(17.75, 18.5, t)
      rect(0, 0, 640, 360, '#000000')
    }
  }
  c.restore()
}

// Same impact mark and road paint, now seen from Avery's overhead position.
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
  actor(avery, x, y, 1.32, walk && walk.X > walk.x ? 1 : -1, {
    step: walk && v < 1 ? sin((now - walk.start) * 16) : 0,
  })
  tag(x, y - 62, 'AVERY', cyan)
}
