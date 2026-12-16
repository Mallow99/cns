// Adapted from the supplied prototype. Everything is in local forward/side coordinates.
export function appearance({ seed = 1, body = 'human', ...overrides } = {}) {
  let n = seed >>> 0
  const random = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
  const palettes = [
    ['#ece7e0', '#a9a29a', '#8ff0df'],
    ['#e0602a', '#9c3614', '#ffbe53'],
    ['#9e8cdd', '#614b99', '#fa6089'],
    ['#463235', '#291921', '#6ec4ef'],
  ]
  const [hair, hair2, acc] = palettes[Math.floor(random() * palettes.length)]
  const [hide, shadow] = [
    ['#788766', '#4c5946'],
    ['#8270a5', '#453962'],
    ['#987477', '#5e3b4d'],
    ['#5e98a1', '#355b67'],
  ][Math.floor(random() * 4)]
  return {
    body,
    hair,
    hair2,
    acc,
    skin: '#f0c9a4',
    cloth: '#1d2030',
    cloth2: '#38405c',
    boot: '#0b0b10',
    scale: body === 'beast' ? 1.24 : 1.3,
    phase: random() * 6.28,
    width: 0.94 + random() * 0.18,
    tail: random() < 0.4,
    tufts: random() < 0.55,
    scarf: random() < 0.35,
    c: hide,
    c2: shadow,
    m: '#140a0c',
    t: '#f1ead8',
    e: '#ff2a44',
    claw: '#d9d2c0',
    ...overrides,
  }
}

export function pixels(L) {
  const R = (x, y, w, h, c) => {
    L.fillStyle = c
    L.fillRect(Math.round(x), Math.round(y), w, h)
  }
  function disc(cx, cy, r, c) {
    L.fillStyle = c
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      const dy = y + 0.5 - cy,
        h = r * r - dy * dy
      if (h < 0) continue
      const w = Math.sqrt(h),
        x0 = Math.round(cx - w),
        x1 = Math.round(cx + w)
      if (x1 > x0) L.fillRect(x0, y, x1 - x0, 1)
    }
  }
  function ringPx(cx, cy, r, c, th = 1) {
    const n = Math.max(12, r * 7)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832
      R(cx + Math.cos(a) * r, cy + Math.sin(a) * r, th, th, c)
    }
  }
  function seg(x0, y0, x1, y1, c, w = 1) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)))
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n,
        y = y0 + ((y1 - y0) * i) / n
      w > 1 ? disc(x, y, w / 2, c) : R(x, y, 1, 1, c)
    }
  }

  return { R, disc, seg, ringPx }
}

export function drawChar(brush, c, X, Y, p, now, tint) {
  const { disc, seg, R } = brush,
    lk = c.look,
    beast = lk.body === 'beast',
    col = (k) => tint || lk[k],
    f = c.face,
    cs = Math.cos(f),
    sn = Math.sin(f),
    h = p.h || 0
  const K = lk.scale,
    W = (fx, fy) => [X + (fx * cs - fy * sn) * K, Y - h + (fx * sn + fy * cs) * K],
    D = (x, y, r, cl) => disc(x, y, r * K, cl)
  let x, y
  const lying = c.hp <= 0 || c.prone
  if (beast) {
    const wob = Math.sin(now / 240 + lk.phase) * 0.5,
      sw = Math.sin(p.walk) * 2
    if (lying) {
      ;[x, y] = W(-2, 0)
      D(x, y, 6.5, col('c2'))
      ;[x, y] = W(2, 0)
      D(x, y, 4, col('m'))
      return
    }
    for (const [lx, ly, ph] of [
      [3, -5, 1],
      [3, 5, -1],
      [-3, -5, -1],
      [-3, 5, 1],
    ]) {
      ;[x, y] = W(lx + sw * ph, ly)
      D(x, y, 1.6, col('c2'))
    }
    const claw = (side, ext) => {
      const [sx, sy] = W(0, side * 5.5),
        [ex, ey] = W(2 + ext * 9, side * (6.5 - ext * 3))
      seg(sx, sy, ex, ey, col('c2'), 2.4)
      for (let k = -1; k <= 1; k++) {
        const [tx, ty] = W(3.5 + ext * 9, side * (6.5 - ext * 3) + k * 1.3)
        R(tx, ty, 1, 1, col('claw'))
      }
    }
    claw(-1, p.arm2)
    claw(1, p.arm)
    ;[x, y] = W(-3.5, -3)
    D(x, y, 3.2, col('c2'))
    ;[x, y] = W(-3.5, 3)
    D(x, y, 3.2, col('c2'))
    ;[x, y] = W(-1 - p.crouch, 0)
    D(x, y, 6.2 + wob, col('c'))
    ;[x, y] = W(-2.5, -1.5)
    D(x, y, 1.6, tint || '#86957a')
    ;[x, y] = W(3.2, 0)
    D(x, y, 3.4, col('m'))
    if (!tint) {
      for (let k = -2; k <= 2; k++) {
        ;[x, y] = W(5.2, k * 1.3)
        R(x, y, 1, 1, lk.t)
        ;[x, y] = W(1.6, k * 1.2)
        R(x, y, 1, 1, lk.t)
      }
      const blink = ((now / 900) | 0) % 5 === 0
      for (const [ex, ey] of [
        [0, -3.2],
        [-1.6, -1.2],
        [-1.6, 1.4],
        [0.4, 3.2],
        [-3, 0],
      ]) {
        ;[x, y] = W(ex, ey)
        R(x, y, 1, 1, blink ? '#6f2030' : lk.e)
      }
    }
    return
  }
  if (lying) {
    ;[x, y] = W(-3, 0)
    D(x, y, 2.8, col('cloth'))
    ;[x, y] = W(0.5, 0)
    D(x, y, 2.8, col('cloth'))
    ;[x, y] = W(4.6, 0)
    D(x, y, 3.2, col('hair'))
    ;[x, y] = W(-6, -1.5)
    D(x, y, 1.3, col('boot'))
    ;[x, y] = W(-6, 1.5)
    D(x, y, 1.3, col('boot'))
    return
  }
  const sw = Math.sin(p.walk) * 2.4,
    breath = Math.sin(now / 410 + lk.phase) * 0.28
  ;[x, y] = W(sw, -2.4)
  D(x, y, 1.4, col('boot'))
  ;[x, y] = W(-sw, 2.4)
  D(x, y, 1.4, col('boot'))
  for (const fy of [-3, 0, 3]) {
    ;[x, y] = W(-0.3 - p.crouch + breath, fy * lk.width)
    D(x, y, 2.8, col('cloth'))
  }
  if (lk.scarf) {
    ;[x, y] = W(0.4, 0)
    D(x, y, 3.7, col('acc'))
    ;[x, y] = W(-3.2, 1.5)
    D(x, y, 1.2, col('acc'))
  } else if (!tint) {
    ;[x, y] = W(1.8, -2.2)
    R(x, y, 1, 1, lk.acc)
    ;[x, y] = W(1.8, 2.2)
    R(x, y, 1, 1, lk.acc)
  }
  // Shoulder turn and hinged elbows keep both fists readable from above.
  const hand = (side, ext) => {
    const swing = ext ? 0 : -sw * 0.66 * side
    const [sx, sy] = W(-0.45 + ext * 1.7, side * 4.2 * lk.width)
    const [mx, my] = W(-0.65 + ext * 5 + swing * 0.5, side * (6.15 + breath - Math.max(0, ext) * 3.55))
    const [ex, ey] = W(2.65 + ext * 6.7 + swing, side * (5 + breath - Math.max(0, ext) * 3.65))
    for (const [width, color] of [
      [4.1, col('boot')],
      [3.1, col('cloth2')],
    ]) {
      seg(sx, sy, mx, my, color, width * K)
      seg(mx, my, ex, ey, color, (width - 0.45) * K)
    }
    D(sx, sy, 1.65, col('cloth'))
    D(mx, my, 1.12, col('acc'))
    D(ex, ey, 1.98, col('boot'))
    D(ex, ey, 1.46, col(lk.band ? 'acc' : 'skin'))
    if (!tint) R(ex, ey - 1, 1, 1, '#fff1d4')
  }
  hand(-1, p.arm2)
  hand(1, p.arm)
  const hb = -p.crouch * 0.6 + breath
  const hair = (u, v, r, color) => D(...W(u + hb, v), r, col(color))
  const lock = (u, v, end, side, w, color) => {
    const [sx, sy] = W(u + hb, v),
      [ex, ey] = W(end + hb, side)
    for (let i = 0; i < 5; i++)
      D(sx + ((ex - sx) * i) / 4, sy + ((ey - sy) * i) / 4, w * (1 - i * 0.18), col(color))
  }
  const drift = Math.sin(now / 230 + lk.phase) * 0.52 + sw * 0.19
  if (lk.tail) {
    lock(-3, 0, -7, drift * 2 - 1, 2.2, 'boot')
    lock(-3, 0, -7, drift * 2 - 1, 1.7, 'hair2')
    lock(-4, -0.4, -6.8, drift * 2 - 1.5, 1.1, 'hair')
    hair(-3.9, 0, 1.1, 'acc')
  }
  hair(0, 0, 4.15, 'boot')
  hair(2.25, 0, 2.05, 'skin')
  for (const sign of [-1, 1]) hair(1.1, sign * 3.5, 0.72, 'skin')
  hair(-0.45, 0, 3.94, 'hair2')
  if (lk.cut === 'swept') {
    for (let i = -2; i <= 2; i++) {
      const v = i * 1.42,
        reach = 6.9 - Math.abs(i) * 0.72
      lock(1, v, -reach, v + 1 + drift, 2, 'hair2')
      lock(1, v - 0.36, -reach + 0.5, v + drift, 1.46, 'hair')
    }
    lock(0, -1, 3.7, -2.6, 1.7, 'hair')
    lock(-2, 1, 1, 2.6, 1, 'hair2')
    for (let j = -1; j <= 1; j++) lock(-1, j * 1.6, -4, j * 1.6 + 0.3, 0.57, 'hair2')
    return
  }
  if (lk.cut === 'spikes') {
    for (let i = 0; i < 10; i++) {
      const a = i * 0.628 + 0.08,
        dx = Math.cos(a),
        dy = Math.sin(a),
        r = i % 2 ? 5.2 : 6.9
      lock(dx, dy, r * dx - 1, r * dy, 2.42, 'boot')
      lock(dx, dy, (r - 0.5) * dx - 1, (r - 0.5) * dy, 2, 'hair2')
      lock(dx, dy, (r - 1) * dx - 1, (r - 1) * dy - 0.3, 1.5, 'hair')
    }
    hair(-1, -0.5, 2.12, 'hair2')
    lock(0, -1, -3, -2.2, 1.6, 'hair')
    return
  }
  const count = lk.tufts ? 11 : 7
  for (let i = 0; i < count; i++) {
    const r = (i * 6.283) / count + 0.25,
      cs = Math.cos(r),
      sn = Math.sin(r)
    const len = (lk.tufts ? 4.8 : 4) + 0.46 * Math.sin(i * 3 + lk.phase)
    const end = cs * len - 0.45,
      side = sn * len
    lock(cs * 2, sn * 2, end, side, 1.48, 'hair2')
    lock(cs * 1.8, sn * 1.8, end - 0.25, side - 0.35, 1.15, 'hair')
  }
  hair(-0.4, -0.45, 3.05, 'hair')
  for (const j of [-1, 0, 1]) {
    lock(-1, j * 1.5, 2.9 + j * 0.55, j * 2.15 - 0.42, 0.72, 'hair2')
    lock(-1, j * 1.5 - 0.62, 3 + j * 0.48, j * 2.15 - 0.83, 0.8, 'hair')
  }
  if (!tint) {
    for (const [u, v] of [
      [-2, -1],
      [-1, -2],
      [0.3, -2.2],
      [1.4, -1.8],
    ]) {
      const [xx, yy] = W(u + hb, v)
      R(xx, yy, 1, 1, '#fff8d796')
    }
  }
}

