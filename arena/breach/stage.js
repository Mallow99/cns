const tint = '#ff3654'
function roomCamera(t) {
  if (split && tower && !shield && time >= exit) return edgeCamera(time)
  if (cinema && time < exit) return shotCamera(time)
  const back = ease(4.86, 5.72, t)
  const tilt = ease(0.62, 1.54, t) * (1 - back)
  const focus = ease(1.42, 1.98, t) * (1 - ease(3.31, 3.81, t))
  if (steady) {
    const hitFrame = ease(4.27,4.398,t) * (1 - ease(4.76,5.31,t))
    const scale = 34 + tilt * (32 + 26*focus + 32*hitFrame)
    const P = camera(tilt * (-3.15*focus + 2.28*hitFrame),0,
      tilt * (1.04 + 0.14*focus),1024/scale,mix(PI/2,0.095,tilt),-0.065*focus*tilt)
    return {P,tilt}
  }
  if (comparing) {
    const push = ease(4.305,4.395,t)
    const leave = shield ? ease(4.67,4.91,t) : clamp((t-release)/(exit-release))
    const close = push * (1-ease(0,0.96,leave))
    const pan = shield ? 0 : leave
    const speed = pan * (1.17 - 0.17 * pan)
    const cx = -3.15 * focus + (2.25 * push * (1-leave) + 5.92 * speed)
    const scale = 34 + tilt * (32 + 26 * focus + 46 * close)
    const P = camera(tilt * cx, 0, tilt * (1.04 + 0.14 * focus + 0.32 * pan),
      1024 / scale, mix(PI/2,0.095,tilt), tilt * (-0.065 * focus + 0.11 * pan))
    return {P,tilt}
  }
  const close = ease(4.305, 4.399, t) * (1 - ease(4.65, 4.82, t))
  const follow = shield ? 0 : ease(4.61, 4.81, t) * (1 - back)
  const scale = 34 + tilt * (32 + 43 * focus + 70 * close)
  const P = camera(
    tilt * (-3.12 * focus + 1.91 * close + 5.6 * follow),
    0,
    tilt * (1 + 0.24 * focus + 0.17 * close),
    1024 / scale,
    mix(PI / 2, 0.095, tilt),
    tilt * (0.08 * sin(3 * t) - 0.085 * focus + 0.15 * follow),
  )
  return { P, tilt }
}
function blocking(t) {
  if (split && tower && !shield && time>=exit) return edgePose(time)
  const dash = clamp((t - 4.3167) / 0.05)
  const bx = mix(-3, shield ? 0.88 : 1.23, dash) - (shield ? 0.6 : 0) * ease(4.65, 4.87, t)
  const fly = shield ? 0 : cinema ? clamp((time-release)*30) : clamp((t - release) / (exit - release))
  const ax = 3 + 5.25 * fly
  const pose = t < 4.08 ? 'stand' : t < 4.3667 ? 'lean' : t < 4.79 ? 'punch' : 'stand'
  return { ax, bx, pose, fly }
}
function collision(x, y, k, shielded, age) {
  // One ink drawing for anticipation of the release, a reverse plate, then the shock ring.
  const neg = age >= 2 / 60,
    accent = shielded ? '#44dfdb' : '#ff263e'
  const bg = neg ? '#140f25' : '#ffeacd',
    fg = neg ? '#fff3d5' : '#140e23'
  rect(-12, -12, 680, 390, bg)
  c.save()
  c.translate(x, y)
  c.rotate(-0.17)
  for (let j = 0; j < 250; j++) {
    const a = rand(j) * PI * 2,
      r = 91 + rand(271 + j) * 285,
      w = rand(j + 9) * 0.018
    poly(
      [r * cos(a), r * sin(a), 620 * cos(a - w), 620 * sin(a - w), 620 * cos(a + w), 620 * sin(a + w)],
      j % 5 ? fg : accent,
    )
  }
  // Low lunge, broken blade-shaped horns, foreshortened fist and buckling torso.
  poly(
    [
      -392, 174, -249, 72, -328, 96, -157, -37, -212, -132, -158, -88, -197, -183, -98, -79, -77, -53, -113,
      -14, -95, 17, -140, 52, -112, 220, -178, 116, -352, 217,
    ],
    fg,
  )
  poly([-162, -60, -76, -51, -112, -21, -147, -25], accent)
  poly([-146, -48, -87, -49, -115, -39], bg)
  poly([-219, 66, -145, 0, -55, -15, -32, -30, -7, -19, 5, -1, -11, 29, -66, 27, -146, 23], fg)
  for (let j = 0; j < 6; j++)
    poly([-207 + j * 16, 46 - j * 5, -90 + j * 13, 2 - j * 3, -144 + j * 17, 8], j % 2 ? accent : bg)
  if (!shielded) {
    poly(
      [
        0, -10, 69, -65, 192, -173, 150, -87, 104, -43, 218, 30, 118, 29, 344, 103, 255, 94, 364, 171, 159,
        127, 56, 56, 175, 221, 101, 194, 13, 55,
      ],
      fg,
    )
    poly(
      [
        27, -42, -4, -95, 13, -86, 14, -131, 54, -117, 73, -163, 99, -119, 139, -129, 118, -66, 105, -45, 61,
        -32,
      ],
      fg,
    )
    poly([21, -66, 45, -73, 60, -93, 80, -69, 99, -81, 88, -42, 41, -36], bg)
    poly([24, -57, 65, -72, 51, -54], fg)
    poly([39, -29, 80, -14, 246, -67, 131, -9, 76, 3], cyan)
  } else {
    oval(0, 0, 42, 165, cyan, 12)
    oval(6, 0, 22, 164, fg, 6)
  }
  for (let j = 0; j < 11; j++) {
    let a = j * 2.32
    const pts = [[0, 0]]
    for (let i = 1; i <= 7; i++) {
      a += 0.57 * (rand(i + j * 27) - 0.5)
      pts.push([cos(a) * i * 62, sin(a) * i * 62])
    }
    path(pts, accent, 2 + rand(j) * 6)
  }
  poly([-224, 7, -14, -8, 29, -127, 8, -7, 311, -31, 15, 7, 2, 147, -10, 13], accent)
  poly([-112, 4, 0, -6, 205, -17, 0, 5], white)
  c.restore()
}
function stage(t) {
  const { P, tilt } = roomCamera(t),
    { bx, ax, pose, fly } = blocking(t)
  const [x, y, z] = P(bx, 0),
    [X, Y, Z] = P(ax, 0),
    [u, v, w] = P(-0.86, 2)
  const S = (z * 1.76) / 21,
    A = (Z * 1.76) / 21,
    M = (w * 1.76) / 21
  const after = time - impact + (comparing || steady ? 1e-9 : 0),
    gone = !shield && time >= (cinema ? release+2/60 : exit)
  roomSet(P, t, tilt, gone)
  if (split && tower && time>=exit && !shield) brokenWindow(P,tilt,time)
  for (let [a, b, s, col, name] of [
    [x, y, S, red, 'CURSE'],
    [u, v, M, medic.accent, 'HEALER'],
    [X, Y, A, cyan, 'AVERY'],
  ]) {
    if (gone && name === 'AVERY') continue
    if (!((comparing || steady) && name === 'AVERY' && fly > 0.6))
      oval(a, b, s * 6.7, s * (2.7 - 1.6 * tilt), '#0c0b24b3')
    if (tilt < 0.36) {
      c.save()
      if (split && tower && !shield && time>=exit) c.globalAlpha=1-ease(0.01,0.25,tilt)
      oval(a, b, s * 8, s * 5.2, col, 1)
      const ty = b - s * (name === 'CURSE' && t > 3 ? 32 : 23) - 2
      tag(a, ty, name, col)
      rect(a - 18, ty + 5, 36, 4, ink)
      rect(a - 17, ty + 6, name === 'CURSE' ? (t < 2.4 ? 3 : 30) : 8, 2, col)
      c.restore()
    }
  }
  // Wounds seep into the floor. The red relic pulses behind the jaw as it disappears.
  for (let i = 0; i < 32; i++) {
    let [a, b, q] = P(-3 + (rand(i) - 0.6) * 2.2, (rand(i + 65) - 0.4) * 0.93)
    oval(a, b, q * 0.11, q * 0.034, '#55142f')
  }
  if (t < 2.33) {
    for (let j = 0; j < 6; j++)
      oval(x - (j + 2) * S, y - S * (1 - ((t * 3 + j * 0.38) % 1)) * 5, S * 0.32, S * 0.64, '#b42347')
  }
  const flare = ease(2.16, 2.66, t) * (1 - ease(3.09, 3.55, t))
  if (flare) {
    glow(x, y - 11 * S, 41 * S * flare + 1, '#ff0d5299')
    for (let i = 0; i < 37; i++) {
      let m = x + (rand(i) - 0.5) * 39 * S,
        h = (t * 2 + rand(i * 9)) % 1
      poly(
        [m, y, m + S * rand(i + 7) * 3, y - 48 * h * S * flare, m + S * 2, y],
        i % 2 ? '#ff325a9e' : '#421336b4',
      )
    }
  }
  let { eye, fist } = curse(x, y, S, t, pose)
  if (flare > 0.1) {
    for (let j = 0; j < 28; j++) {
      let a = j * 2.42 + t,
        q = (t * 1.7 + rand(j)) % 1
      let p = x + cos(a) * (7 + 16 * flare) * S,
        b = y - S * (q * 39) * flare
      poly([p, b, p + S, b - 2 * S, p + 3 * S, b + S], j % 4 ? '#37142d' : '#ff7e64')
    }
    if (t > 2.88 && t < 3.21) {
      let f = sin((PI * (t - 2.88)) / 0.33)
      glow(x, y - S * 13, 113 * f + 1, '#ffe7bfef')
      oval(x, y, S * 22 * f, S * 3 * f, '#ffedd3', 2)
    }
  }
  if (t > 3.48 && t < 4.29) {
    const f = ease(3.48, 3.79, t) * (1 - ease(4.06, 4.29, t))
    glow(...eye, S * 10 * f + 1, '#ff1248d9')
    rect(eye[0] - 25 * f, eye[1], 120 * f, 1, red)
    glow(X, Y - 13 * A, A * 12 * f + 1, '#ff584735')
  }
  if (t >= 4.3167 && t < 4.49) {
    const [a, b] = P(-3, 0)
    spray(a, b, 350, t - 4.31, gold)
    for (let j = 0; j < 62; j++) {
      const p = y - S * rand(j) * 26
      const q = mix(a, x, rand(j + 5))
      poly([q, p, x - 4 * S, p + 2, q + 16, p + 3], j % 3 ? '#ee285295' : '#fff2c988')
    }
  }
  if (!gone) {
    const react = shield ? 0 : ease(impact, impact + 0.095, time)
    if ((comparing || steady) && fly > 0) {
      for (let j=0;j<36;j++) {
        const dx = (0.1 + rand(j+82)*(steady ? 5.6 : 2.6))*fly*Z
        const dy = (rand(j)-0.5)*Z*1.35
        const h = Y - Z*(0.84+0.56*fly)+dy
        line(X-dx,h+dx*0.12,X-0.24*dx,h+dx*0.03,j%3 ? '#c9faff77' : '#fec485a3',1+rand(j+7)*2)
      }
    }
    if (cinema && time>=reaction && time<impact) notice(X,Y,A,time)
    else if (cinema && react > 0) struck(X,Y,Z,react,fly)
    else human(avery, X, Y - 0.56 * fly * Z, A, PI, react * 0.8, 1, -react * 0.51 - fly * 0.8, fly > 0)
  }
  human(medic, u, v, M, t < 4.34 ? PI : 0, 0, 0)
  for (let j = 0; j < 15; j++)
    rect(u + cos(t * 3 + j * 2.4) * M * 8, v - M * ((t * 13 + j * 17) % 18), 2, 2, cyan)
  if (shield && t > 4.22 && t < 5.16) {
    const f = ease(4.22, 4.38, t) * (1 - ease(4.8, 5.16, t)),
      [sx, sy] = P(2.48, 0, 0.97)
    glow(sx, sy, 19 * f * S + 1, '#6cffed84')
    for (let j = 1; j < 5; j++) oval(sx, sy, (2 + j * 0.6) * S * f, (16 - j) * S * f, cyan, 2)
  }
  if (after >= 0 && after < 5 / 60) collision(fist[0], fist[1], S, shield, after)
  if (cinema && after >= 5/60 && after < 0.36) pressure(P, after)
  if (!cinema && after >= 5 / 60 && after < 0.36) {
    const [a, b] = P(shield ? 2.48 : 2.83, 0, 0.99)
    const g = (after - 5 / 60) * 5
    glow(a, b, 100, '#ffe4acb5')
    spray(a, b, 845, after - 0.078, shield ? cyan : gold, 83)
    oval(a, b, 15 + g * 43, 40 + g * 270, shield ? cyan : white, 4)
  }
  if (!shield && time > exit - 0.10 && time < exit + 0.9) {
    const [a, b, f] = P(8, 0, 1.2)
    if (!gone) rect(a, b - f * 3, 9, f * 4.2, '#d5fffcab')
    spray(a, b, 480, time - (exit - 0.025), cyan, 83)
  }
}

function draw() {
  c.save()
  c.imageSmoothingEnabled = false
  rect(0, 0, 640, 360, '#000000')
  if (waiting()) label('Please wait for DM readiness', 320, 183, white, 14)
  else if (unlocked) street()
  else if (cinema) filmFrame(time)
  else if (time < exit || shield || tower) {
    const shake = steady ? 0 : ease(4.47, 4.5, time) * (1 - ease(4.5, comparing ? exit : 4.73, time)) * 9
    c.translate(R(sin(time * 183) * shake), R(cos(time * 163) * shake))
    stage(time)
  } else {
    flight(time)
    if (time > end - 0.43) {
      c.globalAlpha = ease(end - 0.43, end, time)
      rect(0, 0, 640, 360, '#000000')
    }
  }
  c.restore()
}
