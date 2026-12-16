// Extracted once from Beam 04. No import-time rendering and no file I/O.
// Pass a canvas factory (browser or Node) so every stage has its own clock,
// PRNG and drawing context. Stride stays on its native pixel grid.
import { fieldAvatar } from '../actors.mjs'
import { escortLook } from './cast.mjs'
import { clamp } from './camera.mjs'

export function stage(canvas, createCanvas, escort = escortLook) {
  const W = 400,
    H = 225,
    c = canvas.getContext('2d')
  if (canvas.width !== W || canvas.height !== H) throw Error('Use a 400 by 225 canvas')
  const sprite = (ctx, p, style, theta, time, stride, ready, extend) =>
    fieldAvatar(ctx, p, style, theta, time, { stride, ready, extend })
  c.imageSmoothingEnabled = false
  const { sin, cos, PI, round: R, floor: F, abs, max, min, hypot } = Math,
    T = 2 * PI
  const dark = '#100e22',
    paper = '#fff8dc',
    ice = '#6bffff',
    hot = '#ff448b',
    sun = '#ffbb5b'
  let seed = 1
  function r(n = 1) {
    seed = (seed * 16807) % 2147483647
    return (seed / 2147483647) * n
  }
  function box(x, y, w, h, k) {
    c.fillStyle = k
    c.fillRect(R(x), R(y), R(w), R(h))
  }
  function line(x, y, X, Y, k, w = 1) {
    let n = max(1, R(abs(X - x)), R(abs(Y - y)))
    for (let i = 0; i <= n; i++)
      box(x + ((X - x) * i) / n - F(w / 2), y + ((Y - y) * i) / n - F(w / 2), w, w, k)
  }
  function poly(a, k) {
    c.beginPath()
    for (let j = 0; j < a.length; j += 2) c.lineTo(R(a[j]), R(a[j + 1]))
    c.closePath()
    c.fillStyle = k
    c.fill()
  }
  function oval(x, y, w, h, k) {
    for (let j = -F(h); j <= h; j++) {
      let d = R(w * Math.sqrt(1 - (j * j) / h / h))
      box(x - d, y + j, 2 * d + 1, 1, k)
    }
  }
  function light(x, y, s, k) {
    let g = c.createRadialGradient(x, y, 0, x, y, s)
    g.addColorStop(0, k)
    g.addColorStop(1, k.slice(0, 7) + '00')
    c.save()
    c.globalCompositeOperation = 'lighter'
    box(x - s, y - s, s * 2, s * 2, g)
    c.restore()
  }
  function grad(y, Y, ...colors) {
    let g = c.createLinearGradient(0, y, 0, Y)
    colors.forEach((k, i) => g.addColorStop(i / (colors.length - 1), k))
    box(0, y, W, Y - y, g)
  }
  function local(x, y, k, f, a = 0) {
    c.save()
    c.translate(R(x), R(y))
    c.rotate(a)
    c.scale(k, k)
    f()
    c.restore()
  }
  function rock(x, y, d, k = '#484160', u = '#97859b') {
    poly(
      [
        x - d,
        y,
        x - d * 0.6,
        y - d * 0.75,
        x + d * 0.3,
        y - d,
        x + d,
        y - d * 0.25,
        x + d * 0.5,
        y + d * 0.46,
        x - d * 0.7,
        y + d * 0.32,
      ],
      dark,
    )
    poly(
      [x - d, y, x - d * 0.6, y - d * 0.75, x + d * 0.3, y - d, x + d * 0.55, y - d * 0.5, x, y + d * 0.17],
      k,
    )
    line(x - d * 0.6, y - d * 0.75, x + d * 0.3, y - d, u)
  }
  function skyline(y = 110) {
    grad(0, H, '#111531', '#403873', '#f28a82', '#ffc478', '#634473')
    for (let i = 0; i < 70; i++) box(r(W), r(y), 1 + r(23), 1, '#ffd39638')
    for (let i = 0; i < 2; i++)
      for (let x = -10; x < W; ) {
        let w = 8 + F(r(26)),
          top = y - 15 - r(64) + 22 * i
        box(x, top, w, 180, i ? '#282341' : '#4a3a62')
        box(x, top, w, 1, '#fd9b7a')
        box(x + w * 0.25, top - 5, w * 0.45, 5, '#332850')
        if (r() > 0.55) {
          box(x + 4, top - 21, 1, 21, dark)
          box(x + 4, top - 21, 1, 2, hot)
        }
        for (let a = x + 3; a < x + w - 1; a += 4)
          for (let b = top + 4; b < y + 18; b += 6)
            if (r() > 0.42) box(a, b, 2, 3, r() > 0.77 ? '#ffc386' : '#816393')
        x += w + 2
      }
  }
  function shop(x, y, w, q, id) {
    local(x, y, q, () => {
      const neon = [hot, ice, sun, '#af92ff'][id % 4]
      box(0, -330, w, 330, '#25223e')
      box(3, -330, w - 6, 330, '#403653')
      for (let j = -91; j > -315; j -= 45) {
        box(0, j, w, 4, '#191733')
        box(2, j, w - 5, 1, '#8e6785')
        for (let i = 8; i < w - 14; i += 24) {
          box(i - 2, j + 9, 21, 29, '#221e35')
          box(i, j + 10, 18, 25, r() > 0.73 ? '#e38974' : '#55507b')
          box(i, j + 11, 18, 10, r() > 0.65 ? '#ffcd88' : '#383353')
          box(i + 8, j + 8, 2, 29, dark)
          box(i - 1, j + 36, 21, 1, '#90768e')
        }
      }
      box(4, -62, w - 8, 62, dark)
      for (let a = 8; a < w - 13; a += 17) {
        box(a, -56, 15, 49, '#41365d')
        box(a, -55, 15, 5, '#926680')
        box(a, -47, 15, 24, '#292642')
        box(a + 2, -20, 5, 7, '#66537a')
      }
      box(0, -83, w, 23, '#11152d')
      box(2, -80, w - 5, 16, '#554067')
      box(3, -80, w - 6, 2, neon)
      box(1, -62, w - 2, 2, neon)
      for (let i = 10; i < w - 16; i += 12) {
        box(i, -75, 7, 2, neon)
        box(i + 2, -75, 2, 8, neon)
        box(i + 5, -72, 4, 2, neon)
        if (r() > 0.4) box(i, -69, 8, 2, neon)
      }
      box(w - 4, -187, 3, 186, '#171329')
      box(w - 21, -145, 22, 56, dark)
      box(w - 18, -143, 16, 51, neon)
      for (let j = -138; j < -98; j += 12) {
        box(w - 15, j, 10, 9, dark)
        box(w - 12, j + 2, 4, 5, neon)
      }
      light(w - 12, -116, 40, neon + '33')
    })
  }
  function wire(x, y, X, Y, sag, col) {
    for (let j = 0; j < 40; j++) {
      let t = j / 40,
        u = (j + 1) / 40
      line(
        x + (X - x) * t,
        y + (Y - y) * t + 4 * sag * t * (1 - t),
        x + (X - x) * u,
        y + (Y - y) * u + 4 * sag * u * (1 - u),
        col,
      )
    }
  }
  function street(pan = 0) {
    if (pan !== 0) {
      c.save()
      c.translate(pan - Math.sign(pan) * 400, 0)
      street()
      c.restore()
    }
    c.save()
    c.translate(pan, 0)
    seed = 77
    skyline()
    for (let i = 0; i < 4; i++) shop(-39 + i * 125, 132, 123, 1, i)
    box(0, 132, W, 93, '#453951')
    box(0, 134, W, 4, '#786181')
    box(0, 138, W, 4, dark)
    grad(142, 225, '#54445e', '#312a48', '#1b1933')
    for (let i = 0; i < 650; i++) box(r(W), 142 + r(83), r(11) + 1, 1, r() > 0.5 ? '#cba0ae31' : '#100d233e')
    for (let i = 0; i < 5; i++) box(-18 + 104 * i, 178, 70, 4, '#ad847d')
    for (let i = 0; i < 12; i++) {
      let x = r(W),
        y = 144 + r(80)
      for (let a = 0; a < 6; a++) {
        let X = x + r(32) - 9,
          Y = y + r(11) - 5
        line(x, y, X, Y, dark)
        x = X
        y = Y
      }
    }
    for (let i = 0; i < 64; i++) rock(r(W), 142 + r(80), 1 + r(4))
    // Street furniture stays fixed between poses.
    for (let i = 0; i < 2; i++) wire(-10, 4 + i * 4, 404, -29 + i * 4, 37 + i * 4, dark)
    for (let x of [22, 196, 310]) {
      box(x, 95, 19, 38, dark)
      box(x + 1, 96, 17, 34, '#664463')
      box(x + 2, 97, 15, 18, '#343955')
      for (let j = 0; j < 4; j++)
        for (let u = 0; u < 3; u++) box(x + 3 + j * 3, 99 + u * 5, 2, 3, (u + j) % 2 ? sun : '#a0d0dc')
      box(x + 3, 124, 12, 3, dark)
      box(x + 11, 118, 5, 1, ice)
    }
    for (let j = 0; j < 33; j++) {
      let x = r(400),
        y = 144 + r(80)
      box(x, y, r(27), 1, x < 90 ? '#ff4e791c' : '#58ebf21c')
    }
    for (let j = 0; j < 8; j++) {
      box(45 + j * 5, 151, 3, 9, '#14142c')
      box(45 + j * 5, 160, 4, 1, '#85758c')
    }
    c.restore()
  }
  function signal(x, y, s) {
    local(x, y, s, () => {
      box(-4, -120, 7, 120, dark)
      box(-3, -119, 1, 116, '#936a82')
      box(-7, -18, 13, 18, dark)
      box(-75, -114, 75, 4, dark)
      box(-73, -119, 38, 16, dark)
      box(-72, -119, 36, 1, '#c3828d')
      for (let i = 0; i < 3; i++) oval(-66 + i * 12, -111, 4, 4, i ? '#34314a' : '#ff3952')
      light(-66, -111, 17, '#ff1a4977')
    })
  }
  function person(
    p,
    x,
    y,
    k,
    face = PI,
    stride = 0,
    guard = 0,
    tilt = 0,
    reach = 0,
    knee = false,
    stance,
    groundAngle = 0,
  ) {
    const tile = createCanvas(64, 48),
      t = tile.getContext('2d')
    t.translate(32, 32)
    sprite(t, p, 'Stride', face, 0, stride, guard, reach)
    let raw = t.getImageData(0, 0, 64, 48)
    for (let i = 3; i < raw.data.length; i += 4) if (raw.data[i] < 250) raw.data[i] = 0
    // The native canvas backend clips the right half if the atlas offset survives the write.
    t.resetTransform()
    t.putImageData(raw, 0, 0)
    const after = t.getImageData(0, 0, 64, 48).data
    for (let i = 3; i < after.length; i += 4)
      if (raw.data[i] !== after[i]) throw Error('Sprite mask lost pixels on ' + p.name)
    oval(x, y, 6 * k, max(1, 1.1 * k), '#0a0b24aa')
    local(
      x,
      y,
      k,
      () => {
        if (stance === 'fallen') {
          // Head and jacket from the same Stride tile. Fold the legs at the knee.
          const d = cos(face) < 0 ? -1 : 1
          c.translate(0, -4)
          c.rotate(groundAngle)
          c.translate(0, 4)
          c.save()
          c.translate(2 * d, -5)
          c.rotate((d * PI) / 2)
          c.drawImage(tile, 0, 0, 64, 36, -32, -34, 64, 36)
          c.restore()
          for (const [w, col] of [
            [4, dark],
            [2, '#494861'],
          ]) {
            line(-d, -4, -6 * d, -4, col, w)
            line(-6 * d, -4, -11 * d, -1, col, w)
            line(0, -2, -7 * d, -1, col, w)
          }
          box(d < 0 ? 9 : -13, -2, 4, 2, dark)
        } else if (stance) {
          const dir = cos(face) >= 0 ? 1 : -1,
            wind = stance === 'coil'
          c.save()
          c.scale(dir, 1)
          c.rotate(-tilt * dir)
          for (const [w, col] of [
            [4, dark],
            [2, '#494861'],
          ]) {
            line(0, -5, wind ? -4 : -5, wind ? -4 : -3, col, w)
            line(wind ? -4 : -5, wind ? -4 : -3, wind ? -6 : -9, -1, col, w)
            line(0, -5, wind ? 4 : 6, -5, col, w)
            line(wind ? 4 : 6, -5, wind ? 6 : 5, -1, col, w)
          }
          box(wind ? -7 : -10, -1, 4, 2, dark)
          box(4, -1, 5, 2, dark)
          c.restore()
          c.translate(0, wind ? 2 : 0)
          c.drawImage(tile, 0, 0, 64, 37, -32, -42, 64, 37)
        } else if (knee) {
          c.drawImage(tile, 0, 0, 64, 36, -32, -38, 64, 36)
          box(-5, -5, 6, 3, dark)
          box(-4, -5, 4, 2, '#4d4b64')
          box(-5, -3, 2, 3, dark)
          box(-6, -1, 4, 1, dark)
          box(0, -3, 7, 3, dark)
          box(2, -3, 5, 1, '#5e5d79')
        } else c.drawImage(tile, -32, -42)
      },
      tilt,
    )
  }
  function lead(x, y, k, mode = 0, dir = 1, spent = false, poseFrame = f) {
    const clock = f
    f = poseFrame
    const plant = f >= 212 && f < 229 && k > 4,
      knee = mode === 2,
      run = mode === 1 || mode === 3
    c.save()
    c.translate(R(x), R(y))
    c.scale(dir * k, k)
    const h = plant ? -10 + 4 * ease(212, 225) : knee ? -6 : -10
    const tail = run ? -3 : 0
    c.save()
    c.rotate((run ? 0.12 : 0.07) * sin(f * 0.4))
    poly([tail, h, 7, h - 1, 10, h, 18, h - 3, 13, h + 1, 9, h + 2, 6, h + 1, tail, h + 3], dark)
    poly([tail, h, 7, h, 10, h + 1, 18, h - 3, 13, h, 10, h + 2, 6, h + 1, tail, h + 2], paper)
    c.restore()
    // Atlas, scarf, legs and tool share the local origin.
    c.restore()
    c.save()
    c.translate(R(x), R(y))
    c.scale(dir, 1)
    const stride = mode === 1 ? sin(F(f / 2) * 0.86) : mode === 3 ? (f >= 200 && f <= 205 ? -1 : 0) : 0
    if (plant) plantKnee(k)
    else person(escort, 0, 0, k, PI, stride, run ? 1 : 0, mode === 3 ? -0.055 : run ? -0.24 : 0, 0, knee)
    c.scale(k, k)
    if (knee) {
      box(-2, -5, 5, 3, '#d3912f')
      box(1, -3, 4, 1, '#f9c350')
      box(-5, -4, 4, 2, '#41445b')
      box(3, -2, 4, 1, '#626577')
      box(2, -6, 1, 3, '#825235')
      box(-2, -3, 5, 1, '#614033')
      box(0, -3, 1, 1, sun)
      box(2, -2, 2, 2, dark)
      box(4, -2, 2, 1, '#404461')
    }
    // Single long prop drawing for both the low carry and the braced poses.
    c.save()
    if (spent && k > 4 && f >= 813) {
      let q = ease(821, 836)
      c.translate(-1, -6)
      c.rotate(-0.2 * q)
      c.translate(1, 6)
    }
    if (plant) {
      const q = ease(213, 227)
      c.translate(5 * (1 - q), 2.05 * (1 - q))
      c.rotate(-0.07 * (1 - q))
    } else if (!knee) {
      c.translate(mode === 3 ? 1 : run ? -1 : 1, mode === 3 ? -3.95 : run ? -5 : -6)
      c.rotate(mode === 3 ? -0.07 : -0.3)
      c.translate(4, 6)
    }
    box(-20, -7, 21, 3, dark)
    box(-20, -8, 6, 5, dark)
    box(-12, -9, 5, 2, dark)
    box(-19, -7, 5, 3, '#336485')
    box(-13, -7, 12, 1, '#74889c')
    box(-12, -9, 4, 1, '#cadccb')
    box(-12, -8, 2, 1, ice)
    box(-19, -6, 13, 1, spent ? '#45728a' : ice)
    box(-17, -8, 1, 5, sun)
    box(-15, -8, 1, 5, sun)
    box(-6, -7, 3, 1, paper)
    box(-4, -6, 2, 3, dark)
    box(-5, -5, 2, 2, escort.skin)
    box(-5, -4, 2, 1, '#ffcd89')

    if (knee) {
      box(-10, -5, 2, 2, escort.skin)
      box(-2, -6, 4, 2, '#e59929')
      box(-1, -6, 4, 1, sun)
    }
    c.restore()
    c.restore()
    f = clock
  }
  function rush(col, n, sign = 1) {
    for (let j = 0; j < n; j++) {
      let x = ((r(540) + f * 15) % 540) - 70,
        y = r(H),
        a = r(100)
      poly([x, y, x + a * sign, y - a * 0.09, x + a * sign * 0.86, y - a * 0.09 + r(3)], col)
    }
  }
  function warning(text = 'OUT OF THE WAY!') {
    const font = {
      O: [14, 17, 17, 17, 17, 17, 14],
      U: [17, 17, 17, 17, 17, 17, 14],
      T: [31, 4, 4, 4, 4, 4, 4],
      F: [31, 16, 16, 30, 16, 16, 16],
      H: [17, 17, 17, 31, 17, 17, 17],
      E: [31, 16, 16, 30, 16, 16, 31],
      W: [17, 17, 17, 21, 21, 21, 10],
      A: [14, 17, 17, 31, 17, 17, 17],
      Y: [17, 17, 10, 4, 4, 4, 4],
      '!': [4, 4, 4, 4, 4, 0, 4],
    }
    poly([0, 7, 325, 0, 285, 24, 307, 27, 252, 42, 266, 56, 214, 42, 0, 50], dark)
    line(0, 9, 311, 1, sun, 2)
    line(0, 48, 206, 41, ice, 2)
    for (let d of [1, 0]) {
      let x = 18
      for (let char of text) {
        if (char === ' ') {
          x += 10
          continue
        }
        if (!font[char]) throw Error('Missing cut-in glyph ' + char)
        font[char].forEach((row, y) => {
          for (let u = 0; u < 5; u++)
            if (row & (16 >> u))
              box(
                x + u * 3 + F((6 - y) / 2) + d * 2,
                18 + y * 3 - F(x / 39) + 2 * d,
                3,
                3,
                d ? '#714454' : x > 166 ? sun : paper,
              )
        })
        x += 19
      }
    }
  }
  function litter(t) {
    for (let j = 0; j < 7; j++) {
      let x = ((76 * j + 25 + t * (11 + j)) % 450) - 20,
        y = 144 + sin(j + t * 0.72) * 22
      poly([x, y, x + 6, y - 2, x + 9, y + 1, x + 2, y + 3], j % 2 ? '#ffe4af' : '#a9aece')
    }
  }
  function plantKnee(k) {
    // Use the native upper body unmodified. The back knee travels down and the front boot stays planted.
    let q = ease(212, 224),
      sink = arc(222, 228)
    const tile = createCanvas(48, 48),
      t = tile.getContext('2d')
    t.translate(24, 24)
    sprite(t, escort, 'Stride', PI, 0, 0, 0, 0)
    let raw = t.getImageData(0, 0, 48, 48)
    for (let i = 3; i < raw.data.length; i += 4) if (raw.data[i] < 250) raw.data[i] = 0
    t.resetTransform()
    t.putImageData(raw, 0, 0)
    oval(0, 0, 6 * k, 1.1 * k, '#09081c99')
    c.save()
    c.scale(k, k)
    let hip = -6 + 3 * q,
      back = -4 + 3.2 * q
    for (let [w, col] of [
      [3, dark],
      [2, '#393a57'],
    ]) {
      line(0, hip, 1, back, col, w)
      line(1, back, 5, -1, col, w)
      line(0, hip, -3 - q, -4.5 + 0.5 * q, col, w)
      line(-3 - q, -4.5 + 0.5 * q, -4, -1, col, w)
    }
    box(-6, -1, 4, 1, dark)
    box(4, -1, 3, 1, dark)
    c.translate(-0.6 * arc(212, 225), -10 + 4 * q + 0.6 * sink)
    c.rotate(-0.12 * arc(212, 225))
    c.drawImage(tile, 0, 0, 48, 29, -24, -24, 48, 29)
    c.restore()
  }
  let f = 0
  function ease(a, b, t = f) {
    let u = clamp((t - a) / (b - a))
    return u * u * (3 - 2 * u)
  }
  function arc(a, b, t = f) {
    return sin(PI * clamp((t - a) / (b - a)))
  }
  function begin(frame) {
    f = frame
    seed = 1
    c.resetTransform()
    c.imageSmoothingEnabled = false
    box(0, 0, W, H, dark)
  }
  return {
    c,
    begin,
    box,
    line,
    poly,
    oval,
    light,
    grad,
    local,
    rock,
    r,
    street,
    signal,
    person,
    lead,
    rush,
    warning,
    litter,
    ease,
    arc,
  }
}
