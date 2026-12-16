import { doorVertical } from './court.mjs'
import { present } from './objects.mjs'
import {
  getDomainPreset,
  domainCenter,
  renderDomainBackdrop,
  renderDomainFloor,
  pushDomainStructures,
  renderOuterBarrierDome,
  renderDomainAtmosphere,
} from './domain.mjs'

const { sin, cos, PI, min, max, floor, round, abs } = Math
const TAU = PI * 2
const clamp = (n, lo = 0, hi = 1) => min(hi, max(lo, n))
const hexRgb = (hex) => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
]
const parseCol = (col) => {
  if (col.startsWith('#')) return hexRgb(col)
  const m = col.match(/\d+/g)
  return m ? [+m[0], +m[1], +m[2]] : [90, 95, 115]
}
const rgbaCol = (col, a) => {
  const [r, g, b] = parseCol(col)
  return `rgba(${r},${g},${b},${a})`
}
const shadeHex = (hex, k = 1) => {
  const [r, g, b] = parseCol(hex)
  return `rgb(${min(255, max(0, round(r * k)))},${min(255, max(0, round(g * k)))},${min(255, max(0, round(b * k)))})`
}
const mixHex = (a, b, t) => {
  const [r1, g1, b1] = parseCol(a),
    [r2, g2, b2] = parseCol(b)
  return `rgb(${round(r1 + (r2 - r1) * t)},${round(g1 + (g2 - g1) * t)},${round(b1 + (b2 - b1) * t)})`
}
const tintLightCol = (col, boost, lightRgb, amtScale = 0.14) => {
  if (boost <= 0.005) return col
  const [r, g, b] = parseCol(col)
  const lift = 1 + boost * 0.11
  const t = min(0.22, boost * amtScale)
  return `rgb(${min(255, round(r * lift + (lightRgb[0] - r * lift) * t))},${min(255, round(g * lift + (lightRgb[1] - g * lift) * t))},${min(255, round(b * lift + (lightRgb[2] - b * lift) * t))})`
}
const hash = (k, s = 0) => {
  let h = Math.imul(k + 1, 2654435761) ^ Math.imul(s + 7, 40503)
  h = Math.imul(h ^ (h >>> 15), 2246822519)
  return (h >>> 0) / 4294967296
}

export const PERSPECTIVES = {
  tilt: { az: 0, el: 54 },
  angle: { az: -26, el: 46 },
}

export function create25dCamera(width, height, canvasW, canvasH, mode = 'tilt', zoom = null, camOpts = null) {
  const spec = PERSPECTIVES[mode] ?? PERSPECTIVES.tilt
  const az = camOpts?.az ?? spec.az
  const el = clamp(camOpts?.el ?? spec.el, 28, 72)
  const zoomScale = clamp(camOpts?.zoomScale ?? 1, 0.85, 2.4)
  const a = (az * PI) / 180
  const b = (el * PI) / 180
  const sa = sin(a),
    ca = cos(a),
    sb = sin(b),
    cb = cos(b)
  const dist = max(width, height) * (abs(sa) > 0.15 ? 1.56 : 1.48)

  const unit = (wx, wy, wz, ox, oy) => {
    const dx = wx - ox,
      dy = wy - oy
    const rx = dx * ca - dy * sa,
      ry = dx * sa + dy * ca
    const denom = max(0.25, dist - ry * cb - wz * sb)
    return [rx / denom, (ry * sb - wz * cb) / denom]
  }
  const cx0 = width / 2,
    cy0 = height / 2
  const boundsPts = []
  for (const bx of [0, width])
    for (const by of [0, height])
      for (const bz of [0, 0.85]) boundsPts.push(unit(bx, by, bz, cx0, cy0))

  const minU = min(...boundsPts.map((p) => p[0])),
    maxU = max(...boundsPts.map((p) => p[0]))
  const minV = min(...boundsPts.map((p) => p[1])),
    maxV = max(...boundsPts.map((p) => p[1]))
  const fitFocal = min((canvasW * 0.92) / (maxU - minU), (canvasH * 0.9) / (maxV - minV))

  let cx = cx0,
    cy = cy0,
    focal = fitFocal * zoomScale,
    ox = canvasW / 2 - ((minU + maxU) / 2) * focal,
    oy = canvasH / 2 - ((minV + maxV) / 2) * focal
  if (zoom != null) {
    const zx = (zoom % width) + 0.5,
      zy = floor(zoom / width) + 0.5
    cx = clamp(zx, width / 4, (width * 3) / 4)
    cy = clamp(zy, height / 4, (height * 3) / 4)
    focal = fitFocal * 1.92 * zoomScale
    ox = canvasW / 2
    oy = canvasH * 0.52
  } else if (camOpts?.focusCenter) {
    const [fx, fy] = camOpts.focusCenter
    cx = clamp(fx, width * 0.15, width * 0.85)
    cy = clamp(fy, height * 0.15, height * 0.85)
    focal = fitFocal * zoomScale
    ox = canvasW / 2
    oy = canvasH * 0.51
  }

  function project(wx, wy, wz = 0) {
    const dx = wx - cx,
      dy = wy - cy
    const rx = dx * ca - dy * sa,
      ry = dx * sa + dy * ca
    const denom = max(0.25, dist - ry * cb - wz * sb)
    const k = focal / denom
    return {
      sx: ox + rx * k,
      sy: oy + (ry * sb - wz * cb) * k,
      k,
      ry,
    }
  }

  function unproject(sx, sy) {
    const v = (sy - oy) / focal
    const denom = sb + v * cb
    const ry = min(dist * 0.85, max(-dist * 1.5, (v * dist) / (denom > 0.05 ? denom : 0.05)))
    const u = (sx - ox) / focal
    const rx = u * (dist - ry * cb)
    const dx = rx * ca + ry * sa
    const dy = -rx * sa + ry * ca
    return { wx: cx + dx, wy: cy + dy }
  }

  const eye = [cx + sa * cb * dist, cy + ca * cb * dist, sb * dist]
  const depthOf = (wx, wy) => (wx - cx) * sa + (wy - cy) * ca
  return { mode, width, height, canvasW, canvasH, az, el, zoomScale, a, sa, ca, dist, focal, ox, oy, cx, cy, eye, project, unproject, depthOf }
}

const roomTint = {
  stone: '#484a5e',
  slate: '#375066',
  oak: '#7b4f3d',
  brick: '#683f44',
  tile: '#56747a',
}

export function quadrantFloorMaterials(visAt, worldRooms, t) {
  const k = t.at,
    w = Math.round(visAt.width)
  const gx = k % w,
    gy = floor(k / w)
  const matOf = (n) => (n && n.kind !== 'wall' && n.kind !== 'door' ? n.material ?? worldRooms[n.room]?.material : null)
  const pickQuad = (cands) => {
    for (const n of cands) {
      const m = matOf(n)
      if (m) return m
    }
    return null
  }
  const nN = visAt(gx, gy - 1),
    nS = visAt(gx, gy + 1),
    nW = visAt(gx - 1, gy),
    nE = visAt(gx + 1, gy)
  return {
    nw: pickQuad([nN, nW, visAt(gx - 1, gy - 1)]),
    ne: pickQuad([nN, nE, visAt(gx + 1, gy - 1)]),
    sw: pickQuad([nS, nW, visAt(gx - 1, gy + 1)]),
    se: pickQuad([nS, nE, visAt(gx + 1, gy + 1)]),
  }
}

export function furnitureYaw(visAt, visObjMap, o, gx, gy) {
  const isWall = (u, v) => {
    const n = visAt(u, v)
    return !!n && n.kind === 'wall' && n.solid
  }
  const isOpen = (u, v) => {
    const n = visAt(u, v)
    return !!n && !n.solid
  }
  const objAt = (u, v) => visObjMap.get(v * visAt.width + u)
  if (o.kind === 'chair') {
    if (objAt(gx, gy + 1)?.kind === 'desk') return 0 // Desk south -> face south
    if (objAt(gx - 1, gy)?.kind === 'desk') return PI / 2 // Desk west -> face west
    if (objAt(gx, gy - 1)?.kind === 'desk') return PI // Desk north -> face north
    if (objAt(gx + 1, gy)?.kind === 'desk') return -PI / 2 // Desk east -> face east
  }
  if (o.kind === 'desk') {
    if (objAt(gx, gy - 1)?.kind === 'chair' || objAt(gx, gy + 1)?.kind === 'chair') return 0
    if (objAt(gx - 1, gy)?.kind === 'chair' || objAt(gx + 1, gy)?.kind === 'chair') return PI / 2
  }
  const dirs = [
    [0, -1, 0], // North wall -> face south
    [1, 0, PI / 2], // East wall -> face west
    [0, 1, PI], // South wall -> face north
    [-1, 0, -PI / 2], // West wall -> face east
  ]
  for (const [dx, dy, yaw] of dirs) {
    if (isWall(gx + dx, gy + dy) && isOpen(gx - dx, gy - dy)) return yaw
  }
  for (const [dx, dy, yaw] of dirs) {
    if (isWall(gx + dx, gy + dy)) return yaw
  }
  return 0
}

