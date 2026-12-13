function waiting() {
  return !tower && !shield && time >= end && !unlocked
}
function board() {
  if (split) return unlocked || (shield && time>=7.42) || (tower && !shield && time>=overheadAt)
  return unlocked || ((tower || shield) && time >= (cinema ? 6.82 : 5.72))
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
      : time < 1.4
        ? 'FLOOR 17'
        : time < 2.42
          ? 'RELIC'
          : time < 3.65
            ? 'TRANSFORMATION'
            : time < impact
              ? 'FEINT'
              : time < exit
                ? 'CONTACT'
                : shield
                  ? 'SHIELD'
                  : tower
                    ? 'TOWER'
                    : time < land
                      ? 'ORBIT'
                      : 'CRATER'
  if (cinema && !board() && !waiting() && time >= reveal && time < impact)
    $('beat').textContent = time < reaction ? 'REVEAL' : time < faceoff ? 'AVERY' : 'LEAN'
  if (cinema && !shield && !tower && !board() && !waiting() && time >= roadCut && time < aftermath)
    $('beat').textContent = 'STREET'
  if (split && !shield && !board() && !waiting() && time>=exit) {
    if (tower) $('beat').textContent = time<riseStart ? 'BREACH' : 'RETURN'
    else if (time>=reverseCut) $('beat').textContent=time<shoulderCut ? 'SKYLINE' : 'LOOK BACK'
  }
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
  syncSound()
  render()
}
function toggle() {
  if (time === end) jump(0)
  playing = !playing
  syncSound()
  render()
}
play.onclick = toggle
$('reset').onclick = () => {
  shield = false
  jump(0)
}
$('cue').onclick = () => jump(cinema ? impact-0.45 : 3.95)
if (split) $('ending').onclick = () => {
  shield=false
  jump(tower ? exit : land+1.1)
}
$('view').onchange = () => {
  tower = $('view').selectedIndex === 1
  unlocked = false
  walk = null
  syncSound()
  render()
}
ward.onclick = () => {
  if (!hit()) {
    shield = !shield
    syncSound()
    render()
  }
}
$('inspect').onclick = () => jump(impact)
$('orbit').onclick = () => {
  tower = shield = false
  $('view').selectedIndex = 0
  jump(exit)
}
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
$('sound').onchange = $('speed').onchange = syncSound
if (comparing) {
  function compareTake(blitz, replay) {
    const resume = replay || playing
    const at = replay || time >= impact ? 3.82 : time
    if (replay) {
      shield = tower = false
      $('view').selectedIndex = 0
    }
    selectCut(blitz)
    jump(at)
    if (resume) toggle()
  }
  $('chase').onclick = () => compareTake(false, false)
  $('snap').onclick = () => compareTake(true, false)
  $('again').onclick = () => compareTake(fast, true)
}
let last = performance.now()
function frame(ms) {
  const dt = max(0, min(0.1, (ms - last) / 1000))
  last = ms
  if (playing) {
    const next = min(
      end,
      source && ac.state === 'running'
        ? offset + (ac.currentTime - started) * source.playbackRate.value
        : time + dt * Number($('speed').value),
    )
    // Never skip either ink plate on a slow machine.
    const beats = [impact, impact + 2 / 60, impact + 5 / 60]
    if (steady && !shield && !tower) beats.push(release, exit, exit+sweepFrame/60, land)
    if (comparing && !shield && !tower) beats.push(exit, atWall(54.24), land)
    time = beats.find((t) => time < t && next >= t) ?? next
    now = time
    if (time === end) {
      playing = false
      syncSound()
    }
    render()
  } else if (unlocked) {
    now += dt
    draw()
  }
  requestAnimationFrame(frame)
}
render()
requestAnimationFrame(frame)
