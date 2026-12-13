const $ = (id) => document.getElementById(id),
  canvas = document.querySelector('canvas'),
  c = canvas.getContext('2d')
const { sin, cos, PI, round: R, floor: F, min, max, abs } = Math,
  ink = '#100f22',
  gold = '#ffbd69',
  cyan = '#82ffed',
  red = '#ff4761',
  white = '#fff4dc'
const clamp = (x) => min(1, max(0, x)),
  mix = (a, b, u) => a + (b - a) * u
function ease(a, b, t) {
  let u = clamp((t - a) / (b - a))
  return u * u * (3 - 2 * u)
}
function rand(i) {
  let v = sin(i * 70.53 + 1.2) * 9973
  return v - F(v)
}
function rect(x, y, w, h, k) {
  c.fillStyle = k
  c.fillRect(R(x), R(y), max(1, R(x + w) - R(x)), max(1, R(y + h) - R(y)))
}
function line(x, y, X, Y, k, w = 1) {
  c.strokeStyle = k
  c.lineWidth = w
  c.beginPath()
  c.moveTo(R(x), R(y))
  c.lineTo(R(X), R(Y))
  c.stroke()
}
function poly(p, k) {
  c.beginPath()
  for (let i = 0; i < p.length; i += 2) c.lineTo(R(p[i]), R(p[i + 1]))
  c.closePath()
  c.fillStyle = k
  c.fill()
}
function oval(x, y, w, h, k, stroke = 0) {
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, PI * 2)
  if (stroke) {
    c.strokeStyle = k
    c.lineWidth = stroke
    c.stroke()
  } else {
    c.fillStyle = k
    c.fill()
  }
}
function glow(x, y, r, k) {
  let g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, k)
  g.addColorStop(1, k.slice(0, 7) + '00')
  rect(x - r, y - r, r * 2, r * 2, g)
}
function label(s, x, y, k = white, size = 10, align = 'center') {
  c.fillStyle = k
  c.font = 'bold ' + size + 'px monospace'
  c.textAlign = align
  c.fillText(s, R(x), R(y))
}
const impact = 10.5,
  end = 18.5
let time = 0,
  playing = false,
  shield = false,
  tower = false,
  unlocked = false,
  walk = null,
  now = 0
