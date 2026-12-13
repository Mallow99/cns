// Style test · Records and the hallway outside it, drawn three-quarter view to match
// the Pocket figures. Private visual study: it reads the real Annex floor plan but
// never touches the live table, saves or the player stage.
//
// References from the earlier builder (Astra 6.3): the Annex field study (walls with a
// front face, plank and flagstone floors), the Breach 07 board (diagonal window light,
// furniture with a front face, name tags in dark pills with a slim bar) and Platform 04
// (detailed scenery and soft coloured light).
import { floor } from './fight.mjs'
import { door, cell } from './court.mjs'
import { pixels, fieldAvatar, platformArt } from './actors.mjs'
import { renderer, pocketPerson } from './render.mjs'

const T = 22
const AREA = { x: 8, y: 0, w: 12, h: 10 }
const SCALE = 3

// ---------- scene: the real floor plan with a few figures placed ----------
function scene() {
  let s = floor()
  s = door(s, cell(11, 5)) // Records door open, store room door closed
  s.cast.b.at = cell(11, 7) // Avery outside Records
  s.cast.a.at = cell(13, 7) // Aki
  s.cast.c.hidden = false
  s.cast.c.at = cell(11, 3) // the curse inside Records, on open floor
  s.shown = s.rooms.map((_, i) => i)
  // Visual only: a large curse filling a 10 ft (2 × 2) space in the store room.
  s.large = { art: 12, corner: cell(18, 2), name: 'LARGE CURSE' }
  return s
}

// ---------- the new look ----------
let seed = 9
const rand = (n) => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return Math.floor((n * seed) / 4294967296)
}
const hash = (k, salt = 0) => {
  let h = Math.imul(k + 1, 2654435761) ^ Math.imul(salt + 7, 40503)
  h = Math.imul(h ^ (h >>> 15), 2246822519)
  return (h >>> 0) / 4294967296
}
const pick = (arr, k, salt) => arr[Math.floor(hash(k, salt) * arr.length)]

const ink = '#13111d'
const floors = {
  stone: { base: ['#4d4f63', '#484a5d', '#535669', '#45475a'], line: '#2c2c3b', lift: '#61647a' },
  slate: { base: ['#3d4b5e', '#394657', '#425166', '#36424f'], line: '#232b37', lift: '#56677d' },
  brick: { base: ['#7b4a3e', '#734436', '#83503f', '#6c3f34'], line: '#3e2421', lift: '#9a6150' },
  oak: { base: ['#8a5a3f', '#80533a', '#956243', '#7a4f37'], line: '#47291f', lift: '#a8754f' },
  tile: { base: ['#b9c7c9', '#aebdc0', '#c3cfd0', '#a7b6b9'], line: '#6d7c84', lift: '#dfe8e7' },
}

function paintFloor(R, t, x, y, material) {
  const f = floors[material] ?? floors.stone
  const k = t.at
  if (material === 'oak') {
    // Planks four pixels deep, seams staggered per row, a little grain.
    for (let j = 0; j < T; j += 4) {
      const row = Math.floor((y + j) / 4)
      let u = -((row * 7) % 13)
      while (u < T) {
        const len = 11 + Math.floor(hash(k * 31 + row, u) * 9)
        const a = Math.max(0, u),
          b = Math.min(T, u + len)
        R(x + a, y + j, b - a, 4, pick(f.base, k * 97 + row * 13 + u, 1))
        R(x + a, y + j, b - a, 1, f.lift + '55')
        if (u > 0) R(x + u, y + j, 1, 4, f.line)
        if (hash(k + row, u + 3) < 0.5) R(x + a + 2 + Math.floor(hash(k, row + u) * 8), y + j + 2, 3, 1, f.line + '88')
        u += len
      }
      R(x, y + j + 3, T, 1, f.line + 'aa')
    }
  } else if (material === 'tile') {
    for (let j = 0; j < T; j += 11)
      for (let i = 0; i < T; i += 11) {
        R(x + i, y + j, 11, 11, pick(f.base, k * 5 + i + j, 2))
        R(x + i + 1, y + j + 1, 9, 1, f.lift)
        R(x + i, y + j + 10, 11, 1, f.line)
        R(x + i + 10, y + j, 1, 11, f.line)
      }
  } else if (material === 'brick') {
    for (let j = 0; j < T; j += 5) {
      const off = (Math.floor((y + j) / 5) % 2) * 5
      for (let i = -off; i < T; i += 10) {
        const a = Math.max(0, i),
          b = Math.min(T, i + 10)
        R(x + a, y + j, b - a, 5, pick(f.base, k * 11 + i * 3 + j, 3))
        R(x + a, y + j, b - a, 1, f.lift + '66')
        if (i >= 0) R(x + i, y + j, 1, 5, f.line)
      }
      R(x, y + j + 4, T, 1, f.line)
    }
  } else {
    // Flagstones: two irregular slabs per square for stone, four even ones for slate.
    const cuts = material === 'slate' ? [0, 11] : [0, 8 + Math.floor(hash(k, 4) * 6)]
    for (const [j, h] of [
      [0, 11],
      [11, 11],
    ])
      for (let n = 0; n < 2; n++) {
        const i = material === 'slate' ? n * 11 : n ? cuts[1] : 0,
          w = material === 'slate' ? 11 : n ? T - cuts[1] : cuts[1]
        const shift = material === 'slate' && j ? 5 : 0
        R(x + i, y + j, w, h, pick(f.base, k * 7 + i + j, 5))
        R(x + i, y + j, w, 1, f.lift + '88')
        R(x + i, y + j + h - 1, w, 1, f.line)
        R(x + ((i + shift) % T), y + j, 1, h, f.line)
      }
    for (let n = 0; n < 3; n++)
      R(x + Math.floor(hash(k, n + 9) * 20), y + Math.floor(hash(k, n + 19) * 20), 1 + (n % 2), 1, '#00000030')
  }
}

