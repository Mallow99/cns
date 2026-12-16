import { compile, inspect, monsters } from './timeline.mjs'
import { painter } from './paint.mjs'
import { sheet } from './sheet.mjs'
import { mixScene, rate } from './sound.mjs'
import examples from './examples.mjs'
import { expand } from './beats.mjs'
import { workshop } from './workshop.mjs'

const $ = (id) => document.getElementById(id)
const createCanvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height })
const view = $('screen').getContext('2d')
let spec,
  draw,
  f = 0,
  start,
  source,
  context,
  buffer,
  playing = false,
  sound = false,
  marks,
  frameRequest
const speed = () => Number($('speed').value)
const filename = () =>
  spec.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+$/, '') || 'scene'
function stopSound() {
  if (source) {
    source.stop()
    source = null
  }
}
function audio() {
  stopSound()
  if (!playing || !sound) return
  context ??= new AudioContext()
  context.resume()
  if (!buffer) {
    const data = mixScene(spec)
    buffer = context.createBuffer(1, data.length, rate)
    const ch = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) ch[i] = data[i] / 32768
  }
  source = context.createBufferSource()
  source.buffer = buffer
  source.playbackRate.value = speed()
  source.connect(context.destination)
  source.start(0, f / 24)
}
function display(frame) {
  f = Math.min(spec.frames - 1, Math.max(0, frame))
  view.drawImage(draw(f), 0, 0)
  $('frame').textContent = 'F ' + String(f).padStart(3, '0') + ' / ' + (spec.frames - 1)
  $('scrub').value = f
  const active = marks.findLastIndex(([at]) => at <= f)
  $('beat').textContent = marks[active]?.[1] ?? 'Opening'
  Array.from($('list').children).forEach((b, i) => b.setAttribute('aria-pressed', String(i === active)))
}
function pause() {
  playing = false
  stopSound()
  cancelAnimationFrame(frameRequest)
  $('play').textContent = f === spec?.frames - 1 ? '▶ Replay' : '▶ Play'
}
function jump(at) {
  pause()
  display(at)
}
function tick(now) {
  if (!playing) return
  const frame = Math.max(0, Math.floor((now - start) * 0.024 * speed()))
  if (f !== frame) display(frame)
  if (frame >= spec.frames) pause()
  else frameRequest = requestAnimationFrame(tick)
}
function play() {
  if (playing) return pause()
  if (f === spec.frames - 1) display(0)
  playing = true
  $('play').textContent = 'Ⅱ Pause'
  audio()
  start = performance.now() - f / (0.024 * speed())
  frameRequest = requestAnimationFrame(tick)
}
function select(where, name, choices, value, action) {
  const row = document.createElement('label'),
    box = document.createElement('select')
  row.className = 'row'
  row.textContent = name
  for (const option of choices) box.add(new Option(option, option))
  box.value = value
  box.onchange = () => {
    const copy = structuredClone(spec)
    action(copy, box.value)
    if (!load(copy, f)) box.value = value
  }
  row.append(box)
  $(where).append(row)
}
function edit(on) {
  pause()
  $('editor').hidden = !on
  $('direction').hidden = on
  $('edit').setAttribute('aria-pressed', String(on))
  if (on) $('source').value = JSON.stringify(spec, null, 2)
  $('error').textContent = ''
}
function load(input, frame = 0) {
  try {
    pause()
    const take = compile(expand(input))
    const { scene } = take
    const nextDraw = painter(take, createCanvas)
    const hints = inspect(take)
    const nextMarks = scene.marks?.length
      ? [...scene.marks].sort((a, b) => a[0] - b[0])
      : Array.from({ length: 6 }, (_, i) => [Math.round(((scene.frames - 1) * i) / 5), 'Beat ' + (i + 1)])
    const thumbs = nextMarks.map(([at, title]) => {
      const btn = document.createElement('button'),
        pic = createCanvas(400, 225),
        label = document.createElement('span')
      pic.getContext('2d').drawImage(nextDraw(at), 0, 0)
      label.textContent = at + ' · ' + title
      btn.append(pic, label)
      btn.onclick = () => jump(at)
      return btn
    })
    buffer = null
    spec = scene
    draw = nextDraw
    marks = nextMarks
    edit(false)
    $('title').textContent = spec.title
    $('info').textContent = '24 FPS   /   ' + (spec.frames / 24).toFixed(2) + ' S   /   400 × 225'
    $('scrub').max = spec.frames - 1
    $('list').replaceChildren(...thumbs)
    $('ticks').replaceChildren(
      ...marks.map(([at]) => {
        const el = document.createElement('i')
        el.style.left = (100 * at) / (spec.frames - 1) + '%'
        return el
      }),
    )
    $('cast').replaceChildren()
    for (const [id, a] of Object.entries(spec.actors)) {
      select(
        'cast',
        id,
        monsters.includes(a.look) ? monsters : ['avery', 'watcher', 'aki', 'medic'],
        a.look,
        (s, v) => (s.actors[id].look = v),
      )
    }
    $('settings').replaceChildren()
    select(
      'settings',
      'Location',
      spec.orbit ? ['street'] : ['platform', 'roof', 'street', 'interior'],
      spec.set,
      (s, v) => {
        s.set = v
        if (v !== 'platform' && s.fx) s.fx = s.fx.filter((e) => e.kind !== 'train')
      },
    )
    select('settings', 'Score', ['drive', 'suspense', 'off'], spec.music ?? 'off', (s, v) => (s.music = v))
    $('build').disabled = !!spec.orbit
    $('build').title = spec.orbit
      ? 'Choose a side-view example to build a set. The district orbit uses a fixed street.'
      : 'Create scenery and props'
    $('notes').textContent = hints.length
      ? hints.map((h) => 'F' + h.frame + ' · ' + h.message).join(' / ')
      : 'No timing or framing flags.'
    $('warning').textContent = spec.fx?.some((e) => e.kind === 'impact') ? 'Contains brief impact flashes.' : ''
    display(frame)
    return true
  } catch (e) {
    $('error').textContent = e.message
    return false
  }
}
function save(blob, ext) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename() + ext
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}
$('play').onclick = play
$('scrub').oninput = (e) => jump(+e.target.value)
$('next').onclick = () => jump(f + 1)
$('back').onclick = () => jump(f - 1)
$('speed').onchange = () => {
  if (playing) {
    pause()
    play()
  }
}
$('sound').onclick = () => {
  sound = !sound
  $('sound').textContent = sound ? 'Sound on' : 'Sound off'
  $('sound').setAttribute('aria-pressed', String(sound))
  audio()
}
$('edit').onclick = () => edit($('editor').hidden)
const openWorkshop = workshop(createCanvas, ({ set, environment }) => {
  const next = structuredClone(spec)
  next.set = set
  next.environment = environment
  if (set !== 'platform' && next.fx) next.fx = next.fx.filter((e) => e.kind !== 'train')
  return load(next, f)
})
$('build').onclick = () => {
  pause()
  openWorkshop(spec, f)
}
$('cancel').onclick = () => edit(false)
$('apply').onclick = () => {
  try {
    load(JSON.parse($('source').value), f)
  } catch (e) {
    $('error').textContent = e.message
  }
}
$('save').onclick = () => save(new Blob([JSON.stringify(spec, null, 2)], { type: 'application/json' }), '.json')
$('sheet').onclick = () => sheet(createCanvas, draw, spec.frames, marks).toBlob((blob) => save(blob, '.png'))
$('file').onchange = async (e) => {
  const file = e.target.files[0]
  if (!file) return
  try {
    if (file.size > 500000) throw Error('Choose a scene under 500 kB')
    if (load(JSON.parse(await file.text()))) $('examples').selectedIndex = -1
  } catch (error) {
    $('error').textContent = error.message
  }
  e.target.value = ''
}
for (const [i, s] of examples.entries()) $('examples').add(new Option(s.title, i))
$('examples').onchange = (e) => load(examples[+e.target.value])
document.addEventListener('keydown', (e) => {
  if ($('workshop').open || e.altKey || e.ctrlKey || e.metaKey || e.target.matches('textarea,select,input'))
    return
  if (!['ArrowRight', 'ArrowLeft', 'Space'].includes(e.code)) return
  e.preventDefault()
  if (e.code === 'Space') play()
  else jump(f + (e.code === 'ArrowRight' ? 1 : -1))
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
if (location.hash === '#workshop') {
  $('examples').selectedIndex = examples.length - 1
  load(examples.at(-1))
  $('build').click()
} else load(examples[0])
