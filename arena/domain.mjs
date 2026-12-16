const { sin, cos, PI, min, max, floor, round, abs } = Math
const TAU = PI * 2
const clamp = (n, lo = 0, hi = 1) => min(hi, max(lo, n))

export const DOMAIN_FORMS = ['incomplete', 'complete', 'open']

export const DOMAINS = {
  fire: {
    id: 'fire',
    technique: 'Phlogiston',
    name: 'Kiln of Ashes',
    subtitle: 'Volcanic Crucible',
    skyTop: '#0b0305',
    skyBot: '#290a0d',
    horizon: '#ff5c24',
    floorBase: '#1b1113',
    floorMid: '#2a1516',
    accent: '#ff6424',
    hot: '#ffd166',
    core: '#fff4c8',
    pillarTop: '#4a2322',
    pillarSide: '#1c1113',
    pillarFace: '#2b1819',
    domeTint: '#120608',
    particle: 'embers',
    defaultRadius: { incomplete: 5.4, complete: 6.8, open: 7.8 },
  },
  pitch: {
    id: 'pitch',
    technique: 'Black Pitch',
    name: 'Mire of Unending Pitch',
    subtitle: 'Abyssal Resonance',
    skyTop: '#05040d',
    skyBot: '#150c2b',
    horizon: '#7b4dff',
    floorBase: '#0b0914',
    floorMid: '#151029',
    accent: '#8d62ff',
    hot: '#66f0d8',
    core: '#dffff9',
    pillarTop: '#493c6e',
    pillarSide: '#151224',
    pillarFace: '#241d3a',
    domeTint: '#090714',
    particle: 'motes',
    defaultRadius: { incomplete: 5.4, complete: 6.8, open: 7.8 },
  },
}

export function getDomainPreset(id) {
  return DOMAINS[id] ?? DOMAINS.fire
}

export function createDomain(presetId = 'fire', opts = {}) {
  const preset = getDomainPreset(presetId)
  const form = DOMAIN_FORMS.includes(opts.form) ? opts.form : 'complete'
  return {
    id: preset.id,
    name: opts.name ?? preset.name,
    form,
    caster: opts.caster ?? null,
    at: opts.at ?? null,
    cx: opts.cx ?? null,
    cy: opts.cy ?? null,
    radius: opts.radius ?? preset.defaultRadius[form],
    outerRadius: opts.outerRadius ?? 3.4,
    phase: clamp(opts.phase ?? 1, 0.05, 1),
    label: opts.label !== false,
  }
}

export function domainCenter(domain, world, width, height) {
  if (Number.isFinite(domain?.cx) && Number.isFinite(domain?.cy)) return [domain.cx, domain.cy]
  if (domain?.at != null) return [(domain.at % width) + 0.5, floor(domain.at / width) + 0.5]
  const c = domain?.caster ? world?.cast?.[domain.caster] : null
  if (c?.at != null) return [(c.at % width) + 0.5, floor(c.at / width) + 0.5]
  return [width / 2, height / 2]
}

export function renderDomainBackdrop(ctx, cw, ch, domain, preset, now, hq, { rgbaCol }) {
  const sky = ctx.createLinearGradient(0, 0, 0, ch)
  sky.addColorStop(0, preset.skyTop)
  sky.addColorStop(0.55, preset.skyBot)
  sky.addColorStop(1, '#08070d')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, cw, ch)

  if (!hq) return
  const pulse = 0.9 + 0.1 * sin(now / 700)
  const glow = ctx.createRadialGradient(cw * 0.5, ch * 0.44, cw * 0.04, cw * 0.5, ch * 0.48, max(cw, ch) * 0.68)
  glow.addColorStop(0, rgbaCol(preset.accent, 0.24 * pulse))
  glow.addColorStop(0.42, rgbaCol(preset.horizon, 0.14 * pulse))
  glow.addColorStop(1, rgbaCol(preset.skyTop, 0))
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, cw, ch)

  // Distant celestial void / solar corona halo above the horizon of Complete domains
  if (domain.form === 'complete') {
    const orbY = ch * 0.18
    const rOrb = min(cw, ch) * 0.14 * domain.phase
    const hg = ctx.createRadialGradient(cw * 0.5, orbY, 0, cw * 0.5, orbY, rOrb * 2.2)
    hg.addColorStop(0, rgbaCol(preset.hot, 0.22 * pulse))
    hg.addColorStop(0.35, rgbaCol(preset.accent, 0.12))
    hg.addColorStop(1, rgbaCol(preset.skyTop, 0))
    ctx.fillStyle = hg
    ctx.beginPath()
    ctx.arc(cw * 0.5, orbY, rOrb * 2.2, 0, TAU)
    ctx.fill()

    ctx.strokeStyle = rgbaCol(preset.hot, 0.22 * pulse)
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(cw * 0.5, orbY, rOrb * 0.82, 0, TAU)
    ctx.stroke()
  }
}