const wallCap = '#2d2c3c',
  capRim = '#77758f',
  faceTop = '#7a7490',
  faceLow = '#625c78',
  skirting = '#3b3447'

function paintWall(R, s, t, x, y) {
  const below = s.tiles[t.at + s.width]
  const face = below && below.kind !== 'wall'
  const W = s.width
  const isWall = (k) => s.tiles[k]?.kind === 'wall' || s.tiles[k]?.kind === 'door'
  if (!face) {
    // Seen from above: the dark top of the wall, lit along open edges.
    R(x, y, T, T, wallCap)
    if (!isWall(t.at - W)) R(x, y, T, 2, capRim)
    if (!isWall(t.at - 1) && t.at % W) R(x, y, 2, T, capRim + 'aa')
    if (!isWall(t.at + 1)) R(x + T - 2, y, 2, T, '#1c1b28')
    return
  }
  // The south face of a wall: a strip of wall top, papered plaster, then a wooden
  // wainscot down to the floor. The paper takes the colour of the room it faces.
  const paper = { stone: ['#6f6a86', '#655f7b'], slate: ['#5f7790', '#55697f'], brick: ['#8a6a5c', '#7c5e51'], oak: ['#8c7a66', '#7f6e5c'], tile: ['#8fa6ad', '#819aa1'] }[s.rooms[below.room]?.material ?? 'stone'] ?? ['#6f6a86', '#655f7b']
  R(x, y, T, 7, wallCap)
  R(x, y + 6, T, 1, capRim)
  for (let j = 7; j < 14; j++) R(x, y + j, T, 1, paper[0])
  for (let i = 1; i < T; i += 4) R(x + i, y + 8, 1, 6, paper[1])
  R(x, y + 7, T, 1, '#b3aac2')
  R(x, y + 14, T, 1, '#c09a6e')
  R(x, y + 15, T, T - 15, '#6b4a3a')
  for (let i = 2; i < T; i += 7) {
    R(x + i, y + 16, 5, 4, '#5a3d31')
    R(x + i, y + 16, 5, 1, '#7d5845')
  }
  R(x, y + T - 2, T, 2, skirting)
  if (!isWall(t.at - W)) R(x, y, T, 1, capRim)
  if (t.window) {
    R(x + 3, y + 8, 16, 10, ink)
    R(x + 4, y + 9, 14, 8, '#3e6a87')
    R(x + 4, y + 9, 14, 3, '#7fb8d2')
    R(x + 10, y + 9, 2, 8, ink)
    R(x + 5, y + 10, 3, 1, '#e8f6ff')
    R(x + 3, y + 18, 16, 1, '#9a94ad')
  }
}