export function windowInwardDir(visAt, outsideRoomId, gx, gy) {
  const isConn = (n) => !!n && (n.kind === 'wall' || n.kind === 'door')
  const cW = isConn(visAt(gx - 1, gy)),
    cE = isConn(visAt(gx + 1, gy)),
    cN = isConn(visAt(gx, gy - 1)),
    cS = isConn(visAt(gx, gy + 1))
  const runY = (cN || cS) && !(cW || cE)
  const isInside = (n) => !!n && n.kind === 'floor' && (outsideRoomId == null || n.room !== outsideRoomId)
  if (runY) {
    const nE = visAt(gx + 1, gy),
      nW = visAt(gx - 1, gy)
    const eIn = isInside(nE),
      wIn = isInside(nW)
    if (eIn !== wIn) return eIn ? { dx: 1, dy: 0 } : { dx: -1, dy: 0 }
    if (nE?.kind === 'floor' && nW?.kind !== 'floor') return { dx: 1, dy: 0 }
    if (nW?.kind === 'floor' && nE?.kind !== 'floor') return { dx: -1, dy: 0 }
    return { dx: 1, dy: 0 }
  }
  const nS = visAt(gx, gy + 1),
    nN = visAt(gx, gy - 1)
  const sIn = isInside(nS),
    nIn = isInside(nN)
  if (sIn !== nIn) return sIn ? { dx: 0, dy: 1 } : { dx: 0, dy: -1 }
  if (nS?.kind === 'floor' && nN?.kind !== 'floor') return { dx: 0, dy: 1 }
  if (nN?.kind === 'floor' && nS?.kind !== 'floor') return { dx: 0, dy: -1 }
  return { dx: 0, dy: 1 }
}

export function computeLightPolygon(visAt, width, height, ox, oy, radius, rays = 48) {
  const oxTile = floor(ox),
    oyTile = floor(oy)
  const step = 0.12
  const pts = []
  const blocks = (t) => !t || ((t.kind === 'wall' || t.kind === 'door') && t.solid && t.damage !== 'peek')
  for (let i = 0; i < rays; i++) {
    const ang = (i / rays) * TAU
    const dx = cos(ang),
      dy = sin(ang)
    let hitX = clamp(ox + dx * radius, 0, width),
      hitY = clamp(oy + dy * radius, 0, height)
    for (let d = step; d <= radius; d += step) {
      const x = ox + dx * d,
        y = oy + dy * d
      if (x < 0 || x >= width || y < 0 || y >= height) {
        hitX = clamp(x, 0, width)
        hitY = clamp(y, 0, height)
        break
      }
      const gx = floor(x),
        gy = floor(y)
      if (gx !== oxTile || gy !== oyTile) {
        const t = visAt(gx, gy)
        if (blocks(t)) {
          const advance = t ? min(0.38, max(0, radius - d)) : 0
          hitX = clamp(x + dx * advance, 0, width)
          hitY = clamp(y + dy * advance, 0, height)
          break
        }
      }
    }
    pts.push([hitX, hitY])
  }
  return pts
}

function hasLightLOS(visAt, width, height, x0, y0, x1, y1) {
  const dist = Math.hypot(x1 - x0, y1 - y0)
  if (dist < 0.75) return true
  const steps = max(4, min(14, Math.ceil(dist * 2.5)))
  const startG = [floor(x0), floor(y0)],
    endG = [floor(x1), floor(y1)]
  for (let i = 1; i < steps; i++) {
    const f = i / steps
    const gx = floor(x0 + (x1 - x0) * f),
      gy = floor(y0 + (y1 - y0) * f)
    if ((gx === startG[0] && gy === startG[1]) || (gx === endG[0] && gy === endG[1])) continue
    if (gx < 0 || gx >= width || gy < 0 || gy >= height) return false
    const t = visAt(gx, gy)
    if (!t || ((t.kind === 'wall' || t.kind === 'door') && t.solid && t.damage !== 'peek')) return false
  }
  return true
}