// The perspective study uses one continuous, actor-local pose. Coordinates are
// forward, sideways and height, in the study's 48 pixels per floor square.
export function studyPose(
  look,
  angle,
  time,
  { step = 0, stride = 0, reach = 0, lift = 0, bend = 0, twist = 0 } = {},
) {
  const breath = Math.sin(time / 410 + look.phase)
  const sway = Math.sin(step) * stride
  const center = [1 + 3 * bend + 2 * reach, 0.8 * sway, 35 - 6 * bend + breath * 0.55 + Math.abs(sway)]
  const head = [center[0] + 1.8, center[1], center[2] + 12]
  const joint = (side, forward, spread, h, turn = twist) => {
    const lateral = side * spread * look.width
    return [
      center[0] + forward + lateral * Math.sin(turn),
      center[1] + lateral * Math.cos(turn),
      center[2] + h,
    ]
  }
  const arms = [],
    legs = []
  for (const side of [-1, 1]) {
    const swing = side * sway
    const a = side === 1 ? reach : -0.34 * reach
    const stretch = Math.max(0, a)
    const shoulder = joint(side, -1.5, 12, 0)
    const elbow = joint(side, -1 + 12 * a - 5 * swing, 17 - 8 * stretch, -7 + 5 * stretch + lift * 3)
    const hand = joint(side, 10 + 12 * a - 10 * swing, 14 - 12 * stretch, -9 + 8 * stretch + lift * 11, 0)
    arms.push({ side, shoulder, elbow, hand })
    const hip = [0, side * 5, 20 - 4 * bend]
    const knee = [4 + 5 * swing + 4 * bend, side * 6, 11 + 3 * Math.abs(sway)]
    const boot = [side * 6 + 11 * swing, side * 6.5, 2 + Math.max(0, -side * Math.cos(step)) * 5 * stride]
    legs.push({ side, hip, knee, boot })
  }
  return { center, head, arms, legs, angle, breath, sway }
}

export function studyPoint(x, y, pose, joint, tilt) {
  const [f, s, z] = joint
  return [
    x + Math.cos(pose.angle) * f - Math.sin(pose.angle) * s,
    y + Math.sin(pose.angle) * f + Math.cos(pose.angle) * s - z * tilt,
  ]
}

// Outlined, stepped shading is drawn at the native pixel resolution of the room.
export function studyFigure(ctx, x, y, look, pose, tilt, time) {
  const { disc, seg, R } = pixels(ctx)
  const ink = '#100f20',
    navy = '#242338',
    steel = '#41435d',
    rim = '#747797',
    skin = look.skin,
    amber = look.acc,
    hair = look.hair,
    deep = look.hair2,
    shade = '#b56454'
  const hot = look.tufts ? '#fffffa' : '#ffb751'
  const P = (j) => studyPoint(x, y, pose, j, tilt)
  const offset = (j, a, b, c = 0) => [j[0] + a, j[1] + b, j[2] + c]
  const line = (a, b, d, c) => seg(...P(a), ...P(b), c, d)
  const limb = (a, b, d, c, l) => {
    line(a, b, d + 3, ink)
    line(a, b, d, c)
    line(offset(a, 0, 0, 1), offset(b, 0, 0, 1), Math.max(1, d * 0.47), l)
  }
  const mark = (j, r, c) => disc(...P(j), r, c)
  const { center, head, arms, legs, angle, breath, sway } = pose
  const drift = Math.sin(time / 260 + look.phase) * 1.4 + sway * 2
  const depth = (j) => P(j)[1] + j[2] * tilt
  const hem = [-7, 0, 18]
  for (const { boot, knee, hip } of legs) {
    limb(hip, knee, 8, navy, steel)
    limb(knee, boot, 6, navy, steel)
    limb(boot, offset(boot, 4, 0), 6, ink, '#555366')
    line(offset(boot, 3, -2), offset(boot, 3, 2), 1, amber)
  }
  const arm = ({ shoulder, elbow, hand, side }) => {
    limb(shoulder, elbow, 8, navy, steel)
    limb(elbow, hand, 6, navy, look.band ? '#62c1b5' : steel)
    mark(shoulder, 5, steel)
    line(offset(shoulder, -3, side, 2), offset(shoulder, 2, side, 2), 1.8, amber)
    mark(offset(shoulder, -1, -side, 2), 2.3, rim)
    const cuff = hand.map((v, i) => v + (elbow[i] - v) * 0.34)
    mark(cuff, 3.7, ink)
    mark(cuff, 2.8, amber)
    mark(hand, 4.2, ink)
    mark(hand, 3.1, look.band ? '#37877d' : shade)
    mark(offset(hand, 0.5, -0.45, 1), 2.3, look.band ? '#c6fff2' : skin)
    R(...P(offset(hand, 1, -1, 2)), 2, 1, '#fff6d4')
  }
  const far = arms.filter((a) => depth(a.shoulder) < depth(center))
  far.forEach(arm)
  for (const side of [-1, 1]) {
    const end = offset(hem, -1.5 + side * sway, side * 6)
    limb(offset(center, -1, side * 4), end, 10, navy, steel)
    line(offset(end, 0, -3), offset(end, 0, 3), 2, amber)
  }
  limb(hem, center, 14, navy, steel)
  line(offset(center, 5, 0), [5, 0, 20], 2, ink)
  for (const h of [4, 8, 12]) mark(offset(center, 6, 0, -h), 1.2, amber)
  line([2, -7, 21], [2, 7, 21], 3, ink)
  mark([5, 0, 21], 1.7, amber)
  arms.filter((a) => !far.includes(a)).forEach(arm)
  const neck = offset(center, 0, 0, 3)
  if (look.scarf) {
    const knot = offset(neck, -5, 4)
    for (const side of [-1, 1]) {
      const end = offset(knot, -18 + side * 3, side * 4 + drift, -5 + drift)
      const mid = offset(knot, -8, side * 2 + drift / 2, -6)
      limb(knot, mid, 4, '#ab3826', amber)
      limb(mid, end, 3, '#ab3826', amber)
      mark(end, 1.4, '#ffe7a5')
    }
  }
  limb(offset(neck, 0, -7), offset(neck, 0, 7), 9, look.scarf ? '#b63f24' : ink, amber)
  line(offset(neck, 4, -5), offset(neck, 4, 5), 3, amber)
  // A loose tie and separate locks trail the head through changes in direction.
  function lock(a, b, r, c) {
    for (let i = 0; i <= 8; i++) {
      const t = i / 8
      disc(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.max(0.8, r * (1 - 0.86 * t)), c)
    }
  }
  const [hx, hy] = P(head)
  const tail = offset(head, -12, drift, 1)
  if (look.tail) {
    const tip = P(offset(tail, -9, drift * 1.6, -7))
    lock(P(tail), tip, 6, ink)
    lock(P(tail), tip, 4.5, deep)
    lock(P(offset(tail, -1, 0, 1)), [tip[0], tip[1] - 2], 3, hair)
    mark(offset(head, -10, 0, 1), 3.2, amber)
  }
  if (!tilt) {
    const H = (u, v) => P(offset(head, u * 0.84, v * 0.84))
    disc(hx, hy, 10.2, ink)
    mark(offset(head, 4, 0), 7, shade)
    line(offset(head, 10, -3), offset(head, 10, 3), 2, skin)
    for (const side of [-1, 1]) mark(offset(head, 3, 9.5 * side), 1.6, skin)
    const locks = []
    for (let i = 0; i < 13; i++) {
      const a = (i * 2 * Math.PI) / 13 + 0.1
      const dx = Math.cos(a),
        dy = Math.sin(a)
      const r = look.tufts ? 12 + (i % 3) : 10 + (i % 2) * 1.5
      locks.push([H(dx * 5 - 1, dy * 5), H(dx * r - 1.7, dy * r + 0.7)])
    }
    for (const [a, b] of locks) lock(a, b, 5.6, ink)
    disc(hx, hy, 8.6, deep)
    for (const [a, b] of locks) lock(a, b, 4.6, deep)
    for (const [a, b] of locks) lock([a[0] - 1, a[1] - 1], [b[0] - 0.5, b[1] - 1.8], 3.6, hair)
    disc(hx - 1, hy - 1, 6.6, hair)
    for (let i = -2; i <= 2; i++) {
      const v = i * 3
      lock(H(-4, v * 0.55), H(7 - Math.abs(i) * 2, v - 1), 2.2, deep)
      lock(H(-4, v * 0.55 - 1), H(7 - Math.abs(i) * 2, v - 2), 2, hair)
      lock(H(-3, v * 0.65 - 1), H(1, v - 2), 1.5, hot)
    }
    mark(offset(head, -3, 0), 2, deep)
    return
  }
  // Head remains upright when turning. Local forward determines profile, fringe
  // and which eye is visible. Back-facing poses never show a front-facing mask.
  const side = Math.cos(angle),
    front = Math.sin(angle)
  const profile = Math.abs(side) > 0.68
  const jaw = hx + side * 3
  disc(hx, hy - 1, 11.5, ink)
  disc(hx, hy - 2, 10.4, deep)
  if (front > -0.53) {
    disc(jaw, hy + 3, 9.2, ink)
    disc(jaw, hy + 3, 8.1, shade)
    disc(jaw + side, hy + 4, 7.1, skin)
    R(jaw - 3, hy + 9, 6, 2, '#e39a70')
    const blink = (time + look.phase * 250) % 3110 < 120
    for (const s of [-1, 1]) {
      if (profile && s * side > 0) continue
      const ex = jaw + side * 4 + s * (profile ? 2 : 4)
      R(ex - 2, hy + 1, 5, 2, ink)
      if (!blink) {
        R(ex - 2, hy + 3, 4, 3, '#fffaeb')
        R(ex - 1 + Math.sign(side), hy + 2, 2, 4, ink)
        R(ex - 1 + Math.sign(side), hy + 5, 2, 1, amber)
      }
    }
    R(jaw + side * 5 - 1, hy + 8, 3, 1, '#803c3c')
    disc(hx - Math.sign(side) * 8, hy + 4, 2.6, shade)
    R(hx - Math.sign(side) * 8 - 1, hy + 3, 2, 2, skin)
  }
  const tips = []
  for (let i = 0; i < 11; i++) {
    const a = 2.8 + i * 0.37,
      r = (look.tufts ? 13 : 11) + (i % 3)
    tips.push([
      [hx + Math.cos(a) * 6, hy - 3 + Math.sin(a) * 5],
      [hx + Math.cos(a) * r - side * 2, hy - 2 + Math.sin(a) * r],
    ])
  }
  for (let i = -2; i <= 2; i++) {
    const xx = hx + i * 4
    tips.push([
      [xx, hy - 5],
      [xx + side * 3 - 1, hy + (front < -0.53 ? 10 : 0) + Math.abs(i) * 1.3 + (i % 2 ? 1 : -1)],
    ])
  }
  if (profile)
    tips.push([
      [hx - side * 5, hy - 2],
      [hx - side * 6, hy + 8],
    ])
  for (const [a, b] of tips) lock(a, b, 4.6, ink)
  for (const [a, b] of tips) lock(a, b, 3.7, deep)
  for (const [a, b] of tips) lock([a[0] - 1, a[1] - 1], [b[0], b[1] - 2], 3, hair)
  disc(hx - 1, hy - 6, 6.6, hair)
  for (let i = -2; i <= 1; i++)
    lock([hx - 3 + i * 3, hy - 9 + Math.abs(i)], [hx - 1 + i * 3, hy - 6 + Math.abs(i)], 1.7, hot)
}

// Two overhead pieces share the same reach and footfall timing. The final
// silhouette is drawn on a 24 pixel grid per square, without rotating a bitmap.
export function piecePose(look, angle, time, params = {}) {
  const { stride = 0, step = 0, reach = 0, bend = 0 } = params
  const sway = Math.sin(step) * stride
  const breath = Math.sin(time / 410 + look.phase)
  const arms = [-1, 1].map((side) => {
    const stretch = side === 1 ? reach : -reach * 0.32
    return { side, hand: [6 + 18 * stretch - 6 * side * sway, side * (14 - 12 * Math.max(0, stretch)), 0] }
  })
  return { angle, arms, step, stride, reach, bend, sway, breath }
}