function paintDoor(R, s, t, x, y) {
  const open = !t.solid
  paintWall(R, s, { ...t, kind: 'wall', window: false }, x, y)
  // Frame
  R(x + 3, y + 2, 16, T - 2, ink)
  R(x + 4, y + 3, 14, T - 3, '#5b3b2c')
  if (open) {
    // Doorway into the room beyond, the door leaf swung back against the frame.
    R(x + 5, y + 4, 12, T - 4, '#181521')
    R(x + 5, y + T - 5, 12, 5, '#2a2433')
    R(x + 5, y + 4, 3, T - 4, '#8a5638')
    R(x + 5, y + 4, 1, T - 4, '#b07a50')
    R(x + 7, y + 12, 1, 2, '#ffcf6b')
  } else {
    R(x + 5, y + 4, 12, T - 4, '#8a5638')
    R(x + 5, y + 4, 12, 1, '#b07a50')
    R(x + 6, y + 6, 4, 6, '#6c412c')
    R(x + 12, y + 6, 4, 6, '#6c412c')
    R(x + 6, y + 14, 10, 5, '#6c412c')
    R(x + 15, y + 12, 2, 2, '#ffcf6b')
    R(x + 15, y + 12, 1, 1, '#fff2c0')
  }
  R(x + 2, y + T - 1, 18, 1, '#a08a6a') // threshold
}

// Furniture in three-quarter view, anchored to the bottom of its square.
function paintItem(P, o, x, y, now) {
  const { R, disc } = P
  const shadow = (w) => {
    for (let i = 0; i < 3; i++) R(x - w / 2 + i, y + 8 + i, w - i * 2, 1, '#0a081455')
  }
  switch (o.kind) {
    case 'shelf': {
      shadow(20)
      R(x - 10, y - 14, 20, 24, ink)
      R(x - 9, y - 13, 18, 4, '#9a6a45')
      R(x - 9, y - 9, 18, 18, '#5a3a2a')
      for (const row of [0, 1]) {
        const top = y - 8 + row * 8
        R(x - 9, top + 6, 18, 2, '#9a6a45')
        const books = (o.contents ?? []).slice(row * 2, row * 2 + 3)
        let bx = x - 8
        for (const [i, b] of (books.length ? books : []).entries()) {
          const w = 3 + (i % 2)
          R(bx, top, w, 6, b.cover ?? '#be5352')
          R(bx, top, 1, 6, '#ffffff33')
          R(bx, top + 2, w, 1, '#00000040')
          bx += w + 1
        }
      }
      break
    }
    case 'desk':
      shadow(22)
      R(x - 11, y - 6, 22, 14, ink)
      R(x - 10, y - 5, 20, 7, '#b07a4c')
      R(x - 10, y - 5, 20, 1, '#d29a62')
      R(x - 10, y + 2, 20, 5, '#7b4c33')
      R(x - 9, y + 7, 2, 2, ink)
      R(x + 7, y + 7, 2, 2, ink)
      R(x - 5, y - 4, 7, 5, '#efe5cf')
      R(x - 4, y - 3, 5, 1, '#9d8f7c')
      R(x - 4, y - 1, 4, 1, '#9d8f7c')
      break
    case 'crate':
      shadow(18)
      R(x - 9, y - 9, 18, 18, ink)
      R(x - 8, y - 8, 16, 6, '#c99460')
      for (const j of [0, 3]) R(x - 8, y - 8 + j, 16, 1, '#a8774a')
      R(x - 8, y - 2, 16, 10, '#9a6a40')
      R(x - 8, y - 2, 16, 1, '#5e3c24')
      R(x - 8, y - 2, 2, 10, '#7a5030')
      R(x + 6, y - 2, 2, 10, '#7a5030')
      for (let i = 0; i < 10; i++) {
        R(x - 6 + i * 1.2, y - 1 + i * 0.9, 2, 1, '#6b4529')
        R(x + 5 - i * 1.2, y - 1 + i * 0.9, 2, 1, '#6b4529')
      }
      for (const [u, v] of [[-7, -1], [6, -1], [-7, 6], [6, 6]]) R(x + u, y + v, 1, 1, '#e8c58a')
      break
    case 'plant':
      shadow(14)
      R(x - 5, y, 10, 8, ink)
      R(x - 4, y + 1, 8, 6, '#b5643e')
      R(x - 4, y + 1, 8, 1, '#d98457')
      disc(x, y - 4, 7.5, ink)
      disc(x, y - 4, 6.5, '#3f7a4a')
      disc(x - 2, y - 6, 4, '#56a05c')
      disc(x + 3, y - 3, 3, '#326640')
      R(x - 3, y - 8, 2, 1, '#9ad08a')
      break
    case 'lamp': {
      const flicker = Math.sin(now / 170 + x) > 0.97 ? 1 : 0
      shadow(10)
      R(x - 1, y + 1, 2, 7, '#3a3442')
      R(x - 4, y + 7, 8, 2, ink)
      disc(x, y - 2, 6.5, ink)
      disc(x, y - 2, 5.5, '#e7a54f')
      disc(x, y - 3, 4, flicker ? '#fff0c4' : '#ffd88a')
      disc(x - 1, y - 4, 1.6, '#fffbe8')
      break
    }
    case 'chair':
      shadow(12)
      R(x - 5, y - 8, 10, 6, ink)
      R(x - 4, y - 7, 8, 4, '#7b4c33')
      R(x - 6, y - 2, 12, 6, ink)
      R(x - 5, y - 1, 10, 4, '#a06a44')
      break
    case 'rock':
      shadow(8)
      disc(x, y + 3, 4, ink)
      disc(x, y + 2.5, 3.2, '#8d8189')
      R(x - 2, y + 1, 2, 1, '#c9bfb5')
      break
    default:
      shadow(12)
      R(x - 6, y - 4, 12, 10, '#5a5466')
  }
}