export function render25dFrame(ctx, opts) {
  const {
    world,
    width,
    height,
    T,
    theme,
    style,
    can,
    publicView,
    cinematic,
    grid,
    zoom,
    viewMode,
    camOpts,
    quality = 'high',
    now,
    act,
    u,
    contact,
    hover,
    focus,
    paths,
    range,
    outline,
    region,
    routes,
    target,
    s,
    poseData,
    drawPocketSprite,
    drawEffectsAt,
    drawLabel,
  } = opts

  const activeDomain = opts.domain ?? world.domain ?? null
  const domainOutside = !!opts.domainOutside
  const domainPreset = activeDomain ? getDomainPreset(activeDomain.id) : null
  const domainInside = !!activeDomain && activeDomain.form === 'complete' && !domainOutside

  // Frame Complete (Inside) domains tightly onto the transformed circular realm when unzoomed
  let effCamOpts = camOpts
  if (domainInside && zoom == null && !camOpts?.focusCenter) {
    const [dcx, dcy] = domainCenter(activeDomain, world, width, height)
    effCamOpts = {
      ...(camOpts ?? {}),
      zoomScale: clamp((camOpts?.zoomScale ?? 1) * 1.48, 0.85, 2.2),
      focusCenter: [dcx, dcy],
    }
  }

  const hq = quality !== 'low'
  const cw = ctx.canvas.width,
    ch = ctx.canvas.height
  const cam = create25dCamera(width, height, cw, ch, viewMode, zoom, effCamOpts)
  const { project, depthOf, eye, sa, ca } = cam

  const visTiles = world.tiles.map((t) => (can(t.at) ? t : null))
  const visAt = (gx, gy) => (gx >= 0 && gx < width && gy >= 0 && gy < height ? visTiles[gy * width + gx] : null)
  visAt.width = width
  const outsideRoomId = world.site?.outside ?? null

  // Pre-collect visible light sources so floors, walls, and furniture receive coherent warm/cool bounce in HQ
  const lights = []
  for (const o of world.objects) {
    if (o.carrier || !can(o.at) || !present(o)) continue
    const moving = act?.object?.id === o.id && u > 0.17 && u < contact(act)
    if (o.kind === 'lamp' && !moving && !o.off)
      lights.push({ wx: (o.at % width) + 0.5, wy: floor(o.at / width) + 0.5, standing: true })
  }
  for (const o of world.objects) {
    if (o.carrier && o.count && o.kind === 'lamp' && !o.off && world.cast[o.carrier]) {
      const at = world.cast[o.carrier].at
      if (can(at)) lights.push({ wx: (at % width) + 0.5, wy: floor(at / width) + 0.5, standing: false })
    }
  }
  const lightRgb = parseCol(theme.light)
  const lightAmtScale = style === 'morning' ? 0.07 : 0.16
  const lightBoost = (wx, wy) => {
    if (!hq || !lights.length) return 0
    let sum = 0
    for (const l of lights) {
      const dx = wx - l.wx,
        dy = wy - l.wy
      const d2 = dx * dx + dy * dy
      if (d2 > 36) continue
      if (!hasLightLOS(visAt, width, height, l.wx, l.wy, wx, wy)) continue
      sum += 1 / (1 + d2 * 0.28)
    }
    return min(1.2, sum)
  }
  const shadowOffsetFor = (wx, wy) => {
    if (!hq) return [0.04, 0.04]
    let bestD2 = 28,
      sdx = 0.05 + 0.02 * sin(now / 3200),
      sdy = 0.045
    for (const l of lights) {
      const dx = wx - l.wx,
        dy = wy - l.wy
      const d2 = dx * dx + dy * dy
      if (d2 > 0.04 && d2 < bestD2 && hasLightLOS(visAt, width, height, l.wx, l.wy, wx, wy)) {
        bestD2 = d2
        const d = Math.sqrt(d2)
        sdx = (dx / d) * 0.11
        sdy = (dy / d) * 0.08
      }
    }
    return [sdx, sdy]
  }

  // 1. Atmospheric tabletop backdrop (replaced by Domain skybox when inside a Complete Domain)
  if (domainInside) {
    renderDomainBackdrop(ctx, cw, ch, activeDomain, domainPreset, now, hq, { rgbaCol })
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, ch)
    bg.addColorStop(0, style === 'morning' ? '#141b2c' : style === 'violet' ? '#080514' : '#0b0d17')
    bg.addColorStop(1, style === 'morning' ? '#1c263b' : style === 'violet' ? '#140e28' : '#131625')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, cw, ch)
    if (hq) {
      const spot = ctx.createRadialGradient(cw * 0.5, ch * 0.48, cw * 0.08, cw * 0.5, ch * 0.5, max(cw, ch) * 0.65)
      spot.addColorStop(0, style === 'morning' ? '#243148' : style === 'violet' ? '#1a1230' : '#181c2c')
      spot.addColorStop(1, 'rgba(8,10,18,0)')
      ctx.fillStyle = spot
      ctx.fillRect(0, 0, cw, ch)
    }
  }

  const poly = (pts, fill, stroke, lw = 1) => {
    ctx.beginPath()
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i].sx, pts[i].sy)
      else ctx.lineTo(pts[i].sx, pts[i].sy)
    }
    ctx.closePath()
    if (fill) {
      ctx.fillStyle = fill
      ctx.fill()
    }
    if (stroke) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = lw
      ctx.stroke()
    }
  }
  const floorQuad = (x0, y0, x1, y1, wz = 0) => [
    project(x0, y0, wz),
    project(x1, y0, wz),
    project(x1, y1, wz),
    project(x0, y1, wz),
  ]

  // 2. Tabletop diorama base mat for publicView (purely sized by width × height, zero hidden-tile data)
  if (!domainInside) {
  if (publicView) {
    const drawMatSkirt = (x0, y0, x1, y1, c) =>
      poly([project(x0, y0, 0), project(x1, y1, 0), project(x1, y1, -0.22), project(x0, y0, -0.22)], c)
    if (eye[1] > height) drawMatSkirt(0, height, width, height, '#181a28')
    if (eye[1] < 0) drawMatSkirt(0, 0, width, 0, '#141724')
    if (eye[0] < 0) drawMatSkirt(0, 0, 0, height, '#131521')
    if (eye[0] > width) drawMatSkirt(width, 0, width, height, '#10121c')
    poly(floorQuad(0, 0, width, height, -0.004), '#111522', '#22283d', 1.5)
    ctx.strokeStyle = 'rgba(255,255,255,0.03)'
    ctx.lineWidth = 1
    for (let x = 1; x < width; x++) {
      const a = project(x, 0, -0.002),
        b = project(x, height, -0.002)
      ctx.beginPath()
      ctx.moveTo(a.sx, a.sy)
      ctx.lineTo(b.sx, b.sy)
      ctx.stroke()
    }
    for (let y = 1; y < height; y++) {
      const a = project(0, y, -0.002),
        b = project(width, y, -0.002)
      ctx.beginPath()
      ctx.moveTo(a.sx, a.sy)
      ctx.lineTo(b.sx, b.sy)
      ctx.stroke()
    }
  }

  // Plinth skirt under outer visible floor tiles (360°-aware camera visibility)
  for (const t of visTiles) {
    if (!t || (t.border && t.kind === 'wall' && t.solid)) continue
    const gx = t.at % width,
      gy = floor(t.at / width)
    const drawSkirt = (x0, y0, x1, y1, c) =>
      poly([project(x0, y0, 0), project(x1, y1, 0), project(x1, y1, -0.18), project(x0, y0, -0.18)], c)
    if (!visAt(gx, gy + 1) && eye[1] > gy + 1) drawSkirt(gx, gy + 1, gx + 1, gy + 1, '#181a28')
    if (!visAt(gx, gy - 1) && eye[1] < gy) drawSkirt(gx, gy, gx + 1, gy, '#151724')
    if (!visAt(gx - 1, gy) && eye[0] < gx) drawSkirt(gx, gy, gx, gy + 1, '#141522')
    if (!visAt(gx + 1, gy) && eye[0] > gx + 1) drawSkirt(gx + 1, gy, gx + 1, gy + 1, '#11121c')
  }

  // 3. Zero-bleed smooth continuous floors (wall/door tiles paint quadrant-matched room floors)
  const paintQuadSurface = (x0, y0, x1, y1, mat, seedAt, gx, gy, boost = 0) => {
    const baseHex = theme[mat] ?? roomTint[mat] ?? theme.stone
    const hVal = hash(seedAt, 3)
    const shaded = shadeHex(baseHex, 0.96 + hVal * 0.065)
    const fill = hq && boost > 0.005 ? tintLightCol(shaded, boost, lightRgb, lightAmtScale) : shaded
    poly(floorQuad(x0, y0, x1, y1), fill)
    if (mat === 'oak') {
      ctx.strokeStyle = shadeHex(baseHex, 0.84)
      ctx.globalAlpha = 0.25
      for (const py of [y0 + (y1 - y0) * 0.34, y0 + (y1 - y0) * 0.68]) {
        const p0 = project(x0, py, 0),
          p1 = project(x1, py, 0)
        ctx.lineWidth = max(1, p0.k * 0.028)
        ctx.beginPath()
        ctx.moveTo(p0.sx, p0.sy)
        ctx.lineTo(p1.sx, p1.sy)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    } else if (mat === 'brick') {
      ctx.strokeStyle = shadeHex(baseHex, 0.8)
      ctx.globalAlpha = 0.2
      const pm = (y0 + y1) / 2
      const p0 = project(x0, pm, 0),
        p1 = project(x1, pm, 0)
      ctx.lineWidth = max(1, p0.k * 0.025)
      ctx.beginPath()
      ctx.moveTo(p0.sx, p0.sy)
      ctx.lineTo(p1.sx, p1.sy)
      ctx.stroke()
      ctx.globalAlpha = 1
    } else if (mat === 'tile' && (gx + gy) % 2 === 0 && x1 - x0 > 0.7) {
      ctx.globalAlpha = 0.08
      poly(floorQuad(x0 + 0.03, y0 + 0.03, x1 - 0.03, y1 - 0.03), '#e6fff9')
      ctx.globalAlpha = 1
    } else if (hVal > 0.72 && x1 - x0 > 0.7) {
      ctx.globalAlpha = 0.13
      poly(floorQuad(x0 + 0.18, y0 + 0.24, x0 + 0.64, y0 + 0.68), shadeHex(baseHex, 0.82))
      ctx.globalAlpha = 1
    }
  }

  for (const t of visTiles) {
    if (!t) continue
    const gx = t.at % width,
      gy = floor(t.at / width)
    const boost = lightBoost(gx + 0.5, gy + 0.5)
    if (t.kind === 'wall' || t.kind === 'door') {
      const q = quadrantFloorMaterials(visAt, world.rooms, t)
      if (q.nw) paintQuadSurface(gx - 0.01, gy - 0.01, gx + 0.506, gy + 0.506, q.nw, t.at, gx, gy, boost)
      if (q.ne) paintQuadSurface(gx + 0.494, gy - 0.01, gx + 1.01, gy + 0.506, q.ne, t.at, gx, gy, boost)
      if (q.sw) paintQuadSurface(gx - 0.01, gy + 0.494, gx + 0.506, gy + 1.01, q.sw, t.at, gx, gy, boost)
      if (q.se) paintQuadSurface(gx + 0.494, gy + 0.494, gx + 1.01, gy + 1.01, q.se, t.at, gx, gy, boost)
      continue
    }
    const mat = t.material ?? world.rooms[t.room]?.material ?? 'stone'
    paintQuadSurface(gx - 0.012, gy - 0.012, gx + 1.012, gy + 1.012, mat, t.at, gx, gy, boost)

    const wN = visAt(gx, gy - 1)?.kind === 'wall' && visAt(gx, gy - 1)?.solid
    const wW = visAt(gx - 1, gy)?.kind === 'wall' && visAt(gx - 1, gy)?.solid
    const wS = visAt(gx, gy + 1)?.kind === 'wall' && visAt(gx, gy + 1)?.solid
    const wE = visAt(gx + 1, gy)?.kind === 'wall' && visAt(gx + 1, gy)?.solid
    if (wN) {
      ctx.globalAlpha = hq ? 0.21 : 0.2
      poly(floorQuad(gx, gy, gx + 1, gy + 0.22), '#090814')
      ctx.globalAlpha = 1
    }
    if (wW) {
      ctx.globalAlpha = hq ? 0.16 : 0.15
      poly(floorQuad(gx, gy, gx + 0.18, gy + 1), '#090814')
      ctx.globalAlpha = 1
    }
    if (hq) {
      if (wS) {
        ctx.globalAlpha = 0.14
        poly(floorQuad(gx, gy + 0.8, gx + 1, gy + 1), '#090814')
        ctx.globalAlpha = 1
      }
      if (wE) {
        ctx.globalAlpha = 0.13
        poly(floorQuad(gx + 0.82, gy, gx + 1, gy + 1), '#090814')
        ctx.globalAlpha = 1
      }
      if (wN && wW) {
        ctx.globalAlpha = 0.1
        poly(floorQuad(gx, gy, gx + 0.22, gy + 0.22), '#090814')
        ctx.globalAlpha = 1
      }
      if (wN && wE) {
        ctx.globalAlpha = 0.1
        poly(floorQuad(gx + 0.78, gy, gx + 1, gy + 0.22), '#090814')
        ctx.globalAlpha = 1
      }
      if (wS && wW) {
        ctx.globalAlpha = 0.08
        poly(floorQuad(gx, gy + 0.78, gx + 0.22, gy + 1), '#090814')
        ctx.globalAlpha = 1
      }
      if (wS && wE) {
        ctx.globalAlpha = 0.08
        poly(floorQuad(gx + 0.78, gy + 0.78, gx + 1, gy + 1), '#090814')
        ctx.globalAlpha = 1
      }
    }
    if (t.stairs) {
      for (let j = 0; j < 4; j++) {
        poly(floorQuad(gx + 0.04, gy + j * 0.25 + 0.02, gx + 0.96, gy + j * 0.25 + 0.22), '#696371')
        poly(floorQuad(gx + 0.04, gy + j * 0.25 + 0.02, gx + 0.96, gy + j * 0.25 + 0.06), '#9d99a6')
      }
    }
    if (!publicView && paths?.has(t.at) && s.combat) {
      poly(floorQuad(gx + 0.04, gy + 0.04, gx + 0.96, gy + 0.96), '#63e8cc24')
    }
  }

  if (grid) {
    ctx.strokeStyle = 'rgba(242,223,191,0.08)'
    ctx.lineWidth = 1
    for (const t of visTiles) {
      if (!t || (t.kind === 'wall' && t.solid)) continue
      const gx = t.at % width,
        gy = floor(t.at / width)
      const p00 = project(gx, gy, 0),
        p10 = project(gx + 1, gy, 0),
        p01 = project(gx, gy + 1, 0)
      ctx.beginPath()
      ctx.moveTo(p00.sx, p00.sy)
      ctx.lineTo(p10.sx, p10.sy)
      ctx.moveTo(p00.sx, p00.sy)
      ctx.lineTo(p01.sx, p01.sy)
      ctx.stroke()
      const tx = project(gx + 0.09, gy, 0),
        ty = project(gx, gy + 0.09, 0)
      ctx.strokeStyle = 'rgba(242,223,191,0.28)'
      ctx.beginPath()
      ctx.moveTo(p00.sx, p00.sy)
      ctx.lineTo(tx.sx, tx.sy)
      ctx.moveTo(p00.sx, p00.sy)
      ctx.lineTo(ty.sx, ty.sy)
      ctx.stroke()
      ctx.strokeStyle = 'rgba(242,223,191,0.08)'
    }
  }
  }

  // Domain terrain replacement (Complete Inside) or ray-clipped overlay (Incomplete / Open)
  const domainHelpers = {
    width,
    height,
    poly,
    computeLightPolygon,
    rgbaCol,
    floorQuad,
    grid,
    prism: null,
  }
  if (activeDomain && !domainOutside) {
    renderDomainFloor(ctx, cam, world, visAt, activeDomain, domainPreset, now, hq, domainHelpers)
  }

  // Plinth-clipped ray-occluded live lighting pools, soft feathered window light & curse auras
  if (!domainInside) {
  const clipPolyPts = (pts) => {
    ctx.beginPath()
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i].sx, pts[i].sy)
      else ctx.lineTo(pts[i].sx, pts[i].sy)
    }
    ctx.closePath()
    ctx.clip()
  }
  ctx.save()
  clipPolyPts(floorQuad(0, 0, width, height, 0))
  ctx.globalCompositeOperation = 'screen'
  for (const { wx, wy } of lights) {
    const p = project(wx, wy, 0.15)
    if (hq) {
      const fl = 0.93 + 0.05 * sin(now / 380 + wx * 2.3 + wy * 1.7) + 0.025 * cos(now / 190 + wx)
      const rWorld = (style === 'morning' ? 2.4 : 4.1) * fl
      const rOuter = p.k * (style === 'morning' ? 2.1 : 3.6) * fl
      const polyPts = computeLightPolygon(visAt, width, height, wx, wy, rWorld, 48).map(([lx, ly]) =>
        project(lx, ly, 0),
      )
      ctx.save()
      clipPolyPts(polyPts)
      const gOuter = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, rOuter)
      gOuter.addColorStop(0, rgbaCol(theme.light, 0.34))
      gOuter.addColorStop(0.42, rgbaCol(theme.light, 0.12))
      gOuter.addColorStop(1, rgbaCol(theme.light, 0))
      ctx.fillStyle = gOuter
      ctx.beginPath()
      ctx.ellipse(p.sx, p.sy, rOuter, rOuter * 0.78, 0, 0, TAU)
      ctx.fill()

      const rCore = p.k * 1.05 * fl
      const gCore = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, rCore)
      gCore.addColorStop(0, rgbaCol(theme.light, 0.44))
      gCore.addColorStop(0.55, rgbaCol(theme.light, 0.16))
      gCore.addColorStop(1, rgbaCol(theme.light, 0))
      ctx.fillStyle = gCore
      ctx.beginPath()
      ctx.ellipse(p.sx, p.sy, rCore, rCore * 0.78, 0, 0, TAU)
      ctx.fill()
      ctx.restore()
    } else {
      const r = p.k * (style === 'morning' ? 1.5 : 2.75)
      const g = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, r)
      g.addColorStop(0, rgbaCol(theme.light, 0.4))
      g.addColorStop(0.35, rgbaCol(theme.light, 0.17))
      g.addColorStop(1, rgbaCol(theme.light, 0))
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.ellipse(p.sx, p.sy, r, r * 0.78, 0, 0, TAU)
      ctx.fill()
    }
  }
  for (const t of visTiles) {
    if (!t || !t.window || !t.solid) continue
    const gx = t.at % width,
      gy = floor(t.at / width)
    const { dx, dy } = windowInwardDir(visAt, outsideRoomId, gx, gy)
    const sx = gx + 0.5 + dx * 0.45,
      sy = gy + 0.5 + dy * 0.45
    const p = project(sx, sy, 0.08)
    const drift = hq ? 0.86 + 0.14 * sin(now / 2600 + gx * 0.7 + gy * 0.4) : 1
    const baseHex = style === 'morning' ? '#fff3b8' : style === 'violet' ? '#7d92ff' : '#7eb6ff'
    const winRadius = (style === 'morning' ? 2.4 : 2.15) * drift
    const gradR = p.k * (hq ? 2.1 : 1.55) * drift
    ctx.save()
    if (hq) {
      const wPts = computeLightPolygon(visAt, width, height, sx, sy, winRadius, 32).map(([lx, ly]) =>
        project(lx, ly, 0),
      )
      clipPolyPts(wPts)
    }
    const g = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, gradR)
    g.addColorStop(0, rgbaCol(baseHex, (style === 'morning' ? 0.34 : 0.25) * drift))
    g.addColorStop(0.5, rgbaCol(baseHex, (style === 'morning' ? 0.12 : 0.085) * drift))
    g.addColorStop(1, rgbaCol(baseHex, 0))
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.ellipse(p.sx, p.sy, gradR, gradR * 0.82, 0, 0, TAU)
    ctx.fill()
    ctx.restore()
  }
  if (hq) {
    for (const entry of poseData.actors) {
      if (!entry.c.curse || entry.c.hp <= 0) continue
      const wx = entry.x / T,
        wy = entry.y / T
      const ap = project(wx, wy, 0.05)
      const pulse = 0.82 + 0.18 * sin(now / 520 + wx * 1.9)
      const auraCol = entry.c.color ?? '#c84bff'
      const rAura = ap.k * 1.45 * pulse
      const aPts = computeLightPolygon(visAt, width, height, wx, wy, 1.9, 24).map(([lx, ly]) => project(lx, ly, 0))
      ctx.save()
      clipPolyPts(aPts)
      const ga = ctx.createRadialGradient(ap.sx, ap.sy, 0, ap.sx, ap.sy, rAura)
      ga.addColorStop(0, rgbaCol(auraCol, 0.36 * pulse))
      ga.addColorStop(0.55, rgbaCol(auraCol, 0.12 * pulse))
      ga.addColorStop(1, rgbaCol(auraCol, 0))
      ctx.fillStyle = ga
      ctx.beginPath()
      ctx.ellipse(ap.sx, ap.sy, rAura, rAura * 0.78, 0, 0, TAU)
      ctx.fill()
      ctx.restore()
    }
  }
  ctx.restore()
  }

  // Tactical floor overlays
  if (outline != null && hover != null && !publicView) {
    for (const { at, edge } of region(s, outline, hover).cells) {
      if (!can(at)) continue
      const gx = at % width,
        gy = floor(at / width)
      poly(floorQuad(gx + 0.02, gy + 0.02, gx + 0.98, gy + 0.98), edge ? '#8af6dc66' : '#8af6dc28')
    }
  }
  if (!publicView) {
    if (hover != null && paths?.get(hover)) {
      for (const k of paths.get(hover)) {
        const p = project((k % width) + 0.5, floor(k / width) + 0.5, 0.01)
        ctx.fillStyle = '#87e6c3'
        ctx.beginPath()
        ctx.arc(p.sx, p.sy, max(2, p.k * 0.08), 0, TAU)
        ctx.fill()
      }
    }
    for (const k of [hover, focus]) {
      if (k == null || !can(k)) continue
      const gx = k % width,
        gy = floor(k / width)
      poly(floorQuad(gx + 0.04, gy + 0.04, gx + 0.96, gy + 0.96), null, k === focus ? '#fbc26f' : '#b3ddd3', 2)
    }
    if (range !== undefined) {
      const actAt = s.cast[s.active].at
      const ax = (actAt % width) + 0.5,
        ay = floor(actAt / width) + 0.5,
        rr = range * 3 + 1.5
      poly(floorQuad(ax - rr, ay - rr, ax + rr, ay + rr), null, '#e0b662', 2)
    }
  }
  for (const r of routes) {
    const c = world.cast[r.id]
    if (!c || !r.path || r.path.length < 2) continue
    const col = r.state === 'drawing' ? '#8ddbc8' : '#ffd384'
    ctx.strokeStyle = col
    ctx.lineWidth = 3
    ctx.beginPath()
    for (let i = 0; i < r.path.length; i++) {
      const p = project((r.path[i] % width) + 0.5, floor(r.path[i] / width) + 0.5, 0.02)
      if (i === 0) ctx.moveTo(p.sx, p.sy)
      else ctx.lineTo(p.sx, p.sy)
      if (i > 0) {
        ctx.fillStyle = col
        ctx.fillRect(round(p.sx - 2), round(p.sy - 2), 4, 4)
      }
    }
    ctx.stroke()
    const eAt = r.path.at(-1)
    poly(floorQuad((eAt % width) + 0.1, floor(eAt / width) + 0.1, (eAt % width) + 0.9, floor(eAt / width) + 0.9), null, col, 2)
  }
  if (publicView) {
    for (const t of visTiles) {
      if (!t || !t.known) continue
      const gx = t.at % width,
        gy = floor(t.at / width)
      poly(floorQuad(gx - 0.01, gy - 0.01, gx + 1.01, gy + 1.01), '#10131fcc')
    }
  }

  for (const c of Object.values(world.cast)) {
    if (!poseData.allowed(c)) continue
    const wx = (c.at % width) + 0.5,
      wy = floor(c.at / width) + 0.5
    if (c.id === s.active && !publicView) {
      const p = project(wx, wy, 0.01)
      ctx.strokeStyle = '#6df3c0'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.ellipse(p.sx, p.sy, p.k * 0.42, p.k * 0.28, 0, 0, TAU)
      ctx.stroke()
    }
    if (!publicView && c.id === target) {
      const p = project(wx, wy, 0.01)
      ctx.strokeStyle = '#ffbd68'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.ellipse(p.sx, p.sy, p.k * 0.42, p.k * 0.28, 0, 0, TAU)
      ctx.stroke()
    }
  }

  // 4. Watertight 3D prism helper with internal face skipping (`skip`) and flush painted `bands`
  const items = []
  const lerpPt = (a, b, t) => ({ sx: a.sx + (b.sx - a.sx) * t, sy: a.sy + (b.sy - a.sy) * t })
  const prism = (cx, cy, z0, sx, sy, sz, topCol, sideXCol, sideYCol, yaw = 0, skip = null, bands = null) => {
    const cyw = cos(yaw),
      syw = sin(yaw)
    const pt = (lx, ly, z) => project(cx + lx * cyw - ly * syw, cy + lx * syw + ly * cyw, z)
    const hx = sx / 2,
      hy = sy / 2
    const top = [pt(-hx, -hy, z0 + sz), pt(hx, -hy, z0 + sz), pt(hx, hy, z0 + sz), pt(-hx, hy, z0 + sz)]
    const bot = [pt(-hx, -hy, z0), pt(hx, -hy, z0), pt(hx, hy, z0), pt(-hx, hy, z0)]
    const sides = [
      [0, 1, 0, -1, 0, -hy, sideYCol, 'n'],
      [1, 2, 1, 0, hx, 0, sideXCol, 'e'],
      [2, 3, 0, 1, 0, hy, sideYCol, 's'],
      [3, 0, -1, 0, -hx, 0, sideXCol, 'w'],
    ]
    for (const [i, j, lnx, lnz, mx, mz, col, key] of sides) {
      if (skip?.[key]) continue
      const nx = lnx * cyw - lnz * syw,
        ny = lnx * syw + lnz * cyw
      const midX = cx + mx * cyw - mz * syw,
        midY = cy + mx * syw + mz * cyw
      if (nx * (eye[0] - midX) + ny * (eye[1] - midY) > 0) {
        poly([top[i], top[j], bot[j], bot[i]], col)
        if (bands && sz > 0) {
          for (const bd of bands) {
            const t0 = clamp((bd.b0 - z0) / sz),
              t1 = clamp((bd.b1 - z0) / sz)
            if (t1 <= t0) continue
            const bA = lerpPt(bot[i], top[i], t0),
              bB = lerpPt(bot[j], top[j], t0)
            const tB = lerpPt(bot[j], top[j], t1),
              tA = lerpPt(bot[i], top[i], t1)
            poly([tA, tB, bB, bA], key === 'e' || key === 'w' ? bd.sideX : bd.sideY)
          }
        }
      }
    }
    poly(top, topCol, hq && sz >= 0.12 ? 'rgba(255,248,232,0.08)' : null, 0.8)
  }

  // Dynamic 360°-aware wall height function
  const farX = -sa,
    farY = -ca
  const stepX = farX > 0.35 ? 1 : farX < -0.35 ? -1 : 0
  const stepY = farY > 0.35 ? 1 : farY < -0.35 ? -1 : 0
  const occupiedFar = new Set([
    ...Object.values(world.cast)
      .filter((a) => poseData.allowed(a))
      .map((a) => a.at),
    ...world.objects.filter((o) => !o.carrier && can(o.at) && present(o)).map((o) => o.at),
  ])
  const wallHeightOf = (t) => {
    if (!t || (t.kind !== 'wall' && t.kind !== 'door') || !t.solid) return 0
    if (t.border) return 0.72
    const gx = t.at % width,
      gy = floor(t.at / width)
    const hidesTile = (n) => {
      if (!n || n.kind !== 'floor') return false
      if (outsideRoomId != null && n.room === outsideRoomId && !occupiedFar.has(n.at)) return false
      return true
    }
    const behindX = stepX && hidesTile(visAt(gx + stepX, gy))
    const behindY = stepY && hidesTile(visAt(gx, gy + stepY))
    const behindDiag = stepX && stepY && !behindX && !behindY && hidesTile(visAt(gx + stepX, gy + stepY))
    return behindX || behindY || behindDiag ? 0.35 : 0.68
  }

  const WALL = 0.28,
    ARM = 0.502 - WALL / 2,
    ARM_OFF = (0.502 + WALL / 2) / 2
  const isConn = (n) => !!n && (n.kind === 'wall' || n.kind === 'door')

  if (!domainInside) {
  for (const t of visTiles) {
    if (!t || t.kind === 'floor') continue
    const gx = t.at % width,
      gy = floor(t.at / width)
    const cx = gx + 0.5,
      cy = gy + 0.5
    const nW = visAt(gx - 1, gy),
      nE = visAt(gx + 1, gy),
      nN = visAt(gx, gy - 1),
      nS = visAt(gx, gy + 1)

    if (t.kind === 'door') {
      const vert = doorVertical(visTiles, width, t)
      const wallH = max(
        0.35,
        wallHeightOf(vert ? nN : nW) || wallHeightOf(vert ? nS : nE) || 0.65,
      )
      const jambH = min(wallH, 0.72)
      const jTop = '#7c8399',
        jFace = '#4c5268',
        jSide = '#383d52'
      const thW = vert ? 0.16 : 0.78,
        thD = vert ? 0.78 : 0.16
      items.push({
        ry: depthOf(cx, cy) - 0.06,
        draw: () => {
          prism(cx, cy, 0, thW, thD, 0.025, '#c99352', '#7a5230', '#9c6c3b')
          if (!t.solid) {
            const centerP = project(cx, cy, 0.02)
            ctx.strokeStyle = 'rgba(109, 192, 165, 0.45)'
            ctx.lineWidth = 1.5
            ctx.beginPath()
            ctx.ellipse(centerP.sx, centerP.sy, centerP.k * 0.34, centerP.k * 0.22, 0, 0, TAU)
            ctx.stroke()
          }
        },
      })
      for (const sgn of [-1, 1]) {
        const jx = cx + (vert ? 0 : sgn * 0.43),
          jy = cy + (vert ? sgn * 0.43 : 0)
        items.push({
          ry: depthOf(jx, jy),
          draw: () =>
            prism(jx, jy, 0, vert ? WALL : 0.155, vert ? 0.155 : WALL, jambH, jTop, jSide, jFace),
        })
      }
      if (wallH > 0.5) {
        const lZ = jambH - 0.1
        const lCap = t.facade ? '#62697f' : '#6e6b82'
        const lBase = t.cladding ?? (t.facade && world.site ? world.site.cladding : theme.wall)
        const lFace = mixHex(lBase, '#1e1d2b', 0.15)
        const lSide = shadeHex(lBase, 0.76)
        items.push({
          ry: depthOf(cx, cy) + 0.005,
          draw: () =>
            prism(
              cx,
              cy,
              lZ,
              vert ? WALL : 1.003,
              vert ? 1.003 : WALL,
              0.1,
              lCap,
              lSide,
              lFace,
              0,
              vert ? { n: true, s: true } : { w: true, e: true },
            ),
        })
      }
      const lfH = wallH > 0.5 ? max(0.35, jambH - 0.125) : min(wallH, 0.35)
      if (t.solid) {
        items.push({
          ry: depthOf(cx, cy),
          draw: () => {
            prism(cx, cy, 0.025, vert ? 0.12 : 0.72, vert ? 0.72 : 0.12, lfH, '#e39e56', '#7d4a26', '#a86936')
            const kx = cx + (vert ? 0 : 0.22),
              ky = cy + (vert ? 0.22 : 0)
            prism(kx, ky, lfH * 0.55, vert ? 0.16 : 0.07, vert ? 0.07 : 0.16, 0.06, '#fff1b2', '#c89e48', '#d6b25e')
          },
        })
      } else {
        // Swing into the destination room (t.leads), away from narrow hallways/streets.
        const leadsSouthOrEast = vert ? nE?.room === t.leads : nS?.room === t.leads
        const swingSign = leadsSouthOrEast ? 1 : -1
        const ang = vert ? PI / 2 - swingSign * 1.25 : swingSign * 1.25
        const hx = cx + (vert ? 0 : -0.36),
          hy = cy + (vert ? -0.36 : 0)
        const lx = hx + 0.36 * cos(ang),
          ly = hy + 0.36 * sin(ang)
        items.push({
          ry: depthOf(lx, ly),
          draw: () => prism(lx, ly, 0.025, 0.72, 0.11, lfH, '#7bc8b0', '#3d7466', '#569c88', ang),
        })
      }
      if (t.braced) {
        items.push({
          ry: depthOf(cx, cy) + 0.04,
          draw: () => prism(cx, cy, 0.28, vert ? 0.22 : 0.84, vert ? 0.84 : 0.22, 0.08, '#ffe681', '#462932', '#5b343f'),
        })
      }
      if (t.wedge) {
        items.push({
          ry: depthOf(cx, cy) + 0.04,
          draw: () => prism(cx + 0.12, cy + 0.12, 0, 0.18, 0.18, 0.08, '#fff776', '#b8962e', '#d6b544'),
        })
      }
      continue
    }

    if (!t.solid) {
      if (t.damage === 'breach') {
        items.push({
          ry: depthOf(cx, cy),
          draw: () => {
            for (let i = 0; i < 6; i++) {
              prism(
                cx + (hash(t.at, i * 3) - 0.5) * 0.65,
                cy + (hash(t.at, i * 7 + 1) - 0.5) * 0.65,
                0,
                0.15,
                0.15,
                0.08 + hash(t.at, i) * 0.08,
                '#8d8896',
                '#494557',
                '#625d72',
              )
            }
          },
        })
      }
      continue
    }

    const wallH = wallHeightOf(t)
    const wallBoost = lightBoost(cx, cy)
    const capCol = t.border ? '#4a4859' : tintLightCol(t.facade ? '#62697f' : '#6e6b82', wallBoost, lightRgb, lightAmtScale * 0.8)
    const faceBase = t.border ? '#2d2b3a' : t.cladding ?? (t.facade && world.site ? world.site.cladding : theme.wall)
    const faceCol = tintLightCol(mixHex(faceBase, '#1e1d2b', 0.15), wallBoost, lightRgb, lightAmtScale)
    const sideCol = tintLightCol(shadeHex(faceBase, 0.76), wallBoost, lightRgb, lightAmtScale)

    const cW = isConn(nW),
      cE = isConn(nE),
      cN = isConn(nN),
      cS = isConn(nS)
    const hW = wallHeightOf(nW) || wallH,
      hE = wallHeightOf(nE) || wallH,
      hN = wallHeightOf(nN) || wallH,
      hS = wallHeightOf(nS) || wallH
    const runY = (cN || cS) && !(cW || cE)

    const pushWallSeg = (sx, sy, sw, sd, z0 = 0, z1 = wallH, cap = true, skip = null) => {
      if (z1 <= z0) return
      const bands = [{ b0: 0, b1: 0.075, sideX: '#171722', sideY: '#1b1a28' }]
      if (z1 > 0.45 && !t.border) {
        bands.push({ b0: z1 * 0.68, b1: z1 * 0.76, sideX: shadeHex(t.trim ?? '#9c8570', 0.78), sideY: t.trim ?? '#8e7762' })
      }
      if (t.facade && z1 > 0.3 && cap) {
        const trimHex = t.trim ?? world.site?.trim ?? '#779ab4'
        bands.push({ b0: max(0.08, z1 - 0.14), b1: max(0.125, z1 - 0.09), sideX: shadeHex(trimHex, 0.78), sideY: trimHex })
      }
      items.push({
        ry: depthOf(sx, sy),
        draw: () => {
          prism(sx, sy, z0, sw, sd, z1 - z0, cap ? capCol : faceCol, sideCol, faceCol, 0, skip, bands)
        },
      })
    }

    if (t.window && wallH > 0.5) {
      if (runY) {
        pushWallSeg(cx, cy, WALL, 1.003, 0, 0.24, false, { n: true, s: true })
        pushWallSeg(cx, cy, WALL, 1.003, 0.56, wallH, true, { n: true, s: true })
        for (const sgn of [-1, 1]) pushWallSeg(cx, cy + sgn * 0.4, WALL, 0.22, 0.24, 0.56, false)
        items.push({
          ry: depthOf(cx, cy),
          draw: () => prism(cx, cy, 0.24, 0.1, 0.62, 0.32, '#7cc4dc', '#3a6e88', '#569bb8'),
        })
      } else {
        pushWallSeg(cx, cy, 1.003, WALL, 0, 0.24, false, { w: true, e: true })
        pushWallSeg(cx, cy, 1.003, WALL, 0.56, wallH, true, { w: true, e: true })
        for (const sgn of [-1, 1]) pushWallSeg(cx + sgn * 0.4, cy, 0.22, WALL, 0.24, 0.56, false)
        items.push({
          ry: depthOf(cx, cy),
          draw: () => prism(cx, cy, 0.24, 0.62, 0.1, 0.32, '#7cc4dc', '#3a6e88', '#569bb8'),
        })
      }
    } else if (t.damage === 'peek') {
      const gapLow = wallH > 0.5 ? 0.28 : 0.14,
        gapHi = wallH > 0.5 ? 0.52 : 0.3
      if (runY) {
        pushWallSeg(cx, cy, WALL, 1.003, 0, gapLow, false, { n: true, s: true })
        if (wallH > gapHi) pushWallSeg(cx, cy, WALL, 1.003, gapHi, wallH, true, { n: true, s: true })
        for (const sgn of [-1, 1])
          pushWallSeg(cx, cy + sgn * 0.35, WALL, 0.3, gapLow, min(wallH, gapHi), wallH <= gapHi)
      } else {
        pushWallSeg(cx, cy, 1.003, WALL, 0, gapLow, false, { w: true, e: true })
        if (wallH > gapHi) pushWallSeg(cx, cy, 1.003, WALL, gapHi, wallH, true, { w: true, e: true })
        for (const sgn of [-1, 1])
          pushWallSeg(cx + sgn * 0.35, cy, 0.3, WALL, gapLow, min(wallH, gapHi), wallH <= gapHi)
      }
    } else {
      const straightX = cW && cE && !cN && !cS
      const straightY = cN && cS && !cW && !cE
      if (straightX) {
        pushWallSeg(cx, cy, 1.003, WALL, 0, wallH, true, { w: hW >= wallH, e: hE >= wallH })
      } else if (straightY) {
        pushWallSeg(cx, cy, WALL, 1.003, 0, wallH, true, { n: hN >= wallH, s: hS >= wallH })
      } else {
        const isCorner = (cW || cE) && (cN || cS)
        const nonDoorTall = (n) => (n && n.kind !== 'door' ? wallHeightOf(n) : 0)
        const postH = isCorner
          ? wallH <= 0.4
            ? max(wallH, cW ? nonDoorTall(nW) : 0, cE ? nonDoorTall(nE) : 0, cN ? nonDoorTall(nN) : 0, cS ? nonDoorTall(nS) : 0)
            : max(wallH, cW ? hW : 0, cE ? hE : 0, cN ? hN : 0, cS ? hS : 0)
          : wallH
        const postW = isCorner ? WALL + 0.025 : WALL
        const postSkip = {
          w: cW && hW >= postH,
          e: cE && hE >= postH,
          n: cN && hN >= postH,
          s: cS && hS >= postH,
        }
        pushWallSeg(cx, cy, postW, postW, 0, postH, true, postSkip)
        if (cW) pushWallSeg(cx - ARM_OFF, cy, ARM, WALL, 0, hW <= wallH ? hW : wallH, true, { w: hW >= wallH, e: postH >= wallH })
        if (cE) pushWallSeg(cx + ARM_OFF, cy, ARM, WALL, 0, hE <= wallH ? hE : wallH, true, { e: hE >= wallH, w: postH >= wallH })
        if (cN) pushWallSeg(cx, cy - ARM_OFF, WALL, ARM, 0, hN <= wallH ? hN : wallH, true, { n: hN >= wallH, s: postH >= wallH })
        if (cS) pushWallSeg(cx, cy + ARM_OFF, WALL, ARM, 0, hS <= wallH ? hS : wallH, true, { s: hS >= wallH, n: postH >= wallH })
      }
      if (t.damage) {
        items.push({
          ry: depthOf(cx, cy) + 0.02,
          draw: () => prism(cx, cy, 0.08, WALL + 0.05, WALL + 0.05, 0.16, '#1a1924', '#0f0e17', '#13121c'),
        })
      }
    }
  }

  // Props & haze
  for (const p of world.props) {
    if (!can(p.at)) continue
    const cx = (p.at % width) + 0.5,
      cy = floor(p.at / width) + 0.5
    items.push({
      ry: depthOf(cx, cy),
      draw: () => {
        if (p.wall) prism(cx, cy, 0, 0.85, 0.85, 0.65, '#473e5f', '#241c38', '#33294d')
        else {
          const sp = project(cx, cy, 0.02)
          ctx.strokeStyle = '#9b79cf'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.ellipse(sp.sx, sp.sy, sp.k * 0.38, sp.k * 0.25, 0, 0, TAU)
          ctx.stroke()
        }
      },
    })
  }
  for (const t of visTiles) {
    if (!t || !t.haze) continue
    const cx = (t.at % width) + 0.5,
      cy = floor(t.at / width) + 0.5
    items.push({
      ry: depthOf(cx, cy),
      draw: () => {
        for (let i = 0; i < 6; i++) {
          const hp = project(cx + 0.28 * sin(i * 2 + now / 600), cy, ((i * 0.13 + now / 1400) % 0.55) + 0.06)
          ctx.fillStyle = 'rgba(171,96,255,0.45)'
          ctx.beginPath()
          ctx.arc(hp.sx, hp.sy, max(2, hp.k * 0.1), 0, TAU)
          ctx.fill()
        }
      },
    })
  }

  // Wall- and desk-aligned 3D furniture (strictly using visible objects only)
  const visObjMap = new Map()
  for (const o of world.objects) {
    if (!o.carrier && can(o.at) && present(o)) visObjMap.set(o.at, o)
  }
  for (const o of world.objects) {
    if (o.carrier || !can(o.at) || !present(o)) continue
    const moving = act?.object?.id === o.id && u > 0.17 && u < contact(act)
    if (moving && o.kind !== 'shelf') continue
    const ogx = o.at % width,
      ogy = floor(o.at / width)
    const cx = ogx + 0.5,
      cy = ogy + 0.5
    const cnt = o.count - Number(moving)
    if (!cnt && o.kind !== 'shelf') continue
    const covers = o.covers ?? o.contents?.map((c) => c.cover)
    const yaw = furnitureYaw(visAt, visObjMap, o, ogx, ogy)
    const cyw = cos(yaw),
      syw = sin(yaw)
    const loc = (lx, ly) => [cx + lx * cyw - ly * syw, cy + lx * syw + ly * cyw]

    items.push({
      ry: depthOf(cx, cy),
      draw: () => {
        const [sdx, sdy] = shadowOffsetFor(cx, cy)
        const sp = project(cx + sdx, cy + sdy, 0.01)
        ctx.fillStyle = 'rgba(8,8,18,0.36)'
        ctx.beginPath()
        ctx.ellipse(sp.sx, sp.sy, sp.k * 0.34, sp.k * 0.2, 0, 0, TAU)
        ctx.fill()
        if (o.kind === 'lamp') {
          prism(cx, cy, 0, 0.26, 0.26, 0.06, '#4e5b73', '#273044', '#37425b')
          prism(cx, cy, 0.06, 0.065, 0.065, 0.48, '#ee994a', '#995c24', '#bd7a38')
          prism(cx, cy, 0.54, 0.25, 0.25, 0.17, o.off ? '#6e6a73' : '#fff8c9', o.off ? '#48454d' : '#f2be63', o.off ? '#5a5660' : '#ffd87e')
        } else if (o.kind === 'desk') {
          const [dx, dy] = loc(0, -0.06)
          for (const sx of [-0.3, 0.3])
            for (const sy of [-0.18, 0.18]) {
              const [lx, ly] = loc(sx, sy - 0.06)
              prism(lx, ly, 0, 0.07, 0.07, 0.25, '#3c3136', '#21191d', '#2d2429', yaw)
            }
          prism(dx, dy, 0.25, 0.8, 0.52, 0.075, '#ad7855', '#68402b', '#87573c', yaw)
          const [px, py] = loc(-0.14, -0.06)
          prism(px, py, 0.325, 0.22, 0.28, 0.015, '#e8dcc0', '#b5a88d', '#d1c4a6', yaw + 0.18)
        } else if (o.kind === 'chair') {
          prism(cx, cy, 0, 0.44, 0.44, 0.2, '#4c807c', '#2a4a4e', '#386264', yaw)
          const [bx, by] = loc(0, -0.17)
          prism(bx, by, 0.2, 0.44, 0.1, 0.27, '#6ca395', '#345d59', '#4c807c', yaw)
        } else if (o.kind === 'shelf') {
          // Wall-backed open bookshelf: solid back against wall (-0.28), shelves & colorful books facing into room (+ly).
          const [bx, by] = loc(0, -0.26)
          prism(bx, by, 0, 0.82, 0.08, 0.72, '#8b5a40', '#482c21', '#654030', yaw)
          for (const sgn of [-1, 1]) {
            const [sx, sy] = loc(sgn * 0.37, -0.12)
            prism(sx, sy, 0, 0.08, 0.36, 0.72, '#966348', '#4d3025', '#6d4534', yaw)
          }
          const [tx, ty] = loc(0, -0.12)
          prism(tx, ty, 0.65, 0.84, 0.38, 0.07, '#a87252', '#593728', '#7d503a', yaw)
          prism(tx, ty, 0.33, 0.76, 0.32, 0.045, '#966348', '#4d3025', '#6d4534', yaw)
          prism(tx, ty, 0.03, 0.76, 0.32, 0.045, '#966348', '#4d3025', '#6d4534', yaw)
          for (let i = 0; i < min(3, cnt); i++) {
            const [kx, ky] = loc(-0.2 + i * 0.19, -0.05)
            prism(kx, ky, 0.375, 0.12, 0.2, 0.23, covers?.[i] ?? ['#be5352', '#458a80', '#d2a759'][i % 3], '#322026', '#53353e', yaw)
          }
        } else if (o.kind === 'sink' || o.kind === 'stall') {
          const [sx, sy] = loc(0, -0.14)
          prism(sx, sy, 0, 0.68, 0.44, 0.34, '#bed1cb', '#687b7d', '#8da39f', yaw)
          prism(sx, sy, 0.34, 0.46, 0.26, 0.03, '#465c63', '#2e3d42', '#3a4c52', yaw)
          const [fx, fy] = loc(0, -0.3)
          prism(fx, fy, 0.34, 0.08, 0.1, 0.14, '#e5d3a2', '#8c7d56', '#b8a576', yaw)
          if (o.kind === 'stall') {
            const [px, py] = loc(-0.42, 0)
            prism(px, py, 0, 0.07, 0.82, 0.68, '#505769', '#2b2f3d', '#3b4052', yaw)
          }
        } else if (o.kind === 'plant') {
          prism(cx, cy, 0, 0.36, 0.36, 0.2, '#97654b', '#523426', '#724a36')
          prism(cx, cy, 0.2, 0.54, 0.5, 0.16, '#396b4d', '#1d4034', '#2a5642')
          prism(cx, cy, 0.32, 0.38, 0.36, 0.16, '#58885d', '#245042', '#3c6e4e')
        } else if (o.kind === 'book') {
          prism(cx, cy, 0, 0.26, 0.34, 0.06, o.cover ?? '#b84940', '#692a2b', '#8e3836', yaw)
        } else if (o.kind === 'rock') {
          prism(cx, cy, 0, 0.26, 0.22, 0.14, '#b8aba0', '#675e63', '#8a7e7d')
        } else {
          prism(cx, cy, 0, 0.66, 0.66, 0.5, '#bd8758', '#68442f', '#8e6140')
        }
      },
    })
  }
  }

  // 3D Domain Structures (edge plumes / perimeter monoliths / towering open-barrier shrines)
  if (activeDomain && !domainOutside) {
    pushDomainStructures(items, cam, world, visAt, activeDomain, domainPreset, now, hq, {
      ctx,
      width,
      height,
      prism,
      poly,
      project,
      computeLightPolygon,
      rgbaCol,
    })
  }

  const [domeCx, domeCy] =
    domainOutside && activeDomain?.form === 'complete' ? domainCenter(activeDomain, world, width, height) : [0, 0]
  const hiddenInsideDome = (wx, wy) =>
    domainOutside &&
    activeDomain?.form === 'complete' &&
    Math.hypot(wx - domeCx, wy - domeCy) < (activeDomain.outerRadius ?? 3.4) * activeDomain.phase * 0.9

  // Characters & curses
  for (const entry of poseData.actors) {
    const wx = entry.x / T,
      wy = entry.y / T
    if (hiddenInsideDome(wx, wy)) continue
    const wz = (entry.pose.h ?? 0) / T
    items.push({
      ry: depthOf(wx, wy) + 0.04,
      draw: () => {
        const foot = project(wx, wy, wz)
        const [sdx, sdy] = shadowOffsetFor(wx, wy)
        const shadowP = project(wx + sdx, wy + sdy, 0.01)
        ctx.fillStyle = 'rgba(8,8,18,0.34)'
        ctx.beginPath()
        ctx.ellipse(shadowP.sx, shadowP.sy, shadowP.k * 0.24, shadowP.k * 0.14, 0, 0, TAU)
        ctx.fill()
        drawPocketSprite(ctx, entry, foot.sx, foot.sy, foot.k, cam.a)
        if (s.combat && !cinematic) {
          const bw = max(24, round(foot.k * 0.72)),
            bh = 4,
            bx = round(foot.sx - bw / 2),
            by = round(foot.sy - foot.k * 1.32)
          ctx.fillStyle = '#120d17'
          ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2)
          ctx.fillStyle = '#f75467'
          ctx.fillRect(bx, by, round((bw * entry.c.hp) / entry.c.hpMax), bh)
        }
      },
    })
  }

  items.sort((a, b) => a.ry - b.ry)
  for (const it of items) it.draw()

  if (activeDomain) {
    if (activeDomain.form === 'complete' && domainOutside) {
      renderOuterBarrierDome(ctx, cam, world, activeDomain, domainPreset, now, hq, { width, height, rgbaCol })
    } else {
      renderDomainAtmosphere(ctx, cam, cw, ch, world, activeDomain, domainPreset, now, hq, {
        width,
        height,
        rgbaCol,
        hash,
      })
    }
  }

  // 5. High-quality 3D lamp bulb volumetric glow & subtle tabletop vignette
  if (hq) {
    if (lights.length) {
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      for (const l of lights) {
        const bp = project(l.wx, l.wy, l.standing ? 0.62 : 0.42)
        const r = bp.k * (l.standing ? 0.65 : 0.46)
        const bgGlow = ctx.createRadialGradient(bp.sx, bp.sy, 0, bp.sx, bp.sy, r)
        bgGlow.addColorStop(0, rgbaCol(theme.light, 0.34))
        bgGlow.addColorStop(0.45, rgbaCol(theme.light, 0.11))
        bgGlow.addColorStop(1, rgbaCol(theme.light, 0))
        ctx.fillStyle = bgGlow
        ctx.beginPath()
        ctx.arc(bp.sx, bp.sy, r, 0, TAU)
        ctx.fill()
      }
      ctx.restore()
    }
    if (!cinematic) {
      const vig = ctx.createRadialGradient(cw * 0.5, ch * 0.48, min(cw, ch) * 0.34, cw * 0.5, ch * 0.5, max(cw, ch) * 0.72)
      vig.addColorStop(0, 'rgba(5,6,12,0)')
      vig.addColorStop(1, 'rgba(5,6,12,0.24)')
      ctx.fillStyle = vig
      ctx.fillRect(0, 0, cw, ch)
    }
  }

  if (drawEffectsAt) {
    const pStart = project(poseData.start.x / T, poseData.start.y / T, 0.35)
    const pEnd = project(poseData.end.x / T, poseData.end.y / T, 0.35)
    drawEffectsAt(pStart, pEnd, cam)
  }

  const labelSpots = []
  if (!cinematic) {
    const w1 = cw / 2,
      h1 = ch / 2
    const boxOf = (lx, ly, text, size) => {
      const hw = text.length * size * 0.34 + 4
      return { left: lx - hw, right: lx + hw, top: ly - size * 0.95 - 1, bot: ly + size * 0.25 + 1 }
    }
    const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bot && a.bot > b.top
    const inBounds = (bx) => bx.left >= 4 && bx.right <= w1 - 4 && bx.top >= 10 && bx.bot <= h1 - 4
    const actorBoxes = []
    const actorData = []
    for (const entry of poseData.actors) {
      const wx = entry.x / T,
        wy = entry.y / T
      const wz = (entry.pose.h ?? 0) / T
      const foot = project(wx, wy, wz)
      const ax = foot.sx / 2,
        ay = foot.sy / 2,
        k1 = foot.k / 2
      actorBoxes.push({ left: ax - k1 * 0.42, right: ax + k1 * 0.42, top: ay - k1 * 1.18, bot: ay + k1 * 0.12 })
      actorData.push({ entry, wx, wy, ax, ay, k1 })
    }
    const placedBoxes = []
    const placeChoice = (candidates, text, col, size, avoidActors = true, fallback = candidates[0]) => {
      const chosen =
        candidates.find(([lx, ly]) => {
          const bx = boxOf(lx, ly, text, size)
          return (
            inBounds(bx) &&
            !placedBoxes.some((pb) => overlaps(bx, pb)) &&
            (!avoidActors || !actorBoxes.some((ab) => overlaps(bx, ab)))
          )
        }) ?? fallback
      placedBoxes.push(boxOf(chosen[0], chosen[1], text, size))
      labelSpots.push([chosen[0], chosen[1], text, col, size])
    }

    for (const { entry, wx, wy, ax, ay, k1 } of actorData) {
      if (hiddenInsideDome(wx, wy)) continue
      const caption = entry.c.name + (entry.c.hidden ? ' • hidden' : '')
      const hw = caption.length * 9 * 0.34 + 5
      const belowY = ay + k1 * 0.14 + 10
      const aboveY = ay - k1 * 1.18 - 5 - (s.combat ? 5 : 0)
      const midY = ay - k1 * 0.36
      placeChoice(
        [
          [ax, belowY],
          [ax, aboveY],
          [ax - k1 * 0.46 - hw, midY],
          [ax + k1 * 0.46 + hw, midY],
          [ax, belowY + 12],
          [ax, aboveY - 12],
        ],
        caption,
        entry.c.color,
        9,
        true,
        [ax, belowY],
      )
      if (entry.hitText) {
        const hp = project(entry.x / T, entry.y / T, 1.25 + entry.hitPhase * 0.4)
        labelSpots.push([hp.sx / 2, hp.sy / 2, entry.hitText, '#fff4ce', 10])
      }
    }

    if (!domainInside) {
      for (const [r, room] of world.rooms.entries()) {
        if (room?.label == null || !can(room.label) || (publicView && !world.shown.includes(r) && !world.known?.includes(r)))
          continue
        const rxW = (room.label % width) + 0.5,
          ryW = floor(room.label / width) + 0.5
        if (hiddenInsideDome(rxW, ryW)) continue
        const p = project(rxW, ryW, 0.04)
        const rx = p.sx / 2,
          ry = p.sy / 2
        placeChoice(
          [
            [rx, ry],
            [rx, ry - 9],
            [rx, ry + 9],
          ],
          room.name.toUpperCase(),
          world.shown.includes(r) ? '#b5f2da' : '#aaa4b4',
          7,
          true,
          [rx, ry],
        )
      }

      if (!publicView) {
        for (const t of visTiles) {
          if (t?.kind === 'door') {
            const p = project((t.at % width) + 0.5, floor(t.at / width) + 0.5, 0.06)
            if (p.k < 22) continue
            const dx = p.sx / 2,
              dy = p.sy / 2
            const bx = boxOf(dx, dy, t.solid ? '＋' : '−', 7)
            if (!actorBoxes.some((ab) => overlaps(bx, ab)) && !placedBoxes.some((pb) => overlaps(bx, pb))) {
              placedBoxes.push(bx)
              labelSpots.push([dx, dy, t.solid ? '＋' : '−', '#e8c67c', 7])
            }
          }
        }
      }
    }

    for (const r of routes) {
      if (!r.path || r.path.length < 2) continue
      const eAt = r.path.at(-1)
      const p = project((eAt % width) + 0.5, floor(eAt / width) + 0.5, 0.95)
      labelSpots.push([p.sx / 2, p.sy / 2, (r.path.length - 1) * 5 + ' ft', r.state === 'drawing' ? '#8ddbc8' : '#ffd384', 8])
    }
  }
  for (const args of labelSpots) drawLabel(...args)

  // Minimalist North compass dial (screen-space orientation indicator for 360° orbit)
  if (!cinematic && cw >= 240 && ch >= 180) {
    const cx = 42,
      cy = ch - 42,
      rad = 20
    const ux = sa,
      uy = -ca
    ctx.save()
    ctx.fillStyle = 'rgba(13,17,28,0.82)'
    ctx.strokeStyle = '#3c4460'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(cx, cy, rad, 0, TAU)
    ctx.fill()
    ctx.stroke()

    // South tail
    ctx.strokeStyle = '#535c7a'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(cx - ux * 7, cy - uy * 7)
    ctx.stroke()

    // North amber needle tip
    const px = -uy,
      py = ux
    ctx.fillStyle = '#ffd384'
    ctx.beginPath()
    ctx.moveTo(cx + ux * 9.5, cy + uy * 9.5)
    ctx.lineTo(cx + px * 3, cy + py * 3)
    ctx.lineTo(cx - px * 3, cy - py * 3)
    ctx.closePath()
    ctx.fill()

    // Crisp N indicator outside needle tip
    ctx.fillStyle = '#ffe5b4'
    ctx.font = 'bold 10px Consolas, monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('N', cx + ux * 14, cy + uy * 14)
    ctx.restore()
  }
  return cam
}
