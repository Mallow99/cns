// The Beam lens and its inverse. World units are cells. Height is independent
// of the two floor axes. Reciprocal distance is linear across a projected face.
import { lens, smooth, clamp } from './camera.mjs'
import { noise } from './sets.mjs'

const { sin, cos, PI, min, max, floor, ceil, round, sqrt } = Math
const W = 400,
  H = 225
export const rgb = (r, g, b) =>
  (255 << 24) | (min(255, max(0, b)) << 16) | (min(255, max(0, g)) << 8) | min(255, max(0, r))
export const color = (hex) =>
  rgb(parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16))
export function tint(c, q, heat = 0) {
  return rgb(
    (c & 255) * q + heat * 238,
    ((c >>> 8) & 255) * q + heat * 105,
    ((c >>> 16) & 255) * q + heat * 44,
  )
}

export function space(canvas, shot) {
  const ctx = canvas.getContext('2d'),
    image = ctx.createImageData(W, H)
  const buf = new Uint32Array(image.data.buffer),
    depth = new Float32Array(W * H)
  const { az, el, distance, scale, center, origin } = shot
  const a = (az * PI) / 180,
    b = (el * PI) / 180,
    sa = sin(a),
    ca = cos(a),
    sb = sin(b),
    cb = cos(b)
  const project = lens(shot)
  const focal = scale * distance
  const eye = [sa * cb * distance, ca * cb * distance, center[2] + sb * distance]
  for (let y = 0; y < H; y++) {
    const v = smooth(y / 132) * (1 - 0.9 * smooth((y - 130) / 95))
    buf.fill(rgb(9 + 63 * v, 10 + 28 * v, 28 + 53 * v), y * W, (y + 1) * W)
  }
  shot.backdrop?.(buf, project)
  function tri(A, B, C, col) {
    const [x, y, k] = A,
      bx = B[0] - x,
      by = B[1] - y,
      cx = C[0] - x,
      cy = C[1] - y
    const det = bx * cy - by * cx
    if (Math.abs(det) < 0.001) return
    const x0 = max(0, ceil(min(x, B[0], C[0]))),
      x1 = min(W - 1, floor(max(x, B[0], C[0])))
    const y0 = max(0, ceil(min(y, B[1], C[1]))),
      y1 = min(H - 1, floor(max(y, B[1], C[1])))
    for (let j = y0; j <= y1; j++)
      for (let i = x0; i <= x1; i++) {
        const u = ((i - x) * cy - (j - y) * cx) / det,
          v = ((j - y) * bx - (i - x) * by) / det
        if (u < -0.00001 || v < -0.00001 || u + v > 1.00001) continue
        const z = k + (B[2] - k) * u + (C[2] - k) * v,
          p = j * W + i
        if (z >= depth[p]) {
          depth[p] = z
          buf[p] = col
        }
      }
  }
  function quad(A, B, C, D, col) {
    tri(A, B, C, col)
    tri(A, C, D, col)
  }
  function box(x, z, h, w, d, t, col, lit = 0) {
    const X = x + w / 2,
      L = x - w / 2,
      Z = z + d / 2,
      R = z - d / 2
    const A = project(L, R, h + t),
      B = project(X, R, h + t),
      C = project(X, Z, h + t),
      D = project(L, Z, h + t)
    if ([A, B, C, D].some((p) => p[2] <= 0)) return
    if (eye[2] > h + t) quad(A, B, C, D, tint(col, 1, lit))
    if (!t) return
    if (eye[0] > X) quad(B, C, project(X, Z, h), project(X, R, h), tint(col, 0.55, lit))
    if (eye[0] < L) quad(D, A, project(L, R, h), project(L, Z, h), tint(col, 0.8, lit))
    if (eye[1] > Z) quad(C, D, project(L, Z, h), project(X, Z, h), tint(col, 0.72, lit))
    if (eye[1] < R) quad(A, B, project(X, R, h), project(L, R, h), tint(col, 0.48, lit))
  }
  function rotBox(x, z, h, w, d, t, yaw, col, lit = 0) {
    const cy = cos(yaw),
      sy = sin(yaw)
    const pt = (lx, lz, y) => project(x + lx * cy - lz * sy, z + lx * sy + lz * cy, y)
    const hw = w / 2,
      hd = d / 2
    const top = [pt(-hw, -hd, h + t), pt(hw, -hd, h + t), pt(hw, hd, h + t), pt(-hw, hd, h + t)]
    if (top.some((p) => p[2] <= 0)) return
    if (eye[2] > h + t) quad(top[0], top[1], top[2], top[3], tint(col, 1, lit))
    if (!t) return
    const bot = [pt(-hw, -hd, h), pt(hw, -hd, h), pt(hw, hd, h), pt(-hw, hd, h)]
    const wx = center[0] + eye[0],
      wz = center[1] + eye[1]
    const sides = [
      [0, 1, 0, -1, 0, -hd],
      [1, 2, 1, 0, hw, 0],
      [2, 3, 0, 1, 0, hd],
      [3, 0, -1, 0, -hw, 0],
    ]
    for (const [i, j, lnx, lnz, mx, mz] of sides) {
      const nx = lnx * cy - lnz * sy,
        nz = lnx * sy + lnz * cy
      const midX = x + mx * cy - mz * sy,
        midZ = z + mx * sy + mz * cy
      if (nx * (wx - midX) + nz * (wz - midZ) <= 0) continue
      const shade = 0.64 - 0.125 * nx + 0.12 * nz
      quad(top[i], top[j], bot[j], bot[i], tint(col, shade, lit))
    }
  }
  function dot(x, z, h, size, col) {
    const [u, v, k] = project(x, z, h)
    if (k <= 0) return
    const r = max(0, round(size * k * 0.5))
    for (let j = max(0, round(v) - r); j <= min(H - 1, round(v) + r); j++)
      for (let i = max(0, round(u) - r); i <= min(W - 1, round(u) + r); i++) {
        const p = j * W + i
        if (k >= depth[p]) {
          depth[p] = k
          buf[p] = col
        }
      }
  }
  function sprite(tile, x, z, h, unit) {
    const [u, v, k] = project(x, z, h)
    const data = new Uint32Array(tile.data.buffer)
    const S = k * unit
    if (S <= 0) return
    // An upright actor's head is closer to an elevated camera than its
    // feet. Match ray depth per scanline while retaining square sprite pixels.
    const slope = sb / max(0.001, focal * cb - (v - origin[1]) * sb)
    for (let j = max(0, floor(v - 32 * S)); j <= min(H - 1, v + 12 * S); j++) {
      const rowDepth = k * (1 + min((v-j)*slope, 32*S*sb/focal))
      for (let i = max(0, floor(u - 32 * S)); i <= min(W - 1, u + 31 * S); i++) {
        const row = floor((j - v) / S + 32),
          column = floor((i - u) / S + 32)
        if (column < 0 || row < 0) continue
        const c = data[row * 64 + column],
          p = j * W + i
        if (c >>> 24 > 170 && rowDepth >= depth[p]) {
          buf[p] = c
          depth[p] = rowDepth
        }
      }
    }
  }
  // Intersect each camera ray with an upright bounding cylinder. Stop at
  // the first opaque surface so foreground masonry can mask only part of a plume.
  function march(field) {
    const { radius, top, sample } = field
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const p = j * W + i,
          u = (i - origin[0]) / focal,
          v = (j - origin[1]) / focal
        const forward = v * sb - cb,
          dx = sa * forward + ca * u,
          dz = ca * forward - sa * u,
          dy = -sb - v * cb
        const [x, z, y] = eye
        const aa = dx * dx + dz * dz,
          bb = x * dx + z * dz
        const det = bb * bb - aa * (x * x + z * z - radius * radius)
        if (det <= 0) continue
        const r = sqrt(det)
        if (dy === 0 && (y < 0 || y > top)) continue
        const near = max(0, (-bb - r) / aa, dy === 0 ? 0 : dy < 0 ? (top - y) / dy : -y / dy)
        const far = min(
          focal / depth[p],
          (-bb + r) / aa,
          dy === 0 ? Infinity : dy < 0 ? -y / dy : (top - y) / dy,
        )
        if (near >= far) continue
        let opacity = 0,
          red = 0,
          green = 0,
          blue = 0
        for (let t = near + 0.035; t < far; t += 0.105) {
          const c = sample(x + dx * t, z + dz * t, y + dy * t)
          if (!c) continue
          const weight = ((1 - opacity) * (c >>> 24)) / 255
          red += weight * (c & 255)
          green += weight * ((c >>> 8) & 255)
          blue += weight * ((c >>> 16) & 255)
          opacity += weight
          if (opacity > 0.982) break
        }
        if (opacity) {
          const rest = 1 - opacity,
            c = buf[p]
          buf[p] = rgb(
            red + rest * (c & 255),
            green + rest * ((c >>> 8) & 255),
            blue + rest * ((c >>> 16) & 255),
          )
        }
      }
  }
  return {
    project,
    box,
    rotBox,
    dot,
    sprite,
    march,
    finish() {
      ctx.putImageData(image, 0, 0)
      return canvas
    },
  }
}

