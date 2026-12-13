// Working grid is 40 pixels to a standing human. All poses share the same head stamps.
const sprite = document.createElement('canvas')
sprite.width = 112
sprite.height = 96
const pen = sprite.getContext('2d', { willReadFrequently: true })
const mask = { name: 'Curse', hair: ['#ecdbc2', '#a77980'], accent: '#ff3c57', coat: '#452540' }
const haircuts = {
  Avery: [
    '.....l...l......',
    '..l.lh..lh...l..',
    '..hlhhllhh.lhh..',
    'llhhhhhhhhhhlhl.',
    '.lhhllllhhhhhhhl',
    'lhhhlhhhhhhhlhh.',
    '.hhhhhhlhhhhhhhh',
    'shhhhhhshhhshhh.',
    '.shhshhfsfffsfh.',
    '.sshhshfffffff..',
    '..sshsfrfffffr..',
    '...sshfrfffffr..',
    '....ss.rrrrrr...',
    '.........rrr....',
  ],
  Medic: [
    '.....vvvvvv.....',
    '...vvhhhhhvv....',
    '..vhhhhhhhhhv...',
    '.vhhllhhhlhhhv..',
    '.hhhlhhhshllhhv.',
    'vhhhhhhshhhshhh.',
    'shhhhhshhhsfshh.',
    'shhhhshhhsfffsh.',
    '.shhshhhfffffff.',
    '.shhsshfrfffffr.',
    '..shhsffrfffffr.',
    '...ssshrffffff..',
    '....ss..rrrrrr..',
    '..........rr....',
  ],
  Curse: [
    '..s......hh.....',
    '..hs....hhh..h..',
    '..shh..hhhs.hh..',
    '..shhhhhhhhhhs..',
    '...sshhhhhhhhhh.',
    '..shhsshhsshhshh',
    '..shhiiiiiiiiii.',
    '...shiaaaahiiiaa',
    '...sshiiiiiiish.',
    '....ssiaaaaiiiaa',
    '......siiiiiiih.',
    '.....shsahhhaah.',
    '......sshiiiii..',
    '.......shhihhh..',
    '........sihih...',
  ],
}
function stamp(p, x, y) {
  const colors = {
    h: p.hair[0],
    s: p.hair[1],
    l: p === medic ? '#827896' : '#ffffff',
    v: '#5e576c',
    f: p.skin,
    r: '#c47962',
    i: ink,
    a: p.accent,
  }
  haircuts[p.name].forEach((row, j) =>
    [...row].forEach((v, i) => {
      if (v !== '.') pixel(x + i - 8, y + j - 7, 1, 1, colors[v])
    }),
  )
  if (p !== mask) {
    // Same near and far eye spacing throughout. Two dark upright marks even at board scale.
    pixel(x - 1, y + 2, 9, 3, p.skin)
    pixel(x + 1, y + 5, 6, 1, '#cc866b')
    for (const d of [0, 5]) {
      pixel(x + d, y + 2, 2, 3, ink)
      pixel(x + d, y + 4, 1, 1, '#694454')
      pixel(x + d + 1, y + 2, 1, 1, '#533846')
    }
    pixel(x - 2, y + 1, 1, 3, p.hair[1])
    if (p === medic) {
      pixel(x - 6, y, 4, 2, p.accent)
      pixel(x - 5, y - 1, 2, 4, white)
    }
  }
}
function pixel(x, y, w, h, k) {
  pen.fillStyle = k
  pen.fillRect(R(x), R(y), w, h)
}
function brush(a, b, width, k, endWidth = width) {
  const steps = max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1])))
  for (let j = 0; j <= steps; j++) {
    let u = j / steps,
      w = R(mix(width, endWidth, u)),
      r = w >> 1
    pixel(mix(a[0], b[0], u) - r, mix(a[1], b[1], u) - r, w, w, k)
  }
}
function limb(a, b, w, color, rim, e = w) {
  brush(a, b, w + 2, ink, e + 2)
  brush(a, b, w, color, e)
  if (rim) brush([a[0] - 1, a[1] - 1], [b[0] - 1, b[1] - 1], 1, rim)
}
function joint(a, b, len, bend) {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    d = max(0.01, Math.hypot(x, y))
  const f = (bend * Math.sqrt(max(0, len * len - (d * d) / 4))) / d
  return [(a[0] + b[0]) / 2 + y * f, (a[1] + b[1]) / 2 - x * f]
}
function blend(a, b, t) {
  return a.map((v, i) => mix(v, b[i], t))
}
function pose(p, o = {}) {
  const enemy = p === mask,
    nurse = p === medic
  const {
    low = 0,
    step = 0,
    reach = 0,
    coil = 0,
    run = 0,
    fold = 0,
    recoil = 0,
    air = 0,
    tumble = 0,
    settle = 0,
    beat = 0,
    front = 0,
  } = o
  const lean = enemy ? 9 * coil + 10 * run + 8 * reach + 3 * fold : 3 * low + 2 * recoil - 4 * air
  const sink = low * 5 + coil * 6 + run * 4 + reach * 3 + fold * 9 + recoil * 3
  const hip = [0, -14 + sink * 0.61]
  const chest = [lean, -25 + sink + sin(now * 3 + (nurse ? 2 : 0)) * 0.48]
  const head = [chest[0] + 1 + 5 * recoil + fold * 5, chest[1] - 8 + 2 * coil + 2 * recoil + fold * 4]
  const edge = enemy ? '#cd5064' : nurse ? '#fff2cd' : '#707999',
    shadow = enemy ? '#23172e' : nurse ? '#897b88' : '#191d35'
  const accent = p.accent,
    uniform = p.coat
  function leg(d) {
    let foot = [d * (5 + coil * 4 + reach * 6) + step * d * 6, -2 - max(0, -d * step) * 5]
    if (o.feet) foot = o.feet[d === 1 ? 1 : 0]
    foot = blend(foot, [-10 + d * 7, -2], fold)
    foot = blend(foot, [5 + d * (6 - 5 * tumble), -8 - d * 5 + 4 * tumble * d], air)
    foot = blend(foot, [2 + d * 3, -2], settle)
    if (!enemy && !nurse) {
      foot[0] += recoil * d * 3
      foot[1] -= recoil * (d > 0 ? 7 : 0)
    }
    let top = [hip[0] + d * 1.6, hip[1]],
      k = joint(top, foot, 6.6, d === 1 ? 1 : 0.52)
    k[0] -= fold * 5
    k[1] -= fold * 4
    limb(top, k, 5, d > 0 ? uniform : shadow, edge, 4)
    limb(k, foot, 4, shadow, d > 0 ? edge : null, 3)
    let [x, y] = foot
    pixel(x - 2, y - 1, 7, 3, ink)
    pixel(x - 1, y - 1, 4, 1, edge)
    pixel(x - 1, y - 2, 3, 1, enemy ? red : shadow)
  }
  leg(-1)
  leg(1)
  function arm(d) {
    const shoulder = [chest[0] - d * (2 - 4 * reach), chest[1] + 1]
    let hand = nurse
      ? d === 1
        ? [2, -13 + sin(now * 4)]
        : [9, -21]
      : d === 1
        ? [6, -22 + low * 3]
        : [12, -26 + low * 3]
    if (enemy) {
      hand = blend([7 + d * 5, -12 + d * 2], d === 1 ? [-6, -15] : [17, -16], coil)
      hand = blend(hand, [chest[0] + step * d * 11, -18], run)
      hand = blend(hand, d === 1 ? [chest[0] + 17, -18] : [1, -16], reach)
      hand = blend(hand, [d * 16 + 4, -2], fold)
      if (d === -1) hand = blend(hand, [22 - beat * 9, -6 - beat * 7], fold)
    } else {
      hand = blend(hand, [d * 5 + 4, -13], front)
      hand = blend(hand, [2 - d * 7 * step, -15 + 3 * d * step], abs(step))
      hand = blend(hand, [-5 + d * 5, -25 + 6 * d], recoil)
      hand = blend(hand, [-13 + d * 2 + 11 * tumble, -24 + 9 * d - 3 * tumble * d], air)
      hand = blend(hand, [d * 4, -12], settle)
    }
    let elbow = joint(shoulder, hand, enemy ? 8.2 : 6, 1)
    if (!enemy && !air && !recoil && !step) elbow = [d === 1 ? -2 : 8, nurse ? -18 : -16]
    if (enemy && reach) elbow = blend(elbow, [(shoulder[0] + hand[0]) / 2, -20], reach)
    limb(shoulder, elbow, enemy ? 6 : 4, d === 1 ? uniform : shadow, edge, 4)
    limb(elbow, hand, enemy ? 5 : 4, enemy ? '#9d3a54' : uniform, edge, 3)
    const [x, y] = hand
    if (p.wrap) {
      brush(blend(elbow, hand, 0.32), hand, 4, '#ebe8db')
      for (let f of [0.45, 0.75]) pixel(...blend(elbow, hand, f), 2, 1, '#9e96ac')
    }
    pixel(x - 2, y - 2, 5, 5, ink)
    pixel(x - 1, y - 2, 4, 4, enemy ? '#f3cbac' : p.wrap ? '#fff7e1' : p.skin)
    pixel(x - 1, y - 2, 4, 1, accent)
    pixel(x, y + 1, 3, 1, enemy ? '#ac3d45' : '#b88b7a')
    return hand
  }
  if (nurse) {
    let tail = [head[0] - 9 + sin(now * 4), head[1] + 12]
    limb([head[0] - 5, head[1]], tail, 5, p.hair[0], '#74647a', 2)
  }
  if (enemy) {
    for (let i = 0; i < 5; i++) {
      let a = [chest[0] - 3, chest[1] + i * 2],
        b = [a[0] - 9 - i * 1.6 - 12 * fold, a[1] + i * 2 - 6 + sin(now * 6 + i) * 2],
        d = [b[0] - 7, b[1] - 8 + 4 * sin(now * 5 + i)]
      limb(a, b, 5, shadow, edge, 3)
      limb(b, d, 3, shadow, accent, 1)
    }
    for (let i = 0; i < 3; i++) {
      let a = [hip[0] - 5, hip[1] - 1],
        b = [-12 - fold * 8 - i * 4, -9 - 5 * fold + sin(now * 4 + i) * 3],
        d = [b[0] - 4, -6 + 5 * fold + sin(now * 4 + i) * 2]
      limb(a, b, 4, shadow, '#833853', 2)
      limb(b, d, 2, ink, red, 1)
    }
  }
  const far = arm(-1)
  if (nurse) limb([0, -18], [-2, -8], 8, uniform, edge, 11)
  limb(hip, chest, enemy ? 10 : 8, uniform, edge, enemy ? 12 : 9)
  brush([hip[0] - 3, hip[1]], [chest[0] - 4, chest[1]], 2, shadow)
  if (enemy) {
    for (let j = 0; j < 4; j++) {
      let [x, y] = blend(chest, hip, j * 0.23 + 0.13)
      brush([x - 3, y - 1], [x + 4, y + 1], 1, j === 1 ? red : '#e1a589')
    }
  } else {
    for (let j = 0; j < 3; j++) {
      let [x, y] = blend(chest, hip, 0.22 + j * 0.27)
      pixel(x + 2, y, 1, 1, gold)
    }
    pixel(-4, hip[1] + 1, 9, 1, shadow)
  }
  let [hx, hy] = head
  if (enemy) {
    for (let d of [-1, 1]) {
      let a = [hx - 1 + d * 4, hy - 3],
        b = [a[0] - 5, hy - 9],
        v = [a[0] - 7 + fold * 3, hy - 14 + fold * 6]
      limb(a, b, 4, '#bf776c', '#ffe4b2', 3)
      limb(b, v, 3, '#f8d5ac', white, 1)
    }
  } else {
    pixel(chest[0] - 5, chest[1] - 3, 11, 3, shadow)
    pixel(chest[0] - 5, chest[1] - 2, 10, 2, accent)
  }
  stamp(p, R(hx), R(hy))
  const fist = arm(1)
  if (enemy && fold > 0.6 && beat < 0.99) {
    const [x, y] = far
    brush([x, y - 10], [x, y - 3], 3, ink, 6)
    pixel(x - 2, y - 8, 5, 6, '#c0113c')
    pixel(x - 1, y - 9, 3, 6, red)
    pixel(x, y - 8, 1, 4, white)
  }
  return { head, fist, far }
}
function actor(p, x, y, s, face, o = {}) {
  pen.setTransform(1, 0, 0, 1, 56, 66)
  pen.clearRect(-56, -66, 112, 96)
  const joints = pose(p, o)
  c.save()
  c.imageSmoothingEnabled = false
  c.translate(x, y)
  c.scale(face * s, s)
  if (o.roll) {
    c.translate(0, -20)
    c.rotate(o.roll)
    c.translate(0, 20)
  }
  // Draw a single stepped silhouette around the whole figure.
  pen.globalCompositeOperation = 'source-in'
  pen.fillStyle = o.solid || ink
  pen.fillRect(-56, -66, 112, 96)
  pen.globalCompositeOperation = 'source-over'
  for (const [dx, dy] of [
    [0, -1],
    [0, 1],
    [1, 0],
    [-1, 0],
  ])
    c.drawImage(sprite, -56 + dx, -66 + dy)
  pen.clearRect(-56, -66, 112, 96)
  pose(p, o)
  if (o.solid) {
    const buff = pen.getImageData(0, 0, 112, 96),
      data = buff.data
    for (let j = 0; j < data.length; j += 4) {
      if (!data[j + 3]) continue
      const hot = data[j] > 150 && data[j + 1] < 128
      const lit = data[j] + data[j + 1] + data[j + 2] > 390
      const invert = o.solid === white
      const tuft = p === avery && data[j + 2] > 150 && j / (112 * 4) < 66 + joints.head[1] + 2
      const color = tuft
        ? invert
          ? [0, 108, 122]
          : [32, 195, 198]
        : hot
          ? [255, 47, 52]
          : lit !== invert
            ? [255, 242, 213]
            : [17, 10, 30]
      data.set(color, j)
    }
    pen.putImageData(buff, 0, 0)
  }
  c.drawImage(sprite, -56, -66)
  c.restore()
  return Object.fromEntries(
    Object.entries(joints).map(([key, [u, v]]) => [key, [x + face * s * u, y + s * v]]),
  )
}
