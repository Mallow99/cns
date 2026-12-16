// Three planes of motion. Scenery moves with the lens, the floor stays in
// world coordinates and the express train has its own clock.
export function noise(n) {
  let h = Math.imul(n | 0, 0x45d9f3b)
  h = Math.imul((h >>> 16) ^ h, 0x45d9f3b)
  return (((h >>> 16) ^ h) >>> 0) / 4294967296
}
const ink = '#100f23',
  gold = '#ffd489',
  pink = '#f56987',
  fog = '#655888'
export function backdrop(b, set, shot) {
  const { box, light, oval, line, poly, c } = b,
    { cx, f, fx } = shot
  const left = Math.floor(cx) - 240
  if (set === 'street') {
    for (let i = Math.floor(left / 400); i <= Math.floor((left + 480) / 400); i++) {
      c.save()
      c.translate(400 * i, 0)
      b.street()
      b.signal(91, 144, 1.16)
      c.restore()
    }
    return
  }
  const roof = set === 'roof'
  c.save()
  c.translate((cx - 200) * 0.87, 0)
  const sky = c.createLinearGradient(0, -30, 0, 153)
  ;['#121538', '#353263', '#ac5582', '#ff9277', '#ffdb91'].forEach((k, i) => sky.addColorStop(i / 4, k))
  box(left - (cx - 200) * 0.87, -60, 500, 290, sky)
  for (let j = 0; j < 128; j++) {
    const x = noise(112 + j) * 720 - 160,
      y = noise(95 - j) * 132
    box(x, y, 1 + noise(4 * j) * 45, 1 + (j % 2), '#ffb78a32')
    if (y < 75) box(x, y, 1, 1, '#ffead5')
  }
  oval(279, 79, 33, 33, '#ffcd88')
  light(279, 80, 90, '#ff653234')
  for (let i = 0; i < 6; i++) box(240, 79 + 5 * i, 79, 1 + i * 0.45, '#fb9874')
  for (let d = 0; d < 2; d++) {
    for (let i = -18; i < 40; i++) {
      const x = i * 19 + (d ? 6 : 0),
        y = 72 + noise(79 * i + d) * 50 + 22 * d,
        w = 14 + noise(i) * 14
      box(x, y, w, 120, d ? '#2a2648' : '#624268')
      box(x, y, w, 1, '#eb8787')
      box(x + 2, y - 4, w * 0.4, 4, d ? '#29233f' : '#774b72')
      if (i % 4 === 0) {
        box(x + 7, y - 22, 1, 20, ink)
        box(x + 7, y - 22, 1, 2, pink)
      }
      for (let j = 0; j < 8; j++)
        for (let k = 0; k < 4; k++)
          if (noise(511 * i + j * 4 + k) > 0.56)
            box(x + 2 + k * 4, y + 4 + j * 6, 2, 2, j % 2 ? '#ffb588' : '#a4819a')
    }
  }
  c.restore()
  for (let x = left - (left % 100) - 100; x < left + 500; x += 100) {
    for (let j = 0; j < 3; j++) line(x, 53 + 5 * j, x + 100, 53 + 5 * j, ink)
    box(x, 108, 4, 52, ink)
    box(x, 108, 2, 52, '#a78397')
    for (let k = 0; k < 5; k++) box(x + k * 20, 112, 1, 46, ink)
    box(x, 109, 100, 3, ink)
    box(x, 133, 100, 2, ink)
  }
  const train = fx.find((e) => e.kind === 'train')
  if (train) {
    const front = cx + (train.direction ?? -1) * (-420 + train.u * 1430)
    for (let n = 0; n < 4; n++) {
      let x = front - (train.direction ?? -1) * 226 * n
      if (x < left - 240 || x > left + 510) continue
      box(x, 71, 223, 85, ink)
      box(x + 4, 69, 214, 4, '#524a68')
      box(x + 3, 75, 217, 69, '#8c7491')
      box(x + 3, 78, 217, 60, '#353452')
      box(x + 3, 112, 216, 6, '#f96468')
      box(x + 3, 118, 216, 2, gold)
      for (let j = 0; j < 7; j++) {
        const u = x + 9 + j * 30
        box(u, 82, 26, 28, ink)
        box(u + 2, 84, 22, 23, '#ffbe78')
        box(u + 2, 84, 22, 3, '#fff0bb')
        box(u + 4, 90, 2, 17, '#d98070')
        if ((j + n) % 3) {
          oval(u + 14, 98, 4, 4, fog)
          box(u + 9, 102, 10, 5, fog)
        }
        if (j === 2 || j === 5) {
          box(u - 2, 80, 2, 60, ink)
          box(u + 12, 82, 1, 58, ink)
          box(u + 27, 80, 1, 60, ink)
        }
      }
      box(x + 7, 139, 207, 2, fog)
      light(x + 9, 100, 60, '#ff96602d')
    }
  }
  box(left, 146, 490, 7, ink)
  box(left, 149, 490, 3, '#b27c8c')
  box(left, 153, 490, 115, '#26233f')
  for (let i = 0; i < 8; i++) {
    let y = 153 + i * 8 + i * i * 1.9
    box(left, y, 490, 1, ink)
    box(left, y + 1, 490, 1, '#5a4b68')
  }
  const base = Math.floor(left / 34)
  for (let i = base - 5; i < base + 21; i++) {
    const x = i * 34
    line(x, 152, x + (x - cx) * 0.74, 245, ink, 1)
    for (let j = 0; j < 16; j++)
      box(
        x + noise(i * 997 + j) * 33,
        155 + noise(i * 577 + j) * 75,
        1 + noise(j * 7) * 13,
        1,
        j % 3 ? '#7f759037' : '#ff93883a',
      )
  }
  if (roof) return
  for (let x = left - (left % 10) - 10; x < left + 500; x += 10) box(x, 155, 8, 3, '#e7a262')
  box(left, -40, 490, 57, ink)
  box(left, 13, 490, 2, '#675377')
  for (let x = Math.floor((left - 40) / 234) * 234; x < left + 520; x += 234) {
    box(x + 34, 15, 120, 6, '#795883')
    box(x + 37, 17, 113, 3, '#fff9cb')
    light(x + 90, 19, 80, '#ff9d5320')
    const u = x + 13
    poly([u - 28, 16, u, 56, u + 33, 16, u + 19, 16, u, 36, u - 15, 16], ink)
    box(u - 6, 8, 13, 141, ink)
    box(u - 4, 8, 7, 137, '#353254')
    box(u + 4, 8, 1, 137, '#eb7686')
    for (let j = 0; j < 4; j++) line(u - 5, 112 + j * 6, u + 4, 108 + j * 6, gold, 2)
    box(u - 9, 140, 19, 9, ink)
    box(u - 6, 141, 13, 3, '#554969')
    box(u + 34, 19, 2, 19, ink)
    box(u + 108, 19, 2, 19, ink)
    box(u + 25, 31, 94, 21, ink)
    box(u + 27, 33, 90, 1, '#ac7989')
    box(u + 29, 35, 14, 14, '#ffac69')
    box(u + 33, 37, 6, 2, ink)
    box(u + 33, 37, 2, 6, ink)
    box(u + 33, 42, 6, 2, ink)
    box(u + 38, 37, 2, 10, ink)
    for (let j = 0; j < 11; j++) {
      box(u + 48 + j * 4, 37, 2, 3 + (j % 3), gold)
      box(u + 47 + j * 4, 45, 3, 1, '#a995b1')
    }
    line(u + 98, 41, u + 111, 41, gold, 2)
    line(u + 106, 37, u + 111, 41, gold, 2)
    line(u + 106, 45, u + 111, 41, gold, 2)
  }
}
