// Perspective rasterizer for a small skyline. Coordinates are x along the street,
// z across it and y above the road. Each façade is a depth-tested textured quad.
const W = 640,
  H = 360
const depth = new Float32Array(W * H)
const mapID = new Int16Array(W * H)
const screen = c.createImageData(W, H),
  buf = new Uint32Array(screen.data.buffer)
const surface = (w, h, paint) => {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  const g = el.getContext('2d', { willReadFrequently: true })
  const put = (x, y, a, b, k) => {
    g.fillStyle = k
    g.fillRect(x, y, a, b)
  }
  paint(put, g)
  return { w, h, tex: new Uint32Array(g.getImageData(0, 0, w, h).data.buffer) }
}
const paints = [
  ['#343258', '#eb9376', '#706184', '#464468'],
  ['#20243b', '#d7836b', '#545d7e', '#37445e'],
  ['#5b354c', '#fa9f70', '#a76363', '#85495a'],
  ['#342b47', '#ffb47a', '#784d63', '#614263'],
]
function facade(n, shade) {
  let [base, rim, hi, mid] = paints[n % 4]
  return surface(160, 640, (r) => {
    r(0, 0, 160, 640, base)
    for (let i = 0; i < 32; i++) {
      let y = i * 20
      r(0, y, 160, 2, mid)
      r(0, y + 2, 160, 1, '#130f27')
      for (let j = 0; j < 10; j++) {
        let x = j * 16,
          value = rand(n * 703 + 17 * i + j * 119)
        let lit = value > 0.81
        r(x + 1, y + 3, 14, 15, '#121325')
        r(x + 2, y + 4, 12, 12, lit ? rim : value > 0.49 ? mid : hi)
        r(x + 2, y + 4, 12, 3, lit ? '#fff3ae' : '#ffcea831')
        r(x + 2, y + 9, 12, 1, base)
        if (n % 2) r(x + 8, y + 3, 1, 14, base)
        if (value > 0.33) r(x + 3, y + 12, 10, 4, '#1b163650')
        if (j % 3 === 1) r(x, y + 3, 1, 17, hi)
      }
      if (i % 6 === 0) {
        r(0, y + 16, 160, 4, base)
        r(0, y + 17, 160, 1, rim)
      }
    }
    if (n === 0)
      for (let j = 0; j < 10; j++) {
        r(j * 16, 0, 4, 640, base)
        r(j * 16, 0, 1, 640, rim)
      }
    if (n === 2)
      for (let i = 0; i < 32; i++) {
        r(0, 20 * i + 14, 160, 6, base)
        r(0, 20 * i + 14, 160, 1, rim)
      }
    if (n === 3)
      for (let j = 0; j < 5; j++) {
        r(32 * j, 0, 6, 640, '#1e162d')
        r(32 * j, 0, 2, 640, '#97515d')
      }
    for (let j = 0; j < 10; j++)
      if (n % 2 === 0) {
        r(j * 16, 0, 2, 640, base)
        r(j * 16, 0, 1, 640, mid)
      }
    r(0, 0, 160, 3, rim)
    r(0, 0, 2, 640, rim)
    r(158, 0, 2, 640, base)
    if (shade) r(0, 0, 160, 640, '#090d29a1')
    else for (let j = 0; j < 12; j++) r(j * 13, 0, 13, 640, 'rgba(255,155,113,' + (0.22 - j * 0.018) + ')')
  })
}
const walls = Array.from({ length: 8 }, (_, i) => facade(i >> 1, i % 2))
const roof = surface(96, 96, (r) => {
  r(0, 0, 96, 96, '#c58b83')
  r(2, 2, 92, 92, '#574761')
  for (let j = 0; j < 6; j++) {
    r(2, 16 * j, 92, 1, '#342e46')
    r(j * 16, 2, 1, 92, '#342e46')
  }
  for (let j = 0; j < 3; j++) {
    r(6 + 23 * j, 9, 20, 18, '#2b263c')
    r(8 + 23 * j, 8, 17, 14, '#94778a')
    for (let i = 0; i < 5; i++) r(9 + 23 * j, 9 + i * 2, 14, 1, '#363350')
  }
  r(60, 54, 25, 21, '#27223a')
  r(62, 51, 22, 17, '#8a6870')
  r(62, 51, 22, 2, '#ffc488')
})
const road = surface(512, 512, (r) => {
  r(0, 0, 512, 512, '#373447')
  for (let i = 0; i < 2000; i++) r(F(rand(i) * 512), F(rand(i + 7) * 512), 4, 2, '#1218323e')
  for (let i of [0, 1])
    for (let j of [0, 1]) {
      r(i * 288, j * 288, 224, 224, '#7d6870')
      r(2 + i * 288, 2 + j * 288, 220, 220, '#454052')
      r(i * 288, j * 288, 224, 1, '#ffbf79')
    }
  for (let j = 0; j < 512; j += 18) {
    r(j, 255, 12, 2, '#ffba74')
    r(255, j, 2, 12, '#ffba74')
  }
  for (let i = 0; i < 8; i++)
    for (let j of [206, 292]) {
      r(j, 233 + i * 6, 13, 3, '#bbb1a7')
      r(233 + i * 6, j, 3, 13, '#bbb1a7')
    }
  for (let i of [0, 1])
    for (let j of [0, 1]) {
      const x = i * 288,
        z = j * 288
      for (let k = 0; k < 28; k++) {
        r(x + k * 8, z, 1, 224, '#14152583')
        r(x, z + k * 8, 224, 1, '#14152583')
      }
      r(x + 16, z + 16, 192, 192, '#2b293c')
      for (let k = 0; k < 9; k++) r(x + 18 + k * 21, z + 11, 11, 3, '#c29260')
    }
  for (let i = 0; i < 12; i++) {
    const x = i * 48 + 6
    if (x > 188 && x < 320) continue
    r(x, 226, 26, 13, ink)
    r(x + 1, 226, 23, 11, i % 3 ? '#967571' : '#976353')
    r(x + 6, 227, 12, 9, '#383751')
    r(x, 228, 1, 6, gold)
  }
  for (let j = 0; j < 2; j++) {
    const m = 221 + 70 * j
    r(m, 0, 1, 512, '#b6a08c')
    r(0, m, 512, 1, '#b6a08c')
  }
})
const block = (x, z, w, d, h, theme, id = 1) => ({ x, z, w, d, h, theme, id })
const city = [
  block(-9, 0, 18, comparing || steady ? 9.4 : 16, 64.8, 1, 2),
  block(32, -7, 16, 17, 68.4, 0, 3),
  block(76.5, -5.1, 17, 13, 50.4, 2, 4),
]
// The dolly runs on the shot clock, independently of Avery's progress. It
// continues through the burst after he lands, then comes to rest over the road.
function dolly(t) {
  if (cinema) return filmCamera(t)
  const f = (t - exit) * 60
  const u = clamp((f + 8*ease(51,95,f))/108)
  const focusX = 6 + 114 * (u*u*(3-2*u) + 0.29*u*(1-u)**2)
  const yaw = 0.13 + 1.1*ease(10,91,f) + 0.97*ease(72,151,f)
  const elevation = 0.10 + 0.21*ease(3,62,f) + 0.63*ease(56,142,f)
  const radius = 14.5 + 37*ease(0,41,f) - 38*ease(61,147,f)
  const aim = 0.78 + (heightAt(focusX)-0.78) *
    (1-0.16*ease(5,37,f)-0.16*ease(42,70,f)) * (1-ease(68,99,f))
  return lens(yaw, radius, elevation, 0, focusX, aim, t, u)
}
function orbit(u, t) {
  if (steady) return dolly(t)
  const angle = 0.22 + (comparing ? 0.31*(1-ease(0,0.17,u)) : 0)
    + 0.99 * ease(0.211, 0.655, u) + 1.22 * ease(0.675, 1.34, u)
  const radius = comparing
    ? 7.6 + 24 * ease(0.01, 0.24, u) + 20 * ease(0.22, 0.45, u)
      - 18 * ease(0.49, 0.78, u) - 17 * ease(0.83, 1.04, u) - 3 * ease(1.04,1.26,u)
    : 17 + 55 * ease(0, 0.27, u) - 54 * ease(0.63, 1.08, u) - 5 * ease(1, 1.32, u)
  const pitch = 0.1 + 0.26 * ease(0.03, 0.5, u) + 0.56 * ease(0.66, 1.14, u)
  const bank = -0.12 * sin(u * PI * 2.3) * (comparing ? 1 - ease(1,1.28,u) : 1)
    + 0.09 * sin(PI * ease(0.77, 1, u))
  const focusX = 120 * min(u, 1) - (comparing ? 0 : 5 * (1 - ease(0, 0.36, u)))
  const focusY = 60 * (1 - min(1, u) ** 2) + 0.78
  return lens(angle, radius, pitch, bank, focusX, focusY, t, u)
}
function lens(angle, radius, pitch, bank, focusX, focusY, t, u, focal = 485) {
  const sa = sin(angle),
    ca = cos(angle),
    sp = sin(pitch),
    cp = cos(pitch)
  let x = focusX + radius * sa * cp,
    y = focusY + radius * sp,
    z = radius * ca * cp
  const sx = cos(bank),
    sy = sin(bank),
    f = focal
  if (comparing) {
    // Truck along the view plane. Preserve the perspective scale of the sprite
    // while it overtakes the camera, crosses the tower and drops past the lens.
    const dx = 158 + 50*ease(0,0.045,u) - 314*ease(0.045,0.26,u)
      + 155*ease(0.29,0.445,u) - 131*ease(0.46,0.61,u)
      + 178*ease(0.645,0.815,u) - 96*ease(0.82,1,u)
    const dy = -26*ease(0,0.07,u) + 67*ease(0.07,0.21,u) - 70*ease(0.22,0.335,u)
      + 56*ease(0.34,0.46,u) - 93*ease(0.53,0.71,u)
      + 106*ease(0.71,0.99,u) - 40*ease(0.99,1.055,u)
    const tx = (dx*sx + dy*sy)*radius/f, ty = (dy*sx - dx*sy)*radius/f
    x -= ca*tx + sa*sp*ty
    z += sa*tx - ca*sp*ty
    y += cp*ty
  }
  const kick = steady ? 0 : 7 * max(0, 1 - abs(t - land) * 5)
  const ox = 320 + cos(t * 113) * kick,
    oy = 180 + sin(t * 152) * kick
  function point(X, Z, Y) {
    const a = X - x,
      b = Z - z,
      h = Y - y,
      hor = a * sa + b * ca
    const q = a * ca - b * sa,
      r = hor * sp - h * cp
    return [(q * sx - r * sy) * f, (r * sx + q * sy) * f, -hor * cp - h * sp]
  }
  function project(X, Z, Y) {
    const [a, b, d] = point(X, Z, Y)
    return [ox + a / d, oy + b / d, d, f / d]
  }
  return { x, y, z, point, project, ox, oy, angle, pitch, bank, focal }
}
const cross = orbit(0.452, steady ? exit + sweepFrame/60 : 0)
const width = comparing || steady ? 14 : 20
if (steady) {
  const boom = 11.2 * cos(cross.pitch)
  city.push(block(cross.x - boom*sin(cross.angle), cross.z - boom*cos(cross.angle), width, width, 97.2, 3, 5))
} else {
  city.push(block(120 * 0.452 + (cross.x - 120 * 0.452) * 0.78, cross.z * 0.78, width, width, 97.2, 3, 5))
}
for (let i = -5; i < 11; i++)
  for (let j = -6; j < 7; j++) {
    const id = i * 37 + j * 11
    if (j === 0 && i >= -1 && i <= 6) continue
    if (j > 0 && i >= -1 && i <= 8 && j <= 3) {
      if (j === 1 && i <= 5) city.push(block(24 * i, 22, 15, 15, 7.2 + 3.6 * (i % 2), 1))
      continue
    }
    city.push(
      block(
        i * 24,
        j * 23,
        11 + 5 * rand(id),
        11 + 6 * rand(id + 1),
        3.6 * (3 + F(rand(id + 2) * 14)),
        abs(id) % 4,
      ),
    )
  }