export function drawPiece(c, x, y, look, pose, style, time, role = 'Pawn') {
  const spirit = style === 'C'
  const { angle, arms, sway, step, stride, breath, reach, bend } = pose
  const dx = Math.cos(angle),
    dy = Math.sin(angle)
  const ink = '#150f21',
    light = '#fffae0',
    accent = look.acc
  c.save()
  c.translate(Math.round(x), Math.round(y))
  c.scale(2, 2)
  const { R, disc, seg } = pixels(c)
  const oval = (x, y, w, h, col) => {
    for (let i = -h; i <= h; i++) {
      const r = Math.round(w * Math.sqrt(1 - (i / (h + 0.35)) ** 2))
      R(x - r, y + i, 2 * r + 1, 1, col)
    }
  }
  const dot = (x, y, r, col) => disc(Math.round(x) + 0.5, Math.round(y) + 0.5, r, col)
  const spot = (u, v) => [Math.round(u * dx - v * dy), Math.round(u * dy + v * dx)]
  const beat = Math.abs(Math.sin(step)) * stride
  const lift = Math.round(beat * 2 + breath * 0.56 - bend)
  const [leanX, leanY] = spot(1.5 * reach, 0)
  const hx = leanX,
    hy = leanY - lift - (spirit ? 1 : 3)
  const wind = Math.sin(time / 190 + look.phase) * 1.4
  oval(0, 3, 9, 6, '#110f255e')
  if (style === 'E1' || style === 'E2') {
    const tx = leanX + Math.round(sway),
      ty = leanY - Math.round(3 * beat - bend)
    c.translate(tx, ty)
    boardToken({ R, disc, seg }, tx, ty, look, pose, style === 'E2', role)
  } else if (['D', 'F', 'G'].includes(style)) {
    const shadow = style === 'F',
      doll = style === 'G'
    const midnight = '#090a19'
    const facing = Math.round(dx * 2)
    const behind = dy < -0.58
    const hood = look.tufts ? '#366384' : '#90404b'
    const hem = shadow ? midnight : doll ? '#873443' : hood
    const cx = hx + Math.round(dx),
      cy = hy + Math.round(dy)
    // Cloth, boots and sleeves move separately. All three share a hand anchor.
    if (!doll) {
      for (const sign of [-1, 1]) {
        const [tx, ty] = spot((shadow ? -13 : -10) - stride * 4 + sign * 2, sign * 3 + wind)
        const [mx, my] = spot(-6, sign * 3 - wind * 0.5)
        seg(0, 0, mx, my, ink, 5)
        seg(mx, my, tx, ty, ink, 4)
        seg(0, 0, mx, my, accent, 3)
        seg(mx, my, tx, ty, accent, 2)
      }
    }
    for (const side of [-1, 1]) {
      const u = side * 3 + Math.round(sway * side * 2 * dx),
        v = 7 + Math.round(side * sway * dy * 3)
      oval(u, v, 2, 2, midnight)
      if (!shadow) R(u - 1, v - 1, 3, 2, doll ? '#cc6e51' : '#47405a')
    }
    for (let j = 0; j < 9; j++) {
      const w = shadow ? 5 - Math.floor(j / 4) : 3 + Math.floor(j * 0.55)
      const x = Math.round((sway * j) / 6)
      R(x - w, j - lift - 1, w * 2 + 1, 1, ink)
      if (j !== 8) R(x - w + 1, j - lift - 1, w * 2 - 1, 1, hem)
      if (j === 6 && !shadow) R(x - w + 1, j - lift - 1, w * 2 - 1, 1, accent)
    }
    for (const arm of arms) {
      const [u, v] = spot(arm.hand[0] / 2, arm.hand[1] / 2)
      const [sx, sy] = spot(0, arm.side * 3)
      seg(sx, sy + 1 - lift, u, v, midnight, shadow ? 4 : 6)
      if (!shadow) seg(sx, sy + 1 - lift, u, v, hem, 4)
      dot(u, v, shadow ? 1 : 1.6, doll ? light : accent)
    }
    if (shadow) {
      // A single streak and a bright collar cut across the shadow.
      R(-5, 3 - lift, 11, 2, accent)
      if (look.tail) {
        const [tx, ty] = spot(-10, wind - 1)
        seg(cx, cy, tx, ty - 2, midnight, 5)
        dot(tx, ty - 2, 2, accent)
      }
      oval(cx, cy, 6, 6, midnight)
      for (let j = -2; j <= 2; j++) {
        const length = (j % 2 === 0 ? 6 : 8) + (look.tufts ? 1 : 0)
        seg(cx + j * 2, cy - 2, cx + j * 3 - 2, cy - length + Math.abs(j), midnight, 2)
      }
      seg(cx - 5, cy - 4, cx, cy - 6, look.hair, 2)
      seg(cx - 5, cy - 3, cx - 6, cy, look.hair, 1)
      if (!behind) {
        R(cx + facing - 3, cy + 1, 7, 1, accent)
        R(cx + facing + (dx > 0 ? 1 : -2), cy, 2, 2, light)
      }
      R(0, 4 - lift, 1, 1, accent)
    } else if (doll) {
      // Porcelain face, paired red markings and an alternate horn shape.
      const red = look.tufts ? '#226178' : '#c32b37'
      const porcelain = behind ? look.hair : light
      for (const side of [-1, 1]) {
        const ex = cx + side * 5
        for (let j = 0; j < 6; j++) {
          const w = look.tufts ? 2 : Math.floor(j / 2)
          R(ex - w, cy - 10 + j, w * 2 + 1, 1, ink)
          if (w > 0 && j > 0) R(ex - w + 1, cy - 10 + j, w * 2 - 1, 1, porcelain)
        }
        R(ex, cy - 7, 1, 3, red)
        R(cx + side * 8, cy, 1, 5, accent)
        dot(cx + side * 8, cy + 5, 1.5, red)
      }
      oval(cx, cy, 8, 7, ink)
      oval(cx, cy, 7, 6, behind ? look.hair2 : '#d69a71')
      oval(cx, cy - 1, 7, 5, porcelain)
      oval(cx, cy + 2, 5, 3, porcelain)
      if (!behind) {
        const u = cx + Math.round(dx * 1.6)
        for (const side of [-1, 1]) {
          const a = u + side * 3
          R(a - 1, cy, 3, 1, ink)
          R(a + side, cy - 1, 1, 1, ink)
          R(a, cy + 2, 2, 1, red)
          R(a, cy - 4, 1, 2, red)
        }
        R(u - 1, cy - 5, 3, 1, red)
        R(u, cy - 4, 1, 2, red)
        R(u - 1, cy + 2, 2, 1, ink)
      } else R(cx - 4, cy, 9, 1, red)
      dot(cx, cy + 6, 1.6, accent)
    } else {
      // Rounded hood, dark aperture and two points of light.
      const peak = look.tufts ? 3 : -3
      seg(cx, cy - 3, cx + peak, cy - 8, ink, 5)
      seg(cx, cy - 3, cx + peak, cy - 8, hood, 3)
      oval(cx, cy, 8, 7, ink)
      oval(cx, cy, 7, 6, hood)
      R(cx - 4, cy - 5, 7, 1, accent)
      if (!behind) {
        const u = cx + facing
        oval(u, cy + 1, 5, 4, midnight)
        for (const side of [-1, 1]) {
          R(u + side * 2, cy, 1, 3, accent)
          R(u + side * 2, cy, 1, 2, light)
        }
      } else R(cx, cy - 4, 1, 9, '#170c2355')
      R(cx - 3, cy + 6, 7, 1, accent)
      dot(cx, cy + 7, 1.5, light)
    }
  } else if (spirit) {
    // Inky core with a trailing, split pennant. The tip lags behind a stride.
    for (const side of [-1, 1]) {
      const tip = spot(-11 - side * 2 - 3 * stride, side * 3 + wind)
      const mid = spot(-6, side * 3)
      seg(...mid, ...tip, ink, 5)
      seg(...mid, ...tip, accent, 3)
      dot(...tip, 1, light)
    }
    oval(hx, hy, 8, 8, ink)
    oval(hx, hy, 7, 7, accent)
    oval(hx, hy, 6, 6, '#142339')
    oval(hx, hy, 5, 5, '#091122')
    const [u, v] = spot(7.5, 0)
    dot(hx + u, hy + v, 2, ink)
    dot(hx + u, hy + v, 1.5, light)
    const [ex, ey] = spot(2.4, 0)
    for (const s of [-1, 1]) {
      const px = hx + ex + s * 2,
        py = hy + ey
      R(px - 1, py - 1, 2, 3, accent)
      R(px - 1, py - 1, 2, 2, light)
    }
    if (Math.abs(reach) > 0.2) {
      const palm = spot(arms[1].hand[0] / 2, arms[1].hand[1] / 2)
      dot(...palm, 2, accent)
      dot(...palm, 1, light)
    }
    if (look.tufts)
      for (const side of [-1, 1]) {
        R(hx + side * 5 - 1, hy - 8, 3, 3, accent)
        R(hx + side * 6, hy - 9, 1, 2, light)
      }
  } else {
    // Short boots, a coat cut in one shape, then a cap with a small face window.
    for (const side of [-1, 1]) {
      const bx = side * 3 + side * 2 * sway * dx,
        by = 1 + side * 3 * sway * dy
      oval(bx, by + 6, 2, 2, ink)
      R(bx - 1, by + 5, 3, 2, look.cloth2)
    }
    if (look.scarf) {
      const tail = spot(-9 - 3 * stride, wind - 2)
      seg(0, 2, ...tail, ink, 5)
      seg(0, 2, ...tail, accent, 3)
    }
    oval(0, 3 - lift, 6, 4, ink)
    oval(0, 3 - lift, 5, 3, look.cloth2)
    R(-2, 3 - lift, 5, 4, look.cloth)
    R(0, 5 - lift, 1, 1, accent)
    R(-5, 2 - lift, 11, 2, accent)
    for (const arm of arms) {
      const [u, v] = spot(arm.hand[0] / 2, arm.hand[1] / 2)
      const active = arm.side === 1 && Math.abs(reach) > 0.12
      if (!active && v < 0) continue
      const start = spot(1, arm.side * 4)
      seg(start[0], start[1] + 2 - lift, u, v, ink, 5)
      seg(start[0], start[1] + 2 - lift, u, v, look.cloth2, 3)
      dot(u, v, 2.2, ink)
      dot(u, v, 1.45, look.skin)
    }
    if (look.tail) {
      const [tx, ty] = spot(-6, wind * 0.6)
      oval(hx + tx, hy + ty - 2, 3, 3, ink)
      oval(hx + tx, hy + ty - 2, 2, 2, look.hair)
      R(hx + tx - 1, hy + ty - 3, 2, 1, accent)
    }
    oval(hx, hy, 7, 6, ink)
    oval(hx, hy, 6, 5, look.hair2)
    oval(hx, hy - 1, 6, 4, look.hair)
    if (look.tufts)
      for (const i of [-5, -1, 3]) {
        R(hx + i, hy - 6, 3, 3, ink)
        R(hx + i + 1, hy - 7, 1, 2, ink)
        R(hx + i + 1, hy - 5, 2, 3, look.hair)
      }
    R(hx - 4, hy - 3, 3, 1, '#fff6c5ad')
    R(hx, hy - 4, 2, 1, '#fff6c581')
    if (dy > -0.55) {
      const fx = hx + Math.round(dx * 2),
        fy = hy + Math.round(dy) + 1
      oval(fx, fy, 4, 2, look.skin)
      R(fx - 3, fy - 2, 7, 1, look.hair)
      R(fx - 1, fy - 2, 2, 2, look.hair)
      for (const side of [-1, 1]) {
        R(fx + side * 2, fy, 1, 2, ink)
        R(fx + side * 3, fy + 1, 1, 1, '#eb916b')
      }
      if (look.band) R(fx - 4, fy - 1, 9, 1, look.cloth)
    } else R(hx - 3, hy + 3, 7, 1, look.hair)
  }
  c.restore()
}

// Study pieces use a common 24px footprint. Role marks are visual only.
// Keep the emblem upright. A moving bead on its rim carries heading.
export const pieceMarks = ['Pawn', 'Rook', 'Bishop', 'Knight', 'King']
function chessMark({ R, disc, seg }, role, ivory, dark) {
  const row = (y, half) => R(-half, y, half * 2 + 1, 1, ivory)
  if (role === 'Pawn') {
    disc(0.5, -3, 3.1, ivory)
    row(0, 3)
    for (let i = 1; i <= 4; i++) row(i, i < 3 ? 1 : i - 1)
  } else if (role === 'Rook') {
    for (const x of [-4, -1, 2]) R(x, -5, 2, 3, ivory)
    R(-4, -3, 8, 2, ivory)
    R(-3, 0, 6, 4, ivory)
    R(-1, 1, 2, 3, dark)
    row(4, 4)
  } else if (role === 'Bishop') {
    row(-6, 0)
    for (let i = 0; i < 7; i++) row(i - 5, [1, 2, 3, 3, 3, 2, 1][i])
    seg(0, -2, 3, -5, dark)
    row(2, 3)
    row(4, 3)
  } else if (role === 'Knight') {
    // Muzzle faces left, leaving a cutout under the jaw.
    const runs = [
      [-2, -2],
      [-2, 1],
      [-3, 2],
      [-3, 3],
      [-4, 3],
      [-5, 4],
      [-5, 4],
      [-4, 4],
      [0, 4],
      [-2, 4],
      [-3, 4],
    ]
    runs.forEach(([a, b], i) => R(a, i - 6, b - a + 1, 1, ivory))
    R(-2, -3, 1, 1, dark)
    seg(-2, 1, 0, -1, dark)
    seg(1, -4, 3, 0, dark)
    R(-4, 0, 1, 1, dark)
  } else {
    R(0, -7, 1, 5, ivory)
    row(-6, 1)
    for (const x of [-4, 0, 4]) disc(x + 0.5, -1.5, 1.45, ivory)
    for (let i = 0; i < 5; i++) row(i - 1, i < 3 ? 4 : 3)
    row(4, 3)
  }
  row(6, 4)
}

