// A player's own screen. It only ever receives the projection the host built for this
// character: no full scene, other seats, DM notes or hidden figures reach this page.
// Anything the player does is a request. The DM confirms or declines every move.
import { renderer, duration, pocketPerson } from './render.mjs'
import { fieldAvatar } from './actors.mjs'
import { checkRoute } from './seats.mjs'
import { gap } from './court.mjs'

const $ = (id) => document.getElementById(id)
const canvas = $('view'),
  view = renderer(canvas),
  stage = $('stage')
const params = new URLSearchParams(location.search)
let me = params.get('as'),
  frame = null,
  pending = null,
  card = null,
  sent = [],
  stream = null,
  near = false,
  route = null, // { path, state: 'drawing' | 'pending', id }
  tab = 'map',
  seen = new Map(),
  pan = null, // current canvas offset, eased towards the target
  dragged = localStorage.getItem('cns-dragged') === '1'

// ---------- covers and messages ----------
function cover(text) {
  $('cover').textContent = text
  const blank = !!text
  $('hud').hidden = blank || !card
  $('tabs').hidden = blank
  if (blank) $('sheet').hidden = $('plan').hidden = $('hint').hidden = true
}
let toastTimer
function toast(text, hold = 3200) {
  clearTimeout(toastTimer)
  $('toast').textContent = text
  $('toast').hidden = !text
  if (text && hold) toastTimer = setTimeout(() => ($('toast').hidden = true), hold)
}

// ---------- joining a seat ----------
async function seats() {
  try {
    const r = await fetch('/api/seats')
    return r.ok ? await r.json() : []
  } catch {
    return []
  }
}
async function chooser() {
  const list = await seats()
  const box = $('choose')
  if (!list.length) {
    cover('Waiting for the DM to open the table…')
    setTimeout(chooser, 2000)
    return
  }
  cover('')
  box.hidden = false
  box.replaceChildren()
  const title = document.createElement('p')
  title.textContent = 'WHO ARE YOU PLAYING?'
  box.append(title)
  for (const { id, name } of list) {
    const b = document.createElement('button')
    b.textContent = name
    b.onclick = () => join(id)
    box.append(b)
  }
}
async function switcher() {
  const list = await seats()
  const who = $('who')
  who.replaceChildren(...list.map(({ id, name }) => new Option(name, id, false, id === me)))
  // Choosing another character is for rehearsal on one computer. Invitations replace it.
  who.hidden = list.length < 2
  who.onchange = () => join(who.value)
}
function join(id) {
  me = id
  history.replaceState(null, '', '/play?as=' + encodeURIComponent(id))
  $('choose').hidden = true
  frame = pending = card = route = pan = null
  sent = []
  seen = new Map()
  stream?.close()
  cover('Connecting…')
  stream = new EventSource('/api/seat?as=' + encodeURIComponent(id))
  stream.onmessage = ({ data }) => receive(JSON.parse(data))
  stream.onerror = () => (frame ? toast('Connection lost. Reconnecting…', 0) : cover('Reconnecting…'))
  switcher()
}

// ---------- incoming ----------
function receive(msg) {
  if ($('toast').textContent.startsWith('Connection lost')) toast('')
  if (msg.waiting) return cover('Waiting for the DM table…')
  if (msg.curtain) return cover('CNS  /  INTERMISSION')
  if (msg.absent) return cover('Not on this floor right now.')
  const next = msg.frame
  if (next.motion) next.motion.start = performance.now()
  // Let a walk or a strike that is already playing finish before showing the
  // settled scene, so figures never jump at the end of an animation.
  if (!next.motion && playing()) pending = next
  else {
    frame = next
    pending = null
  }
  card = msg.card
  sent = msg.mine ?? []
  cover(next.state.me ? '' : 'You cannot see yourself on the map. Wait for the DM.')
  document.title = 'CNS · ' + (card?.name ?? 'Player')
  news()
  hud()
  panes()
}

// The DM's answers to this player's requests.
function news() {
  for (const r of sent) {
    const before = seen.get(r.id)
    seen.set(r.id, r.status)
    if (before === undefined || before === r.status) continue
    if (r.kind === 'move') {
      if (r.status === 'declined') toast('The DM said no to that move.')
      if (r.status === 'failed') toast(r.note ?? 'That move did not work.')
    }
    if (r.kind === 'say') {
      if (r.status === 'taken') toast('The DM is ruling on your action.')
      if (r.status === 'declined') toast('The DM passed on that action.')
    }
  }
  const last = sent.findLast((r) => r.kind === 'move')
  if (route?.state === 'pending' && route.id && last?.id === route.id && last.status !== 'pending') route = null
  // After a reload, show a route that is still waiting.
  if (!route && last?.status === 'pending' && last.path)
    route = { path: last.path, state: 'pending', id: last.id }
  plan()
}
function plan() {
  const waiting = route?.state === 'pending'
  $('plan').hidden = !waiting || tab !== 'map'
  if (waiting) $('planText').textContent = 'Waiting for DM · ' + (route.path.length - 1) * 5 + ' ft'
  $('hint').hidden = dragged || !!route || tab !== 'map' || !frame?.state.me
}
$('cancel').onclick = async () => {
  if (!route?.id) return void (route = null)
  const reply = await post({ kind: 'cancel', id: route.id })
  if (reply.error) toast(reply.error)
  route = null
  plan()
}