const hit = () => time >= impact
function tag(x, y, name, k) {
  let w = name.length * 6 + 14
  rect(x - w / 2, y - 11, w, 14, ink)
  rect(x - w / 2, y + 2, w, 1, k)
  label(name, x, y, k, 10)
}
function crack(x, y, r, seed) {
  for (let i = 0; i < 14; i++) {
    let a = i * 2.4,
      d = r * (0.34 + rand(i + seed) * 0.65),
      u = x,
      v = y
    for (let j = 1; j < 5; j++) {
      let X = x + (cos(a) * d * j) / 4 + rand(i * j) * 7,
        Y = y + (sin(a) * d * j) / 4 + rand(i * j + 7) * 6
      line(u, v, X, Y, '#101027', 2)
      line(u, v + 1, X, Y + 1, '#ab91a9', 0.6)
      u = X
      v = Y
    }
  }
}
function spray(x, y, s, age, k, n = 38) {
  if (age < 0 || age > 1.5) return
  c.save()
  c.globalAlpha = 1 - clamp(age / 1.5)
  for (let i = 1; i <= n; i++) {
    let a = rand(i + 33) * PI * 2,
      l = rand(i + 11) * s,
      dx = (cos(a) * l + s * 0.43) * age,
      dy = sin(a) * l * age + s * 0.72 * age * age
    line(
      x + dx,
      y + dy,
      x + dx + cos(a) * l * 0.07,
      y + dy + sin(a) * l * 0.07,
      i % 3 ? k : white,
      1 + rand(i) * s * 0.016,
    )
  }
  c.restore()
}
const exitTime = 11.19 - (3 * (16.5 - 11.19)) / 95
function flight(t) {
  const u = clamp((t - exitTime) / (16.5 - exitTime)),
    worldX = 98 * u,
    worldY = 58 * u * u,
    zoom = 5.15 + 74 * (1 - ease(0, 0.28, u)) + 47 * ease(0.8, 1, u)
  const x = mix(470, 257, ease(0, 0.29, u)) + 60 * ease(0.7, 1, u),
    y = 177 + 68 * ease(0.77, 1, u)
  const X = (v) => x + (v - worldX) * zoom,
    Y = (v) => y + (v - worldY) * zoom
  sky(t, worldX * 4.6, worldY * 3)
  let ground = Y(58.88)
  rect(0, ground, 640, 220, '#27243b')
  for (let i = 0; i < 12; i++) rect(X(i * 10), ground + 4, zoom * 6, zoom * 0.12, '#edb98a')
  for (let [a, b, top] of [
    [-14, 3, -3],
    [24, 37, 1],
    [52, 66, 12],
    [75, 83, 31],
    [111, 130, 17],
  ]) {
    let w = X(b) - X(a),
      h = ground - Y(top)
    if (X(b) + 2.3 * zoom < -3 || X(a) > 643) continue
    // The roof and shaded return share the facade's floor pitch.
    const dx = zoom * 2.3,
      dy = -zoom * 1.04
    const l = X(a),
      r = X(b),
      v = Y(top)
    poly([l, v, r, v, r + dx, v + dy, l + dx, v + dy], '#654962')
    poly([r, v, r + dx, v + dy, r + dx, ground + dy, r, ground], '#1c1b33')
    for (let f = top + 0.5; f < 57; f += 3.65) {
      let y0 = Y(f)
      if (y0 < -260 || y0 > 580) continue
      poly([r, y0, r + dx, y0 + dy, r + dx, y0 + dy + 1.6 * zoom, r, y0 + 1.6 * zoom], '#3d344e')
      line(r, y0, r + dx, y0 + dy, '#af7b7c', 1)
    }
    rect(X(a), Y(top), w, h, ink)
    rect(X(a) + 1, Y(top) + 2, w - 3, h - 2, '#35334e')
    rect(X(a) - 1, Y(top) - 2, w + 2, 3, '#cc958d')
    for (let j = 0; j < 3; j++) {
      rect(X(a + 1 + j * 1.8), Y(top - 1), zoom * 1.3, zoom, ink)
    }
    for (let f = top; f < 57; f += 3.65) {
      let v = Y(f)
      if (v > 360 || v + zoom * 4 < 0) continue
      rect(X(a), v, w, zoom * 0.29, ink)
      for (let i = a + 0.25; i < b - 1; i += 1.65) {
        let val = rand(i + f * 42)
        let glass = val > 0.78 ? '#ffbd79' : val > 0.64 ? '#b97778' : '#555a7a'
        rect(X(i), Y(f + 0.52), zoom * 1.38, zoom * 2.73, '#17192e')
        rect(X(i), Y(f + 0.52), zoom * 1.26, zoom * 2.37, glass)
        rect(X(i), Y(f + 1.7), zoom * 1.26, zoom * 0.2, '#28273e')
        rect(X(i), Y(f + 0.52), zoom * 1.26, 1, '#f1d7cc80')
      }
    }
    rect(X(b) - 3, Y(top), 3, h, '#141328')
    if (worldX >= b && a < 98) {
      let yy = Y(58 * (b / 98) ** 2)
      poly([r - zoom, yy - zoom, r + dx, yy + dy - zoom, r + dx, yy + dy + zoom, r - zoom, yy + zoom], ink)
    }
    if (worldX >= a && a < 98) {
      c.save()
      c.beginPath()
      c.rect(X(a), Y(top), w, h)
      c.clip()
      for (let i = max(a, 0); i <= min(worldX, b); i += 0.35) {
        let yy = Y(58 * (i / 98) ** 2)
        rect(X(i) - zoom * 0.34, yy - zoom * (1 + rand(i) * 0.66), zoom * 0.89, zoom * 2.9, ink)
        rect(X(i), yy + zoom * 0.99, zoom * 0.5, zoom * 0.32, '#ab6256')
      }
      c.restore()
    }
    for (let edge of [a, b]) {
      if (edge < 0 || edge > 98) continue
      let age = t - exitTime - ((16.5 - exitTime) * edge) / 98
      let gx = X(edge),
        gy = Y(58 * (edge / 98) ** 2)
      spray(gx, gy, zoom * 9, age, edge === 3 ? cyan : gold)
      if (age >= 0 && age < 1.5) {
        for (let i = 0; i < 36; i++) {
          const q = rand(i + 11),
            dx = age * zoom * (2 + q * 8),
            dy = age * zoom * ((rand(i) - 0.5) * 10 + age * 5)
          const d = zoom * (0.06 + rand(i + 8) * 0.24),
            a = age * 11 + i
          poly(
            [gx + dx, gy + dy, gx + dx + cos(a) * d, gy + dy + sin(a) * d, gx + dx - d, gy + dy + d],
            i % 3 ? '#171628' : cyan,
          )
        }
        for (let j = 0; j < 14; j++)
          oval(
            gx + sin(j * 14) * zoom * age * 3,
            gy + cos(j * 7) * zoom * age * 2,
            zoom * (0.25 + rand(j) * age),
            zoom * (0.26 + rand(j) * age),
            '#a796aa65',
          )
        glow(gx, gy, max(1, zoom * 5 * (1 - age * 3)), '#ffb263b0')
      }
    }
  }
  if (u < 1) {
    for (let i = 0; i < 18; i++) {
      let d = rand(i) * 0.13 + 0.012,
        h = (rand(i + 5) - 0.5) * zoom * 1.3
      let prev = clamp(u - d),
        w = clamp(u - d * 0.27)
      line(
        X(98 * prev),
        Y(58 * prev * prev) + h,
        X(98 * w),
        Y(58 * w * w) + h,
        i % 3 ? '#89ffdb99' : '#f7fbffac',
        max(1, zoom * 0.045),
      )
    }
    glow(x, y, zoom * 1.7, '#65ffe0a8')
  }
  let age = t - 16.5
  if (u > 0.79) {
    let curb = Y(58.8)
    rect(0, curb - zoom * 3.8, 640, zoom * 3.9, '#22243d')
    for (let j = 0; j < 6; j++) {
      let p = X(87 + j * 3.8)
      rect(p, curb - zoom * 3.65, zoom * 3.6, zoom * 0.47, j % 2 ? '#965662' : '#4f5270')
      rect(p, curb - zoom * 3.13, zoom * 3.6, zoom * 0.08, '#f3ad81')
      rect(p, curb - zoom * 2.9, zoom * 3.5, zoom * 2.55, '#10152a')
      for (let i = 0; i < 5; i++) {
        rect(
          p + zoom * (i * 0.68 + 0.1),
          curb - zoom * 2.74,
          zoom * 0.6,
          zoom * 2.2,
          j % 3 ? '#534459' : '#425272',
        )
        rect(
          p + zoom * (i * 0.68 + 0.1),
          curb - zoom * 2.74,
          zoom * 0.6,
          zoom * 0.46,
          j % 3 ? '#fab882' : '#a6c4d7',
        )
        rect(p + zoom * (i * 0.68 + 0.1), curb - zoom * 1.64, zoom * 0.6, zoom * 0.08, ink)
      }
      rect(p + zoom * 0.21, curb - zoom * 3.51, zoom * 1.4, zoom * 0.09, white)
    }
    for (let p of [X(94), X(102)]) {
      rect(p, curb - zoom * 4, zoom * 0.12, zoom * 4, ink)
      rect(p, curb - zoom * 4, zoom * 0.7, zoom * 0.16, white)
      glow(p, curb - zoom * 4, zoom * 1.4, '#ffcb8088')
    }
    rect(0, curb, 640, zoom * 0.1, '#857b8f')
    for (let j = 0; j < 100; j++)
      rect(rand(j) * 640, ground + rand(j + 9) * 60, rand(j + 5) * 42, 1, '#56516c')
  }
  if (age >= 0) {
    oval(x, ground, 80, 12, '#131126')
    for (let i = 0; i < 26; i++) {
      let d = (rand(i) - 0.5) * 240
      rect(x + d, ground + rand(i + 36) * 15, rand(i + 7) * 20, 3, '#100f21')
    }
    spray(x, ground - 8, 166, age, '#bf9190', 72)
  }
  const settle = ease(-0.08, 0.29, age),
    angle = -0.6 + u * (PI * 2.5 + 0.6) + 0.19 * sin(PI * settle)
  actor(
    avery,
    x,
    y + zoom * (0.88 + settle * 0.56 + 0.28 * ease(-0.13, 0.05, age) * (1 - ease(0.05, 0.18, age))),
    (zoom * 1.76) / 40,
    -1,
    { roll: angle, air: 1, tumble: sin(PI * 3 * u) ** 2, settle },
  )
  if (age > 0)
    for (let i = 0; i < 38; i++) {
      let v = age * (0.5 + rand(i))
      rect(
        x + (rand(i + 5) - 0.5) * 220 * v,
        ground - (abs(sin(v * 4)) * 32) / (1 + v * 7),
        2 + rand(i + 3) * 7,
        3,
        ink,
      )
    }
}
function waiting() {
  return !tower && !shield && time >= end && !unlocked
}
function board() {
  return unlocked || (tower && !shield && time >= 12.88) || (shield && time >= 13.35)
}

