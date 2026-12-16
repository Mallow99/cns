import { frontageFrame } from './frontage.mjs'
import { quay } from './quay.mjs'
import { clamp, smooth, mix } from './camera.mjs'
import { space, plume, color, tint } from './volume.mjs'
import { noise } from './sets.mjs'
import { fieldAvatar } from '../actors.mjs'
import { pocketPerson } from '../render.mjs'
import { doorVertical } from '../court.mjs'
import { stage } from './stage.mjs'
import { perform } from './perform.mjs'
import { monsters } from './timeline.mjs'

const { sin, cos, PI, hypot, abs, floor, max, min } = Math
const ink = color('#131327'),
  trim = color('#7591a6'),
  metal = color('#384967'),
  light = color('#fff5b0')
const neon = color('#55dfdf'),
  wood = color('#a46047'),
  brass = color('#ee994a')
const floorTone = { stone: '#47506c', slate: '#315373', oak: '#975959', brick: '#794055', tile: '#4e7687' }

export function releaseCamera(t) {
  const pre = t < 0
  const orbit = smooth(t / 65),
    away = 1 - (1 - clamp(t / 22)) ** 3
  const tail = smooth((t - 48) / 23)
  const shake = pre ? 0 : 5 * (1 - clamp(t / 17)) ** 2
  return {
    az: pre ? mix(-38, -18, smooth((t + 12) / 12)) : -18 + 118 * orbit,
    el: pre ? mix(51, 17, smooth((t + 12) / 12)) : 14 + 9 * orbit + 12 * tail,
    scale: pre ? mix(44, 86, smooth((t + 12) / 12)) : 42 - 23 * away + 15 * tail,
    distance: 20,
    center: [0, 0, pre ? 0.56 : 0.6 + 3.28 * away - 3.05 * tail],
    origin: [200 + shake * sin(13 * t), 113 + shake * cos(9 * t)],
  }
}

function furnishing(draw, o, x, z, lit, yaw = 0) {
  const { kind, count, off, cover, covers } = o
  const cy = cos(yaw),
    sy = sin(yaw)
  const b = (u, v, y, w, d, h, c) =>
    draw.rotBox(x + u * cy - v * sy, z + u * sy + v * cy, y, w, d, h, yaw, c, lit)
  b(0, 0, 0.005, 0.83, 0.72, 0.01, ink)
  if (kind === 'lamp') {
    b(0, 0, 0, 0.32, 0.32, 0.14, metal)
    b(0, 0, 0.14, 0.075, 0.075, 1.38, brass)
    b(0, 0, 1.52, 0.29, 0.29, 0.48, off ? metal : light)
    b(0, 0, 2, 0.39, 0.39, 0.08, metal)
  } else if (kind === 'plant') {
    b(0, 0, 0, 0.46, 0.46, 0.4, wood)
    for (let i = 0; i < 9; i++)
      b(
        0.23 * cos(i * 2.4),
        0.23 * sin(i * 2.4),
        0.4,
        0.17,
        0.16,
        0.17 + noise(i) * 0.55,
        i % 2 ? color('#46b6a1') : color('#16736f'),
      )
  } else if (kind === 'desk' || kind === 'chair') {
    const desk = kind === 'desk'
    const w = desk ? 0.97 : 0.55,
      h = desk ? 0.62 : 0.37
    for (const u of [-1, 1]) for (const v of [-1, 1]) b(u * w * 0.4, v * 0.24, 0, 0.07, 0.07, h, metal)
    b(0, 0, h, w, 0.64, 0.12, desk ? wood : metal)
    if (!desk) b(0, -0.27, h + 0.12, w, 0.1, 0.45, trim)
    else b(0, 0, h + 0.12, w, 0.65, 0.04, brass)
  } else if (kind === 'shelf' || kind === 'stall') {
    b(0, -0.24, 0, 0.93, 0.1, 1.82, wood)
    for (const sgn of [-1, 1]) b(sgn * 0.42, -0.1, 0, 0.09, 0.38, 1.82, wood)
    for (let j = 0; j < 4; j++) b(0, -0.1, 0.12 + j * 0.43, 0.96, 0.42, 0.08, brass)
    if (kind === 'shelf')
      for (let j = 0; j < min(3, count); j++)
        b(-0.26 + j * 0.24, -0.02, 1.06, 0.16, 0.22, 0.36, covers?.[j] ? color(covers[j]) : neon)
  } else if (kind === 'book') {
    b(0, 0, 0.01, 0.28, 0.36, 0.08, cover ? color(cover) : neon)
    b(0.11, 0, 0.02, 0.06, 0.32, 0.06, light)
  } else if (kind === 'sink') {
    b(0, -0.12, 0, 0.34, 0.34, 0.56, metal)
    b(0, -0.12, 0.56, 0.78, 0.48, 0.26, trim)
    b(0, -0.08, 0.76, 0.58, 0.32, 0.08, ink)
    b(0, -0.28, 0.82, 0.1, 0.14, 0.18, brass)
  } else if (kind === 'rock') b(0, 0, 0, 0.32, 0.28, 0.19, trim)
  else {
    b(0, 0, 0, 0.77, 0.77, 0.77, wood)
    for (const u of [-0.28, 0.28]) b(u, 0, 0, 0.08, 0.8, 0.8, brass)
  }
}