// Compact ink strokes for 歩, 飛, 角, 桂 and 王, independent of installed fonts.
function sealMark({ R, seg }, role, color) {
  const h = (x, y, w) => R(x, y, w, 1, color)
  const v = (x, y, n) => R(x, y, 1, n, color)
  const line = (x, y, u, w) => seg(x, y, u, w, color)
  if (role === 'Pawn') {
    v(0, -5, 5)
    v(-3, -3, 3)
    h(0, -4, 4)
    h(-5, -1, 11)
    v(0, 0, 4)
    h(-1, 3, 2)
    line(-2, 1, -5, 3)
    line(2, 0, 5, 2)
    line(3, 2, -1, 5)
    h(-4, 6, 3)
  } else if (role === 'Rook') {
    h(-5, -5, 8)
    v(2, -4, 2)
    line(2, -2, 5, 0)
    line(4, -3, 5, -4)
    h(4, -2, 2)
    v(-1, -4, 11)
    line(-3, -3, -5, -2)
    v(-3, -2, 6)
    line(-3, 4, -5, 6)
    h(-5, 1, 9)
    v(3, 2, 3)
    line(3, 4, 5, 6)
    line(4, 3, 5, 2)
    h(4, 4, 2)
  } else if (role === 'Bishop') {
    line(-2, -5, -5, -2)
    h(-3, -4, 6)
    line(2, -4, 0, -2)
    for (const y of [-2, 1, 4]) h(-4, y, 9)
    v(-4, -2, 7)
    line(-4, 5, -5, 6)
    v(0, -2, 6)
    v(4, -2, 9)
    h(3, 6, 2)
  } else if (role === 'Knight') {
    v(-3, -5, 12)
    h(-5, -2, 4)
    line(-3, -1, -5, 3)
    line(-3, 0, -1, 2)
    v(2, -5, 6)
    v(2, 2, 5)
    h(0, -3, 5)
    h(-1, 0, 7)
    h(0, 3, 5)
    h(-1, 6, 7)
  } else {
    R(-5, -4, 11, 2, color)
    R(-4, 0, 9, 2, color)
    R(-6, 5, 13, 2, color)
    R(-1, -3, 2, 9, color)
  }
}

function boardToken(brush, x, y, look, pose, seal, role) {
  const { R, disc } = brush
  const dark = '#211626',
    ivory = '#fff4cd'
  const { angle, reach } = pose
  const facing = (r) => [Math.round(r * Math.cos(angle)), Math.round(r * Math.sin(angle))]
  const circle = (r, col) => disc(0.5, 0.5, r, col)
  if (seal) {
    for (let j = -11; j <= 10; j++) {
      const w = j < -7 ? (11 + j) * 2 : j < 1 ? 8 : 9
      R(-w, j, 2 * w + 1, 1, dark)
      if (j > -11 && j < 10) R(-w + 1, j, w * 2 - 1, 1, j > 7 ? '#874431' : '#c67844')
      if (j > -10 && j < 8) R(-w + 2, j, w * 2 - 3, 1, j < -6 ? ivory : '#ffe0a2')
    }
    // Matching pawns still carry their own lacquer and knot.
    for (const side of [-1, 1]) {
      R(side * 7, -7, 1, 8, look.acc)
      R(side * 8, 1, 1, 8, look.acc)
    }
    R(-8, 7, 17, 1, dark)
    R(-8, 8, 17, 2, look.acc)
    if (look.tufts) R(-6, -6, 13, 13, look.acc + '55')
    R(-1, -9, 3, 2, '#cb4033')
    sealMark(brush, role, role === 'King' ? '#ae252d' : dark)
  } else {
    circle(10.7, dark)
    circle(9.4, look.acc)
    circle(8.2, '#141426')
    chessMark(brush, role, role === 'King' ? '#ffcc67' : ivory, '#141426')
  }
  for (const x of look.tufts ? [-4, 4] : [0]) {
    const y = 8
    R(x - 2, y - 1, 5, 4, dark)
    R(x - 1, y, 3, 2, look.acc)
  }
  const [fx, fy] = facing(seal ? 11 : 10)
  disc(fx + 0.5, fy + 0.5, 2.3, dark)
  disc(fx + 0.5, fy + 0.5, 1.55, ivory)
  if (Math.abs(reach) > 0.2) {
    const [u, v] = pose.arms[1].hand
    const tx = (u * Math.cos(angle) - v * Math.sin(angle)) / 2 - x,
      ty = (u * Math.sin(angle) + v * Math.cos(angle)) / 2 - y
    if (Math.hypot(tx, ty) < 9) return
    disc(tx + 0.5, ty + 0.5, 2, look.acc)
    R(tx, ty, 1, 1, ivory)
  }
}