const seek = $('seek'),
  play = $('go'),
  ward = $('ward')
function render() {
  draw()
  seek.value = time
  $('stamp').textContent = time.toFixed(2) + ' s'
  $('beat').textContent = waiting()
    ? 'HOLD'
    : board()
      ? 'OVERHEAD'
      : time < 3
        ? 'FLOOR 17'
        : time < 6.4
          ? 'CONSUMPTION'
          : time < 9.7
            ? 'TRANSFORMATION'
            : time < 10.5
              ? 'APPROACH'
              : time < 10.84
                ? 'IMPACT'
                : shield
                  ? 'BARRIER'
                  : tower
                    ? 'FLOOR 17'
                    : time < 16.5
                      ? 'LAUNCH'
                      : 'LANDING'
  play.textContent = playing ? 'Pause' : time === end ? 'Replay' : 'Play'
  ward.disabled = hit()
  ward.textContent = shield ? 'Shield on' : 'Shield off'
  ward.setAttribute('aria-pressed', String(shield))
  $('unlock').hidden = !waiting()
  $('help').textContent = unlocked
    ? 'Click a spot on the street to move Avery. Restart returns to the tower.'
    : waiting()
      ? 'Use Unlock Avery to return to the street, or switch to Tower to check the other perspective.'
      : hit()
        ? 'Before impact rewinds the strike. Turn on the shield there to try the other outcome.'
        : 'Space to play or pause  ·  ← → step  ·  Before impact pauses just ahead of contact.'
}
function jump(t) {
  time = min(end, max(0, t))
  playing = false
  walk = null
  unlocked = false
  now = time
  render()
}
function toggle() {
  if (time === end) jump(0)
  playing = !playing
  render()
}
play.onclick = toggle
$('reset').onclick = () => {
  shield = false
  jump(0)
}
$('cue').onclick = () => jump(9.56)
$('view').onchange = () => {
  tower = $('view').selectedIndex === 1
  unlocked = false
  walk = null
  render()
}
ward.onclick = () => {
  if (!hit()) {
    shield = !shield
    render()
  }
}
$('inspect').onclick = () => jump(impact)
seek.oninput = () => jump(+seek.value)
$('unlock').onclick = () => {
  if (waiting()) {
    unlocked = true
    render()
  }
}
canvas.onclick = (e) => {
  if (!unlocked || (walk && now < walk.start + walk.duration)) return
  const b = canvas.getBoundingClientRect(),
    X = ((e.clientX - b.left) * 640) / b.width,
    Y = ((e.clientY - b.top) * 360) / b.height
  if (Y < 75 || Y > 285 || X < 25 || X > 615) return
  const x = walk?.X ?? 315,
    y = walk?.Y ?? 180
  walk = { x, y, X, Y, start: now, duration: max(0.05, Math.hypot(x - X, y - Y) / 105) }
}
document.onkeydown = (e) => {
  if (e.target.tagName === 'SELECT' && e.code !== 'Space') return
  if (e.code === 'Space') {
    e.preventDefault()
    if (!e.repeat) toggle()
  }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault()
    jump((R(time * 60) + (e.key === 'ArrowLeft' ? -1 : 1)) / 60)
  }
}
let last = performance.now()
function frame(ms) {
  const dt = max(0, min(0.1, (ms - last) / 1000))
  last = ms
  if (playing) {
    const next = min(end, time + dt * Number($('speed').value))
    // Never skip either ink plate on a slow machine.
    time = [impact, impact + 0.06, impact + 0.145].find((t) => time < t && next >= t) ?? next
    now = time
    if (time === end) playing = false
    render()
  } else if (unlocked) {
    now += dt
    draw()
  }
  requestAnimationFrame(frame)
}
render()
requestAnimationFrame(frame)