// ---------- size ----------
// One square is 5 ft (22 px). People fill one square. Curses keep the original
// Platform 04 art at 1×: never shrunk, never redrawn. A curse wider than its space
// spills a little past the edges. A large curse can also take a 2 × 2 space (10 ft).
// Fare Eater at one square. Same parts and colours as the Platform 04 original in
// arena/actors.mjs (kind 'ticket'), laid out at Pocket proportions: about 17 × 14 px.
export function smallFareEater(c, now) {
  const { R, seg, disc } = pixels(c)
  const dark = '#121123',
    paper = '#ffefcc',
    accent = '#ff9158',
    t = now / 1000
  for (const d of [-1, 1])
    for (let j = -1; j <= 1; j++) {
      const u = d * (7 + Math.round(Math.sin(j * 3 + t * 9))),
        v = j * 4
      seg(d * 3, 0, u, v - 2, dark, 2)
      seg(u, v - 2, u + d, v + 1, dark)
      R(u, v - 3, 1, 1, accent)
    }
  const y = Math.round(Math.sin(t * 9) * 0.6)
  R(-6, y - 5, 12, 10, dark)
  R(-5, y - 4, 10, 8, accent)
  R(-4, y - 4, 8, 1, paper)
  for (let i = -4; i <= 4; i += 2) R(i, y + 2, 1, 1, dark)
  const blink = Math.sin(t * 2.7) < -0.93
  disc(0, y - 0.5, 3.2, dark)
  if (!blink) {
    disc(0, y - 0.5, 2.3, paper)
    R(Math.round(Math.sin(t)), y - 2, 1, 3, dark)
  } else R(-2, y - 1, 5, 1, paper)
  for (const d of [-1, 1]) seg(d * 3, y + 4, d * 1, y + 6, dark, 2)
}