// Platform 04 • see CAST-ART.md for the pixel contract and reference checks.
export function platformArt() {
  // Private art study. All its performers, movement and effects are local to this page.

  const W = 440,
    H = 282,
    tau = 2 * Math.PI
  const { sin, cos, round, abs, max, min } = Math
  const paper = '#ffefcc',
    dark = '#121123',
    red = '#e54436',
    gold = '#ffc15a'
  const school = ['#343952', '#17182d']
  const uniform = { outfit: school, collar: true, buttons: true }
  const flesh = '#f6bd8e'
  const human = (motionSeed, name, role, signature, note, accent, hair, cut, details = {}) => ({
    motionSeed,
    name,
    role,
    signature,
    note,
    accent,
    hair,
    cut,
    skin: flesh,
    kind: 'human',
    ...details,
  })
  const beast = (motionSeed, name, role, signature, note, accent, kind, move) => ({
    motionSeed,
    name,
    role,
    signature,
    note,
    accent,
    kind,
    move,
  })
  const cast = [
    human(
      0,
      'Aki',
      'Student',
      'Phlogiston · Flame Shot',
      'A fist-sized flame leaves the hand. Its bright core stays visible as the trail fades.',
      '#ff8644',
      ['#f16a32', '#943025'],
      'knot',
      { ...uniform, band: true, fx: 'flameShot', sourced: true },
    ),
    human(
      1,
      'Avery',
      'Student',
      'Black Pitch · Pour',
      'Thick black pitch pours from the hand and pools across the tiles.',
      '#63e9df',
      ['#fff6e4', '#b2aabd'],
      'crop',
      { ...uniform, wrap: true, fx: 'pour', sourced: true },
    ),
    human(
      2,
      'Violet',
      'Student',
      'Bloodhound · Trail',
      'A faint glowing line traces the path of someone who passed through.',
      '#ee83bd',
      ['#553a6c', '#2c2147'],
      'tails',
      { ...uniform, long: true, skin: '#b87454', fx: 'trail', sourced: true },
    ),
    human(
      3,
      'Kido',
      'Instructor',
      'Still frame',
      'A cream overcoat over the school blacks. Four corners snap shut around a patch of floor.',
      '#ffd178',
      ['#403641', '#211c30'],
      'part',
      { outfit: ['#e6c99d', '#ac7f66'], glasses: true, long: true, fx: 'frame' },
    ),
    human(
      4,
      'Fumi',
      'Commuter',
      'Missed connection',
      'A silver bun and a plum cardigan. She pulls her shopping bag closer as the clock appears.',
      '#f4aace',
      ['#dbd4c7', '#96898c'],
      'knot',
      { outfit: ['#a65373', '#643049'], bag: true, glasses: true, fx: 'clock' },
    ),
    human(
      5,
      'Jun',
      'Station staff',
      'Last train',
      'A peaked cap, white gloves and a signal paddle. An ordinary gesture draws the eye without a supernatural effect.',
      '#f45847',
      ['#373449', '#171628'],
      'cap',
      { outfit: ['#416187', '#233553'], wrap: true, fx: 'signal' },
    ),
    human(
      6,
      'Kaya',
      'Curse user',
      'Redirection',
      'A courier in a yellow rain shell. A line of arrows turns sharply across the platform.',
      '#ffe04a',
      ['#2b3441', '#1b1930'],
      'bob',
      { outfit: ['#ffbc36', '#a64c1d'], bag: true, skin: '#c4805c', fx: 'arrows' },
    ),
    human(
      7,
      'Iori',
      'Curse user',
      'Unspooling',
      'A long teal coat and an uneven fringe. A thread pulls two hollow doubles out of the sleeve.',
      '#50f2c4',
      ['#a55275', '#562348'],
      'sweep',
      { outfit: ['#267478', '#143642'], long: true, fx: 'echo' },
    ),
    human(
      8,
      'Reed',
      'Cultist',
      'Paper chorus',
      'A pleated white mask and red sash identify the group. Three paper slips fan out from the sleeve.',
      '#ff634a',
      ['#432531', '#1e1825'],
      'bob',
      { outfit: ['#973b35', '#511928'], mask: 'strip', long: true, fx: 'papers' },
    ),
    human(
      9,
      'Bell',
      'Cult leader',
      'Votive circle',
      'A second mask, a ceremonial cord and a circle of beads carry the same motif into a larger silhouette.',
      '#ffbe48',
      ['#322133', '#1a1521'],
      'fan',
      { outfit: ['#f2dec2', '#bd8152'], mask: 'sun', long: true, fx: 'beads' },
    ),
    beast(
      10,
      'Fare Eater',
      'Minor curse',
      'Ticket punch',
      'A punched ticket on six scuttling legs. Its jaws bite a row of holes into the floor.',
      '#ff9158',
      'ticket',
      'scuttle',
    ),
    beast(
      11,
      'Blue Hour',
      'Floating curse',
      'Static bloom',
      'A cluster of independently blinking eyes trails live wires. A spiral of static expands around it.',
      '#60f6e7',
      'float',
      'drift',
    ),
    beast(
      12,
      'Lost Property',
      'Unique curse',
      'Unclaimed',
      'A heap of luggage carried by oversized hands. The cases spring open and spit out loose tags.',
      '#ed789a',
      'case',
      'lurch',
    ),
    beast(
      13,
      'The Underpass',
      'Unique curse',
      'Blind spot',
      'A shadow trapped in the paving. Eyes surface along the cracks before the entire shadow peels away.',
      '#cf93ff',
      'rift',
      'spill',
    ),
    beast(
      14,
      'Fold',
      'Shikigami',
      'Paper molt',
      'A folded white fox with a red binding. Paper slips flutter out from the tails.',
      '#ff6952',
      'fox',
      'bound',
    ),
  ]
  const seats = [
    [71, 76],
    [145, 71],
    [217, 80],
    [290, 70],
    [364, 80],
    [70, 145],
    [142, 151],
    [218, 141],
    [289, 151],
    [366, 145],
    [71, 221],
    [145, 216],
    [218, 224],
    [293, 218],
    [369, 222],
  ]
  const modes = ['Full color', 'Ink & paper']
  const brush = (ctx) => {
    const { R, seg, ringPx, disc } = pixels(ctx)
    const oval = (x, y, w, h, col) => {
      w = round(w)
      h = round(h)
      for (let j = -h; j <= h; j++) {
        const d = round(w * Math.sqrt(1 - (j / (h + 0.25)) ** 2))
        R(x - d, y + j, 2 * d + 1, 1, col)
      }
    }
    const box = (x, y, w, h, c, b) => {
      R(x, y, w, h, c)
      R(x + 1, y + 1, w - 2, h - 2, b)
    }
    const kite = (x, y, r, col) => {
      for (let i = -r; i <= r; i++) R(x - r + abs(i), y + i, 2 * (r - abs(i)) + 1, 1, col)
    }
    const glow = (x, y, r, color, amount = 1) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, color)
      g.addColorStop(1, color + '00')
      ctx.save()
      ctx.globalAlpha = amount
      ctx.globalCompositeOperation = 'screen'
      R(x - r, y - r, 2 * r, 2 * r, g)
      ctx.restore()
    }
    return { R, seg, ringPx, disc, oval, box, kite, glow }
  }
  function platform(ink) {
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const c = canvas.getContext('2d'),
      { R, seg, box, oval, glow } = brush(c)
    let seed = 182
    const rand = (n) => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % n
    const floor = ink
      ? ['#dcc699', '#e0ca9f', '#dfc89b', '#dbc59b']
      : ['#444358', '#48465b', '#45455a', '#444559']
    const line = ink ? '#a18c6e' : '#303144',
      metal = ink ? '#75634d' : '#79849a',
      rim = ink ? '#c0ab81' : '#a1b2bf'
    const yellow = ink ? '#ae4930' : '#e3ab4f'
    R(0, 0, W, H, line)
    for (let y = 21; y < H; y += 20)
      for (let x = 0; x < W; x += 20) {
        R(x, y, 19, 19, floor[rand(4)])
        R(x, y, 19, 1, '#ffffff0d')
        for (let i = 0; i < 6; i++)
          R(x + rand(16), y + rand(18), 1 + rand(3), 1, rand(3) ? '#140c2010' : '#fff3cc16')
      }
    // Rails, sleepers, warning strip and inset platform lights.
    R(0, 0, W, 27, dark)
    for (let x = -7; x < W; x += 14) {
      R(x, 0, 7, 26, '#483644')
      R(x + 1, 0, 1, 26, '#67494a')
      for (let y of [5, 18]) box(x + 1, y - 2, 5, 6, dark, metal)
    }
    for (let y of [4, 17]) {
      R(0, y, W, 4, '#242337')
      R(0, y + 1, W, 2, metal)
      R(0, y + 1, W, 1, rim)
    }
    R(0, 26, W, 4, line)
    R(0, 27, W, 1, paper)
    R(0, 33, W, 7, yellow)
    for (let x = 0; x < W; x += 4)
      for (let j of [34, 37]) {
        R(x, j, 2, 2, '#522b355e')
        R(x, j, 2, 1, '#ffe4959c')
      }
    for (let x = 15; x < W; x += 81) {
      R(x, 24, 32, 2, red)
      R(x + 2, 24, 24, 1, '#ffa976')
      if (!ink) glow(x + 14, 24, 18, red, 0.38)
      for (const d of [0, 6, 12]) for (let i of [-1, 1]) seg(x + 40 + d, 31, x + 43 + d, 31 + i * 2, paper)
    }
    // Painted queue markings and drain covers.
    for (let x = 26; x < W; x += 76) {
      for (let j = 0; j < 5; j++) R(x, 43 + j * 4, 1, 2, '#fff1ca68')
      R(x, 63, 7, 1, '#fff1ca68')
    }
    for (let y of [108, 184, 253]) {
      for (let x = 35; x < 411; x += 10) R(x, y, 6, 1, ink ? '#bba57e' : '#56566b')
      for (let x of [17, 408]) {
        box(x, y - 4, 14, 9, dark, line)
        for (let i = 2; i < 13; i += 3) R(x + i, y - 3, 1, 6, metal)
      }
    }
    const plant = (x, y) => {
      oval(x + 3, y + 4, 12, 10, '#100c2377')
      box(x - 9, y - 9, 18, 18, dark, metal)
      for (let i = 0; i < 13; i++) {
        const a = i * 2.4,
          r = 11 - i * 0.45,
          u = x + r * cos(a),
          v = y + r * sin(a)
        seg(x, y, u, v, dark, 6)
        seg(x, y, u, v, ink ? '#5c5842' : ['#26726a', '#488660', '#2a6457'][i % 3], 4)
        seg(x, y, u, v, ink ? '#ae925d' : '#7db369')
      }
    }
    for (let x of [-4, 417]) {
      plant(x + 13, 58)
      plant(x + 13, 237)
      for (let y of [75, 190]) {
        box(x, y, 27, 31, dark, line)
        for (let j = 0; j < 3; j++) {
          box(x + 2, y + 2 + 9 * j, 23, 9, dark, ink ? '#987855' : '#34637b')
          R(x + 3, y + 3 + 9 * j, 21, 1, rim)
        }
      }
      for (let j = 0; j < 2; j++) {
        const y = 121 + 29 * j
        box(x, y, 29, 28, dark, j ? metal : red)
        box(x + 3, y + 3, 23, 16, dark, line)
        for (let i = 0; i < 5; i++)
          for (let z = 0; z < 2; z++)
            R(x + 5 + 4 * i, y + 5 + 7 * z, 3, 5, [paper, red, rim, yellow][rand(4)])
        R(x + 5, y + 22, 12, 2, dark)
        R(x + 21, y + 21, 4, 2, paper)
      }
    }
    for (let x of [94, 241, 340]) {
      R(x, 263, 10, 2, yellow)
      seg(x + 1, 263, x + 4, 260, yellow)
      seg(x + 1, 264, x + 4, 267, yellow)
      R(x + 15, 263, 15, 2, yellow)
    }
    for (let x of [38, 181, 393]) {
      box(x, 260, 16, 28, dark, metal)
      R(x + 1, 261, 14, 2, rim)
      R(x + 3, 265, 10, 17, line)
    }
    if (!ink) {
      for (let x of [31, 220, 409]) glow(x, 67, 98, '#6385ba', 0.26)
      for (let x of [14, 425]) glow(x, 148, 77, '#ff5642', 0.3)
      glow(220, 264, 135, '#6863b9', 0.21)
    } else for (let i = 0; i < 2900; i++) R(rand(W), rand(H), 1, 1, '#48261f16')
    return canvas
  }

  function person(b, p, t, ink, walk, act, face) {
    const { R, oval, seg, box, kite } = b
    const accent = ink ? red : p.accent
    const [fill, shade] = ink ? (p.buttons || p.long ? ['#37303a', dark] : [paper, '#856957']) : p.outfit
    const skin = ink && p.skin === flesh ? paper : p.skin
    const [hair, deep] = ink
      ? ['crop', 'knot'].includes(p.cut)
        ? [paper, '#8a705b']
        : ['#342831', dark]
      : p.hair
    // Standing shoulders stay level. Only the upper body lifts on a step.
    const bounce = -round(abs(walk))
    const x = round(act * face),
      y = bounce - 7
    const edge = ink ? '#251a1b' : dark
    for (const d of [-1, 1]) {
      const u = d * 3 + round(d * walk * 2),
        v = 12 + round(walk * d * 2)
      // Connect each boot to the hem through the whole walk cycle.
      seg(d * 3, 7 + bounce, u, v, edge, 5)
      seg(d * 3, 7 + bounce, u, v, shade, 3)
      box(u - 2, v - 1, 5, 5, edge, shade)
      R(u - 1, v + 2, 3, 1, p.mask ? red : paper)
      const a = d * 7 + round(d * act * 4),
        h = bounce + 7 + round(walk * d * 2 - 7 * act * (d === face ? 1 : 0.25))
      seg(d * 5, bounce + 1, a, h, edge, 6)
      seg(d * 5, bounce + 1, a, h, fill, 4)
      if (p.collar) R(d * 6 - 1, bounce + 2, 3, 1, '#606888')
      box(a - 2, h - 1, 5, 5, edge, p.wrap ? paper : skin)
      if (p.wrap || p.band) R(a - 2, h - 2, 5, 2, p.wrap ? paper : accent)
      if (p.bag && d === -1) {
        const j = a - 3 + round(walk * 2 + act * 4)
        box(j, h + 2, 8, 8, edge, paper)
        R(j + 2, h + 4, 4, 2, accent)
      }
    }
    const len = p.long ? 13 : 10
    for (let j = 0; j < len; j++) {
      const w = 5 + (p.long ? Math.floor(j / 4) : 0),
        u = round(walk * j * 0.15)
      R(u - w, j + bounce, w * 2 + 1, 1, edge)
      if (j < len - 1) R(u - w + 1, j + bounce, w * 2 - 1, 1, j > len - 4 ? shade : fill)
      if (j > 7) R(u, j + bounce, 1, 1, edge)
    }
    if (p.buttons) {
      R(1, bounce + 2, 1, 6, edge)

      R(-5, bounce + 6, 3, 1, accent)
    } else if (p.mask) {
      R(-6, bounce + 5, 13, 2, red)
      R(-3, bounce + 7, 2, 4, red)
      kite(0, 6 + bounce, 1, gold)
    } else {
      seg(-4, bounce, 1, bounce + 6, edge, 2)
      seg(4, bounce, 1, bounce + 6, edge, 2)
      R(0, bounce + 4, 1, 4, accent)
    }
    if (p.collar) {
      box(-7, bounce - 1, 15, 5, edge, fill)
      R(-6, bounce + 1, 13, 1, '#858ca9')
      R(3, bounce + 2, 2, 1, gold)
    }
    if (p.cut === 'knot') {
      oval(x - 3, y - 7, 4, 4, edge)
      oval(x - 3, y - 7, 3, 3, hair)
      R(x - 5, y - 7, 3, 1, paper)
      R(x - 5, y - 5, 6, 1, accent)
    }
    if (p.cut === 'fan')
      for (let i = -4; i <= 4; i++) {
        const u = i * 2,
          v = y - 11 + abs(i)
        seg(x, y, u, v, dark, 3)
        seg(x, y, u, v, gold)
        R(u - 1, v, 2, 2, red)
      }
    if (p.cut === 'tails' || p.cut === 'bob')
      for (let d of [-1, 1]) {
        const u = x + d * 7,
          j = p.cut === 'tails' ? 8 : 4
        const v = u + round(sin(t * 3) * 1.5 + d * j * 0.35)
        seg(u, y - 1, v, y + j, edge, 6)
        seg(u, y - 1, v, y + j, hair, 4)
        R(u - 2, y, 4, 2, p.cut === 'tails' ? accent : deep)
      }
    oval(x, y, 7, 7, edge)
    oval(x, y - 1, 6, 6, deep)
    const fx = x + face,
      fy = y + 2
    oval(fx, fy, 5, 4, edge)
    oval(fx, fy, 5, 3, skin)
    if (ink) R(fx - 4, fy - 2, 9, 1, '#926858')
    for (const d of [-1, 1]) {
      const u = fx + d * 2
      R(u, fy, 1, sin(t * 2) < -0.986 ? 1 : 2, dark)
      if (p.skin !== '#f6bd8e') R(u + d, fy, 1, 1, paper)
      if (p.glasses) box(u - 2, fy - 1, 5, 3, edge, ink ? '#827463' : '#536184')
    }
    oval(x, y - 3, 6, 4, hair)
    if (p.cut === 'crop' || p.cut === 'sweep') {
      for (const color of [edge, hair])
        for (let i = -3; i <= 3; i++) {
          const u = x + 2 * i,
            v = y - 9 + abs(i)
          seg(u, y - 3, u + 2, v + (color === edge ? 0 : 1), color, color === edge ? 3 : 2)
        }
    }
    for (let i = -2; i <= 2; i++) {
      const n = p.cut === 'sweep' ? 4 - i : p.cut === 'part' ? abs(i) + 1 : 2 + abs((i + 1) % 2)
      R(x + i * 2 - 1, y - 3, 2, n, hair)
    }
    R(x - 5, y - 5, 4, 1, '#fff6da77')
    R(x, y - 6, 2, 1, '#fff6da80')
    if (ink) {
      seg(-4, bounce + 3, 5, bounce + 5, p.buttons ? red : dark, 2)
      if (p.mask) R(3, bounce, 2, 9, red)
    }
    if (p.collar) {
      R(3, bounce + 5, 2, 1, gold)
      R(3, bounce + 7, 2, 1, gold)
    }
    if (p.cut === 'cap') {
      box(x - 8, y - 6, 17, 7, dark, fill)
      R(x - 8, y - 2, 17, 2, gold)
      R(x - 6, y, 13, 1, dark)
      kite(x, y - 4, 1, paper)
    }
    if (p.mask) {
      const sun = p.mask === 'sun'
      if (sun) oval(fx, fy - 2, 8, 7, dark)
      if (sun) oval(fx, fy - 2, 7, 6, paper)
      else box(fx - 5, fy - 7, 11, 12, dark, paper)
      for (let d of [-1, 1]) {
        R(fx + d * 3 - 1, fy - 1, 3, 1, dark)
        R(fx + d * 3, fy, 1, 3, red)
      }
      if (sun) {
        kite(fx, fy - 5, 3, red)
        kite(fx, fy - 5, 1, gold)
      } else R(fx, fy - 6, 1, 6, red)
      R(fx - 1, fy + 2, 3, 1, dark)
    }
  }
  function monster(b, p, t, ink, walk, a) {
    const { R, seg, oval, box, kite, ringPx } = b
    const color = ink ? red : p.accent
    const hide = ink ? '#403034' : '#362644'
    const eye = (u, v, size = 3, delay = 0) => {
      const h = sin(t * 2.7 + delay) < -0.93 ? 0 : Math.ceil(size * 0.65)
      oval(u, v, size + 1, h + 1, dark)
      oval(u, v, size, h, paper)
      if (h) oval(u + round(sin(t + delay)), v, Math.ceil(size / 3), h, color)
      R(u + round(sin(t + delay)), v - h, 1, 2 * h + 1, dark)
    }
    if (p.kind === 'ticket') {
      for (let d of [-1, 1])
        for (let j = -1; j <= 1; j++) {
          const u = d * (11 + round(sin(j * 3 + t * 9) * 1.7)),
            v = j * 6
          seg(d * 4, 0, u, v - 3, dark, 3)
          seg(u, v - 3, u + 2 * d, v + 2, dark, 2)
          R(u, v - 4, 2, 2, color)
        }
      const y = round(walk)
      box(-8, y - 6, 17, 12, dark, color)
      R(-6, y - 5, 12, 2, paper)
      for (let i = -6; i <= 6; i += 3) R(i, y + 3, 1, 2, dark)
      eye(0, y, 4)
      for (let d of [-1, 1]) seg(d * 5, y + 6, d * (2 + round(a * 3)), y + 9, dark, 3)
    } else if (p.kind === 'float') {
      const y = round(2 * sin(t * 3)) - 4
      for (let i = -2; i <= 2; i++) {
        let u = i * 3,
          v = y + 3
        for (let k = 1; k <= 5; k++) {
          const j = i * 3 + round(sin(t * 4 + k * 0.8 + i) * k * 0.8),
            w = v + 3
          seg(u, v, j, w, dark, 2)
          seg(u, v, j, w, color)
          u = j
          v = w
        }
        kite(u, v, 1, paper)
      }
      oval(0, y, 11, 9, dark)
      oval(0, y - 1, 10, 7, ink ? hide : '#205269')
      for (let i = 0; i < 5; i++) {
        const q = (i * tau) / 5 + t * 0.45
        eye(round(10 * cos(q)), y + round(7 * sin(q)), 2, i)
      }
      eye(0, y, 5)
    } else if (p.kind === 'case') {
      const lift = round(-a * 7 - 2 * abs(walk))
      for (const d of [-1, 1]) {
        const x = d * (16 + round(a * 5)),
          y = 9 + round(3 * d * walk)
        seg(d * 6, 0, x, -3, dark, 7)
        seg(x, -3, x, y, dark, 6)
        seg(x, -3, x, y, hide, 4)
        oval(x, y, 5, 4, dark)
        oval(x, y, 4, 3, '#b87682')
        for (let j = -1; j <= 1; j++) {
          R(x + j * 3 - 1, y + 2, 3, 5, dark)
          R(x + j * 3, y + 2, 1, 4, paper)
        }
      }
      box(-12, -6, 25, 17, dark, '#754458')
      box(-10, -4, 21, 12, dark, hide)
      for (let j = -8; j <= 8; j += 4) {
        R(j, -3, 2, 4, paper)
        R(j + 1, 4, 2, 3, paper)
      }
      box(-5, lift - 15, 10, 6, dark, color)
      box(-11, lift - 12, 23, 10, dark, ink ? '#655044' : '#a86056')
      for (let d of [-1, 1]) R(d * 7 - 1, lift - 11, 3, 8, '#371d32')
      eye(0, lift - 7, 4)
      R(6, lift - 4, 5, 7, paper)
      R(8, lift - 3, 1, 4, red)
    } else if (p.kind === 'rift') {
      // The shadow stays attached to the station even as the eye rises.
      if (a > 0) {
        oval(0, 3, 17, 6, '#0a0718bd')
        for (let j = -2; j <= 2; j++) {
          const u = round(j * 7 + a * 6),
            v = round(-a * (20 - abs(j) * 4))
          seg(j * 5, 2, u, v, dark, 4)
          seg(u, v, u - 3, v - 3, dark, 2)
          if (a > 0.6) eye(u, v, 2, j)
        }
      }
      for (let i = 0; i < 12; i++) {
        const q = i * 2.4 + t * 0.14
        const r = 14 + 5 * sin(t * 2 + i) + 10 * a
        const u = round(r * cos(q)),
          v = round(r * 0.65 * sin(q))
        seg(0, 0, u, v, dark, 5)
        seg(u, v, u + round(6 * cos(q + 0.8)), v + round(5 * sin(q + 0.8)), dark, 2)
        if (i % 3 === 0) eye(u, v, 2, i)
      }
      const ux = round(5 * a),
        uy = round(-11 * a)
      oval(ux, uy, 12, 8, dark)
      for (let j = -6; j <= 6; j++) R(ux - 9 + abs(j), uy + j, 19 - 2 * abs(j), 1, color)
      eye(ux, uy, 7)
    } else {
      for (let i = -2; i <= 2; i++) {
        const u = i * 7 + round(sin(t * 4 + i) * 2),
          v = -11 + abs(i) * 3 - round(a * 4)
        seg(0, 3, u, v, dark, 7)
        seg(0, 3, u, v, paper, 5)
        kite(u, v, 2, red)
      }
      for (const d of [-1, 1]) {
        box(d * 4 - 1, 7 + round(walk * d * 2), 3, 6, dark, paper)
        for (let j = 0; j < 7; j++) {
          const u = 8 * d
          R(u - round(j / 2), j - 9, j + 1, 1, dark)
          if (j > 1) R(u - round(j / 2) + 1, j - 9, j - 1, 1, red)
        }
      }
      for (let j = 0; j < 13; j++) {
        const w = 10 - round(abs(j - 4) * 0.95)
        R(-w, j - 4, w * 2 + 1, 1, dark)
        R(-w + 1, j - 4, w * 2 - 1, 1, paper)
      }
      for (let d of [-1, 1]) {
        seg(d * 6, 0, d * 3, 2, dark, 2)
        R(d * 6 - 1, 3, 3, 1, red)
      }
      kite(0, -2, 2, red)
      R(-1, 6, 3, 2, dark)
    }
  }

  function signature(b, p, t, q, face, ink) {
    const { R, seg, box, kite, ringPx, oval, glow } = b
    const fx = p.fx || p.kind,
      color = ink ? red : p.accent
    const r = round(14 + q * 21)
    const line = (x, y, u, v, w = 2) => {
      seg(x, y, u, v, dark, w + 2)
      seg(x, y, u, v, color, w)
    }
    const slip = (x, y) => {
      box(x - 3, y - 5, 7, 11, dark, paper)
      R(x - 1, y - 3, 3, 2, red)
      R(x, y, 1, 4, red)
    }
    if (fx === 'clock') {
      box(11, -21, 14, 14, dark, paper)
      seg(18, -14, 18, -19, dark)
      seg(18, -14, 22, -12, red)
      return
    }
    if (fx === 'signal') {
      line(9, 2, 17, -14, 2)
      oval(17, -14, 6, 6, dark)
      oval(17, -14, 5, 5, red)
      R(14, -15, 7, 2, paper)
      return
    }
    if (!ink) glow(0, 0, 40, color, 0.42 * sin(Math.PI * q))
    if (fx === 'beads' || fx === 'float') {
      ringPx(0, 0, r, color)
      for (let j = 0; j < 10; j++) {
        const theta = t * 0.003 + (j * tau) / 10,
          u = round(r * cos(theta)),
          v = round(r * sin(theta))
        if (fx === 'float')
          line(u, v, round((r - 8) * cos(theta + 0.7)), round((r - 8) * sin(theta + 0.7)), 1)
        kite(u, v, fx === 'beads' ? 3 : 1, dark)
        kite(u, v, fx === 'beads' ? 2 : 1, j % 2 ? paper : color)
      }
    } else if (fx === 'frame') {
      for (let d of [-1, 1])
        for (let e of [-1, 1]) {
          const u = 39 - r * 0.6
          line(d * u, e * u, d * (u - 10), e * u)
          line(d * u, e * u, d * u, e * (u - 10))
        }
    } else if (fx === 'echo') {
      const shift = round((1 - (1 - q) ** 3) * 21) * -face
      line(shift, 0, 0, 2, 1)
      for (let j of [1, 0.55]) {
        const u = shift * j,
          v = round(-7 * j)
        ringPx(u, v - 4, 7, color)
        for (const d of [-1, 1]) {
          seg(u + d * 5, v, u + d * 8, v + 10, color)
          seg(u + d * 8, v + 10, u, v + 10, color)
          R(u + 2 * d, v - 4, 1, 2, paper)
          seg(u + d * 5, v, u + d * 9, v + round(sin(q * 5 + j) * 6), color)
        }
      }
    } else if (fx === 'trail') {
      let x = -7,
        y = 15
      for (let j = 1; j <= round(48 * q); j++) {
        const u = round(-7 + j * 0.91),
          v = round(15 + 3 * sin(j * 0.22) - max(0, j - 26) * 1.48)
        seg(x, y, u, v, color + '88', 3)
        seg(x, y, u, v, paper)
        if (j % 10 === 0) kite(u, v, 2, color)
        x = u
        y = v
      }
      kite(x, y, 2, paper)
    } else if (fx === 'papers' || fx === 'case' || fx === 'fox') {
      for (let j = -1; j <= 1; j++) slip(round(j * r * 0.74), round(-r + abs(j) * 7 + 3 * sin(t * 0.01 + j)))
    } else if (fx === 'ticket') {
      for (let j = 0; j < 5 * q; j++) oval(-23 + 10 * j, 15, 3, 3, dark)
    } else if (fx === 'arrows') {
      for (let j = 0; j < 6 * q; j++) {
        const x = j < 3 ? 17 : 17 - (j - 2) * 10,
          y = j < 3 ? 7 - j * 10 : -19
        for (let d of [-1, 1])
          if (j < 3) line(x + d * 4, y, x, y - 5)
          else line(x, y + 4 * d, x - 5, y)
      }
    } else if (fx === 'flameShot') {
      const x = face * (10 + round(26 * max(0, q - 0.23))),
        y = round(4 - 7 * sin(q * 2.5))
      if (!ink) glow(x, y, 14, color, 0.8)
      for (let j = 0; j < 5; j++) {
        const v = y + round((j - 2) * 1.4)
        seg(
          x,
          v,
          x - face * round(3 + q * (11 + (j % 2) * 4)),
          v + round(sin(t * 0.02 + j) * 2),
          j % 2 ? color : red,
          2,
        )
      }
      oval(x, y, 5, 4, color)
      oval(x + face, y, 3, 3, gold)
      kite(x + face, y, 2, paper)
    } else if (fx === 'pour') {
      const spread = round(12 * min(1, q * 1.6)),
        x = face * 16
      for (let i = 0; i < 8; i++) {
        const u = x + round(spread * cos(i * 2.4)),
          v = 10 + round(spread * 0.46 * sin(i * 2.4))
        oval(u, v, 2 + round(spread * 0.32), 1 + round(spread * 0.21), '#070618')
      }
      seg(face * 10, 3, x, 10, dark, 6)
      seg(face * 10, 2, x, 10, '#080719', 4)
      for (let i = 0; i < 3; i++) R(x + round(cos(t * 0.003 + i) * spread * 0.7), 8 + i * 2, 3, 1, '#9495b2')
    }
  }
  function figure(c, index, mode, time, action) {
    const p = cast[index],
      b = brush(c),
      ink = mode === 1
    const t = time * 0.001 + p.motionSeed * 2.749
    const phase = (time % 2950) / 2950,
      q = min(1, max(0, (phase - 0.12) / 0.62))
    const use = action === 'Signature',
      a = use ? sin(Math.PI * q) : 0
    const walking = action === 'Move',
      stride = walking ? sin(time * 0.012) : 0
    const speed = walking ? sin(time * 0.0027) : 0
    const face = (walking ? cos(time * 0.0027) : cos(p.motionSeed * 2.7)) > 0 ? 1 : -1
    const bob =
      p.move === 'bound'
        ? abs(stride) * 5
        : p.move === 'drift'
          ? sin(t * 2) * 3
          : p.move === 'lurch'
            ? stride * 2
            : 0
    const x = round(speed * 14 + face * a * 2),
      y = round(-bob + abs(speed) * 3)
    if (ink) {
      // Off-register print shadow, with loose strokes trailing a moving piece.
      for (let j = 0; j < 6; j++) {
        const u = round(x - face * (8 + j + abs(stride) * 9))
        b.seg(u, 6 + (j % 3), x + j - 4, 6 - (j % 4), j % 2 ? red : dark)
        b.R(u + (j % 2), 4 - (j % 3), 1, 2, dark)
      }
    }
    c.save()
    c.translate(x, y)
    b.oval(1, 7, 13, 6, ink ? '#4e332c39' : '#14102668')
    if (ink) {
      for (let j = 0; j < 8; j++) {
        const v = round(sin(t * 2 + j) * 3)
        b.seg(-15 + j * 3, 8 + v, -7 + j * 3, 7 + v, dark + '58')
        b.R(j * 5 - 19, 7 + v, 1, 1, red)
      }
    }
    if (a > 0.01) {
      c.save()
      c.globalAlpha = min(1, a * 3)
      signature(b, p, time, q, face, ink)
      c.restore()
    }
    if (p.kind === 'human') person(b, p, t, ink, stride, a, face)
    else monster(b, p, t, ink, stride, a)
    c.restore()
  }

  return { W, H, dark, cast, seats, modes, brush, platform, figure }
}