const playing = (now = performance.now()) =>
  !!frame?.motion && now - frame.motion.start < duration(frame.motion.action)

// ---------- planning a move: drag your figure ----------
const myAt = () => frame?.state.cast[frame.state.me]?.at
const fits = (path, k) => checkRoute(frame.state, frame.state.me, [...path, k]).ok

canvas.addEventListener('pointerdown', (ev) => {
  if (!frame?.state.me || playing()) return
  const { at } = view.hit(ev)
  // Pick up your figure: its square or one next to it, which is easier with a thumb.
  if (at !== myAt() && gap(at, myAt(), frame.state.width) > 1) return
  try {
    canvas.setPointerCapture(ev.pointerId)
  } catch {}
  route = { path: [myAt()], state: 'drawing' }
  follow(at)
  plan()
  ev.preventDefault()
})
canvas.addEventListener('pointermove', (ev) => {
  if (route?.state === 'drawing') follow(view.hit(ev).at)
})
// Extend the route towards the finger. Going back over any earlier square rewinds the
// route to that point, so retracing never needs the exact squares in reverse.
function follow(k) {
  const path = route.path
  const i = path.indexOf(k)
  if (i >= 0) return void path.splice(i + 1)
  if (gap(path.at(-1), k, frame.state.width) === 1) {
    if (fits(path, k)) path.push(k)
    return
  }
  // The finger skipped ahead: fill in the shortest open way there.
  const steps = shortest(path, k, 12)
  if (steps) path.push(...steps)
}
function shortest(path, goal, limit) {
  const W = frame.state.width,
    from = path.at(-1)
  const back = new Map([[from, null]])
  let ring = [from]
  for (let depth = 0; depth < limit && ring.length; depth++) {
    const next = []
    for (const k of ring)
      for (const d of [-1, 1, -W, W, -W - 1, -W + 1, W - 1, W + 1]) {
        const n = k + d
        if (back.has(n) || path.includes(n) || gap(k, n, W) !== 1) continue
        const trail = [...path, ...unwind(back, k).slice(1)]
        if (!fits(trail, n)) continue
        back.set(n, k)
        if (n === goal) return unwind(back, n).slice(1)
        next.push(n)
      }
    ring = next
  }
  return null
}
function unwind(back, k) {
  const out = []
  for (let c = k; c != null; c = back.get(c)) out.unshift(c)
  return out
}
async function release() {
  if (route?.state !== 'drawing') return
  if (route.path.length < 2) {
    route = null
    return plan()
  }
  if (!dragged) localStorage.setItem('cns-dragged', '1')
  dragged = true
  route.state = 'pending'
  plan()
  const reply = await post({ kind: 'move', path: route.path })
  if (reply.error) {
    route = null
    toast(reply.error)
  } else if (route) route.id = reply.id
  plan()
}
canvas.addEventListener('pointerup', release)
canvas.addEventListener('pointercancel', () => {
  route = null
  plan()
})

async function post(body) {
  try {
    const r = await fetch('/api/seat/act?as=' + encodeURIComponent(me), {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-cns-seat': '1' },
      body: JSON.stringify(body),
    })
    return await r.json()
  } catch {
    return { error: 'Could not reach the table.' }
  }
}

// ---------- the map fills the screen and follows your figure ----------
$('zoom').onclick = () => {
  near = !near
  $('zoom').textContent = near ? 'Far' : 'Near'
}
function place() {
  const W = stage.clientWidth,
    H = stage.clientHeight
  const scale = Math.max(W / canvas.width, H / canvas.height)
  const cw = canvas.width * scale,
    ch = canvas.height * scale
  const at = route?.state === 'drawing' ? null : myAt()
  let tx = (W - cw) / 2,
    ty = (H - ch) / 2
  if (at != null) {
    const p = view.screen(at)
    tx = Math.min(0, Math.max(W - cw, W / 2 - p.x * scale))
    ty = Math.min(0, Math.max(H - ch, H / 2 - p.y * scale))
  }
  // Hold the camera still while the player is drawing a route.
  if (route?.state === 'drawing' && pan) ({ x: tx, y: ty } = pan)
  pan = pan ? { x: pan.x + (tx - pan.x) * 0.15, y: pan.y + (ty - pan.y) * 0.15 } : { x: tx, y: ty }
  canvas.style.width = cw + 'px'
  canvas.style.height = ch + 'px'
  canvas.style.transform = 'translate(' + Math.round(pan.x) + 'px,' + Math.round(pan.y) + 'px)'
}