// Squares a figure stands on. People and small curses take one; a large curse 2 × 2.
const team = (a) => (a.curse ? '#ff6b7f' : a.id === 'b' ? '#7fe6da' : '#ffab6b')
// Tags show for the selected figure, and for a moment after a figure is tapped.
let selected = 'b'
const shown = new Map()
let grid = true
function paintScene(canvas, s, now, art) {
  const c = canvas.getContext('2d')
  c.imageSmoothingEnabled = false
  const P = pixels(c)
  const { R } = P
  const ox = AREA.x * T,
    oy = AREA.y * T
  c.clearRect(0, 0, canvas.width, canvas.height)
  c.save()
  c.translate(-ox, -oy)
  const inside = (k) => {
    const x = k % s.width,
      y = Math.floor(k / s.width)
    return x >= AREA.x && x < AREA.x + AREA.w && y >= AREA.y && y < AREA.y + AREA.h
  }
  // 1. floors and walls
  for (const t of s.tiles) {
    if (!inside(t.at)) continue
    const x = (t.at % s.width) * T,
      y = Math.floor(t.at / s.width) * T
    if (t.kind === 'door') paintDoor(R, s, t, x, y)
    else if (t.kind === 'wall' && t.solid) paintWall(R, s, t, x, y)
    else paintFloor(R, t, x, y, s.rooms[t.room]?.material ?? 'stone')
  }
  // 2. contact shadow where floor meets the wall face above it
  for (const t of s.tiles) {
    if (!inside(t.at) || t.kind === 'wall' || t.kind === 'door') continue
    const x = (t.at % s.width) * T,
      y = Math.floor(t.at / s.width) * T
    const up = s.tiles[t.at - s.width]
    if (up?.kind === 'wall' || up?.kind === 'door')
      for (let i = 0; i < 4; i++) R(x, y + i, T, 1, '#0b0914' + ['77', '55', '33', '18'][i])
    const left = s.tiles[t.at - 1]
    if (left?.kind === 'wall') R(x, y, 2, T, '#0b091440')
  }
  // 2b. 5 ft squares: a faint dot at each corner and a thin seam, like a battle map.
  if (grid)
    for (const t of s.tiles) {
      if (!inside(t.at) || t.kind === 'wall' || t.kind === 'door') continue
      const x = (t.at % s.width) * T,
        y = Math.floor(t.at / s.width) * T
      R(x, y, T, 1, '#ffffff1a')
      R(x, y, 1, T, '#ffffff1a')
      R(x, y, 2, 2, '#ffffff48')
    }
  // 3. evening ambience, then window light: shafts falling down and to the right
  c.save()
  c.fillStyle = '#1b1636'
  c.globalAlpha = 0.28
  c.fillRect(ox, oy, AREA.w * T, AREA.h * T)
  c.restore()
  c.save()
  c.globalCompositeOperation = 'lighter'
  for (const t of s.tiles) {
    if (!t.window || !inside(t.at)) continue
    const x = (t.at % s.width) * T,
      y = Math.floor(t.at / s.width) * T
    const g = c.createLinearGradient(x, y + 18, x + 30, y + 90)
    g.addColorStop(0, '#7fb6e044')
    g.addColorStop(1, '#7fb6e000')
    c.fillStyle = g
    c.beginPath()
    c.moveTo(x + 3, y + 18)
    c.lineTo(x + 19, y + 18)
    c.lineTo(x + 19 + 34, y + 18 + 72)
    c.lineTo(x + 3 + 34, y + 18 + 72)
    c.closePath()
    c.fill()
  }
  c.restore()
  // A soft base marks the squares a figure stands on: a dark contact shadow and
  // corner ticks in the figure's colour (brighter when selected).
  function base(x, y, size, col, on) {
    const half = (size * T) / 2
    for (let i = 0; i < 3; i++)
      R(x - half + 4 + i * 2, y + half - 5 + i, size * T - 8 - i * 4, 1, '#0a081477')
    const a = on ? 'ff' : '88'
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const cx = x + i * (half - 2),
          cy = y + j * (half - 2)
        R(cx - (i > 0 ? 3 : 0), cy, 4, 1, col + a)
        R(cx, cy - (j > 0 ? 3 : 0), 1, 4, col + a)
      }
  }
  // 4. furniture and figures, back to front
  const drawables = []
  for (const o of s.objects) {
    if (o.removed || o.carrier || !inside(o.at) || (!o.count && o.kind !== 'shelf')) continue
    drawables.push({ y: Math.floor(o.at / s.width), z: 0, draw: (x, y) => paintItem(P, o, x, y, now), at: o.at })
  }
  for (const a of Object.values(s.cast)) {
    if (a.hidden || !inside(a.at)) continue
    drawables.push({
      y: Math.floor(a.at / s.width),
      z: 1,
      at: a.at,
      draw: (x, y) => {
        base(x, y, 1, team(a), a.id === selected)
        // Art may rise into the square behind (height) but never past the sides or
        // the bottom of its own square.
        c.save()
        c.beginPath()
        c.rect(x - T / 2, y - T * 1.5, T, T * 2)
        c.clip()
        if (a.curse) {
          c.translate(x, y + 1)
          smallFareEater(c, now)
          c.restore()
        } else {
          c.save()
          c.translate(x, y - 1)
          fieldAvatar(c, pocketPerson(a), 'Pocket', a.id === 'b' ? -Math.PI / 2 : Math.PI, now, {})
          c.restore()
          c.restore()
        }
      },
    })
  }
  if (s.large && inside(s.large.corner)) {
    const k = s.large.corner
    drawables.push({
      y: Math.floor(k / s.width) + 1,
      z: 1,
      at: k,
      draw: () => {
        const cx = (k % s.width) * T + T,
          cy = Math.floor(k / s.width) * T + T
        base(cx, cy, 2, '#ff6b7f', selected === 'large')
        c.save()
        c.beginPath()
        c.rect(cx - T, cy - T * 2.5, T * 2, T * 3.5)
        c.clip()
        c.translate(cx, cy - 1)
        art.figure(c, s.large.art, 0, now, 'Idle')
        c.restore()
      },
    })
  }
  drawables.sort((p, q) => p.y - q.y || p.z - q.z)
  for (const d of drawables) d.draw((d.at % s.width) * T + T / 2, Math.floor(d.at / s.width) * T + T / 2)
  // 5. lamp light and a gentle vignette
  c.save()
  c.globalCompositeOperation = 'lighter'
  for (const o of s.objects) {
    if (o.kind !== 'lamp' || o.off || !inside(o.at)) continue
    const x = (o.at % s.width) * T + T / 2,
      y = Math.floor(o.at / s.width) * T + 2
    const r = 58 + Math.sin(now / 600 + x) * 2
    const g = c.createRadialGradient(x, y + 8, 0, x, y + 8, r)
    g.addColorStop(0, '#ffb45a66')
    g.addColorStop(0.45, '#ff9a4a22')
    g.addColorStop(1, '#ff9a4a00')
    c.fillStyle = g
    c.fillRect(x - r, y + 8 - r, r * 2, r * 2)
  }
  c.restore()
  c.restore()
  const v = c.createRadialGradient(
    canvas.width / 2,
    canvas.height / 2,
    canvas.height * 0.35,
    canvas.width / 2,
    canvas.height / 2,
    canvas.width * 0.75,
  )
  v.addColorStop(0, '#0d0b1800')
  v.addColorStop(1, '#0d0b1888')
  c.fillStyle = v
  c.fillRect(0, 0, canvas.width, canvas.height)
}