// Annex field test. Local coordinates here are native 22px map pixels.
// A record has visual traits only. No sheet stats, private lore or inferred ranks.
export const fieldStyles = [
  'Pocket',
  'Stride',
  'Compass',
  'Overhead',
  'Spirit',
  'Miniature',
  'Silhouette',
  'Chess',
]
export function fieldCast() {
  const { cast } = platformArt()
  function player(name, hair, accent, cut, extra = {}) {
    return { name, hair, accent, cut, skin: '#f7c79d', coat: '#333952', ...extra }
  }
  const group = [
    ...cast
      .slice(0, 3)
      .map((p) => player(p.name, p.hair, p.accent, p.cut, { skin: p.skin, long: p.long, wrap: p.wrap })),
    player('Student 04', ['#f9c662', '#ad683d'], '#f9d458', 'part'),
    player('Student 05', ['#364668', '#171727'], '#78a1ff', 'bob', { long: true }),
    player('Student 06', ['#a53543', '#5e243c'], '#ff5f64', 'crop'),
    player('Student 07', ['#afc4d4', '#576489'], '#ad98fc', 'bob'),
    player('Student 08', ['#76644c', '#382e31'], '#a8d654', 'knot', { skin: '#ab6948' }),
    player('Student 09', ['#212335', '#111121'], '#f0e9c0', 'part', { wrap: true }),
    player('Student 10', ['#805445', '#432d39'], '#fc9bc8', 'crop'),
    player('Mission staff', ['#645054', '#302233'], '#ffd595', 'knot', {
      npc: true,
      coat: '#98553e',
      skin: '#ad684a',
    }),
    player('Instructor', ['#93415c', '#392532'], '#efb940', 'bob', {
      npc: true,
      coat: '#3c796a',
      goggles: true,
    }),
    player('Medic', ['#383545', '#161526'], '#65dfbb', 'part', { npc: true, coat: '#e7dec8', long: true }),
  ]
  return group
}