function drawProjectedCircle(ctx, project, cx, cy, wz, radius, steps = 48) {
  ctx.beginPath()
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * TAU
    const p = project(cx + cos(a) * radius, cy + sin(a) * radius, wz)
    if (i === 0) ctx.moveTo(p.sx, p.sy)
    else ctx.lineTo(p.sx, p.sy)
  }
  ctx.closePath()
}

export function renderDomainFloor(ctx, cam, world, visAt, domain, preset, now, hq, helpers) {
  const { project, eye } = cam
  const { width, height, poly, computeLightPolygon, rgbaCol, floorQuad, grid } = helpers
  const [cx, cy] = domainCenter(domain, world, width, height)
  const r = domain.radius * domain.phase

  if (domain.form === 'complete') {
    // 1. Obsidian circular plinth skirt under the domain arena
    const steps = 44
    for (let i = 0; i < steps; i++) {
      const a0 = (i / steps) * TAU,
        a1 = ((i + 1) / steps) * TAU
      const mx = cx + cos((a0 + a1) / 2) * r,
        my = cy + sin((a0 + a1) / 2) * r
      if (cos((a0 + a1) / 2) * (eye[0] - mx) + sin((a0 + a1) / 2) * (eye[1] - my) > 0) {
        const p0 = project(cx + cos(a0) * r, cy + sin(a0) * r, 0)
        const p1 = project(cx + cos(a1) * r, cy + sin(a1) * r, 0)
        const b1 = project(cx + cos(a1) * r, cy + sin(a1) * r, -0.26)
        const b0 = project(cx + cos(a0) * r, cy + sin(a0) * r, -0.26)
        poly([p0, p1, b1, b0], i % 2 === 0 ? '#120a10' : '#170d14')
      }
    }

    // 2. Domain circular terrain base
    drawProjectedCircle(ctx, project, cx, cy, 0, r, 48)
    const cp = project(cx, cy, 0)
    const g = ctx.createRadialGradient(cp.sx, cp.sy, 0, cp.sx, cp.sy, cp.k * r * 1.08)
    g.addColorStop(0, preset.floorMid)
    g.addColorStop(0.62, preset.floorBase)
    g.addColorStop(1, '#0b0810')
    ctx.fillStyle = g
    ctx.fill()

    // Clipped inner terrain details (lava veins / mirror pitch runes + subtle 5ft grid)
    ctx.save()
    drawProjectedCircle(ctx, project, cx, cy, 0, r, 48)
    ctx.clip()

    if (preset.id === 'fire') {
      // Glowing volcanic cracks & molten pools radiating outward
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      for (let i = 0; i < 14; i++) {
        const baseA = (i / 14) * TAU + sin(i * 2.1) * 0.14
        const fl = 0.72 + 0.28 * sin(now / 420 + i * 1.7)
        ctx.strokeStyle = rgbaCol(preset.accent, 0.55 * fl)
        ctx.lineWidth = max(2, cp.k * 0.08)
        ctx.beginPath()
        for (let s = 0; s <= 6; s++) {
          const d = (s / 6) * r * 0.96
          const wob = s === 0 ? 0 : sin(i * 4.3 + s * 2.2) * 0.34
          const p = project(cx + cos(baseA) * d - sin(baseA) * wob, cy + sin(baseA) * d + cos(baseA) * wob, 0.01)
          if (s === 0) ctx.moveTo(p.sx, p.sy)
          else ctx.lineTo(p.sx, p.sy)
        }
        ctx.stroke()

        if (hq) {
          ctx.strokeStyle = rgbaCol(preset.hot, 0.52 * fl)
          ctx.lineWidth = max(1, cp.k * 0.028)
          ctx.stroke()
        }
      }
      const centerCore = ctx.createRadialGradient(cp.sx, cp.sy, 0, cp.sx, cp.sy, cp.k * 2.4)
      centerCore.addColorStop(0, rgbaCol(preset.hot, 0.36))
      centerCore.addColorStop(0.5, rgbaCol(preset.accent, 0.16))
      centerCore.addColorStop(1, rgbaCol(preset.accent, 0))
      ctx.fillStyle = centerCore
      ctx.beginPath()
      ctx.ellipse(cp.sx, cp.sy, cp.k * 2.4, cp.k * 1.85, 0, 0, TAU)
      ctx.fill()
      ctx.restore()
    } else {
      // Liquid black pitch mirror reflections & resonant arcane ripples
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      for (let ring = 1; ring <= 4; ring++) {
        const rr = ((ring * 1.45 + (now / 1800) % 1.45) / 5.8) * r
        const alpha = clamp(1 - rr / r) * 0.42
        drawProjectedCircle(ctx, project, cx, cy, 0.01, rr, 44)
        ctx.strokeStyle = rgbaCol(ring % 2 === 0 ? preset.hot : preset.accent, alpha)
        ctx.lineWidth = 1.6
        ctx.stroke()
      }
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * TAU + now / 9000
        const p0 = project(cx + cos(ang) * 0.7, cy + sin(ang) * 0.7, 0.01)
        const p1 = project(cx + cos(ang) * (r * 0.92), cy + sin(ang) * (r * 0.92), 0.01)
        ctx.strokeStyle = rgbaCol(preset.accent, 0.32)
        ctx.lineWidth = 1.4
        ctx.beginPath()
        ctx.moveTo(p0.sx, p0.sy)
        ctx.lineTo(p1.sx, p1.sy)
        ctx.stroke()
      }
      if (hq) {
        const sheen = ctx.createRadialGradient(cp.sx - cp.k * 1.2, cp.sy - cp.k * 0.9, 0, cp.sx, cp.sy, cp.k * r)
        sheen.addColorStop(0, rgbaCol(preset.hot, 0.14))
        sheen.addColorStop(0.45, rgbaCol(preset.accent, 0.08))
        sheen.addColorStop(1, rgbaCol(preset.accent, 0))
        ctx.fillStyle = sheen
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
      }
      ctx.restore()
    }

    // Subtle 5ft tactical grid inside the complete domain
    if (grid) {
      ctx.strokeStyle = rgbaCol(preset.hot, 0.11)
      ctx.lineWidth = 1
      const x0 = max(0, floor(cx - r)),
        x1 = min(width, Math.ceil(cx + r))
      const y0 = max(0, floor(cy - r)),
        y1 = min(height, Math.ceil(cy + r))
      for (let x = x0; x <= x1; x++) {
        const a = project(x, y0, 0.005),
          b = project(x, y1, 0.005)
        ctx.beginPath()
        ctx.moveTo(a.sx, a.sy)
        ctx.lineTo(b.sx, b.sy)
        ctx.stroke()
      }
      for (let y = y0; y <= y1; y++) {
        const a = project(x0, y, 0.005),
          b = project(x1, y, 0.005)
        ctx.beginPath()
        ctx.moveTo(a.sx, a.sy)
        ctx.lineTo(b.sx, b.sy)
        ctx.stroke()
      }
    }
    ctx.restore()

    // Glowing arena boundary ring & rear dome barrier meridian arches (complete enclosed feel)
    drawProjectedCircle(ctx, project, cx, cy, 0.02, r, 48)
    ctx.strokeStyle = rgbaCol(preset.accent, 0.78)
    ctx.lineWidth = 2.6
    ctx.stroke()
    drawProjectedCircle(ctx, project, cx, cy, 0.025, r * 0.96, 48)
    ctx.strokeStyle = rgbaCol(preset.hot, 0.4)
    ctx.lineWidth = 1.2
    ctx.stroke()

    if (hq) {
      // Translucent arched barrier ribs enclosing the far hemisphere
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      for (const hLevel of [0.85, 1.75]) {
        const arcR = r * Math.sqrt(max(0.15, 1 - (hLevel / 3.4) ** 2))
        ctx.beginPath()
        let started = false
        for (let i = 0; i <= 40; i++) {
          const ang = (i / 40) * TAU
          const px = cx + cos(ang) * arcR,
            py = cy + sin(ang) * arcR
          if ((px - cx) * cam.sa + (py - cy) * cam.ca > r * 0.15) {
            started = false
            continue
          }
          const p = project(px, py, hLevel)
          if (!started) {
            ctx.moveTo(p.sx, p.sy)
            started = true
          } else ctx.lineTo(p.sx, p.sy)
        }
        ctx.strokeStyle = rgbaCol(preset.accent, hLevel > 1 ? 0.14 : 0.24)
        ctx.lineWidth = 1.6
        ctx.stroke()
      }
      ctx.restore()
    }
    return
  }

  if (domain.form === 'incomplete') {
    // Ray-occluded room-flooding manifestation: stops cleanly at walls & closed doors, spills through open doorways
    const polyPts = computeLightPolygon(visAt, width, height, cx, cy, r, 64).map(([lx, ly]) => project(lx, ly, 0.012))
    ctx.save()
    ctx.beginPath()
    for (let i = 0; i < polyPts.length; i++) {
      if (i === 0) ctx.moveTo(polyPts[i].sx, polyPts[i].sy)
      else ctx.lineTo(polyPts[i].sx, polyPts[i].sy)
    }
    ctx.closePath()
    ctx.clip()

    const cp = project(cx, cy, 0.01)
    const g = ctx.createRadialGradient(cp.sx, cp.sy, 0, cp.sx, cp.sy, cp.k * r * 1.05)
    g.addColorStop(0, rgbaCol(preset.floorMid, 0.84))
    g.addColorStop(0.65, rgbaCol(preset.floorBase, 0.78))
    g.addColorStop(1, rgbaCol(preset.accent, 0.25))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)

    // Unstable technique seams / churning ripples inside the flooded rooms
    ctx.globalCompositeOperation = 'screen'
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * TAU + (preset.id === 'pitch' ? now / 5000 : sin(i * 3) * 0.2)
      const fl = 0.7 + 0.3 * sin(now / 320 + i * 2.1)
      ctx.strokeStyle = rgbaCol(i % 3 === 0 ? preset.hot : preset.accent, 0.5 * fl)
      ctx.lineWidth = i % 2 === 0 ? 2 : 1.3
      ctx.beginPath()
      for (let s = 0; s <= 5; s++) {
        const d = (s / 5) * r * 0.9
        const wob = s === 0 ? 0 : sin(i * 5 + s * 1.9 + now / 600) * 0.28
        const p = project(cx + cos(ang) * d - sin(ang) * wob, cy + sin(ang) * d + cos(ang) * wob, 0.015)
        if (s === 0) ctx.moveTo(p.sx, p.sy)
        else ctx.lineTo(p.sx, p.sy)
      }
      ctx.stroke()
    }
    for (const rr of [1.2, 2.4, 3.8]) {
      if (rr > r) continue
      drawProjectedCircle(ctx, project, cx, cy, 0.015, rr, 36)
      ctx.strokeStyle = rgbaCol(preset.hot, 0.26)
      ctx.lineWidth = 1.2
      ctx.stroke()
    }
    ctx.restore()

    // Glowing unstable perimeter edge of the flooded incomplete region
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    ctx.strokeStyle = rgbaCol(preset.accent, 0.6)
    ctx.lineWidth = 2
    ctx.beginPath()
    for (let i = 0; i < polyPts.length; i++) {
      if (i === 0) ctx.moveTo(polyPts[i].sx, polyPts[i].sy)
      else ctx.lineTo(polyPts[i].sx, polyPts[i].sy)
    }
    ctx.closePath()
    ctx.stroke()
    ctx.restore()
    return
  }

  if (domain.form === 'open') {
    // Open-Barrier Domain: sweeping radial scorched/cursed ground + giant concentric rotating ritual sigil across real floor
    ctx.save()
    const clipPts = floorQuad(0, 0, width, height, 0)
    ctx.beginPath()
    for (let i = 0; i < clipPts.length; i++) {
      if (i === 0) ctx.moveTo(clipPts[i].sx, clipPts[i].sy)
      else ctx.lineTo(clipPts[i].sx, clipPts[i].sy)
    }
    ctx.closePath()
    ctx.clip()

    const cp = project(cx, cy, 0.015)
    const aura = ctx.createRadialGradient(cp.sx, cp.sy, 0, cp.sx, cp.sy, cp.k * r)
    aura.addColorStop(0, rgbaCol(preset.floorMid, 0.56))
    aura.addColorStop(0.55, rgbaCol(preset.floorBase, 0.28))
    aura.addColorStop(1, rgbaCol(preset.floorBase, 0))
    ctx.fillStyle = aura
    drawProjectedCircle(ctx, project, cx, cy, 0.012, r, 48)
    ctx.fill()

    ctx.globalCompositeOperation = 'screen'
    const pulse = 0.84 + 0.16 * sin(now / 520)
    const sigilG = ctx.createRadialGradient(cp.sx, cp.sy, 0, cp.sx, cp.sy, cp.k * r * 0.95)
    sigilG.addColorStop(0, rgbaCol(preset.hot, 0.28 * pulse))
    sigilG.addColorStop(0.4, rgbaCol(preset.accent, 0.14 * pulse))
    sigilG.addColorStop(1, rgbaCol(preset.accent, 0))
    ctx.fillStyle = sigilG
    drawProjectedCircle(ctx, project, cx, cy, 0.015, r, 48)
    ctx.fill()

    // Giant nested ritual rings & rotating ticks radiating across rooms & outside street
    for (const [frac, lw, col, alpha] of [
      [1.0, 2.4, preset.accent, 0.62 * pulse],
      [0.95, 1.2, preset.hot, 0.4 * pulse],
      [0.62, 1.8, preset.accent, 0.46 * pulse],
      [0.3, 2.0, preset.hot, 0.58 * pulse],
    ]) {
      drawProjectedCircle(ctx, project, cx, cy, 0.02, r * frac, 56)
      ctx.strokeStyle = rgbaCol(col, alpha)
      ctx.lineWidth = lw
      ctx.stroke()
    }
    const rot = now / 9000
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU + rot
      const inner = i % 3 === 0 ? r * 0.3 : r * 0.88
      const p0 = project(cx + cos(a) * inner, cy + sin(a) * inner, 0.02)
      const p1 = project(cx + cos(a) * (r * 0.98), cy + sin(a) * (r * 0.98), 0.02)
      ctx.strokeStyle = rgbaCol(i % 3 === 0 ? preset.hot : preset.accent, i % 3 === 0 ? 0.34 : 0.48)
      ctx.lineWidth = i % 3 === 0 ? 1.5 : 1.1
      ctx.beginPath()
      ctx.moveTo(p0.sx, p0.sy)
      ctx.lineTo(p1.sx, p1.sy)
      ctx.stroke()
    }
    ctx.restore()
  }
}

