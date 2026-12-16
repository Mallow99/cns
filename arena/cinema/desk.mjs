import { fieldAvatar } from '../actors.mjs'
import { casting, look } from './cast.mjs'
import { stage } from './stage.mjs'
import { rescue, street } from './cues.mjs'
import { rehearse } from './director.mjs'
import { drawRescue } from './rescue.mjs'

const $ = (id) => document.getElementById(id)
const brush = stage($('screen'), (width, height) =>
  Object.assign(document.createElement('canvas'), { width, height }),
)
const music = $('music'),
  choices = [...document.querySelectorAll('[data-role]')]
const jumps = [...document.querySelectorAll('[data-at]')]
let protectedId = casting.protectedId,
  take,
  cue,
  sound = false,
  last = '',
  poster = false
for (const b of choices) {
  const id = b.dataset.role,
    ctx = b.querySelector('canvas').getContext('2d')
  ctx.translate(16, 16)
  fieldAvatar(ctx, look(id), 'Stride', Math.PI / 2, 0)
  b.onclick = () => {
    protectedId = id
    setup(Math.min(86, take.frame), poster)
  }
}
function setup(frame = 0, showPoster = false) {
  poster = showPoster
  music.pause()
  const roles = { ...casting, protectedId }
  cue = rescue(roles)
  take = rehearse(
    cue,
    street({
      ...roles,
      offset: $('shift').checked ? -2 : 0,
      wall: $('wall').checked,
      hidden: $('hidden').checked,
    }),
  )
  if (frame) take.seek(frame)
  for (const b of choices) b.setAttribute('aria-pressed', String(b.dataset.role === protectedId))
  $('film').href =
    protectedId === 'avery' ? 'CNS-Beam-Animation-04.mp4' : 'local/cinema/beam-watcher/preview.mp4'
  $('film').textContent = 'Watch ' + look(protectedId).name + '’s full take ↗'
  last = ''
  paint()
}
function board() {
  const state = take.scene,
    ctx = $('board').getContext('2d')
  ctx.fillStyle = '#151420'
  ctx.fillRect(0, 0, 280, 84)
  for (const t of state.tiles) {
    ctx.fillStyle = t.solid ? '#f35b78' : Math.floor(t.at / 20) === 4 ? '#413c55' : '#2f2c40'
    ctx.fillRect((t.at % 20) * 14, Math.floor(t.at / 20) * 14, 13, 13)
  }
  const end = state.cast[protectedId].at - 5
  if (!take.settled) {
    ctx.strokeStyle = '#fbd697'
    ctx.strokeRect((end % 20) * 14 + 1.5, 57.5, 10, 10)
  }
  for (const a of Object.values(state.cast)) {
    ctx.fillStyle = a.id === 'escort' ? '#ffbd76' : a.id === 'medic' ? '#5edacb' : '#fff4e4'
    ctx.font = 'bold 12px monospace'
    ctx.fillText(a.name[0], (a.at % 20) * 14 + 3, Math.floor(a.at / 20) * 14 + 11)
  }
  $('status').textContent = take.reason ? 'Blocked' : take.settled ? 'Applied' : 'Preview'
  $('note').textContent =
    take.reason ??
    (take.settled
      ? 'Rescue applied once. The medic stayed in place. Replay leaves the board alone.'
      : 'The outline marks the landing. Finishing or skipping applies the move once.')
}
function paint() {
  const key = take.phase + ' ' + take.frame
  if (key === last) return
  last = key
  const packet = take.view('medic')
  const frame = Math.min(86, take.frame)
  if (packet) drawRescue(brush, packet)
  else brush.begin(0)
  $('cover').hidden = !!packet
  $('cover').textContent = take.reason ?? 'No cutscene for this seat.'
  $('play').textContent = take.phase === 'playing' ? 'Pause' : take.phase === 'ended' ? 'Replay' : 'Play'
  for (const b of [...jumps, $('play'), $('scrub'), $('back'), $('next'), $('sound')]) b.disabled = !packet
  $('skip').disabled = !!take.reason || take.phase === 'ended'
  $('scrub').value = frame
  $('beat').textContent = !packet
    ? 'Held'
    : take.phase === 'ended'
      ? 'Complete'
      : frame < 38
        ? 'Danger'
        : frame < 66
          ? 'Shout'
          : frame < 77
            ? 'Contact'
            : 'Kneel'
  $('clock').textContent = 'F ' + (135 + frame) + ' / 221'
  if (take.phase !== 'playing') music.pause()
  board()
}
function sync() {
  music.pause()
  if (take.phase === 'playing' && sound) {
    music.currentTime = take.frame / cue.fps
    music.play().catch(() => {})
  }
}
function toggle() {
  if (!take.view('medic')) return
  if (poster) {
    take.seek(0)
    poster = false
  }
  if (take.phase === 'playing') take.pause()
  else take.play(performance.now())
  sync()
  paint()
}
function seek(frame) {
  if (!take.view('medic')) return
  poster = false
  take.seek(frame)
  paint()
}
$('play').onclick = toggle
$('back').onclick = () => seek(Math.min(86, take.frame) - 1)
$('next').onclick = () => seek(take.frame + 1)
$('reset').onclick = () => setup()
$('skip').onclick = () => {
  poster = false
  take.skip()
  paint()
}
$('scrub').oninput = (e) => seek(+e.target.value)
for (const b of jumps) b.onclick = () => seek(+b.dataset.at)
for (const id of ['shift', 'hidden', 'wall']) $(id).onchange = () => setup()
$('sound').onclick = () => {
  sound = !sound
  $('sound').setAttribute('aria-pressed', String(sound))
  $('sound').textContent = sound ? 'Sound on' : 'Sound off'
  sync()
}
document.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.target.matches('input,select,a')) return
  if (!['Space', 'ArrowLeft', 'ArrowRight'].includes(e.code)) return
  e.preventDefault()
  if (e.code === 'Space') toggle()
  else seek(Math.min(86, take.frame) + (e.code === 'ArrowLeft' ? -1 : 1))
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    take.pause()
    paint()
  }
})
function loop(now) {
  if (take.phase === 'playing') {
    take.tick(now)
    paint()
  }
  requestAnimationFrame(loop)
}
setup(48, true)
requestAnimationFrame(loop)