const left = new Float64Array(H * 3),
  right = new Float64Array(H * 3)
// Clip against the camera before dividing. Interpolate reciprocal depth and texture
// coordinates divided by depth so windows stay put while their wall turns away.
function quad(cam, corners, tex, U, V, id, hole = null, opacity = 0) {
  const vertices = []
  for (let i = 0; i < 4; i++) vertices.push([...corners[i], i === 0 || i === 3 ? 0 : U, i < 2 ? 0 : V])
  let clip = []
  for (let i = 0; i < 4; i++) {
    const a = vertices[i],
      b = vertices[(i + 1) % 4]
    if (a[2] >= 0.4) clip.push(a)
    if (a[2] >= 0.4 !== b[2] >= 0.4) {
      let q = (0.4 - a[2]) / (b[2] - a[2])
      clip.push(a.map((v, j) => v + q * (b[j] - v)))
    }
  }
  if (clip.length < 3) return
  let low = H,
    high = 0,
    x0 = W,
    x1 = 0
  for (const a of clip) {
    let d = 1 / a[2]
    a[0] = cam.ox + a[0] * d
    a[1] = cam.oy + a[1] * d
    a[2] = d
    a[3] *= d
    a[4] *= d
    low = min(low, a[1])
    high = max(high, a[1])
    x0 = min(x0, a[0])
    x1 = max(x1, a[0])
  }
  if (low >= H || high < 0 || x0 >= W || x1 < 0) return
  low = max(0, Math.ceil(low))
  high = min(H, Math.ceil(high))
  for (let y = low; y < high; y++) {
    left[3 * y] = Infinity
    right[3 * y] = -Infinity
  }
  // Span endpoints need four values, stored in adjacent buffers.
  for (let i = 0; i < clip.length; i++) {
    let a = clip[i],
      b = clip[(i + 1) % clip.length]
    if (b[1] < a[1]) [a, b] = [b, a]
    const h = b[1] - a[1],
      end = min(high, Math.ceil(b[1]))
    for (let j = max(low, Math.ceil(a[1])); j < end; j++) {
      let d = (j - a[1]) / h,
        x = mix(a[0], b[0], d),
        k = 3 * j
      if (x < left[k]) {
        left[k] = x
        left[k + 1] = mix(a[2], b[2], d)
        left[k + 2] = mix(a[3], b[3], d)
        lv[j] = mix(a[4], b[4], d)
      }
      if (x > right[k]) {
        right[k] = x
        right[k + 1] = mix(a[2], b[2], d)
        right[k + 2] = mix(a[3], b[3], d)
        rv[j] = mix(a[4], b[4], d)
      }
    }
  }
  const { w, h, tex: source } = tex
  for (let y = low; y < high; y++) {
    const a = y * 3,
      x = left[a],
      end = min(W, Math.ceil(right[a])),
      inv = 1 / (right[a] - x)
    if (x >= end || inv <= 0) continue
    const ds = (right[a + 1] - left[a + 1]) * inv,
      du = (right[a + 2] - left[a + 2]) * inv,
      dv = (rv[y] - lv[y]) * inv
    let i = max(0, Math.ceil(x)),
      d = left[a + 1] + ds * (i - x),
      s = left[a + 2] + du * (i - x),
      v = lv[y] + dv * (i - x)
    for (let k = y * W + i; i < end; i++, k++, d += ds, s += du, v += dv) {
      if (d <= depth[k]) continue
      const u = s / d,
        b = v / d
      let color = source[((b | 0) % h) * w + ((u | 0) % w)]
      if (hole) {
        const m = (u - hole[0]) / hole[2],
          n = (b - hole[1]) / hole[3],
          r = m * m + n * n
        if (r < 2) {
          const j = rand((u >> 2) + 57 * (b >> 2))
          if (r < 0.69 + 0.47 * j)
            color = n > 0.56 ? 0xff3a3453 : b % 20 > 17 && u % 14 > 5 ? 0xff413343 : 0xff211023
          else if (r < 1.04 + 0.6 * j) color = j > 0.64 ? 0xff8070cd : 0xff3c2234
        }
      }
      if (opacity > 0) {
        const k0 = opacity,
          q = 256 - k0
        color =
          0xff000000 |
          ((((color & 0xff00ff) * q + 0x790095 * k0) & 0xff00ff00) >>> 8) |
          ((((color & 0xff00) * q + 0x6100 * k0) & 0xff0000) >>> 8)
      }
      depth[k] = d
      mapID[k] = id
      buf[k] = color
    }
  }
}
const lv = new Float64Array(H),
  rv = new Float64Array(H)