export function pushDomainStructures(items, cam, world, visAt, domain, preset, now, hq, helpers) {
  const { depthOf, sa, ca } = cam
  const { ctx, width, height, prism, project, computeLightPolygon, rgbaCol } = helpers
  const [cx, cy] = domainCenter(domain, world, width, height)
  const r = domain.radius * domain.phase

  if (domain.form === 'incomplete') {
    // Unstable surging plumes along the flooded perimeter walls
    const polyPts = computeLightPolygon(visAt, width, height, cx, cy, r, 16)
    for (let i = 0; i < polyPts.length; i++) {
      if (i % 2 !== 0) continue
      const [px, py] = polyPts[i]
      const h = (0.38 + (i % 3) * 0.16) * (0.85 + 0.15 * sin(now / 340 + i))
      items.push({
        ry: depthOf(px, py) + 0.01,
        draw: () => {
          prism(px, py, 0, 0.14, 0.14, h, preset.hot, preset.pillarSide, preset.accent, i * 0.4)
        },
      })
    }
    return
  }

  if (domain.form === 'complete') {
    // Ring of sculpted 3D monoliths / obsidian rib arches around perimeter; foreground side drops low so sprites stay clear!
    const count = 10
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * TAU + 0.25
      const px = cx + cos(ang) * (r - 0.55),
        py = cy + sin(ang) * (r - 0.55)
      const relDepth = (px - cx) * sa + (py - cy) * ca
      const foreground = relDepth > r * 0.2
      const h = (foreground ? 0.42 : 1.35 + (i % 3) * 0.28) * domain.phase
      const w = foreground ? 0.34 : 0.46
      const yaw = ang + PI / 2
      const bands = [
        { b0: 0, b1: 0.12, sideX: '#0b080e', sideY: '#100c15' },
        { b0: h * 0.52, b1: h * 0.62, sideX: preset.accent, sideY: preset.hot },
      ]
      items.push({
        ry: depthOf(px, py),
        draw: () => {
          prism(px, py, 0, w, w * 0.72, h, preset.pillarTop, preset.pillarSide, preset.pillarFace, yaw, null, bands)
          if (!foreground && h > 0.9) {
            prism(px, py, h, w * 0.64, w * 0.5, 0.26, preset.hot, preset.pillarSide, preset.accent, yaw)
            if (preset.id === 'pitch') {
              // Inward-curving obsidian rib crown
              const lx = px - cos(ang) * 0.24,
                ly = py - sin(ang) * 0.24
              prism(lx, ly, h + 0.22, w * 0.48, 0.52, 0.18, preset.hot, preset.pillarSide, preset.pillarFace, yaw)
            }
          }
        },
      })
    }
    return
  }

  if (domain.form === 'open') {
    // Open-Barrier Centerpiece Monument anchored beside/behind caster cleanly in 3D space
    const mx = clamp(cx - sa * 1.1, 2.2, width - 2.2)
    const my = clamp(cy - ca * 1.25 - 0.35, 2.0, height - 2.0)
    const shrineYaw = -cam.a * 0.35
    const cyw = cos(shrineYaw),
      syw = sin(shrineYaw)
    const loc = (lx, ly) => [mx + lx * cyw - ly * syw, my + lx * syw + ly * cyw]
    const sc = domain.phase

    items.push({
      ry: depthOf(mx, my),
      draw: () => {
        // 1. Dark sculpted shrine foundation & glowing perimeter steps
        prism(mx, my, 0, 1.9 * sc, 1.35 * sc, 0.18 * sc, preset.pillarTop, preset.pillarSide, preset.pillarFace, shrineYaw, null, [
          { b0: 0, b1: 0.06, sideX: preset.accent, sideY: preset.hot },
        ])
        prism(mx, my, 0.18 * sc, 1.5 * sc, 1.0 * sc, 0.14 * sc, preset.floorMid, preset.pillarSide, preset.accent, shrineYaw)

        if (preset.id === 'fire') {
          // Towering Volcanic Crucible Torii Shrine
          for (const sgn of [-1, 1]) {
            const [px, py] = loc(sgn * 0.62 * sc, 0)
            prism(px, py, 0.32 * sc, 0.26 * sc, 0.26 * sc, 1.95 * sc, preset.pillarTop, preset.pillarSide, preset.pillarFace, shrineYaw, null, [
              { b0: 0.32 * sc, b1: 0.48 * sc, sideX: '#8f4726', sideY: preset.hot },
              { b0: 1.15 * sc, b1: 1.28 * sc, sideX: preset.accent, sideY: preset.hot },
            ])
            const [bx, by] = loc(sgn * 0.62 * sc, 0.24 * sc)
            prism(bx, by, 1.25 * sc, 0.14 * sc, 0.14 * sc, 0.22 * sc, preset.core, preset.accent, preset.hot, shrineYaw)
          }
          // Lower nuki & dramatic flared crimson-gold kasagi eaves
          prism(mx, my, 1.68 * sc, 2.04 * sc, 0.22 * sc, 0.16 * sc, preset.pillarTop, preset.pillarSide, preset.accent, shrineYaw)
          prism(mx, my, 2.12 * sc, 2.46 * sc, 0.36 * sc, 0.2 * sc, '#38161a', '#160a0d', '#291114', shrineYaw, null, [
            { b0: 2.12 * sc, b1: 2.18 * sc, sideX: preset.accent, sideY: preset.hot },
          ])
          prism(mx, my, 2.32 * sc, 2.74 * sc, 0.26 * sc, 0.12 * sc, '#732828', '#220d11', preset.accent, shrineYaw)
        } else {
          // Abyssal Rib-Cage Singularity Monolith
          for (const [lx, ly, hMul] of [
            [-0.58, -0.22, 1.75],
            [0.58, -0.22, 1.75],
            [-0.48, 0.26, 1.32],
            [0.48, 0.26, 1.32],
          ]) {
            const [px, py] = loc(lx * sc, ly * sc)
            prism(px, py, 0.32 * sc, 0.2 * sc, 0.22 * sc, hMul * sc, preset.pillarTop, preset.pillarSide, preset.pillarFace, shrineYaw, null, [
              { b0: 0.9 * sc, b1: 1.04 * sc, sideX: preset.hot, sideY: preset.accent },
            ])
          }
          // Arching crown ribs
          for (const sgn of [-1, 1]) {
            const [ax, ay] = loc(sgn * 0.28 * sc, 0)
            prism(ax, ay, 1.96 * sc, 0.62 * sc, 0.24 * sc, 0.16 * sc, preset.hot, preset.pillarSide, preset.accent, shrineYaw - sgn * 0.34)
          }
        }

        // Levitating rotating cursed energy core inside the shrine vault + luminous overhead halo ring
        const bob = 0.08 * sin(now / 360)
        const coreZ = (1.12 + bob) * sc
        prism(mx, my, coreZ - 0.16 * sc, 0.34 * sc, 0.34 * sc, 0.34 * sc, preset.core, preset.accent, preset.hot, now / 700)
        const coreP = project(mx, my, coreZ)
        if (hq) {
          ctx.save()
          ctx.globalCompositeOperation = 'screen'
          const cg = ctx.createRadialGradient(coreP.sx, coreP.sy, 0, coreP.sx, coreP.sy, coreP.k * 1.45)
          cg.addColorStop(0, rgbaCol(preset.core, 0.72))
          cg.addColorStop(0.35, rgbaCol(preset.hot, 0.36))
          cg.addColorStop(1, rgbaCol(preset.accent, 0))
          ctx.fillStyle = cg
          ctx.beginPath()
          ctx.arc(coreP.sx, coreP.sy, coreP.k * 1.45, 0, TAU)
          ctx.fill()
          ctx.restore()
        }
        drawProjectedCircle(ctx, project, mx, my, 2.32 * sc, 0.68 * sc, 28)
        ctx.strokeStyle = rgbaCol(preset.hot, 0.65)
        ctx.lineWidth = 2
        ctx.stroke()
      },
    })
  }
}