// Lettering sized for the screen, not the pixel art: bold, outlined, high contrast.
// Name tags follow the Breach board: a dark pill, the name in the character's colour
// and one slim HP bar that turns amber then red.
const TAG = 26
function text(c, str, x, y, color, size = TAG, align = 'center') {
  c.font = 'bold ' + size + 'px Consolas, monospace'
  c.textAlign = align
  c.lineJoin = 'round'
  c.lineWidth = Math.round(size / 4)
  c.strokeStyle = '#07060c'
  c.strokeText(str, x, y)
  c.fillStyle = color
  c.fillText(str, x, y)
  return c.measureText(str).width
}
function tag(c, name, col, x, y, f) {
  c.font = 'bold ' + TAG + 'px Consolas, monospace'
  const w = Math.round(c.measureText(name).width + 22),
    h = TAG + 10
  // Keep the whole tag on screen near the edges.
  x = Math.min(c.canvas.width - w / 2 - 6, Math.max(w / 2 + 6, x))
  const left = Math.round(x - w / 2)
  c.fillStyle = '#07060c'
  c.fillRect(left - 2, y - h - 2, w + 4, h + 4)
  c.fillStyle = '#161a2a'
  c.fillRect(left, y - h, w, h)
  c.fillStyle = col
  c.fillRect(left, y - 4, w, 4)
  text(c, name, x, y - 11, col)
  if (f != null) healthBar(c, x - 36, y + 6, 72, 9, f)
}
function tags(c, s) {
  c.save()
  // Room names, as on the live table but larger.
  for (const [r, room] of s.rooms.entries()) {
    if (room.label == null || !r) continue
    const k = room.label,
      x = (k % s.width) - AREA.x,
      y = Math.floor(k / s.width) - AREA.y
    if (x < 0 || y < 0 || x >= AREA.w || y >= AREA.h) continue
    text(c, room.name.toUpperCase(), (x + 0.5) * T * SCALE, (y + 0.75) * T * SCALE, '#d9f2e9', 22)
  }
  const now = performance.now()
  for (const a of Object.values(s.cast)) {
    if (a.hidden || (a.id !== selected && !(shown.get(a.id) > now))) continue
    const x = ((a.at % s.width) - AREA.x + 0.5) * T * SCALE,
      y = (Math.floor(a.at / s.width) - AREA.y) * T * SCALE - 14
    const col = a.curse ? '#ff7a8c' : a.id === 'b' ? '#86f0e3' : '#ffb27a'
    tag(c, a.curse ? 'CURSE' : a.name.toUpperCase(), col, x, y, a.hp / a.hpMax)
  }
  if (s.large && (selected === 'large' || shown.get('large') > now)) {
    const k = s.large.corner
    tag(c, 'LARGE CURSE', '#ff7a8c', ((k % s.width) - AREA.x + 1) * T * SCALE, (Math.floor(k / s.width) - AREA.y) * T * SCALE - 26)
  }
  // Scale bar: one square is 5 ft.
  const sq = T * SCALE,
    bx = 22,
    by = c.canvas.height - 22
  c.fillStyle = '#07060ce6'
  c.fillRect(bx - 14, by - 40, sq * 2 + 28, 56)
  c.fillStyle = '#f2e6cf'
  c.fillRect(bx, by - 2, sq, 8)
  c.fillStyle = '#8f8ca3'
  c.fillRect(bx + sq, by - 2, sq, 8)
  for (const i of [0, 1, 2]) c.fillRect(bx + i * sq - (i === 2 ? 2 : 0), by - 8, 2, 14)
  text(c, '5 ft', bx + sq / 2, by - 14, '#f2e6cf', 20)
  text(c, '10 ft', bx + sq * 1.5, by - 14, '#c9c4d8', 20)
  c.restore()
}
function healthBar(c, x, y, w, h, f) {
  const col = f > 0.5 ? '#5fdc8a' : f > 0.25 ? '#ffc65a' : '#ff5f6d'
  x = Math.round(x)
  c.fillStyle = '#0a0b12'
  c.fillRect(x - 1, y - 1, w + 2, h + 2)
  c.fillStyle = '#262a3a'
  c.fillRect(x, y, w, h)
  c.fillStyle = col
  c.fillRect(x, y, Math.round(w * f), h)
  c.fillStyle = '#ffffff55'
  c.fillRect(x, y, Math.round(w * f), 1)
}