// Continuous deterministic turbulence in three dimensions, advected upward.
const lattice = Float32Array.from({ length: 64 ** 3 }, (_, i) => noise(i))
export function cloud(x, z, y) {
  const i = floor(x),
    j = floor(z),
    k = floor(y)
  const u = x - i,
    v = z - j,
    w = y - k
  const p = (i + 64 * j + 4096 * k) & 262143
  const a = lattice[p] * (1 - u) + lattice[(p + 1) & 262143] * u
  const b = lattice[(p + 64) & 262143] * (1 - u) + lattice[(p + 65) & 262143] * u
  const c = lattice[(p + 4096) & 262143] * (1 - u) + lattice[(p + 4097) & 262143] * u
  const d = lattice[(p + 4160) & 262143] * (1 - u) + lattice[(p + 4161) & 262143] * u
  return (a * (1 - v) + b * v) * (1 - w) + (c * (1 - v) + d * v) * w
}
export function plume(t, palette) {
  const rise = 1 - (1 - clamp((t + 1) / 29)) ** 3
  const width = 0.14 + 3.66 * rise + 0.014 * t
  const height = 0.3 + rise * 5.4 + t * 0.061
  const cooling = smooth((t - 13) / 46)
  const fade = 1 - smooth((t - 43) / 27)
  const ramp = [
    '#211d36',
    '#3b2a4a',
    '#664056',
    '#b25559',
    palette[0],
    palette[1],
    '#ff5326',
    '#ff842d',
    palette[2],
    '#ffe980',
    palette[3],
  ].map(color)
  return {
    radius: width * 1.48,
    top: height * 1.47,
    sample(x, z, y) {
      const h = y / height,
        r = sqrt(x * x + z * z) / width
      const cap = 0.85 - r * r - ((h - 0.65) * 2.27) ** 2
      const stem = 1.24 - r * 1.58 - h * 1.85
      const skirt = 0.93 - r * 0.98 - h * 3.2 - cooling * 0.7
      const body = max(cap, stem, skirt)
      if (body < -0.56) return 0
      const f = 2.45 / width,
        X = x * f,
        Z = z * f,
        Y = y * f - t * 0.065
      const curl = cloud(X + 17, Z, Y)
      const n =
        curl * 0.55 + cloud(X * 2.8 + curl, Z * 2.8, Y * 2.8) * 0.28 + cloud(X * 7, Z * 7, Y * 7) * 0.17
      const density = body + (n - 0.51) * 2.22
      if (density < 0) return 0
      const heat = 1.05 - h * 0.46 + (0.53 - n) * 1.95 + density * 0.44 - cooling * 1.12
      const shade = floor((1 - n) * 7.5 - 1.95 + h * 0.5)
      const idx = min(10, max(min(3, shade), floor(heat * 10)))
      const opacity = min(1, density * 2.45) * fade
      return (ramp[idx] & 0xffffff) | (round(opacity * 255) << 24)
    },
  }
}