function heightAt(x) {
  if (cinema) return 0.78 + 58.32 * (1 - (x / 120) ** 2)
  return 0.78 + 60 * (1 - (x / 120) ** 2)
}
function building(cam, b, dist) {
  const { x, z, w, d, h, theme, id } = b
  const l = x - w / 2,
    r = x + w / 2,
    a = z - d / 2,
    k = z + d / 2
  const p = cam.point,
    front = cam.z > k,
    side = cam.x > r
  const center = p(x, z, h * 0.5),
    rad = (w + d + h) * 0.52
  if (center[2] < -rad || abs(center[0]) > center[2] * 325 + rad * (cam.focal < 485 ? 800 : 620)) return
  const haze = R(min(198, max(0, center[2] - 66) * 1.32))
  const q = front ? k : a,
    v = side ? r : l
  // Each bay is 16 texture units. Keep a consistent width on narrow side walls.
  const frontU = steady ? R(w/1.8)*16 : 160
  const sideU = steady ? R(d/1.8)*16 : 160
  const expansion = comparing || steady ? 0.23 + 0.77*ease(0,6,dist-l) : 1
  const spall = (id === 3 || id === 4) && dist > l ? [0, ((h - heightAt(l)) * 20) / 3.6, (steady ? 24 : 36)*expansion, (steady ? 10 : 16)*expansion] : null
  if (cam.z > k || cam.z < a)
    quad(
      cam,
      [p(l, q, h), p(r, q, h), p(r, q, 0), p(l, q, 0)],
      walls[2 * theme],
      frontU,
      (h * 20) / 3.6,
      id,
      spall,
      haze,
    )
  if (cam.x < l || cam.x > r) {
    const hole =
      id >= 2 && id <= 4 && dist >= v
        ? [((d / 2 - z) * sideU) / d, ((h - heightAt(v)) * 20) / 3.6, steady ? 17 : 27, steady ? 10 : 15]
        : null
    quad(
      cam,
      [p(v, a, h), p(v, k, h), p(v, k, 0), p(v, a, 0)],
      walls[2 * theme + 1],
      sideU,
      (h * 20) / 3.6,
      id,
      hole,
      haze,
    )
  }
  if (cam.y > h) quad(cam, [p(l, a, h), p(r, a, h), p(r, k, h), p(l, k, h)], roof, 96, 96, id, null, haze)
}
function cityFrame(cam, dist) {
  if (split && time>=reverseCut) dusk(cam)
  else sky(time, cam.angle * 362, cam.pitch * 586)
  buf.set(new Uint32Array(c.getImageData(0, 0, W, H).data.buffer))
  depth.fill(0)
  mapID.fill(0)
  const p = cam.point
  quad(cam, [p(-276, -360, 0), p(444, -360, 0), p(444, 360, 0), p(-276, 360, 0)], road, 512 * 15, 512 * 15, 0)
  for (let b of city) building(cam, b, dist)
  c.putImageData(screen, 0, 0)
}