export function renderOuterBarrierDome(ctx, cam, world, domain, preset, now, hq, { width, height, rgbaCol }) {
  const { project } = cam
  const [cx, cy] = domainCenter(domain, world, width, height)
  const r = (domain.outerRadius ?? 3.4) * domain.phase
  const cp = project(cx, cy, 0)
  const rim = project(cx + r, cy, 0)
  const screenR = abs(rim.sx - cp.sx) || cp.k * r

  // 1. Dark ground shadow & glowing cursed fracture ring where sphere slices the building
  ctx.save()
  ctx.fillStyle = 'rgba(4,3,10,0.68)'
  ctx.beginPath()
  ctx.ellipse(cp.sx, cp.sy + cp.k * 0.08, screenR * 1.07, screenR * 0.74, 0, 0, TAU)
  ctx.fill()

  ctx.globalCompositeOperation = 'screen'
  const pulse = 0.85 + 0.15 * sin(now / 450)
  drawProjectedCircle(ctx, project, cx, cy, 0.03, r * 1.03, 44)
  ctx.strokeStyle = rgbaCol(preset.accent, 0.68 * pulse)
  ctx.lineWidth = 2.6
  ctx.stroke()
  ctx.restore()

  // 2. Opaque glossy pitch-black sphere rising upward in 3D space
  const domeTop = project(cx, cy, r * 0.62)
  const domeY = (cp.sy + domeTop.sy) / 2 - screenR * 0.16
  ctx.save()
  const dg = ctx.createRadialGradient(
    cp.sx - screenR * 0.34,
    domeY - screenR * 0.38,
    screenR * 0.06,
    cp.sx,
    domeY,
    screenR * 1.04,
  )
  dg.addColorStop(0, '#2a283c')
  dg.addColorStop(0.28, '#100e18')
  dg.addColorStop(0.78, '#050409')
  dg.addColorStop(1, '#020205')
  ctx.fillStyle = dg
  ctx.beginPath()
  ctx.ellipse(cp.sx, domeY, screenR, screenR * 0.86, 0, 0, TAU)
  ctx.fill()

  // Crisp outer cursed-barrier Fresnel rim highlight & hexagonal meridian lattice in HQ
  ctx.strokeStyle = rgbaCol(preset.accent, hq ? 0.55 * pulse : 0.4)
  ctx.lineWidth = 2
  ctx.stroke()
  if (hq) {
    ctx.clip()
    ctx.strokeStyle = rgbaCol(preset.hot, 0.11 * pulse)
    ctx.lineWidth = 1
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath()
      ctx.ellipse(cp.sx, domeY + i * screenR * 0.24, screenR * 0.96, screenR * 0.2, 0, 0, TAU)
      ctx.stroke()
    }
    const spec = ctx.createRadialGradient(
      cp.sx - screenR * 0.38,
      domeY - screenR * 0.42,
      0,
      cp.sx - screenR * 0.38,
      domeY - screenR * 0.42,
      screenR * 0.42,
    )
    spec.addColorStop(0, 'rgba(220,232,255,0.22)')
    spec.addColorStop(1, 'rgba(220,232,255,0)')
    ctx.fillStyle = spec
    ctx.fillRect(cp.sx - screenR, domeY - screenR, screenR * 2, screenR * 2)
  }
  ctx.restore()
}