export function spatial(plan, createCanvas) {
  const { board, opening = board, at, palette } = plan
  const out = createCanvas(400, 225)
  const brush = stage(createCanvas(400, 225), createCanvas)
  const pos = (k) => [
    (k % board.width) - (at % board.width),
    floor(k / board.width) - floor(at / board.width),
  ]
  const breaks = board.tiles
    .filter((t) => t.damage === 'breach' && opening.tiles[t.at].solid)
    .map((t) => pos(t.at))
  const sparks = palette.map(color)
  return (t, shot = releaseCamera(t)) => {
    if (plan.outside && t >= 7) return frontageFrame(out, plan.outside, t - 2, palette)
    if (plan.exterior === 'quay' && t >= (plan.pocket ? 7 : 0) && t < 52)
      return quay(out, plan.pocket ? t - 2 : t, palette)
    const insert=plan.pocket?.subject
    const world = t < (insert?0:3) ? opening : board
    const draw = space(out, shot)
    const az = (shot.az * PI) / 180
    const charge = plan.pocket && !insert && t < 0 ? smooth((t + 4.2) / 4.2) : 0
    const energy = insert ? 0.12 : t < 0 ? 0.12 + charge * 0.83 : 0.97 * (1 - smooth((t - 8) / 50))
    const glow = (x, z) => energy * max(0, 1 - hypot(x, z) / 8)
    const W = world.width
    const tileAt = (u, v) => (u >= 0 && u < W && v >= 0 && v < world.height ? world.tiles[v * W + u] : null)
    const WALL = 0.28,
      ARM = 0.505 - WALL / 2,
      ARM_OFF = (0.505 + WALL / 2) / 2
    const conn = (n) => !!n && n.kind !== 'fog' && (n.kind === 'wall' || n.kind === 'door')
    for (const tile of world.tiles) {
      if (tile.kind === 'fog') continue
      const [x, z] = pos(tile.at)
      if (hypot(x, z) > 14) continue
      const gx = tile.at % W,
        gy = floor(tile.at / W)
      const nW = tileAt(gx - 1, gy),
        nE = tileAt(gx + 1, gy),
        nN = tileAt(gx, gy - 1),
        nS = tileAt(gx, gy + 1)
      const lit = glow(x, z)
      const b = (u, v, y, w, d, h, c) => draw.box(x + u, z + v, y, w, d, h, c, lit)
      const paintSlab = (u, v, w, d, mat) => {
        const base = color(floorTone[mat] ?? '#35405b')
        const slab = tint(base, 0.96 + 0.065 * noise(tile.at + 3), 0)
        b(u, v, -0.32, w, d, 0.29, ink)
        b(u, v, -0.03, w, d, 0.03, slab)
        if (mat === 'oak' && w > 0.7) {
          const grain = tint(base, 0.86, 0)
          b(u, v - 0.24, 0, w, 0.025, 0.004, grain)
          b(u, v + 0.26, 0, w, 0.025, 0.004, grain)
        } else if (w > 0.7 && noise(tile.at + 11) > 0.72) {
          b((noise(tile.at) - 0.5) * 0.4, (noise(tile.at + 5) - 0.5) * 0.4, 0, 0.16, 0.12, 0.004, tint(base, 0.9, 0))
        }
      }
      if (tile.kind === 'floor') {
        paintSlab(0, 0, 1.018, 1.018, tile.material ?? 'stone')
        continue
      }
      const matOf = (n) => (n && n.kind !== 'wall' && n.kind !== 'door' && n.kind !== 'fog' ? n.material : null)
      const qPick = (list) => list.map(matOf).find(Boolean)
      const qNW = qPick([nN, nW, tileAt(gx - 1, gy - 1)])
      const qNE = qPick([nN, nE, tileAt(gx + 1, gy - 1)])
      const qSW = qPick([nS, nW, tileAt(gx - 1, gy + 1)])
      const qSE = qPick([nS, nE, tileAt(gx + 1, gy + 1)])
      if (qNW) paintSlab(-0.25, -0.25, 0.515, 0.515, qNW)
      if (qNE) paintSlab(0.25, -0.25, 0.515, 0.515, qNE)
      if (qSW) paintSlab(-0.25, 0.25, 0.515, 0.515, qSW)
      if (qSE) paintSlab(0.25, 0.25, 0.515, 0.515, qSE)
      const front = (x - (insert ? shot.center[0] : 0)) * sin(az) + (z - (insert ? shot.center[1] : 0)) * cos(az)
      const h = (tile.wallHeight ?? 2.48) - ((tile.wallHeight ?? 2.48) - 0.52) * smooth((front - 0.12) / 1.35)
      if (tile.kind === 'door') {
        const vert = doorVertical(world.tiles, W, tile)
        const jambH = min(h, 2.08)
        const jTrim = tile.trim ? color(tile.trim) : brass
        if (vert) {
          for (const sgn of [-1, 1]) {
            b(0, sgn * 0.42, 0, WALL + 0.04, 0.16, min(jambH, 0.11), ink)
            b(0, sgn * 0.42, 0.11, WALL, 0.16, max(0, jambH - 0.11), metal)
            b(0, sgn * 0.42, jambH, WALL + 0.03, 0.16, 0.07, trim)
          }
          if (h > 2.15) {
            b(0, 0, 2.08, WALL, 1.01, h - 2.08, tile.cladding ? color(tile.cladding) : metal)
            b(0, 0, h, WALL + 0.04, 1.01, 0.08, trim)
          }
          b(0, 0, 0, 0.2, 0.78, 0.035, jTrim)
        } else {
          for (const sgn of [-1, 1]) {
            b(sgn * 0.42, 0, 0, 0.16, WALL + 0.04, min(jambH, 0.11), ink)
            b(sgn * 0.42, 0, 0.11, 0.16, WALL, max(0, jambH - 0.11), metal)
            b(sgn * 0.42, 0, jambH, 0.16, WALL + 0.03, 0.07, trim)
          }
          if (h > 2.15) {
            b(0, 0, 2.08, 1.01, WALL, h - 2.08, tile.cladding ? color(tile.cladding) : metal)
            b(0, 0, h, 1.01, WALL + 0.04, 0.08, trim)
          }
          b(0, 0, 0, 0.78, 0.2, 0.035, jTrim)
        }
        const leafH = min(max(0.45, h - 0.04), 2.02)
        if (tile.solid) {
          if (vert) {
            b(0, 0, 0.035, 0.12, 0.72, leafH, wood)
            b(0, 0, leafH * 0.72, 0.135, 0.72, 0.06, jTrim)
            b(0, 0.24, min(leafH - 0.1, 0.94), 0.16, 0.07, 0.07, light)
          } else {
            b(0, 0, 0.035, 0.72, 0.12, leafH, wood)
            b(0, 0, leafH * 0.72, 0.72, 0.135, 0.06, jTrim)
            b(0.24, 0, min(leafH - 0.1, 0.94), 0.07, 0.16, 0.07, light)
          }
        } else {
          const swingJustNow = opening.tiles[tile.at]?.solid && !board.tiles[tile.at]?.solid
          const swing = swingJustNow && t >= 0 ? 1.32 * smooth(t / 10) : 1.32
          const yaw = vert ? PI / 2 - swing : -swing
          const hx = vert ? 0 : -0.36,
            hz = vert ? -0.36 : 0
          const cx = hx + 0.36 * cos(yaw),
            cz = hz + 0.36 * sin(yaw)
          draw.rotBox(x + cx, z + cz, 0.035, 0.72, 0.11, leafH, yaw, wood, lit)
          draw.rotBox(x + cx, z + cz, leafH * 0.72, 0.72, 0.125, 0.055, yaw, jTrim, lit)
          draw.rotBox(
            x + hx + 0.6 * cos(yaw),
            z + hz + 0.6 * sin(yaw),
            min(leafH - 0.1, 0.94),
            0.07,
            0.15,
            0.07,
            yaw,
            light,
            lit,
          )
          if (tile.damage === 'breach')
            for (let i = 0; i < 13; i++)
              b(noise(i) - 0.5, noise(19 * i) - 0.5, 0, 0.15, 0.19, 0.16 * noise(i + 2), trim)
        }
        continue
      }
      if (!tile.solid) {
        if (conn(nW)) b(-0.42, 0, 0, 0.16, WALL, 0.42, metal)
        if (conn(nE)) b(0.42, 0, 0, 0.16, WALL, 0.42, metal)
        if (conn(nN)) b(0, -0.42, 0, WALL, 0.16, 0.42, metal)
        if (conn(nS)) b(0, 0.42, 0, WALL, 0.16, 0.42, metal)
        if (tile.damage === 'breach')
          for (let i = 0; i < 13; i++)
            b(noise(i) - 0.5, noise(19 * i) - 0.5, 0, 0.14, 0.17, 0.15 * noise(i + 2), trim)
        continue
      }
      const wallCol = tile.cladding ? color(tile.cladding) : metal
      const railCol = tile.trim ? color(tile.trim) : neon
      const drawRun = (ox, oz, w, d, y0 = 0, y1 = h, capped = true) => {
        if (y1 <= y0) return
        const baseTop = min(y1, 0.11)
        if (baseTop > y0) b(ox, oz, y0, w + 0.02, d + 0.02, baseTop - y0, ink)
        const bodyBot = max(y0, 0.11)
        if (y1 > bodyBot) b(ox, oz, bodyBot, w, d, y1 - bodyBot, wallCol)
        const railY = h * 0.74
        if (railY >= y0 && railY + 0.065 <= y1) b(ox, oz, railY, w + 0.015, d + 0.015, 0.065, railCol)
        if (capped) b(ox, oz, y1, w + 0.04, d + 0.04, 0.08, trim)
      }
      const cW = conn(nW),
        cE = conn(nE),
        cN = conn(nN),
        cS = conn(nS)
      const runZ = (cN || cS) && !(cW || cE)
      if (tile.window && h > 1.7) {
        if (runZ) {
          drawRun(0, 0, WALL, 1.01, 0, 0.84, false)
          drawRun(0, 0, WALL, 1.01, 1.62, h, true)
          for (const sgn of [-1, 1]) drawRun(0, sgn * 0.41, WALL, 0.19, 0.84, 1.62, false)
          b(0, 0, 0.84, 0.1, 0.64, 0.78, color('#467da1'))
          b(0, 0, 0.84, 0.14, 0.05, 0.78, trim)
        } else {
          drawRun(0, 0, 1.01, WALL, 0, 0.84, false)
          drawRun(0, 0, 1.01, WALL, 1.62, h, true)
          for (const sgn of [-1, 1]) drawRun(sgn * 0.41, 0, 0.19, WALL, 0.84, 1.62, false)
          b(0, 0, 0.84, 0.64, 0.1, 0.78, color('#467da1'))
          b(0, 0, 0.84, 0.05, 0.14, 0.78, trim)
        }
      } else if (tile.damage === 'peek' && h > 1.35) {
        if (runZ) {
          drawRun(0, 0, WALL, 1.01, 0, 0.96, false)
          drawRun(0, 0, WALL, 1.01, 1.44, h, true)
          for (const sgn of [-1, 1]) drawRun(0, sgn * 0.36, WALL, 0.29, 0.96, 1.44, false)
        } else {
          drawRun(0, 0, 1.01, WALL, 0, 0.96, false)
          drawRun(0, 0, 1.01, WALL, 1.44, h, true)
          for (const sgn of [-1, 1]) drawRun(sgn * 0.36, 0, 0.29, WALL, 0.96, 1.44, false)
        }
      } else {
        drawRun(0, 0, WALL, WALL)
        if (cW) drawRun(-ARM_OFF, 0, ARM, WALL)
        if (cE) drawRun(ARM_OFF, 0, ARM, WALL)
        if (cN) drawRun(0, -ARM_OFF, WALL, ARM)
        if (cS) drawRun(0, ARM_OFF, WALL, ARM)
        if (tile.damage) b(0, 0, 0.22, WALL + 0.05, WALL + 0.05, 0.24, ink)
      }
    }
    const isSolid = (u, v) => {
      const nt = tileAt(u, v)
      return !!nt && nt.kind === 'wall' && nt.solid
    }
    for (const o of world.objects)
      if (!o.carrier) {
        const [x, z] = pos(o.at)
        if (hypot(x, z) < 14) {
          const ogx = o.at % W,
            ogy = floor(o.at / W)
          const yaw = isSolid(ogx, ogy - 1)
            ? 0
            : isSolid(ogx + 1, ogy)
              ? PI / 2
              : isSolid(ogx, ogy + 1)
                ? PI
                : isSolid(ogx - 1, ogy)
                  ? -PI / 2
                  : 0
          furnishing(draw, o, x, z, glow(x, z), yaw)
        }
      }
    for (const p of world.props)
      if (p.wall) {
        const [x, z] = pos(p.at)
        draw.box(x, z, 0, 0.95, 0.95, 1.6, metal, glow(x, z))
      }
    const pin = plan.pocket?.contact
    for (const actor of Object.values(world.cast)) {
      let [x, z] = pos(actor.at)
      const captive = pin && actor.id === plan.pocket.source && t < 2
      const grip = pin && actor.id === pin.captor && t < 2
      if (captive || grip) {
        const offset = captive ? -0.13 : -0.14
        x += offset * pin.dx
        z += offset * pin.dz
      }
      if (hypot(x, z) > 14) continue
      const look = actor.curse ? actor.name.toLowerCase() : pocketPerson(actor)
      if (actor.curse && !monsters.includes(look)) throw Error('Missing spatial look for ' + actor.name)
      brush.c.clearRect(0, 0, 400, 225)
      if (plan.pocket && !actor.curse) {
        const ctx = brush.c,
          source = plan.pocket.source === actor.id
        const down = actor.prone || actor.hp <= 0
        ctx.save()
        ctx.translate(32, down ? 27 : captive ? 20 : 23)
        if (down) {
          const fall=insert && opening.cast[actor.id]?.hp && !opening.cast[actor.id].prone ? smooth(t/9) : 1
          ctx.rotate(PI / 2*fall)
        }
        const before = t < 0
        fieldAvatar(
          ctx,
          look,
          'Pocket',
          grip ? (pin.side < 0 ? 0 : PI) : captive ? (pin.side < 0 ? PI : 0) : (actor.face ?? 0) + az,
          (t * 1000) / 24,
          {
            ready: !down && (!source || t > -4) ? 1 : 0,
            pocketPose: {
              blink: source && t > -6 && t < -5.6,
              speaking: source && !!plan.pocket.line && t < -4 && t > -10 && Math.floor(-t * 3) % 2 === 0,
              hand: grip
                ? [-9 * pin.side, -1]
                : source && before && !down && !insert
                  ? [(pin?.side ?? 1) * (3 + Math.round(3 * smooth((t + 3) / 3))), 1]
                  : undefined,
            },
          },
        )
        ctx.restore()
      } else
        perform(
          brush,
          {
            look,
            x: 32,
            y: 32,
            scale: 1,
            pose: actor.prone || actor.hp <= 0 ? 'down' : 'guard',
            age: 0,
            dir: x > 0 ? -1 : 1,
            theta: (actor.face ?? 0) + az,
          },
          t,
        )
      draw.box(x, z, 0.014, 0.56, 0.32, 0.01, ink)
      draw.sprite(
        brush.c.getImageData(0, 0, 64, 48),
        x,
        z,
        grip ? 0.041 : 0.04,
        plan.pocket && !actor.curse ? 0.082 : 0.064,
      )
    }
    if(insert){
      if(t>=0 && t<24 && insert.kind==='wall')for(let i=0;i<26;i++){
        const age=t/24
        const y=1.35+noise(i)*2*age-4.9*age*age
        if(y>0)draw.box(insert.x+age*cos(i),insert.z+age*sin(i),y,.12,.12,.1,trim)
      }
      return draw.finish()
    }
    if (t < 0) {
      if (charge > 0) {
        // Sparks contract toward the raised hand. Use the profile axis for
        // contact shots and the screen-right axis for a standing release.
        const u = pin?.dx ?? cos(az),
          v = pin?.dz ?? -sin(az)
        const reach = 0.24 + 0.245 * smooth((t + 3) / 3) - (pin ? 0.13 : 0)
        const cx = reach * u + 0.22 * sin(az),
          cz = reach * v + 0.22 * cos(az)
        const h = pin ? 0.93 : 0.69
        for (let i = 0; i < 140; i++) {
          const a = i * 2.4 + t * 2
          const r = (0.045 + 0.17 * noise(i)) * charge
          const y = 2 * noise(i + 333) - 1
          const ring = r * Math.sqrt(1 - y * y)
          draw.dot(cx + ring * cos(a), cz + ring * sin(a), h + r * y, 0.035 * charge, sparks[i % 3])
        }
        draw.dot(cx + 0.21 * sin(az), cz + 0.21 * cos(az), h, 0.14 * charge, sparks[3])
      }
      for (let i = 0; i < 85; i++) {
        const a = i * 2.4 + t * 0.13,
          r = 0.28 + noise(i) * -t * 0.19
        draw.dot(cos(a) * r, sin(a) * r, noise(i + 44) * 1.8, 0.026, sparks[i % 4])
      }
    } else {
      const wave = 8.7 * (1 - (1 - clamp(t / 30)) ** 2)
      if (t < 30)
        for (let i = 0; i < 820; i++) {
          const a = (i * PI) / 410
          if (plan.pocket) {
            const x = (at % board.width) + Math.round(cos(a) * wave)
            const z = floor(at / board.width) + Math.round(sin(a) * wave)
            if (x < 0 || x >= board.width || world.tiles[z * board.width + x]?.kind !== 'floor') continue
          }
          for (const j of [0, 1])
            draw.dot(
              cos(a) * (wave + j * 0.24),
              sin(a) * (wave + j * 0.24),
              0.13 + 0.08 * sin(13 * a),
              0.06,
              sparks[3 - j],
            )
        }
      for (let i = 0; i < 410; i++) {
        const a = i * 2.4,
          life = 24 + noise(17 * i) * 55
        if (t > life) continue
        const u = t / life,
          r = (1 + noise(i) * 8) * u * (2 - u)
        const h = 0.12 + (1 + noise(i + 83) * 9) * 4 * u * (1 - u)
        draw.dot(r * cos(a), r * sin(a), h, 0.036 + noise(i) * 0.045, sparks[(i % 3) + 1])
      }
      if (t >= 3)
        for (const [x, z] of breaks)
          for (let i = 0; i < 36; i++) {
            const age = (t - 3) / 24,
              dx = cos(i) * age,
              dz = sin(i) * age
            const y = 1.6 + noise(i) * age * 5 - 4.9 * age * age
            if (y > 0) draw.box(x + dx, z + dz, y, 0.12, 0.15, 0.19, trim)
          }
      if (t < 70) draw.march(plume(t, palette))
    }
    return draw.finish()
  }
}
