import { color, space, plume } from '../../../arena/cinema/volume.mjs'
import { smooth, clamp } from '../../../arena/cinema/camera.mjs'
import { noise } from '../../../arena/cinema/sets.mjs'
import { seatScene } from '../../../arena/seats.mjs'

// Geometry comes from the same known perimeter as the overhead board.
// An exterior angle cannot use floor contents, a roster or DM-only room labels.
export function frontage(state, audience, at) {
  const site = state.site
  if (!site || !state.sees?.[audience]?.includes(site.outside))
    throw Error('This seat has not seen the surroundings of this building.')
  const view = seatScene(state, audience)
  const perimeter = view.tiles.filter((t) => t.facade)
  if (!perimeter.some((t) => t.at === at)) throw Error('Choose a visible exterior wall.')
  const ground = new Set(view.tiles.filter((t) => t.room === site.outside).map((t) => t.at))
  const fixtures = view.objects
    .filter((o) => !o.carrier && ground.has(o.at))
    .map(({ at, kind, off }) => ({ at, kind, off }))
  const facade = perimeter.map(({ at, kind, solid, window, damage }) => ({ at, kind, solid, window, damage }))
  return {
    at,
    width: state.width,
    site: {
      style: ['terminal', 'clinic', 'school', 'offices', 'warehouse', 'inn'].includes(site.style)
        ? site.style
        : 'plain',
      height: site.height,
      trim: site.trim,
      cladding: site.cladding,
      edge: { left: site.edge.left, right: site.edge.right, top: site.edge.top, bottom: site.edge.bottom },
    },
    facade,
    fixtures,
    ground: [...ground],
  }
}

const steel = color('#394665'),
  stone = color('#777b92'),
  night = color('#171c36'),
  tile = color('#424761')
const glass = color('#638aaa'),
  light = color('#fff0ad'),
  leaf = color('#378c75')