function visible([x, y, d], margin = 0) {
  if (d < 0.5 || x < 0 || x >= 640 || y < 0 || y >= 360) return false
  return (d - margin) * depth[F(y) * W + F(x)] < 1.0001
}
// Multi-lobed smoke, with a bright upper edge and a dark rolling underside.
function plume(u, v, b, j, hot, a) {
  c.save()
  c.translate(u, v)
  c.rotate(sin(j * 7.9) * 0.6 + a * (j % 2 ? 0.7 : -0.75))
  const base = hot ? '#ff9450' : j % 2 ? '#52273f' : '#361a33',
    light = hot ? '#fff4c9' : '#d47868'
  const lobe = (dx, dy, scale, fill) => {
    c.beginPath()
    for (let i = 0; i < 29; i++) {
      const angle = (i * 2 * PI) / 29
      const r = b * scale * (0.96 + 0.13 * sin(angle * 3 + j) + 0.07 * cos(angle * 6 + j))
      c.lineTo(R(dx + r * cos(angle)), R(dy + 0.86 * r * sin(angle)))
    }
    c.closePath()
    c.fillStyle = fill
    c.fill()
  }
  lobe(0, 0, 1.06, j % 2 ? light : base)
  lobe(0, b * 0.08, 1, base)
  lobe(-0.16 * b, -0.14 * b, 0.68, hot ? '#ffde8d' : '#935065')
  lobe(0.04 * b, 0.035 * b, 0.68, base)
  if (j % 3 === 0) lobe(-b * 0.43, -b * 0.49, 0.29, hot ? white : '#ffab74')
  c.restore()
}
function burst(cam, x, t, entry = false) {
  const a = (t - atWall(x)) * (fast ? 1.65 : 1)
  if (a < 0 || a > 1.45) return
  if (cinema && entry && t < roadCut) glass(cam,x,a)
  const dir = entry ? -1 : 1
  const h = heightAt(x),
    p = cam.project(x + dir * 0.3, (comparing || steady) && entry ? 1.6 : 0, h)
  const [X, Y, d, S] = p
  if (d < 1 || X < -20 * S || X > 640 + 20 * S) return
  // Dust grows in lobes on the outside of the struck face, then travels with the debris.
  const size = cinema ? (entry ? 0.44 : x===0 ? 0.61 : 0.83) :
    (entry ? 0.56 : 1) * (steady ? (x===0 ? 0.55 : 0.82) : comparing ? (x===0 ? 0.46 : 0.72) : 1)
  const rush = 1 - (1 - clamp(a / 0.8)) ** 3
  const r = (0.68 + 7.3 * rush) * size
  const smoke = []
  for (let j = 0; j < 34; j++) {
    const b = j * 2.4,
      z = cos(b) * r * rand(j + 3),
      travel = r * (0.16 + rand(j + 7)) * 1.68
    const q = cam.project(
      x + dir * travel,
      z + 1.9,
      h + sin(b) * r * 0.88 + a * a * 6 - (dir * travel * x) / 156,
    )
    if (visible(q, r * 0.18)) smoke.push({ j, q, r: r * (0.16 + rand(j + 13) * 0.51) * q[3] })
  }
  smoke.sort((a, b) => b.q[2] - a.q[2])
  c.save()
  c.globalAlpha = 1 - ease(0.74, 1.45, a)
  for (let {
    j,
    q: [u, v],
    r: b,
  } of smoke) {
      const hot = cinema && entry ? false : a < 0.16 + rand(j) * 0.08
    plume(u, v, b, j, hot, a)
  }
  c.restore()
  if (visible(p, 1)) {
    if (a < 0.22) {
      glow(X, Y, max(1, 12 * S * (1 - a / 0.22)), cinema && entry ? '#d9eaffe0' : '#ffb856cd')
      for (let j = 0; j < 18; j++) {
        let angle = j * 2.4,
          R = r * S * (1 + rand(j) * 2)
        if (cinema && entry)
          poly([X,Y,X - abs(cos(angle))*R, Y + sin(angle)*R*0.62,X+S,Y-S*0.25],j%2 ? white : cyan)
        else poly([X, Y, X + cos(angle) * R, Y + sin(angle) * R, X + S, Y - S], j % 2 ? white : gold)
      }
    }
  }
  for (let j = 0; j < 90; j++) {
    let b = j * 2.4,
      v = rand(j + 32) * size,
      dist = v * a * 23
    const q = cam.project(
      x + dir * a * (7 + rand(44 + j) * 27) * size,
      dist * cos(b),
      h + dist * sin(b) - a * a * 14,
    )
    if (!visible(q)) continue
    const [u, y, , s] = q,
      l = (0.08 + rand(j + 9) ** 3 * 0.81) * s * size
    const angle = b + 9 * a
    c.save()
    c.translate(u, y)
    c.rotate(angle)
    rect(-l, -l * 0.43, l * 1.6, l * 0.83, j % 3 ? '#16182f' : '#ffcb83')
    rect(-l, -l * 0.43, l * 1.6, l * 0.25, j % 4 ? '#ae7077' : cyan)
    c.restore()
  }
}
const strikes = [
  [0, false],
  [24, true],
  [40, false],
  [68, true],
  [85, false],
]
function wake(cam, start, x) {
  for (let i = 0; i < 26; i++) {
    const q = mix(start, x, i / 26),
      a = cam.project(q, 0, heightAt(q)),
      b = cam.project(mix(start, x, (i + 1) / 26), 0, heightAt(mix(start, x, (i + 1) / 26)))
    if (!visible(a, 0.03) || !visible(b, 0.03)) continue
    const r = i * 0.039
    line(a[0], a[1], b[0], b[1], '#80ffe383', max(0.5, a[3] * 1.07 * r))
    line(a[0], a[1], b[0], b[1], white, max(0.65, a[3] * 0.28 * r))
    if (i > 6) line(a[0], a[1] - a[3], b[0], b[1] - b[3], cyan, 1)
  }
}
function track(cam, x, u) {
  // Once the body disappears only a fading trace outside the wall remains.
  const entry = x >= 24 && x < 40 ? 24 : x >= 68 && x < 85 ? 68 : 0
  if (entry) {
    if (steady) {
      const age = clamp((time - atWall(entry)) / 0.16)
      if (age < 1) {
        c.save()
        c.globalAlpha = (1-age)**2
        wake(cam, entry - 18 * (1-age), entry - 0.1)
        c.restore()
      }
    }
    return
  }
  wake(cam, max(x - (fast ? 33 : 21), x >= 85 ? 85 : x >= 40 ? 40 : 0), x)
  const p = cam.project(x, 0, heightAt(x))
  if (!visible(p, (comparing || steady) && (x < 0.1 || abs(x-40)<0.1 || abs(x-85)<0.1) ? 0.85 : 0.08)) return
  const [X, Y, , s] = p
  glow(X, Y, s * 1.78, '#86ffedb7')
  const roll = steady ? -1.31 + 0.6*u + ease(0.66,1,u)*(PI/2+0.71) :
    comparing ? -1.31 + ease(0,0.58,u)*PI*2 + ease(0.56,1,u)*(PI/2+1.31) : -1.2 + u * PI * 2.92
  if (cinema) flightPose(X,Y,s,x)
  else human(avery, X, Y + s * 0.8, (s * 1.76) / 21, PI, steady ? 0.4 : sin(u * 17), 1, roll, true)
}
function crater(cam, t) {
  const age = t - land
  const [X, Y, , s] = cam.project(120, 0, 0)
  const rim = 0.4 + 3.9 * (1 - (1 - clamp(age / 0.16)) ** 3)
  const point = (a, r, h = 0) => cam.project(120 + cos(a) * r, sin(a) * r, h)
  const edge = [],
    lip = []
  for (let i = 0; i < 48; i++) {
    let a = (i * PI) / 24,
      q = rim * (0.8 + rand(i) * 0.28)
    edge.push(point(a, q, 0.06))
    lip.push(point(a, q * 0.68, -0.01))
  }
  face(edge, '#191629')
  for (let j = 0; j < 48; j++) {
    const n = (j + 1) % 48,
      a = (j * PI) / 24,
      top = point(a, rim * 0.93, 0.1 + rand(j) * 0.55)
    face([edge[j], top, lip[n], lip[j]], j % 3 ? '#655266' : '#927071')
    face([top, edge[n], lip[n]], '#302639')
    path([top, edge[n]], '#bd9383', 1)
    if (j % 2 === 0)
      path(
        [
          edge[j],
          point(a + 0.06, rim * 1.2),
          point(a - 0.04, rim * 1.33),
          point(a + 0.08, rim * (1.47 + rand(j) * 0.77)),
        ],
        ink,
        s * 0.044,
      )
  }
  face(lip, '#211d31')
  for (let j = 0; j < 20; j++) {
    const a = j * 2.4,
      d = rim * (0.45 + rand(j + 5) * 0.37)
    path([point(a, rim * 0.18), point(a + 0.18, rim * 0.41), point(a, d)], '#100e1f', s * 0.045)
    if (j % 2) path([point(a + 0.2, d), point(a + 0.1, d * 0.83)], '#463144', s * 0.04)
  }
  for (let i = 0; i < 48; i++) {
    let a = i * 2.4,
      q = rim * rand(i + 1) * 0.68
    let [u, v] = point(a, q)
    rect(u, v, s * 0.19 * rand(i + 8), s * 0.08, '#514051')
  }
  const f = clamp(age / 0.88)
  for (let j = 0; j < 68; j++) {
    let a = j * 2.4,
      r = (3.6 + rand(j) * 6) * (1 - (1 - f) ** 4)
    const p = point(a, r, sin(PI * f) * (2 + rand(j) * 7))
    c.save()
    c.globalAlpha = 1 - ease(0.26, 0.96, age)
    const b = (0.64 + rand(j + 4) * 1.8) * s
    plume(p[0], p[1], b, j, age < 0.107, age)
    c.restore()
  }
  const hero = cam.project(120, 0, 0.3)
  if (cinema) grounded(hero[0],hero[1],s,age)
  else human(avery, hero[0], hero[1] + s * 0.84, (s * 1.76) / 21, PI, 0.4, 0, PI * 0.5, true)
  for (let i = 0; i < 69; i++) {
    const a = i * 1.73,
      d = clamp(age * (1 + rand(i) * 2))
    const [u, v] = point(a, (0.45 + rand(i + 44)) * rim * (1 + d * 0.52), d * (1 - d) * 21)
    let b = (0.06 + 0.52 * rand(i + 61) ** 2) * s
    c.save()
    c.translate(u, v)
    c.rotate(a + d * 7)
    rect(0, 0, b, b * 0.8, ink)
    rect(0, 0, b, b * 0.35, '#927781')
    c.restore()
  }
  if (age < 0.32) {
    const q = age / 0.32
    path(
      Array.from({ length: 61 }, (_, i) => point((i * PI) / 30, q * 17)),
      white,
      7 * (1 - q),
    )
    if (age < 0.1) glow(X, Y, 285, '#ffebbaff')
  }
}
function flight(t) {
  const x = distanceAt(t),
    u = t < land ? x / 120 : 1 + (t - land) / (comparing ? 2.45 : land - exit),
    cam = orbit(u, t)
  cityFrame(cam, x)
  if (cinema && t >= roadCut) streetObjects(cam)
  for (const [a, entry] of strikes) burst(cam, a, t, entry)
  if (steady ? abs((t-exit)*60 - sweepFrame)<(split ? 32 : 22) : comparing ? u > 0.25 && u < 0.75 : t < 6.65 && t > 5.65) {
    const layer = c.getImageData(0, 0, W, H),
      out = new Uint32Array(layer.data.buffer)
    for (let i = 0; i < out.length; i++) if (mapID[i] === 5) out[i] = buf[i]
    c.putImageData(layer, 0, 0)
  }
  if (u < 1) track(cam, x, u)
  else crater(cam, t)
}