export function fieldAvatar(c, p, style, angle, time, { stride = 0, ready = 0, extend = 0, pocketPose } = {}) {
  const { R, seg, disc } = pixels(c)
  const { cos, sin, round, abs } = Math
  const dx = cos(angle),
    dy = sin(angle)
  const ink = '#0d0c1c',
    white = '#fff5dc',
    gold = '#ffc454',
    a = p.accent
  const [hair, shade] = p.hair
  const pos = (front, side) => [round(front * dx - side * dy), round(front * dy + side * dx)]
  const spot = (x, y, r, color) => disc(round(x) + 0.5, round(y) + 0.5, r, color)
  const dot = (x, y, r, col) => {
    spot(x, y, r + 1, ink)
    spot(x, y, r, col)
  }
  const diamond = (x, y, r, color) => {
    for (let i = -r; i <= r; i++) R(x - r + abs(i), y + i, 1 + 2 * (r - abs(i)), 1, color)
  }
  const bob = round(abs(stride) * 1.2)
  const flicker = sin(time * 0.007)
  const forward = (n) => pos(n, 0)
  const maxClamp = (value, r) => Math.min(r, Math.max(-r, value))
  const push = round(extend * 2)
  const hx = round(dx * push),
    hy = round(dy * push)
  if (style === 'Pocket' || style === 'Stride' || style === 'Compass') {
    fieldSprite(c, p, style, angle, time, stride, ready, extend, style === 'Pocket' ? pocketPose : undefined)
    return
  }
  disc(0.5, 3, 7, '#08081968')
  if (style === 'Chess') {
    const y = -bob
    c.save()
    c.translate(0, y)
    spot(0, 0, 9.4, ink)
    spot(0, 0, 8.5, a)
    spot(0, 0, 7.4, '#19172d')
    chessMark({ R, seg, disc }, p.npc ? 'Rook' : 'Pawn', white, ink)
    R(-3, 5, 7, 1, '#19172d')
    if (ready) for (const d of [-1, 1]) R(6 * d - 1, -1, 2, 3, a)
    const [u, v] = forward(8)
    dot(u, v, 1.35, white)
    c.restore()
    return
  }
  if (style === 'Spirit') {
    const y = round(sin(time * 0.003))
    for (const s of [-1, 1]) {
      const [u, v] = pos(-8 + ready * 3, s * 3 + flicker)
      seg(0, y, u, v, ink, 4)
      seg(0, y, u, v, a, 2)
    }
    spot(0, y, 7.4, ink)
    spot(0, y, 6.2, a)
    spot(0, y, 5, '#111329')
    const [u, v] = forward(1.7)
    for (const s of [-1, 1]) R(u + s * 2 - (dx > 0 ? 1 : 0), v + y - 1, 2, ready ? 2 : 3, white)
    if (p.npc) diamond(0, y - 5, 2, gold)
    else if (p.cut === 'knot') dot(-4, y - 6, 1.5, hair)
    else if (p.cut === 'tails' || p.cut === 'crop') for (const d of [-1, 1]) R(d * 4 - 1, y - 7, 2, 2, hair)
    if (ready) for (const s of [-1, 1]) dot(...pos(4 + extend * 4, s * 6), 1, a)
    return
  }
  if (style === 'Overhead') {
    // Rotate the footprint, sleeves, shoulders, hair part and brow independently.
    for (const side of [-1, 1]) {
      const foot = pos(side * (stride * 3 + ready * 2) - 3, side * 3)
      dot(...foot, 1.65, '#3e425b')
    }
    const left = pos(-1, -4),
      right = pos(-1, 4)
    seg(...left, ...right, ink, 8)
    seg(...left, ...right, p.coat, 6)
    for (const d of [-1, 1]) {
      const shoulder = pos(-1, d * 4)
      const hand = pos(2 - d * stride * 2 + ready * 3 + extend * (d > 0 ? 3 : -2), d * (6 - ready * 2))
      seg(...shoulder, ...hand, ink, 5)
      seg(...shoulder, ...hand, p.coat, 3)
      dot(...hand, 1.1, p.wrap ? white : p.skin)
    }
    const [u, v] = pos(-4, 0)
    if (p.cut === 'knot') dot(...pos(-6, -2), 1.9, hair)
    if (p.cut === 'tails' || p.cut === 'bob')
      for (const d of [-1, 1]) {
        const tip = pos(p.cut === 'tails' ? -6 : -4, d * 4 + stride)
        seg(u, v, ...tip, ink, 4)
        seg(u, v, ...tip, hair, 2)
      }
    dot(hx, hy, 3.8, shade)
    spot(hx, hy, 3.2, hair)
    const rim = (f, s) => {
      const [x, y] = pos(f, s)
      return [x + hx, y + hy]
    }
    seg(...rim(2.8, -2), ...rim(2.8, 2), p.goggles ? gold : p.skin, 2)
    seg(...rim(-2, -2), ...rim(1, -2), '#fff2c4a1')
    if (p.cut === 'crop') for (const d of [-2, 0, 2]) seg(...rim(0, d), ...rim(-4, d + 1), hair, 2)
    if (p.cut === 'part') seg(...rim(-2, 0), ...rim(2, 0), ink)
    seg(...pos(-4, -2), ...pos(-4, 2), a, 2)
    if (p.npc) R(u - 1, v - 1, 2, 2, gold)
    return
  }
  // The two miniature treatments keep the feet planted under the same center.
  const slim = style === 'Silhouette',
    body = slim ? ink : p.coat
  const headY = -4 - bob + ready,
    wide = slim ? 3 : 4
  const rear = dy < -0.45,
    side = round(dx)
  for (const d of [-1, 1]) {
    const u = d * (2 + ready) + round(d * stride * 2 * dx),
      v = 7 + round(d * stride * dy)
    seg(d, 2, u, v, ink, 3)
    R(u - 1, v, 3, 2, ink)
    R(u - 1, v, 2, 1, slim ? a : '#b2a2a8')
    const elbow = d * (wide + 1)
    const f = ready ? 3 : 1
    const tx = maxClamp(round(elbow + dx * (f - d * stride + extend * 3)), extend > 0 ? 11 : 8),
      ty = round(4 + dy * f + d * stride - ready * 2)
    seg(d * 2, 0, tx, ty, ink, slim ? 3 : 4)
    seg(d * 2, 0, tx, ty, body, 2)
    dot(tx, ty, 1, slim ? a : p.wrap ? white : p.skin)
  }
  const len = p.long ? 8 : 6
  R(-3, -1, 7, len + 1, ink)
  R(-2, 0, 5, len - 1, body)
  R(-3, 0, 7, 1, a)
  if (!rear) for (let j of [2, 4]) R(1, j, 1, 1, slim ? a : gold)
  if (p.cut === 'knot') dot(-2, headY - 3, 1.6, hair)
  if (p.cut === 'tails' || p.cut === 'bob')
    for (const d of [-1, 1]) {
      const h = headY + (p.cut === 'tails' ? 5 : 3)
      seg(d * 3, headY, d * 5 + round(stride), h, ink, 3)
      seg(d * 3, headY, d * 5 + round(stride), h, hair)
    }
  dot(0, headY, wide - 0.25, slim ? ink : shade)
  spot(0, headY - 1, wide - 0.75, slim ? ink : hair)
  if (p.cut === 'crop') for (let j of [-2, 0, 2]) R(j, headY - 4, 2, 3, slim ? a : hair)
  if (!rear) {
    const x = side,
      y = headY + 1
    if (slim) {
      R(x - 2, y, 5, 1, a)
      R(x + side, y, 1, 1, white)
    } else {
      R(x - 2, y - 1, 5, 3, p.skin)
      for (const d of [-1, 1]) R(x + d, y, 1, 1, p.goggles ? gold : ink)
      R(x - 1, y - 1, 1, 1, hair)
    }
  }
  if (slim) {
    seg(-3, headY, -1, headY - 3, hair, 2)
    seg(-1, headY - 3, 2, headY - 3, a)
    if (ready) seg(-2, 1, -5, round(4 + flicker), a, 2)
  } else {
    R(-2, headY - 2, 3, 1, '#fff4cf90')
    R(-2, headY + 4, 5, 1, a)
  }
}

// Field-only sprites. Composite the costume before outlining so a one-pixel
// joint never disappears into a double border. No rotated or scaled canvases.
const fieldInk = '#141121'
const fieldTones = new Map()
function fieldPalette(p) {
  const key = [p.hair, p.skin, p.coat, p.accent, p.wrap].join('/')
  if (!fieldTones.has(key)) {
    const tint = (hex, n) => {
      const rgb = [1, 3, 5].map((i) => Math.min(255, Math.max(0, parseInt(hex.slice(i, i + 2), 16) + n)))
      return 'rgb(' + rgb.join(',') + ')'
    }
    fieldTones.set(key, {
      i: fieldInk,
      p: '#28243d',
      w: '#fff6dc',
      g: '#ffcc6e',
      b: '#86899e',
      h: p.hair[0],
      s: p.hair[1],
      l: tint(p.hair[0], 51),
      a: p.accent,
      f: p.skin,
      r: tint(p.skin, -38),
      m: p.wrap ? '#fff5de' : p.skin,
      j: p.coat,
      v: tint(p.coat, -21),
      u: tint(p.coat, 33),
    })
  }
  return fieldTones.get(key)
}