// ---------- the HUD bar comparison ----------
function bars(canvas) {
  const c = canvas.getContext('2d')
  c.imageSmoothingEnabled = false
  c.fillStyle = '#0d1018'
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.font = 'bold 13px Consolas, monospace'
  const label = (t, x, y, col = '#8f8ca3') => {
    c.fillStyle = col
    c.fillText(t, x, y)
  }
  // Now: striped segments
  label('NOW', 16, 26)
  for (const [i, [f, a, b]] of [
    [83 / 90, '#ff5f7a', '#c43a55'],
    [42 / 42, '#6fc8ff', '#3e86c4'],
  ].entries()) {
    const y = 40 + i * 22
    c.fillStyle = '#07080d'
    c.fillRect(16, y, 220, 14)
    for (let x = 0; x < 216 * f; x += 8) {
      c.fillStyle = a
      c.fillRect(18 + x, y + 2, 6, 10)
      c.fillStyle = b
      c.fillRect(24 + x, y + 2, 2, 10)
    }
  }
  // Proposed: one framed bar, label inside the frame, colour by how hurt you are.
  label('PROPOSED', 280, 26, '#ffd384')
  const framed = (x, y, tag, f, num, cols) => {
    c.fillStyle = '#07080d'
    c.fillRect(x, y, 250, 20)
    c.fillStyle = '#3c4260'
    c.fillRect(x + 2, y + 2, 246, 16)
    c.fillStyle = '#151a28'
    c.fillRect(x + 4, y + 4, 34, 12)
    c.fillStyle = cols[0]
    c.fillText(tag, x + 8, y + 15)
    c.fillStyle = '#0b0d15'
    c.fillRect(x + 40, y + 4, 166, 12)
    const fill = Math.round(166 * f)
    c.fillStyle = cols[1]
    c.fillRect(x + 40, y + 4, fill, 12)
    c.fillStyle = '#ffffff40'
    c.fillRect(x + 40, y + 4, fill, 2)
    c.fillStyle = '#00000040'
    c.fillRect(x + 40, y + 13, fill, 3)
    c.fillStyle = '#f2e6cf'
    c.fillText(num, x + 210, y + 15)
  }
  framed(280, 36, 'HP', 83 / 90, '83/90', ['#ff8fae', '#5fdc8a'])
  framed(280, 60, 'CE', 1, '42/42', ['#8fd0ff', '#6fc8ff'])
  label('HURT', 560, 26)
  framed(560, 36, 'HP', 40 / 90, '40/90', ['#ff8fae', '#ffc65a'])
  framed(560, 60, 'HP', 14 / 90, '14/90', ['#ff8fae', '#ff5f6d'])
  label('ON THE MAP', 16, 112)
  c.save()
  c.translate(0, 0)
  const pill = (x, y, name, col, f) => {
    c.font = 'bold 13px Consolas, monospace'
    const w = c.measureText(name).width + 16
    c.fillStyle = '#0d0f1ae6'
    c.fillRect(x, y, w, 19)
    c.fillStyle = col
    c.fillRect(x, y + 18, w, 2)
    c.fillText(name, x + 8, y + 14)
    healthBar(c, x + w / 2 - 22, y + 25, 44, 5, f)
  }
  pill(16, 124, 'AVERY', '#7fe6da', 83 / 90)
  pill(120, 124, 'AKI', '#ffab6b', 40 / 90)
  pill(200, 124, 'CURSE', '#ff6b7f', 14 / 90)
  c.restore()
}

