import { look } from './cast.mjs'
import { creature, creatures } from './creatures.mjs'
import { clamp, smooth } from './camera.mjs'
const { sin, cos, PI, floor } = Math
const black = '#0e0b1d',
  bone = '#ffdfa1',
  shade = '#bf6766',
  red = '#ff234b'
function hollow(b, a, f) {
  const { line, box, poly, oval, light, c } = b,
    { pose, age, x, y, scale, dir } = a
  const hit = pose === 'recoil' ? 1 - smooth(age / 22) : 0
  const low =
    pose === 'down' || pose === 'kneel'
      ? 1
      : pose === 'rise'
        ? 1 - smooth(age / 19)
        : pose === 'lean'
          ? 0.38
          : 0
  const reach = pose === 'strike' ? 1 : 0
  const walk = pose === 'run' || pose === 'walk' ? sin(f * 0.46) : 0
  const heave = Math.round(sin(f * 0.14) * 1.4)
  oval(x, y, 10 * scale, scale, '#090a1da8')
  c.save()
  c.translate(Math.round(x), Math.round(y))
  c.scale(dir * scale, scale)
  const limb = (x, y, u, v, d) => {
    line(x, y, u, v, black, d + 2)
    line(x, y, u, v, '#392344', d)
    line(x, y - 1, u, v - 1, '#6e3451', 1)
  }
  const h = -13 + heave + low * 8
  for (const d of [-1, 1]) {
    const toe = 7 * d + walk * 4 * d
    limb(0, h, d * 5, -6 + low * 3, 4)
    limb(d * 5, -6 + low * 3, toe, -2, 3)
    box(toe - 3, -2, 7, 3, black)
    box(toe + 1, -2, 3, 1, shade)
  }
  const tilt = -hit * 0.45 + low * 0.32 + 0.035 * sin(0.08 * f)
  c.translate(0, h)
  c.rotate(tilt)
  for (let i = 0; i < 6; i++) {
    const w = i % 2 ? 20 : 15
    const v = -18 + 4 * i + 2 * sin(i + f * 0.14)
    poly([-2, -3, -w, v + 2, -w - 4, v - 5, -13, v, -7, -11], black)
    line(-13, v, -w - 2, v - 4, '#dd4960')
  }
  oval(0, -4, 8, 10, black)
  oval(-1, -4, 6, 8, '#5d2c4b')
  for (let j = 0; j < 4; j++) {
    line(-5, -7 + j * 3, 1, -4 + j * 2, black, 3)
    line(-5, -8 + j * 3, 1, -5 + j * 2, '#e26463')
    line(1, -5 + j * 2, 6, -8 + j * 3, shade)
  }
  for (const d of [1, -1]) {
    const elbow = d * 11,
      hand = d > 0 ? 14 + reach * 9 : 1
    const floorLimit = (-h - (hand + 3) * sin(tilt) - 1) / cos(tilt) - 3
    const end = Math.min(floorLimit, d > 0 ? 9 - reach * 17 : 8)
    limb(d * 6, -8, elbow, -4, 4)
    limb(elbow, -4, hand, end, 3)
    for (let j = 0; j < 3; j++) line(hand - 1 + j, end, hand + 3 + j, end + 3 - j, bone)
  }
  c.translate(4, -13)
  poly([-12, -13, -5, -8, 0, -9, 6, -7, 14, -14, 11, -5, 9, 1, 4, 10, -5, 6, -10, -1], black)
  poly([-10, -10, -5, -5, 4, -6, 12, -11, 9, -4, 7, 1, 4, 8, -4, 4, -8, -1], shade)
  poly([-9, -9, -2, -4, 3, -5, 11, -10, 7, -2, 4, 6, 0, 2, -4, 1], bone)
  poly([-6, -3, 1, -1, 9, -5, 6, 1, 2, 3, -3, 0], black)
  box(-2, -1, 8, 2, red)
  box(2, -2, 2, 4, '#fffdda')
  light(3, 0, 10, '#ff13378c')
  if (pose === 'recoil' || pose === 'down') {
    line(2, 0, -1, 3, black)
    line(-1, 3, 2, 7, black)
  }
  c.restore()
}