export function renderDomainAtmosphere(ctx, cam, cw, ch, world, domain, preset, now, hq, { width, height, rgbaCol, hash: hFn }) {
  if (!hq) return
  const { project } = cam
  const [cx, cy] = domainCenter(domain, world, width, height)
  const r = domain.radius * domain.phase

  // Floating embers (fire) or shimmering cursed motes (pitch) across the Domain volume
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  const count = domain.form === 'incomplete' ? 22 : 42
  for (let i = 0; i < count; i++) {
    const a = hFn(i, 11) * TAU + now / (4500 + (i % 5) * 700)
    const dist = (0.15 + hFn(i, 29) * 0.85) * r
    const wx = cx + cos(a) * dist
    const wy = cy + sin(a) * dist
    const wz = ((hFn(i, 47) * 2.2 + now / (1500 + (i % 4) * 350)) % 2.4)
    const p = project(wx, wy, wz)
    const fade = sin((wz / 2.4) * PI)
    const rad = max(1.6, p.k * (i % 4 === 0 ? 0.08 : 0.048))
    const col = i % 3 === 0 ? preset.core : i % 2 === 0 ? preset.hot : preset.accent
    ctx.fillStyle = rgbaCol(col, 0.72 * fade)
    ctx.beginPath()
    ctx.arc(p.sx, p.sy, rad, 0, TAU)
    ctx.fill()
  }

  // Subtle curved dome arch shimmer around upper inner horizon for Complete domains
  if (domain.form === 'complete') {
    const g = ctx.createRadialGradient(cw * 0.5, ch * 0.5, min(cw, ch) * 0.36, cw * 0.5, ch * 0.5, max(cw, ch) * 0.74)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(1, rgbaCol(preset.accent, 0.14))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, cw, ch)
  }
  ctx.restore()
}