// ---------- the status bar ----------
function bar(el, text, value, max) {
  el.style.setProperty('--fill', max ? Math.max(0, Math.min(1, value / max)) : 0)
  text.textContent = value + '/' + max
}
function hud() {
  if (!card) return
  $('hud').hidden = false
  $('name').textContent = card.name + (card.yourTurn ? ' · YOUR TURN' : '')
  bar($('hpBar'), $('hpText'), card.hp, card.hpMax)
  $('ceBar').parentElement.hidden = !card.ceMax
  if (card.ceMax) bar($('ceBar'), $('ceText'), card.ce, card.ceMax)
}
function portrait(target, size, now) {
  const c = target.getContext('2d'),
    a = frame?.state.cast[frame.state.me]
  c.clearRect(0, 0, target.width, target.height)
  if (!a) return
  c.save()
  c.translate(Math.round(target.width / 2), Math.round(target.height / 2 + size * 0.1))
  c.scale(size / 32, size / 32)
  fieldAvatar(c, pocketPerson(a), 'Pocket', Math.PI / 2, now, {})
  c.restore()
}

// ---------- frame loop ----------
let lastFace = 0
function tick(now) {
  if (pending && !playing(now)) {
    frame = pending
    pending = null
  }
  if (frame) {
    const mine = frame.state.cast[frame.state.me]
    view.draw(now, {
      ...frame,
      publicView: true,
      zoom: near && mine ? mine.at : null,
      routes: route ? [{ id: frame.state.me, path: route.path, state: route.state }] : [],
    })
    place()
    if (now - lastFace > 200) {
      lastFace = now
      portrait($('face'), 32, now)
      const big = document.querySelector('.card canvas')
      if (big) portrait(big, 64, now)
    }
  }
  dieFrame(now)
  requestAnimationFrame(tick)
}
requestAnimationFrame(tick)
addEventListener('resize', () => (pan = null))

// ---------- tabs ----------
const titles = { act: 'Tell the DM', dice: 'Roll', me: 'Character' }
for (const b of $('tabs').querySelectorAll('button'))
  b.onclick = () => {
    tab = tab === b.dataset.tab && tab !== 'map' ? 'map' : b.dataset.tab
    for (const x of $('tabs').querySelectorAll('button')) x.classList.toggle('on', x.dataset.tab === tab)
    $('sheet').hidden = tab === 'map'
    $('sheetTitle').textContent = titles[tab] ?? ''
    for (const p of ['act', 'dice', 'me']) $(p).hidden = p !== tab
    plan()
    panes()
  }

// ---------- Act ----------
for (const b of document.querySelectorAll('.quick button'))
  b.onclick = () => {
    $('say').value = b.dataset.say
    $('say').focus()
  }
$('sayForm').onsubmit = async (ev) => {
  ev.preventDefault()
  const text = $('say').value.trim()
  if (!text) return
  const reply = await post({ kind: 'say', text })
  if (reply.error) return toast(reply.error)
  $('say').value = ''
}
const said = {
  pending: 'Waiting for the DM',
  taken: 'DM is ruling on it',
  declined: 'DM passed',
  failed: 'Did not work',
}