export function perform(b, a, f) {
  f = a.tick ?? f
  if (a.lift) {
    const { c } = b
    b.oval(a.x, a.y, (a.scale * 10) / (1 + a.lift / 70), 3, '#0a0a1c67')
    const pivot = a.scale * (creatures.includes(a.look) ? 13 : 9)
    c.save()
    c.translate(a.x, a.y - a.lift - pivot)
    c.rotate(a.roll)
    c.translate(-a.x, -a.y + pivot)
    drawPose(b, a, f)
    c.restore()
    return
  }
  drawPose(b, a, f)
}
function drawPose(b, a, f) {
  if (creatures.includes(a.look)) return creature(b, a, f)
  if (a.look === 'hollow') return hollow(b, a, f)
  const { age, pose, scale, x, y, dir } = a
  const facing = a.theta ?? (dir > 0 ? 0 : PI)
  if (pose === 'fallen' && a.groundAngle !== undefined) {
    b.person(look(a.look), x, y, scale, 0, 0, 1, 0, 0, false, 'fallen', a.groundAngle)
    return
  }
  if (pose === 'grip' || pose === 'caught' || pose === 'brace' || pose === 'fallen') {
    const held = pose === 'grip',
      low = pose === 'brace'
    b.person(
      look(a.look),
      x,
      y,
      scale,
      facing,
      0,
      1,
      dir * (held ? 0.06 : low ? 0.32 : pose === 'caught' ? 0.055 : 0),
      held ? 1 : low ? 0.38 : 0,
      low,
      pose === 'fallen' ? 'fallen' : undefined,
    )
    return
  }
  if (['coil', 'drive', 'plant'].includes(pose)) {
    const wind = pose === 'coil',
      punch = pose === 'drive'
    b.person(
      look(a.look),
      x,
      y,
      scale,
      facing,
      wind ? -0.7 : punch ? -0.94 : -0.81,
      1,
      dir * (wind ? -0.14 : punch ? -0.18 : 0.24),
      wind ? -0.32 : punch ? 1 : 0.54,
      false,
      pose,
    )
    return
  }
  const step = floor(age / 2),
    running = pose === 'run',
    moving = running || pose === 'walk'
  const stride = moving
    ? sin(step * (running ? 0.92 : 0.64))
    : ['dash', 'skid', 'strike'].includes(pose)
      ? -0.8
      : 0
  const recoil = pose === 'recoil' ? 1 - smooth(age / 14) : 0
  const ready = ['guard', 'run', 'lean', 'dash', 'strike', 'skid'].includes(pose)
  const brace = pose === 'kneel' || pose === 'down' || (pose === 'rise' && age < 6)
  const tilt =
    dir *
    ((running ? 0.17 : pose === 'dash' ? 0.29 : pose === 'lean' ? 0.19 : pose === 'strike' ? 0.12 : 0) -
      0.24 * recoil)
  const face = pose === 'down' ? PI * 0.5 : facing
  const reach = pose === 'strike' ? 1 : 0
  const bob = pose === 'rise' ? -2 * scale * sin(PI * clamp(age / 12)) : 0
  b.person(look(a.look), x, y + bob, scale, face, stride, +ready, tilt, reach, brace)
}

// A dedicated extreme insert, keyed to the same role palette as the sprite.
export function eye(b, a, u) {
  const { c, poly, line, oval, light, box } = b
  const p = look(a.look)
  c.save()
  if (a.dir < 0) {
    c.translate(400, 0)
    c.scale(-1, 1)
  }
  c.translate(225, 112)
  c.scale(1 + 0.09 * u, 1 + 0.09 * u)
  c.translate(-225, -112)
  box(-10, -10, 420, 245, p.skin)
  poly([0, 20, 352, 98, 331, 177, 231, 204, 92, 171, 0, 82], '#b96165')
  poly([35, 50, 368, 103, 312, 162, 229, 184, 117, 159], black)
  poly([75, 73, 346, 113, 305, 151, 221, 172, 135, 151], '#fff4ce')
  const x = 235 + 26 * smooth(u * 3)
  oval(x, 118, 45, 50, black)
  oval(x, 117, 37, 43, p.accent)
  oval(x, 113, 22, 37, black)
  oval(x - 14, 99, 11, 7, '#ffffed')
  box(x + 14, 137, 11, 5, '#ffffff')
  poly([18, 8, 383, 101, 331, 121, 62, 76], black)
  poly([74, 16, 361, 83, 325, 98, 67, 42], p.hair[1])
  for (let i = 0; i < 6; i++) {
    const v = 45 + i * 75 - 8 * u
    poly([v - 129, -12, v + 20, -6, v + (i % 2 ? 38 : 8), i === 0 ? 178 : 99 - i * 9, v - 40, 40], black)
    poly([v - 115, -12, v + 13, -6, v + (i % 2 ? 30 : 1), i === 0 ? 157 : 83 - i * 9, v - 41, 30], p.hair[0])
  }
  line(302, 161, 213, 186, shade, 3)
  line(85, 153, 142, 184, shade, 2)
  light(x, 109, 130, p.accent + '51')
  c.restore()
}