function fieldSprite(c, p, style, theta, time, stride, ready, extend, pose) {
  const palette = fieldPalette(p)
  const { round, cos, sin, abs, PI } = Math
  const { R, disc } = pixels(c)
  const plane = new Array(32 * 32)
  const at = (x, y) => 32 * (16 + round(y)) + 16 + round(x)
  const rect = (x, y, w, h, col) => {
    for (let j = 0; j < h; j++) {
      const start = at(x, y + j)
      plane.fill(col, start, start + w)
    }
  }
  const line = (x, y, u, v, w, col) => {
    const n = Math.max(1, abs(round(u) - round(x)), abs(round(v) - round(y)))
    for (let i = 0; i <= n; i++)
      rect(x + ((u - x) * i) / n - (w >> 1), y + ((v - y) * i) / n - (w >> 1), w, w, col)
  }
  const stamp = (x, y, rows, dir = 1) => {
    for (const [j, row] of rows.entries()) {
      for (let i = 0; i < row.length; i++) if (row[i] !== '.') plane[at(x + i * dir, y + j)] = row[i]
    }
  }
  const overhead = style === 'Compass'
  if (overhead) {
    disc(0.5, 2, 7.2, '#0808197a')
    // Sample oriented shapes back onto the cell's integer lattice. Eight
    // directions keep the fringe, collar and shoulders still between steps.
    const angle = (round((theta * 4) / PI) * PI) / 4,
      dx = cos(angle),
      dy = sin(angle)
    const local = (side, front) => [round(dy * side + dx * front), round(dy * front - dx * side)]
    const pattern = (front, rows, side = 0) => {
      const w = (rows[0].length - 1) / 2
      const [cx, cy] = local(side, front + (rows.length - 1) / 2)
      const radius = Math.ceil(Math.hypot(w + 0.5, rows.length / 2)) + 1
      for (let y = cy - radius; y <= cy + radius; y++)
        for (let x = cx - radius; x <= cx + radius; x++) {
          const color = rows[round(dx * x + dy * y - front)]?.[round(dy * x - dx * y - side + w)]
          if (color && color !== '.') plane[at(x, y)] = color
        }
    }
    for (const d of [-1, 1]) {
      const foot = local(d * (2 + ready), -5 + d * (stride * 3 + ready * 2))
      line(...foot, ...local(d * 2, -2), 3, 'i')
      rect(foot[0] - 1, foot[1], 2, 1, 'b')
    }
    pattern(-6, ['..vvvvv..', '.vjjjjjv.', 'uuuaaaauu', 'ujjjjjjju', 'jjjjjjjjj', 'vvvvvvvvv'])
    for (const d of [-1, 1]) {
      const arm = local(d * 4, -2)
      const swing = d === 1 ? extend : -extend * 0.4
      const palm = local(d * (6 - ready * 2 - swing * 3), 2 + ready * 3 + 5 * swing - stride * d * 2)
      const elbow = local(d * 6, -1 + ready + 2 * swing)
      line(...arm, ...elbow, 3, 'u')
      line(...elbow, ...palm, 3, 'j')
      line(...elbow, ...palm, 1, 'u')
      rect(palm[0] - 1, palm[1] - 1, 3, 3, 'i')
      rect(palm[0] - 1, palm[1] - 1, 2, 2, 'm')
    }
    if (p.npc) pattern(-5, ['ggggg', '.vvv.'])
    const n = round(extend)
    if (p.cut === 'tails' || p.cut === 'bob')
      for (const d of [-1, 1]) {
        const tip = local(d * 4 + stride, p.cut === 'tails' ? -7 : -4)
        line(...local(d * 3, -1), ...tip, 3, 's')
        line(...local(d * 3, -2), ...tip, 1, 'h')
        if (p.cut === 'tails') pattern(-4, ['aaa'], d * 4)
      }
    pattern(n - 4, [
      '..iiiii..',
      '.ishhhsi.',
      'ishhhhhsi',
      'ishhhhhhi',
      'ishhhhhhi',
      'ishhhhhhi',
      'isfhhhfri',
      '.irfffri.',
      '..iiiii..',
    ])
    pattern(n - 3, ['.ll.hh.', 'lhhhhhh', 'hhhshhh'])
    if (p.cut === 'part') pattern(n - 2, ['..sh.', '..sh.', '.sh..', 'sh...', 'h....'])
    if (p.cut === 'crop') pattern(n - 5, ['.h..h..', '.hhhhh.', 'hhlhhhl', 'hlhhhhh'])
    if (p.cut === 'knot') pattern(n - 7, ['.iii.', 'ishhi', 'ilhhi', 'ishsi', '.aaa.'], -1)
    if (p.goggles) pattern(n + 3, ['ggigg'])
    else pattern(n + 3, ['ifffi'])
    // Draw the edge of each shoulder tab after the hair, so both survive
    // diagonal sampling even for dark hair against the uniform.
    for (const d of [-1, 1]) pattern(-3, ['.a.', 'aaa', 'aaa'], d * 5)
  } else {
    const tall = style === 'Stride'
    const dir = cos(theta) < 0 ? -1 : 1
    const profile = abs(cos(theta)) > 0.91
    const rear = sin(theta) < -0.38
    const quarter = !profile && abs(cos(theta)) > 0.38
    const run = round(stride * (tall ? 3 : 2))
    const rise = abs(stride) > 0.62 ? 1 : 0
    const sway = tall ? round(sin(time * 0.005) * 0.64) : 0
    const lean = profile ? dir * (ready + round(extend * 1.5)) : quarter ? dir : 0
    const y = -9 - rise + ready
    const chin = y + (tall ? 9 : 10)
    const jacket = chin + 1
    const x = lean + (rear && quarter ? dir : 0) + (tall && profile && abs(stride) > 0.5 ? dir : 0)
    const flip = (u, v, rows) => stamp(x + u * dir, v, rows, dir)
    const sides = [-1, 1]
    if (!pose?.airborne) {
      disc(0.5, 8, 2, '#08081980')
      R(-5, 7, 11, 2, '#08081974')
      R(-3, 9, 7, 1, '#08081974')
    }
    for (const d of sides) {
      const toe = profile
        ? d * (ready * 2 + (run || 1))
        : d * (2 + ready) + (quarter ? dir * round((d * run) / 2) : 0)
      const sole = (tall ? 9 : 8) - (profile ? (d * stride < -0.4 ? 1 : 0) : round(d * stride))
      line(d, 4, toe, sole - 1, tall ? 2 : 3, 'p')
      rect(toe - 1, sole - 1, 3, 2, 'i')
      rect(toe - 1 + (profile && dir > 0 ? 1 : 0), sole - 1, 2, 1, 'b')
    }
    // Far sleeve sits behind the jacket. The near one crosses it in profile.
    const arm = (d) => {
      if (d === 1 && pose?.hand) {
        const [u,v] = pose.hand
        const elbow = round(u * .48)
        const bend = round((jacket + v) / 2) + 1
        line(x,jacket,elbow,bend,3,'v')
        line(elbow,bend,u,v,3,'j')
        line(elbow,bend-1,u,v-1,1,'u')
        rect(u-dir-1,v-1,2,3,'a')
        rect(u-1,v-1,2,2,'m')
        return
      }
      const front = d === 1,
        sign = profile ? dir : d * dir
      const swing = front ? extend : -extend * 0.35
      const handX = profile
        ? dir * ((front ? 3 : -2) + ready * (front ? 3 : 2) + round(swing * 5 - d * run))
        : sign * (4 + ready) + round(cos(theta) * swing * 5)
      const handY =
        jacket + 2 + (tall ? 1 : 0) - ready + round(sin(theta) * swing * 5 + (profile ? 0 : run * d * 0.55))
      const elbow = profile ? dir * (front ? 2 : -2) : sign * 4
      line(x + (profile ? 0 : sign * 2), jacket, elbow, jacket + 1, 3, 'v')
      line(elbow, jacket + 1, handX, handY, 3, 'j')
      line(elbow, jacket, handX, handY - 1, 1, 'u')
      rect(handX - 1, handY - 1, 2, 1, 'a')
      rect(handX - 1, handY, 2, 2, 'm')
    }
    if ((profile && !ready && extend <= 0 && !pose?.hand) || rear) arm(1)
    if (rear) arm(-1)
    const length = (p.long ? 6 : 4) - ready
    rect(-2, jacket, 5, length, 'v')
    rect(-2, jacket, 4, length - 1, 'j')
    if (p.long) rect(-3, jacket + length - 1, 7, 1, 'v')
    rect(-2, jacket, 1, length - 2, 'u')
    if (!rear) {
      rect(dir, jacket, 1, 4, 'v')
      for (const v of [1, 3]) rect(dir, jacket + v, 1, 1, 'g')
    } else {
      rect(-1, jacket + 1, 3, 1, 'u')
      rect(0, jacket + 2, 1, 1, 'a')
    }
    if (p.cut === 'tails' || p.cut === 'bob') {
      for (const d of profile ? [-dir] : sides) {
        const tip = x + d * (p.cut === 'tails' ? 6 : 4) + (tall ? round(stride) : 0)
        line(x + d * 4, chin - 4, tip, chin + (p.cut === 'tails' ? 2 + sway : 1), 3, 's')
        line(x + d * 4, chin - 4, tip, chin, 1, 'h')
        if (p.cut === 'tails') rect(x + d * 5 - 1, chin - 4, 3, 1, 'a')
      }
    }
    // Same modular cut and jacket, with a larger head on the shorter figure.
    const wide = !tall
    if (wide)
      flip(-5, y + 2, [
        '.hhhhhhhhh.',
        'hhhhhhhhhhh',
        'shhhhhhhhhs',
        'shhhhhhhhhs',
        'sshhhhhhhss',
        'sshhhhhhhss',
        '.shhhhhhhss',
      ])
    flip(-4, y, [
      '..hhhhh..',
      '.hhhhhhh.',
      'hhhhhhhhh',
      'hhhhhhhhh',
      'shhhhhhhs',
      'shhhhhhhs',
      'sshhhhhss',
      'ssshhhsss',
      '.sssssss.',
    ])
    if (rear) {
      flip(-3, chin - 2, ['shshhss', '.ssiss.', '..rrr..'])
      if (p.cut === 'part') flip(0, y + 2, ['s', 's', 'h', 's'])
    } else {
      const off = quarter ? 1 : 0
      if (profile) {
        flip(-1, chin - 5, ['hhhhh.', 'hhfffr', 'rfffff', 'rfffff', 'sffffr', '.rrrr.'])
        flip(2, chin - 3, [p.goggles ? 'gg' : '.i', p.goggles ? 'gg' : '.i'])
        flip(-2, chin - 4, ['hhh', 'shh', 'ss.'])
      } else {
        flip(-3 + off, chin - 5, ['rfffffr', 'fffffff', 'fffffff', 'fffffff', 'rfffffr', '.rrrrr.'])
        flip(-2 + off, chin - 3, p.goggles ? ['ggigg', 'gg.gg'] : ['i...i', 'i...i'])
        flip(
          -3 + off,
          chin - 5,
          p.cut === 'part'
            ? ['hhfffhh', 'h.....h']
            : p.cut === 'crop'
              ? ['hhfhfhh', '.......']
              : ['hhhhhhh', 'h.h..hh'],
        )
      }
    }
    if (p.cut === 'crop') flip(-4, y - 1, ['.h..h..h.', 'hhhhhhhhh', '.hlhhhhhh'])
    if (p.cut === 'part') flip(-3, y + 1, ['hhshhhh', 'hhhshhh', 'hhhshhh', 'hh..shh'])
    flip(-3, y + 2, ['ll.hhh', 'h.hhhh'])
    if (p.cut === 'knot') flip(-7, y, ['.shhs', 'shlhh', 'shhhs', '.ssa.'])
    if (p.cut === 'bob') flip(-4, y + 3, ['lhhhhhlhh', 'hshhhshhh'])
    if (tall) {
      // Longer swept fringe and a higher collar frame the narrower face.
      flip(-5, y + 1, ['...hhh.....', '.hlhhhhhh..', 'hhhhhshhhhh', '.hhsh.hh.h.', '..h.h......'])
      if (profile) flip(-5, chin - 5, ['.shhhh', 'shhhsh', '..shs.', '...h..'])
      if (!rear) flip(0, chin - 2, profile ? ['..w.'] : ['.w...'])
    }
    if (!rear) {
      arm(-1)
      if (!profile || ready || extend > 0) arm(1)
    }
    if (tall) {
      const trail = profile ? -dir : -1
      const tip = trail * (6 + rise)
      line(x, jacket, trail * 4, jacket + 1, 2, 'a')
      line(trail * 4, jacket + 1, tip, jacket + (profile ? 0 : 2) + sway, 2, 'a')
      rect(tip - 1, jacket + (profile ? 0 : 2) + sway, 2, 1, 'g')
    }
    rect(x - 3, jacket - 1, 7, 1, 'i')
    rect(x - 2, jacket - 1, 5, 1, 'a')
    if (p.npc) rect(x + 1, jacket, 2, 2, 'w')
    if (pose?.hand && !rear) arm(1)
    if (pose?.speaking && profile) flip(3, chin - 1, ['ii'])
    if (pose?.blink && profile) flip(3, chin - 3, ['ff', 'ii'])
  }
  // Merge contiguous pixels to keep the board and all preview buttons cheap.
  for (let y = -14; y <= 14; y++) {
    let previous,
      start = -14
    for (let x = -14; x <= 15; x++) {
      const i = at(x, y)
      const col = plane[i] || (plane[i - 1] || plane[i + 1] || plane[i - 32] || plane[i + 32] ? 'i' : null)
      if (previous !== col) {
        if (previous) R(start, y, x - start, 1, palette[previous])
        previous = col
        start = x
      }
    }
  }
}