// ---------- Dice ----------
let rolling = null // { id, sides, start }
for (const sides of [20, 100, 12, 10, 8, 6, 4]) {
  const b = document.createElement('button')
  b.type = 'button'
  b.textContent = 'd' + sides
  if (sides === 20) b.className = 'big'
  b.onclick = async () => {
    rolling = { sides, start: performance.now() }
    const reply = await post({ kind: 'roll', sides })
    if (reply.error) {
      rolling = null
      return toast(reply.error)
    }
    if (rolling) rolling.id = reply.id
  }
  $('dieButtons').append(b)
}
function dieFrame(now) {
  if (tab !== 'dice') return
  const c = $('die').getContext('2d')
  const result = rolling?.id && sent.find((r) => r.id === rolling.id)
  const spinning = rolling && (!result || now - rolling.start < 550)
  const last = sent.findLast((r) => r.kind === 'roll')
  const sides = rolling?.sides ?? last?.sides ?? 20
  const shown = spinning ? 1 + Math.floor(Math.random() * sides) : (result?.total ?? last?.total)
  if (rolling && !spinning) rolling = null
  // A chunky pixel die: hexagon for d20, square for d6, diamond for the rest.
  c.clearRect(0, 0, 96, 96)
  const wobble = spinning ? Math.round(Math.sin(now / 40) * 3) : 0
  c.save()
  c.translate(48 + wobble, 48)
  const shape =
    sides === 6
      ? [-30, -30, 30, -30, 30, 30, -30, 30]
      : sides === 20 || sides === 100
        ? [0, -38, 34, -19, 34, 19, 0, 38, -34, 19, -34, -19]
        : [0, -38, 36, 0, 0, 38, -36, 0]
  for (const [grow, color] of [
    [4, '#07080d'],
    [0, spinning ? '#ffd384' : '#e2a85a'],
  ]) {
    c.beginPath()
    for (let i = 0; i < shape.length; i += 2)
      c.lineTo(shape[i] * (1 + grow / 36), shape[i + 1] * (1 + grow / 36))
    c.closePath()
    c.fillStyle = color
    c.fill()
  }
  c.fillStyle = '#1b1210'
  c.font = 'bold ' + (shown >= 100 ? 22 : 28) + 'px Consolas, monospace'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(shown ?? '?', 0, 2)
  c.restore()
  $('lastRoll').textContent = spinning ? 'Rolling…' : last ? 'd' + last.sides + ' → ' + last.total : 'Tap a die'
}

// ---------- the panels ----------
const ago = (t) => {
  const s = Math.max(0, Math.round((Date.now() - t) / 1000))
  return s < 60 ? 'just now' : Math.round(s / 60) + ' min ago'
}
function panes() {
  const says = sent.filter((r) => r.kind === 'say')
  $('sent').replaceChildren(
    ...says.map((r) => {
      const li = document.createElement('li')
      li.className = 's-' + r.status
      li.textContent = r.text
      const em = document.createElement('em')
      em.textContent = said[r.status] ?? r.status
      li.append(em)
      return li
    }),
  )
  const rolls = sent.filter((r) => r.kind === 'roll').reverse()
  $('rolls').replaceChildren(
    ...rolls.slice(1, 6).map((r) => {
      const li = document.createElement('li')
      li.textContent = 'd' + r.sides + ' → ' + r.total + ' · ' + ago(r.at)
      return li
    }),
  )
  const box = $('me')
  box.replaceChildren()
  if (!card) return
  const head = document.createElement('div')
  head.className = 'card'
  const face = document.createElement('canvas')
  face.width = face.height = 64
  const who = document.createElement('div')
  who.className = 'who'
  const name = document.createElement('b')
  name.id = 'cardName'
  name.textContent = card.name.toUpperCase()
  who.append(name)
  for (const [kind, v, max] of [
    ['hp', card.hp, card.hpMax],
    ['ce', card.ce, card.ceMax],
  ]) {
    if (!max) continue
    const b = document.createElement('div')
    b.className = 'bar ' + kind
    const i = document.createElement('i')
    const sp = document.createElement('span')
    b.append(i, sp)
    bar(i, sp, v, max)
    who.append(b)
  }
  head.append(face, who)
  const stats = document.createElement('div')
  stats.className = 'stats'
  for (const [label, value] of [
    ['AC', card.ac],
    ['Move', card.feet + ' ft'],
    card.combat ? ['Tokens', card.tokens || '—'] : ['Mode', 'Explore'],
  ]) {
    const d = document.createElement('div')
    const b = document.createElement('b')
    b.textContent = value
    const sm = document.createElement('small')
    sm.textContent = label
    d.append(b, sm)
    stats.append(d)
  }
  const line = (label, value, tags) => {
    const d = document.createElement('div')
    d.className = 'line' + (tags ? ' tags' : '')
    const sm = document.createElement('small')
    sm.textContent = label
    const v = document.createElement('span')
    if (tags && Array.isArray(value)) for (const t of value) v.append(Object.assign(document.createElement('span'), { textContent: t }))
    else v.textContent = value
    d.append(sm, v)
    return d
  }
  const state = [...card.conditions, card.prone && 'Prone', card.down && 'Down'].filter(Boolean)
  box.append(
    head,
    stats,
    line('Condition', state.length ? state : 'Fine', state.length > 0),
    line('Tool', card.tool ?? 'None'),
    line('Holding', card.held.length ? card.held.join(', ') : 'Nothing'),
  )
  if (card.combat) box.append(line('Combat', 'Round ' + card.round + (card.yourTurn ? ' · your turn' : '')))
}

if (me) join(me)
else chooser()
