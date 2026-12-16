import { themes, assets, swatches } from '../scenery.mjs'
const ink = '#100f22',
  edge = '#f9d799'
const { floor, round, sin, abs } = Math
function shade(color, t) {
  const c = parseInt(color.slice(1), 16)
  return (
    '#' +
    [16, 8, 0]
      .map((k) => {
        const n = (c >> k) & 255
        return round(n + (t > 0 ? 255 - n : n) * t)
          .toString(16)
          .padStart(2, '0')
      })
      .join('')
  )
}
function glow(c, x, y, w, h, color) {
  c.save()
  c.translate(x, y)
  c.scale(w, h)
  const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  gradient.addColorStop(0, color + '60')
  gradient.addColorStop(1, color + '00')
  c.fillStyle = gradient
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}
function rects(c) {
  return (x, y, w, h, k) => {
    c.fillStyle = k
    c.fillRect(round(x), round(y), round(w), round(h))
  }
}
export function interior(c, cx, theme = 'amber') {
  const r = rects(c),
    [night, dark, mid, light, warm, shine] = themes[theme]
  const x0 = floor(cx / 128) * 128 - 384
  r(x0, -220, 768, 700, night)
  const grad = c.createLinearGradient(0, 12, 0, 147)
  for (const [t, col] of [
    [0, dark],
    [0.34, mid],
    [0.92, dark],
    [1, night],
  ])
    grad.addColorStop(t, col)
  r(x0, 15, 768, 134, grad)
  for (let x = x0; x < x0 + 768; x += 32) {
    r(x, 26, 1, 91, dark)
    r(x + 1, 26, 1, 75, light + '44')
    r(x + 2, 119, 28, 23, mid)
    r(x + 4, 120, 25, 21, dark)
    r(x + 4, 120, 25, 1, night)
    for (let i = 0; i < 8; i++)
      r(
        x + abs(sin(x * 22 + i * 38)) * 25,
        30 + abs(sin(x * 4 + i * 44)) * 78,
        3 + (i % 4),
        1,
        i % 2 ? night + '40' : light + '55',
      )
    if (x % 128 === 0) {
      r(x - 5, 13, 10, 135, night)
      r(x - 4, 28, 7, 114, mid)
      r(x - 4, 31, 1, 108, light)
      for (const y of [28, 85, 138]) r(x - 5, y, 10, 3, dark)
    }
  }
  for (const [y, h, k] of [
    [7, 2, mid],
    [12, 8, dark],
    [20, 4, night],
    [24, 1, light],
    [111, 8, night],
    [112, 2, light],
    [115, 1, mid],
    [143, 6, night],
    [147, 1, light],
  ])
    r(x0, y, 768, h, k)
  for (let row = 0, y = 149; y < 380; row++) {
    const h = 6 + row * 3
    r(x0, y, 768, h - 1, row % 2 ? dark : shade(dark, 0.06))
    for (let x = x0 + (row % 2) * 32; x < x0 + 768; x += 64) {
      r(x, y, 1, h, night)
      r(x + 1, y + 1, 62, 1, light + '36')
      r(x + 4, y + h - 4, 17, 1, night + '44')
      r(x + 29, y + 3, 25, 1, mid + '44')
    }
    y += h
  }
  r(x0, 149, 768, 4, night + '99')
  for (let x = x0; x < x0 + 768; x += 128) {
    r(x + 3, 14, 6, 1, warm)
    r(x + 11, 14, 2, 1, shine)
  }
}
export function drawProp(c, p, theme = 'amber', studio = false) {
  c.save()
  const [, w, h, , base] = assets[p.kind],
    k = p.size ?? (p.kind === 'pixel' ? 2 : 1)
  c.translate(round(p.x), round(p.y))
  c.scale(p.flip ? -k : k, k)
  c.translate(-w / 2, -h)
  const color = p.tint ?? base,
    t = shade(color, -0.4),
    u = shade(color, -0.65),
    hi = shade(color, 0.39)
  const r = rects(c),
    [night, dark, mid, light, warm, shine] = themes[theme]
  function frame(x, y, w, h, fill) {
    r(x, y, w, h, ink)
    r(x + 2, y + 2, w - 4, h - 4, fill)
    r(x + 2, y + 2, w - 4, 1, shade(fill, 0.35))
    r(x + 2, y + h - 4, w - 4, 2, shade(fill, -0.36))
  }
  if (!studio && !['lamp', 'window', 'sign', 'pixel', 'screen'].includes(p.kind)) {
    r(-4, h - 2, w + 8, 4, ink + '70')
    r(1, h - 1, w, 2, ink + 'b0')
  }
  switch (p.kind) {
    case 'door':
      frame(0, 0, w, h, mid)
      r(4, 5, 44, 93, ink)
      if (p.open) {
        r(6, 6, 40, 92, night)
        r(9, 10, 32, 68, dark)
        r(12, 13, 26, 2, shine)
        r(12, 15, 26, 1, warm)
        for (let i = 0; i < 6; i++) r(6, 79 + i * 3, 39, 1, mid)
        r(6, 6, 7, 92, t)
        r(12, 7, 2, 90, color)
        r(12, 55, 4, 4, shine)
        glow(c, 26, 20, 26, 56, warm)
      } else {
        frame(4, 4, 44, 93, color)
        frame(10, 13, 32, 29, t)
        r(14, 16, 24, 21, night)
        r(14, 17, 24, 3, light)
        r(15, 21, 2, 14, mid)
        for (let i = 0; i < 16; i++) r(15 + i, 35 - i, 5, 1, mid)
        frame(10, 54, 32, 38, t)
        r(35, 45, 6, 10, ink)
        r(31, 47, 9, 3, edge)
        r(38, 52, 1, 2, edge)
      }
      r(1, 96, 50, 2, light)
      break
    case 'window': {
      frame(0, 0, w, h, light)
      const g = c.createLinearGradient(0, 6, 0, 57)
      g.addColorStop(0, night)
      g.addColorStop(0.43, light)
      g.addColorStop(0.78, warm)
      g.addColorStop(1, shine)
      r(4, 5, 64, 61, g)
      for (let i = 0; i < 18; i++) r(5 + ((i * 23) % 59), 8 + ((i * 51) % 31), 1 + (i % 4), 1, shine + 'ae')
      for (let i = 0; i < 9; i++) {
        const a = 4 + i * 7,
          y = 31 + round(22 * abs(sin((i + p.x) * 12.6)))
        r(a, y, 8, 66 - y, i % 2 ? night : dark)
        r(a, y, 7, 1, light)
        for (let j = y + 3; j < 65; j += 4) r(a + 2, j, 2, 1, (i + j) % 3 ? mid : shine)
      }
      for (let i = 0; i < 35; i++) r(4 + i, 45 - i, 7, 1, '#fffcca21')
      r(33, 4, 5, 63, ink)
      r(34, 4, 1, 63, light)
      r(4, 22, 64, 3, ink)
      r(-1, 66, w + 2, 6, ink)
      r(0, 66, w, 2, light)
      r(0, 68, w, 1, mid)
      if (!studio) {
        glow(c, 37, 43, 75, 60, warm)
        glow(c, 35, 126, 56, 13, warm)
      }
      break
    }
    case 'shelf':
      frame(0, 0, 54, 87, t)
      r(4, 5, 46, 76, ink)
      r(5, 5, 44, 73, u)
      for (let y = 6; y < 76; y += 19) {
        r(5, y, 44, 6, ink + '88')
        r(4, y + 15, 46, 4, t)
        r(4, y + 15, 46, 1, hi)
      }
      for (let i = 0; i < (p.count ?? 3); i++) {
        const x = 7 + (i % 3) * 13,
          y = 77 - floor(i / 3) * 19,
          b = 10 + ((i * 11) % 5)
        const hue = ['#da5b50', '#469097', '#e1ac5c', '#9b6695'][i % 4]
        r(x, y - b, 10, b, ink)
        r(x + 1, y - b, 7, b, hue)
        r(x + 1, y - b + 2, 7, 1, edge)
        r(x + 2, y - 3, 5, 1, edge)
        r(x + 1, y - b, 1, b, '#ffe9c768')
      }
      r(2, 2, 50, 2, hi)
      r(3, 5, 1, 79, color)
      r(51, 5, 1, 79, color)
      break
    case 'desk':
      for (const x of [5, 61]) frame(x, 6, 8, 27, t)
      frame(8, 6, 57, 12, t)
      for (const x of [10, 37]) {
        frame(x, 6, 27, 11, color)
        r(x + 10, 10, 7, 2, ink)
      }
      frame(0, 0, w, 8, color)
      r(2, 1, w - 4, 2, hi)
      break
    case 'lockers':
      for (let x = 0; x < 60; x += 20) {
        frame(x, 0, 22, 85, t)
        r(x + 3, 4, 15, 77, color)
        r(x + 17, 4, 2, 75, t)
        for (const y of [9, 12, 15, 68, 71, 74]) r(x + 6, y, 9, 1, u)
        r(x + 5, 33, 4, 10, u)
        r(x + 6, 34, 1, 6, hi)
        r(x + 6, 20, 10, 4, edge)
      }
      break
    case 'lamp':
      frame(0, 0, w, 9, light)
      r(3, 4, w - 6, 4, color)
      r(5, 5, w - 10, 2, '#fff9d7')
      if (!studio) {
        glow(c, 24, 9, 55, 40, color)
        glow(c, 24, 47, 58, 92, color)
      }
      break
    case 'plant':
      for (let i = 0; i < 11; i++) {
        const dx = round(sin(i * 2.85) * 10),
          y = 3 + i * 1.75
        for (let j = 0; j < 9; j++) r(12 + (dx * j) / 9, 29 - ((29 - y) * j) / 9, 2, 4, t)
        r(9 + dx, y, 7, 7, u)
        r(10 + dx, y - 1, 5, 6, i % 2 ? color : t)
        r(10 + dx, y, 3, 2, hi)
      }
      frame(5, 26, 16, 14, '#ae5748')
      frame(3, 25, 20, 7, '#db8160')
      break
    case 'crate':
      frame(0, 0, w, h, t)
      frame(4, 4, 26, 24, u)
      for (let i = 0; i < 22; i++) {
        r(i + 4, i + 4, 5, 3, color)
        r(25 - i, i + 4, 5, 3, color)
      }
      for (const x of [2, 29]) {
        r(x, 3, 3, 26, color)
        r(x, 3, 1, 26, hi)
      }
      for (const y of [3, 27]) r(3, y, 28, 2, hi)
      break
    case 'bench':
      for (const x of [7, 59]) r(x, 18, 5, 13, ink)
      for (const x of [0, 23, 46]) {
        frame(x, 0, 24, 19, color)
        r(x + 4, 4, 2, 11, hi)
        frame(x, 16, 24, 9, t)
      }
      break
    case 'screen':
      r(12, 17, 8, 11, ink)
      r(7, 25, 18, 3, ink)
      frame(0, 0, w, 23, mid)
      r(3, 3, 26, 16, ink)
      for (let i = 0; i < 5; i++) r(5, 5 + i * 3, [16, 9, 19, 8, 12][i], 1, color)
      r(25, 20, 2, 1, shine)
      glow(c, 16, 11, 24, 16, color)
      break
    case 'sign':
      frame(0, 0, w, h, t)
      r(3, 3, w - 6, 10, color)
      r(10, 7, 17, 2, shine)
      for (let i = -3; i <= 3; i++) r(27 - abs(i), 7 + i, 2, 2, shine)
      glow(c, 19, 8, 29, 14, color)
      break
    case 'pixel':
      p.pixels.forEach((row, y) => {
        for (let x = 0; x < 16; x++)
          if (row[x] !== '.') r(x, y, 1, 1, (p.palette ?? swatches)[parseInt(row[x], 16)])
      })
  }
  c.restore()
}
export function layer(c, env, front = false) {
  if (!env) return
  for (const p of env.props) if (!!p.front === front) drawProp(c, p, env.theme)
}