export function frontageFrame(out, plan, t, palette, offset = 0) {
  const { width, at, site, facade, fixtures, ground } = plan
  const x0 = at % width,
    z0 = Math.floor(at / width)
  const { left, top, right, bottom } = site.edge
  const h = site.height
  const pos = (k) => [(k % width) - x0, Math.floor(k / width) - z0]
  const angle = z0 === top ? 180 : z0 === bottom ? 0 : x0 === left ? -90 : 90
  const pull = t < 0 ? 0.28 : 1 - (1 - clamp((t - 4) / 21)) ** 3
  const camera = {
    az: angle + offset - 19 + 40 * smooth(t / 42),
    el: 7 + 9 * pull,
    scale: 39 - 22 * pull,
    distance: 42,
    center: [0, 0, 1.48 + 2.75 * pull],
    origin: [200, 119],
  }
  const draw = space(out, camera)
  const trim = color(site.trim),
    wall = color(site.cladding)
  const heat = t < 0 ? 0 : 1.12 * (1 - smooth((t - 10) / 28))
  const base = (x, z) => heat * Math.max(0, 1 - Math.hypot(x, z) / 9)
  for (const k of ground) {
    const [x, z] = pos(k)
    draw.box(x, z, -0.22, 1.005, 1.005, 0.22, tile, base(x, z) * 0.5)
    draw.box(x, z + 0.48, 0, 1, 0.024, 0.009, steel)
  }
  const w = right - left + 1,
    d = bottom - top + 1,
    mx = (left + right) / 2 - x0,
    mz = (top + bottom) / 2 - z0
  draw.box(mx, mz, -0.24, w, d, 0.22, night)
  draw.box(mx, mz, h, w + 0.2, d + 0.2, 0.16, steel)
  draw.box(mx, mz, h + 0.16, w + 0.22, d + 0.22, 0.06, trim)
  draw.box(mx, mz, h + 0.22, w + 0.3, d + 0.3, 0.1, steel)
  for (let j = 0; j < w; j += 2) draw.box(mx - w / 2 + j + 0.5, mz, h + 0.32, 0.052, d, 0.035, stone)
  for (const side of [-1, 1]) {
    draw.box(mx, mz + side * (d / 2 - 0.1), h + 0.32, w, 0.15, 0.21, stone)
    draw.box(mx + side * (w / 2 - 0.1), mz, h + 0.32, 0.15, d, 0.21, stone)
    for (const i of [-1, 1]) {
      const x = mx + i * (w / 2 - 4),
        z = mz + side * (d / 2 - 3)
      draw.box(x, z, h + 0.32, 2.5, 1.4, 0.11, night)
      draw.box(x, z, h + 0.43, 2.32, 1.2, 0.74, stone)
      draw.box(x, z, h + 1.17, 2.4, 1.3, 0.09, steel)
      for (let g = 0; g < 5; g++) draw.box(x, z, h + 0.5 + g * 0.12, 1.8, 1.25, 0.065, steel)
      draw.box(x - i * 1.8, z, h + 0.4, 1.5, 0.4, 0.3, steel)
    }
  }
  for (let i = -3; i <= 3; i++) draw.box(mx + i * 1.6, mz, h + 0.32, 1.52, 2, 0.05, tile)
  for (const segment of facade) {
    const [x, z] = pos(segment.at)
    const lit = base(x, z)
    const box = (y, w, d, height, c) => draw.box(x, z, y, w, d, height, c, lit)
    if (!segment.solid) {
      if (segment.damage === 'breach') {
        for (let i = 0; i < 17; i++)
          draw.box(
            x + noise(i) - 0.5,
            z + noise(i + 30) - 0.5,
            0,
            0.18,
            0.18,
            noise(i + 24) * 0.28,
            stone,
            lit,
          )
      } else box(0, 1, 1, 0.07, trim)
      continue
    }
    const door = segment.kind === 'door'
    box(0, 0.998, 0.998, h, door ? night : wall)
    box(0, 1.01, 1.01, 0.18, steel)
    box(h - 0.33, 1.02, 1.02, 0.12, trim)
    const side = segment.at % width === left || segment.at % width === right
    box(0.22, 1.018, 1.018, 0.07, stone)
    if (!segment.window && !door) {
      box(0, side ? 1.13 : 0.045, side ? 0.045 : 1.13, h - 0.32, steel)
      if ((side ? z + z0 : x + x0) % 5 === 0) {
        box(0, side ? 1.16 : 0.19, side ? 0.19 : 1.16, h, stone)
        box(h - 0.54, side ? 1.27 : 0.62, side ? 0.62 : 1.27, 0.19, night)
        box(h - 0.49, side ? 1.29 : 0.51, side ? 0.51 : 1.29, 0.1, light)
      }
    }
    if (segment.window || door) {
      const y = door ? 0.28 : 0.8
      box(y, 1.04, 1.04, 1.35, night)
      box(y + 0.05, 1.06, 1.06, 1.21, glass)
      box(y + 0.86, 1.08, 1.08, 0.07, light)
      const vertical = segment.at % width === left || segment.at % width === right
      box(y, vertical ? 1.1 : 0.06, vertical ? 0.06 : 1.1, 1.33, steel)
    }
    if (segment.damage) box(0.98, 1.12, 1.12, segment.damage === 'peek' ? 0.38 : 0.14, night)
  }
  for (const o of fixtures) {
    const [x, z] = pos(o.at)
    if (o.kind === 'lamp') {
      draw.box(x, z, 0, 0.12, 0.12, 1.52, night)
      draw.box(x, z, 1.52, 0.3, 0.3, 0.48, o.off ? steel : light)
      draw.box(x, z, 2, 0.42, 0.42, 0.09, steel)
    } else if (o.kind === 'plant') {
      draw.box(x, z, 0, 0.48, 0.48, 0.42, steel)
      draw.box(x, z, 0.42, 0.59, 0.59, 0.82, leaf)
    } else if (o.kind === 'crate') draw.box(x, z, 0, 0.77, 0.77, 0.77, color('#a46047'), base(x, z))
  }
  if (t >= 0) draw.march(plume(t, palette))
  return draw.finish()
}