// ---------- page ----------
export async function styleTest() {
  document.title = 'CNS · Style test'
  document.body.className = 'lab'
  document.body.innerHTML = `<header><strong><span>▤</span> CNS</strong><b>Style test</b><nav><a href="/#field" target="_blank" rel="noopener">Earlier field study ↗</a><a href="/">DM table</a></nav></header>
  <div class="tests"><small>RECORDS · HALLWAY · THREE-QUARTER VIEW</small><h1>Same room, two looks</h1>
  <p>The live table today, and a style test built from the earlier builder's (Astra 6.3) field study and Breach 07 board. Walls show a front face, doors sit in the wall with a frame and handle, floors have planks and flagstones, and window and lamp light fall across the room. Nothing here changes the live table.</p>
  <p>Scale: every square is 5 ft. The DM sets each curse's size: one square, 2 × 2 or 3 × 3. A one-square curse uses a small version of its own design. Art can rise into the square behind it but never spills sideways or down, and corner ticks mark each figure's squares. Only the selected figure (Avery) shows a name tag. Tap any other figure to see its tag for a moment. <button id="gridToggle">5 ft grid on</button></p>
  <div class="pair"><figure><figcaption>Live table now</figcaption><canvas id="now"></canvas></figure>
  <figure><figcaption>Style test</figcaption><canvas id="next"></canvas></figure></div>
  <h2>Health and CE bars</h2><canvas id="bars" width="840" height="170"></canvas></div>`
  const s = scene()
  const art = { ...platformArt(), scratch: Object.assign(document.createElement('canvas'), { width: 64, height: 64 }) }
  // Live renderer, cropped to the same squares.
  const full = document.createElement('canvas'),
    live = renderer(full)
  const now = document.getElementById('now'),
    next = document.getElementById('next')
  for (const cv of [now, next]) {
    cv.width = AREA.w * T * SCALE
    cv.height = AREA.h * T * SCALE
    cv.style.width = '100%'
    cv.style.imageRendering = 'pixelated'
  }
  const native = Object.assign(document.createElement('canvas'), { width: AREA.w * T, height: AREA.h * T })
  bars(document.getElementById('bars'))
  next.onclick = (e) => {
    const r = next.getBoundingClientRect()
    const cx = Math.floor(((e.clientX - r.left) / r.width) * AREA.w) + AREA.x,
      cy = Math.floor(((e.clientY - r.top) / r.height) * AREA.h) + AREA.y
    const k = cy * s.width + cx
    const who = Object.values(s.cast).find((a) => !a.hidden && a.at === k)
    const lk = s.large?.corner
    const large = lk != null && [lk, lk + 1, lk + s.width, lk + s.width + 1].includes(k)
    const id = who?.id ?? (large ? 'large' : null)
    if (id) shown.set(id, performance.now() + 2500)
  }
  document.getElementById('gridToggle').onclick = (e) => {
    grid = !grid
    e.target.textContent = grid ? '5 ft grid on' : '5 ft grid off'
  }
  document.getElementById('bars').style.maxWidth = '100%'
  function frame(t) {
    live.draw(t, { state: s, grid: false, publicView: false })
    const nc = now.getContext('2d')
    nc.imageSmoothingEnabled = false
    nc.drawImage(full, AREA.x * T * 2, AREA.y * T * 2, AREA.w * T * 2, AREA.h * T * 2, 0, 0, now.width, now.height)
    paintScene(native, s, t, art)
    const xc = next.getContext('2d')
    xc.imageSmoothingEnabled = false
    xc.drawImage(native, 0, 0, next.width, next.height)
    tags(xc, s)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
