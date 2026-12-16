// An older loopback process can still serve this entry point but lack the new modules.
if (location.port === '4186' && (await fetch('/arena/plans.mjs')).status === 404) {
  location.replace('http://127.0.0.1:4187/' + location.hash)
} else {
  const channel = new BroadcastChannel('cns-annex-v1')
  if (location.hash === '#field') await fieldStudy()
  else if (location.hash === '#casting') await castingStudy()
  else if (['#styles', '#perspectives'].includes(location.hash))
    await perspectives(location.hash === '#styles')
  else if (location.hash === '#visual-tests') await visualTests()
  else if (location.hash === '#style-test') await (await import('./style-test.mjs')).styleTest()
  else if (location.hash === '#domain-test') await domainStudy()
  else if (location.hash === '#stage') {
    document.title = 'CNS • Player stage'
    const canvas = document.getElementById('board')
    document.body.className = 'stage'
    document.body.replaceChildren(canvas)
    const film = (await import('./playback.mjs')).playback()
    const stream = new EventSource('/api/stage')
    stream.onmessage = ({data}) => {
      const {held, cue} = JSON.parse(data)
      document.body.classList.toggle('holding', held)
      film.show(cue?.audience, cue)
    }
    stream.onerror = () => film.clear()
    canvas.width = 1012
    canvas.height = 660
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#bbb'
    ctx.font = '22px Consolas'
    ctx.fillText('Waiting for the DM window', 330, 330)
    channel.onmessage = ({ data }) => {
      if (data instanceof ImageData) {
        if (canvas.width !== data.width || canvas.height !== data.height) {
          canvas.width = data.width
          canvas.height = data.height
        }
        canvas.style.maxWidth = (data.width / data.height) * 100 + 'dvh'
        ctx.putImageData(data, 0, 0)
      }
    }
    // A background DM window may stop receiving animation ticks.
    let requested = -100
    function requestFrame(now) {
      if (now - requested >= 30) {
        channel.postMessage('ready')
        requested = now
      }
      requestAnimationFrame(requestFrame)
    }
    requestAnimationFrame(requestFrame)
    channel.postMessage('ready')
    setInterval(() => channel.postMessage('ready'), 2000)
  } else {
    const { run } = await import('./panel.mjs')
    await run(channel)
  }

  document.body.hidden = false
}

async function visualTests() {
  const { publicFrame } = await import('./projection.mjs')
  const { renderer, duration, contact } = await import('./render.mjs')
  const { floor, perform, ruling } = await import('./fight.mjs')
  const { cell, move, point, reveal } = await import('./court.mjs')
  document.title = 'CNS · Visual tests'
  document.body.className = 'lab'
  document.body.innerHTML = `<header><strong><span>▤</span> CNS</strong><b>Visual tests</b><nav><a href="/#perspectives" target="_blank" rel="noopener">A / C study ↗</a><a href="/">Open table</a></nav></header>
 <div class="tests"><small>LIGHTING · MATERIALS · MOTION</small><h1>The Annex under three lights</h1>
 <p>Compare a full floor and two closer framings. Select a view to see it at screen-share size.</p>
 <div class="controls"><select aria-label="Student"><option value="a">Aki</option><option value="b">Avery</option></select><div id="moves"></div><button id="wide">Match framing</button></div>
 <div class="compare"></div>
 <div class="controls"><button id="play">Pause</button><button id="restart">Replay</button><button id="slow">0.25×</button><input type="range" aria-label="Animation position" min="0" max="1000" value="0"><button id="hit">Contact</button></div>
 <p>Drag the timeline to inspect a pose. These previews run separately from your session and use no AI.</p></div>`
  const $ = (q) => document.querySelector(q)
  const samples = [
    {
      name: 'Lantern',
      style: 'lantern',
      note: 'Full floor · warm pools of light, dark oak, standard timing.',
      crop: 1,
    },
    {
      name: 'Daylight',
      style: 'morning',
      note: 'Room view · pale tile, light wood, quick recovery.',
      crop: 1.55,
      wind: 0.32,
      hold: 0.02,
      recoil: 4,
    },
    {
      name: 'After hours',
      style: 'violet',
      note: 'Close view · blue shadows, red lights, longer impact.',
      crop: 2.15,
      wind: 0.5,
      hold: 0.12,
      recoil: 10,
    },
  ]
  let wide = false
  $('#wide').onclick = () => {
    wide = !wide
    $('#wide').className = wide ? 'on' : ''
  }
  const board = document.createElement('canvas')
  for (const sample of samples) {
    const card = document.createElement('section')
    card.innerHTML =
      '<canvas width="1012" height="660"></canvas><h2>' + sample.name + '</h2><p>' + sample.note + '</p>'
    $('.compare').append(card)
    card.firstChild.onclick = () => {
      const old = $('.compare .large')
      old?.classList.remove('large')
      if (old !== card) card.classList.add('large')
    }
    sample.ctx = card.firstChild.getContext('2d')
    sample.ctx.imageSmoothingEnabled = false
    sample.view = renderer(board, sample)
  }
  let mode = 'Punch',
    id,
    before,
    state,
    action,
    anchor,
    elapsed = 0,
    playing = true,
    slow = false,
    previous = 0
  const slider = $('input')
  function play(on) {
    playing = on
    $('#play').textContent = on ? 'Pause' : 'Play'
  }
  function select(name) {
    mode = name
    id = $('select').value
    before = floor()
    before.active = id
    for (let i = 1; i < before.rooms.length; i++) reveal(before, i)
    before.cast[id === 'a' ? 'b' : 'a'].hidden = true
    const throwing = name === 'Throw',
      walking = name === 'Walk',
      idle = name === 'Idle'
    before.cast[id].at = cell(9, 7)
    before.tiles[cell(11, 5)].solid = false
    before.cast.c.at = cell(throwing ? 12 : 10, 7)
    before.cast.c.hidden = walking || idle
    anchor = point(cell(9, 7))
    anchor.x += idle ? 0 : throwing ? 33 : walking ? 22 : 11
    let result
    if (walking) result = move(before, id, cell(11, 7))
    else if (!idle) {
      const cmd = throwing
        ? ruling(before, 'throw a rock', 'c').cmd
        : { actor: id, type: 'strike', target: 'c', unarmed: true }
      result = perform(before, cmd, { c: { hit: name === 'Dodge' ? 1 : 16, damage: 4 } })
    }
    state = result?.state ?? before
    action = result?.action
    $('#hit').disabled = walking || idle
    for (const btn of $('#moves').children) btn.className = btn.textContent === mode ? 'gold' : ''
    elapsed = 0
    play(true)
  }
  for (const name of ['Idle', 'Walk', 'Punch', 'Dodge', 'Throw']) {
    const button = document.createElement('button')
    button.textContent = name
    button.onclick = () => select(name)
    $('#moves').append(button)
  }
  $('select').onchange = () => select(mode)
  $('#play').onclick = () => play(!playing)
  $('#restart').onclick = () => select(mode)
  $('#slow').onclick = () => {
    slow = !slow
    $('#slow').className = slow ? 'on' : ''
  }
  const cycle = 1900
  $('#hit').onclick = () => {
    play(false)
    elapsed = 200 + duration(action) * (contact(action) + 0.035)
  }
  slider.oninput = () => {
    play(false)
    elapsed = (cycle * slider.value) / 1000
  }
  function frame(now) {
    if (playing) elapsed = (elapsed + Math.min(60, now - previous) * (slow ? 0.25 : 1)) % cycle
    previous = now
    slider.value = (1000 * elapsed) / cycle
    for (const sample of samples) {
      const len = action ? duration(action) : 1
      let u = Math.min(1, Math.max(0, (elapsed - 200) / len))
      if (sample.wind && ['Punch', 'Dodge'].includes(mode)) {
        const hit = contact(action),
          wind = sample.wind
        if (u < hit) {
          const q = u / hit
          u = q < wind ? (0.18 * q) / wind : 0.18 + ((hit - 0.18) * (q - wind)) / (1 - wind)
        } else if (u < hit + sample.hold) u = hit + (0.033 * (u - hit)) / sample.hold
        else u = hit + 0.033 + ((1 - hit - 0.033) * (u - hit - sample.hold)) / (1 - hit - sample.hold)
      }
      sample.view.draw(
        elapsed,
        publicFrame({
          state,
          publicView: false,
          grid: true,
          motion: action ? { before, action, start: elapsed - u * len } : null,
        }),
      )
      const width = Math.round(board.width / (wide ? 1 : sample.crop)),
        height = Math.round((width * 660) / 1012)
      sample.ctx.drawImage(
        board,
        Math.max(0, Math.min(board.width - width, Math.round(anchor.x * 2 - width / 2))),
        Math.max(0, Math.min(board.height - height, Math.round(anchor.y * 2 - height / 2))),
        width,
        height,
        0,
        0,
        1012,
        660,
      )
    }
    requestAnimationFrame(frame)
  }
  select(mode)
  requestAnimationFrame(frame)
}

// This is a local rehearsal from floor data. The live DM session and the
// broadcast channel never participate in the comparison.
async function perspectives(styles) {
  const { appearance, pixels, studyFigure, studyPose, studyPoint, drawPiece, piecePose, pieceMarks } =
    await import('./actors.mjs')
  const poseFor = styles ? piecePose : studyPose
  const { studyRoom, pieceRoom } = await import('./render.mjs')
  const { floor, perform, transferPlan, scenePlan } = await import('./fight.mjs')
  const { move, door, cell, gap, passable } = await import('./court.mjs')
  const { onFloor } = await import('./objects.mjs')
  const { paint } = await import('./editor.mjs')
  const $ = (id) => document.getElementById(id)
  document.title = styles ? 'CNS · Tabletop styles' : 'CNS · A / C perspective study'
  document.body.className = styles ? 'lab perspectives styles' : 'lab perspectives'
  document.body.innerHTML = `<header><strong><span>▤</span> CNS</strong><b>Visual tests</b>
    <nav><a href="/#casting" target="_blank" rel="noopener">Cast study ↗</a><a href="/#visual-tests" target="_blank" rel="noopener">Lighting study ↗</a><a href="/">DM table</a></nav></header>
    <div class="duo">
    <small>WEST LIBRARY &nbsp; / &nbsp; PERSPECTIVE STUDY</small>
    <h1>One action, two angles</h1>
    <p>Click either room to aim both views. Try throwing the book through the open door, then pick a different spot.</p>
    <div class="controls"><select id="lead" aria-label="Performer"><option value="a">Aki</option><option value="b">Avery</option></select>
    <div id="moves"></div><div class="duo-options"><button id="grid">Grid</button><button id="detail">Close-up</button></div></div>
    <div class="panes">
      <section><h2><b>A</b> Straight overhead</h2><canvas id="above" aria-label="A · straight overhead" width="432" height="288"></canvas></section>
      <section><h2><b>C</b> Raised silhouette</h2><canvas id="tilt" aria-label="C · raised silhouette" width="432" height="288"></canvas></section>
    </div>
    <div class="duo-read"><span id="read" role="status"></span><span id="phase"></span></div>
    <div class="controls transport"><button id="play">Pause</button><button id="restart">Replay</button>
    <input type="range" min="0" max="1000" value="0" id="time" aria-label="Playback position">
    <button id="release">Release</button><button id="hit">Contact</button><button id="slow">0.25×</button></div>
    <p class="foot">The gold marker shows the same destination in both rooms. C lifts the upper body on screen. Movement and reach use the floor underneath. This rehearsal uses no AI and leaves your table untouched.</p>
    </div>`
  if (styles) {
    document.querySelector('.duo p').textContent =
      'Click either room to aim. Choose a preset or use the menus above each room to mix styles.'
    document
      .querySelector('nav')
      .insertAdjacentHTML(
        'afterbegin',
        '<a href="/#perspectives" target="_blank" rel="noopener">Earlier angles ↗</a>',
      )
    $('grid').insertAdjacentHTML('beforebegin', '<button id="swap" aria-pressed="false">Swap rooms</button>')
    $('moves').insertAdjacentHTML(
      'afterend',
      '<button id="shuffle">New pair</button><button id="original" hidden>Original pair</button>',
    )
  } else
    document
      .querySelector('nav')
      .insertAdjacentHTML('afterbegin', '<a href="/#styles" target="_blank" rel="noopener">New styles ↗</a>')
  const views = [
    ['above', 0],
    ['tilt', styles ? 0 : 0.78],
  ].map(([id, tilt]) => {
    const canvas = $(id)
    return { canvas, tilt, ctx: canvas.getContext('2d'), x: 120, y: 300, scale: 1 }
  })
  const k = (x, y) => cell(x, y, 19)
  const at = (i) => [48 * (i % 19) + 24, 48 * Math.floor(i / 19) + 24]
  const origin = k(5, 9),
    shelf = k(4, 9),
    home = at(origin)
  let s,
    next,
    act,
    actor,
    partner,
    ground,
    after,
    mode = 'Throw',
    target = k(10, 9),
    grid = false,
    detail = false,
    slow = false,
    playing = true,
    clock = 0,
    previous = 0,
    cycle = 3200,
    hover = null,
    manualAngle = null
  const clamp = (v) => Math.min(1, Math.max(0, v))
  const smooth = (v) => clamp(v) ** 2 * (3 - 2 * clamp(v))
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
  const direction = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0])
  const turn = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t
  function run(on) {
    if (on) manualAngle = null
    playing = on
    $('play').textContent = on ? 'Pause' : 'Play'
  }
  function flag(id, on) {
    $(id).classList.toggle('on', on)
    $(id).setAttribute('aria-pressed', on)
  }
  function load() {
    s = door(floor('stacks'), k(7, 9))
    s.active = $('lead').value
    actor = s.cast[s.active]
    partner = s.cast[actor.id === 'a' ? 'b' : 'a']
    actor.at = origin
    partner.at = k(9, 10)
    paint(s, k(5, 8), 'erase')
    paint(s, shelf, 'shelf')
    paint(s, k(5, 10), 'erase')
    paint(s, k(3, 10), 'chair')
    paint(s, k(3, 8), 'plant')
    paint(s, k(10, 11), 'plant')
  }
  function cache() {
    if (styles) {
      for (const v of views) {
        v.ground = pieceRoom(s, grid, v.canvas.id === 'tilt')
        v.after = mode === 'Throw' ? pieceRoom(next, grid, v.canvas.id === 'tilt') : v.ground
      }
      return
    }
    ground = studyRoom(s, grid)
    after = next === s ? ground : studyRoom(next, grid)
  }
  let pair = 0,
    swapped = false
  function costume(member) {
    if (!pair) return appearance(member.look)
    const seed = (Math.imul(pair, 2654435761) + Object.values(s.cast).indexOf(member) * 1489) >>> 0
    return appearance({ seed })
  }
  if (styles) {
    $('swap').onclick = () => {
      swapped = !swapped
      flag('swap', swapped)
    }
    $('shuffle').onclick = () => {
      pair++
      $('original').hidden = false
      $('shuffle').textContent = 'New pair · ' + pair
    }
    $('original').onclick = () => {
      pair = 0
      $('original').hidden = true
      $('shuffle').textContent = 'New pair'
    }
  }
  function choose(name, to = target) {
    try {
      let result
      if (name === 'Walk') result = move(s, actor.id, to)
      if (name === 'Throw') {
        if (!passable(s, to)) throw Error('Choose open floor for the landing.')
        result = perform(s, transferPlan(s, onFloor(s, shelf)[0], 'throw', to).cmd)
      }
      if (name === 'Pulse') result = perform(s, scenePlan(s, 'Pulse', to, { travel: 'beam' }).cmd)
      next = result?.state ?? s
      act = result?.action
    } catch (error) {
      $('read').textContent = error.message
      return false
    }
    target = to
    mode = name
    cycle = name === 'Walk' ? 1400 + act.path.length * 720 : name === 'Turn' ? 5600 : 3200
    clock = 0
    run(true)
    for (const b of $('moves').children) {
      b.className = b.textContent === name ? 'gold' : ''
      b.setAttribute('aria-pressed', b.textContent === name)
    }
    $('release').disabled = !['Throw', 'Pulse'].includes(name)
    $('hit').disabled = name === 'Turn'
    $('hit').textContent = name === 'Walk' ? 'Arrive' : 'Contact'
    $('read').textContent =
      name === 'Turn'
        ? 'Move the pointer around ' + actor.name + ' to turn. Click to hold a pose.'
        : actor.name +
          '  /  ' +
          (name === 'Walk' ? act.path.length : gap(origin, to, s.width)) * 5 +
          ' ft  /  ' +
          (name === 'Walk' ? 'Walk to' : name === 'Throw' ? 'Land at' : 'Aim at') +
          ' column ' +
          ((to % 19) + 1) +
          ', row ' +
          (Math.floor(to / 19) + 1)
    cache()
    return true
  }
  for (const name of ['Throw', 'Walk', 'Pulse', 'Turn']) {
    const b = document.createElement('button')
    b.textContent = name
    b.onclick = () => {
      if (!choose(name)) choose(name, k(10, 9))
    }
    $('moves').append(b)
  }
  function scrub(t) {
    run(false)
    manualAngle = null
    clock = cycle * t
  }
  $('time').oninput = () => scrub(+$('time').value / 1000)
  $('lead').onchange = () => {
    load()
    choose(mode)
  }
  $('grid').onclick = () => {
    flag('grid', (grid = !grid))
    cache()
  }
  $('detail').onclick = () => {
    flag('detail', (detail = !detail))
    $('detail').textContent = detail ? 'Room view' : 'Close-up'
  }
  $('slow').onclick = () => flag('slow', (slow = !slow))
  $('play').onclick = () => run(!playing)
  $('restart').onclick = () => choose(mode)
  $('release').onclick = () => scrub(0.48)
  $('hit').onclick = () => scrub(mode === 'Walk' ? 0.5 : 0.744)
  for (const v of views) {
    function locate(ev) {
      const r = v.canvas.getBoundingClientRect()
      return [
        v.x + ((ev.clientX - r.left) * 432) / r.width / v.scale,
        v.y + ((ev.clientY - r.top) * 288) / r.height / v.scale,
      ]
    }
    v.canvas.onpointermove = (e) => {
      const pt = locate(e)
      if (mode === 'Turn') {
        if (playing) manualAngle = direction(home, pt)
        return
      }
      hover = k(Math.floor(pt[0] / 48), Math.floor(pt[1] / 48))
    }
    v.canvas.onpointerleave = () => {
      hover = null
      if (playing) manualAngle = null
    }
    v.canvas.onclick = (e) => {
      const pt = locate(e)
      if (mode === 'Turn') {
        manualAngle = direction(home, pt)
        run(false)
        return
      }
      choose(mode, k(Math.floor(pt[0] / 48), Math.floor(pt[1] / 48)))
    }
  }

  function sample(t) {
    const dest = at(target),
      aim = direction(home, dest)
    let facing = 0.94,
      pos = home,
      params = {},
      phase = 'Ready',
      item,
      energy
    const look = costume(actor)
    if (mode === 'Turn') {
      facing = manualAngle ?? 0.94 + Math.PI * 2 * t
      phase = Math.round(((facing * 180) / Math.PI + 360) % 360) + '°'
    } else if (mode === 'Walk') {
      const path = [origin, ...act.path],
        n = path.length - 1
      const returning = t >= 0.5 && t < 1
      if (returning) path.reverse()
      const f = clamp(((t % 0.5) - 0.045) / 0.41) * n
      const j = Math.min(n - 1, Math.floor(f))
      const a = at(path[j]),
        b = at(path[j + 1])
      pos = mix(a, b, f - j)
      facing = direction(a, b)
      params = { step: f * Math.PI * 2, stride: Math.min(1, f * 4, (n - f) * 4) }
      phase = t >= 0.455 && t <= 0.545 ? 'Arrive' : returning ? 'Return' : 'Walk'
    } else {
      const pick = mode === 'Throw'
      const pull = smooth((t - 0.04) / 0.13) * (1 - smooth((t - 0.17) / 0.16))
      const cast = smooth((t - 0.38) / 0.1)
      const relax = smooth((t - 0.51) / 0.2)
      const load = smooth((t - 0.25) / 0.13) * (1 - cast)
      const turnTo = pick ? turn(0.94, Math.PI, smooth(t / 0.14)) : 0.94
      facing = turn(turnTo, aim, smooth((t - (pick ? 0.17 : 0.04)) / (pick ? 0.19 : 0.26)))
      facing = turn(facing, 0.94, smooth((t - 0.77) / 0.19))
      const reach = (pick ? pull : 0) - load * 0.85 + cast * (1 - relax)
      const dx = cast * (1 - relax) * 4 - load * 3
      pos = [home[0] - (pick ? pull * 19 : 0) + Math.cos(aim) * dx, home[1] + Math.sin(aim) * dx]
      params = {
        reach,
        bend: (pick ? pull : 0) + 0.28 * load,
        twist: reach * 0.42,
        lift: -1.7 * (pick ? pull : 0) + load * 0.95,
      }
      phase =
        t < 0.05
          ? 'Ready'
          : t < 0.25 && pick
            ? 'Reach'
            : t < 0.38
              ? 'Wind up'
              : t < 0.48
                ? 'Release'
                : t < 0.72
                  ? 'Travel'
                  : t < 0.84
                    ? 'Contact'
                    : 'Reset'
      if (pick && t >= 0.17) {
        // Sample the physical release pose once, independent of the drawing angle.
        const releasePose = poseFor(look, aim, cycle * 0.48, { reach: 1, twist: 0.42 })
        const release = studyPoint(
          home[0] + 4 * Math.cos(aim),
          home[1] + 4 * Math.sin(aim),
          releasePose,
          releasePose.arms[1].hand,
          0,
        )
        const q = clamp((t - 0.48) / 0.24)
        const lift = releasePose.arms[1].hand[2]
        item = {
          q,
          ground: mix(release, dest, q),
          z: lift * (1 - q) + Math.sin(q * Math.PI) * 23,
          cover: act.object.cover,
        }
      } else if (!pick && t > 0.32 && t < 0.84) energy = clamp((t - 0.48) / 0.24)
    }
    const pose = poseFor(look, facing, clock, params)
    if (item && t < 0.48) {
      const hand = pose.arms[1].hand
      const q = smooth((t - 0.17) / 0.06)
      item.ground = mix(
        styles ? [at(shelf)[0] + 12, at(shelf)[1]] : at(shelf),
        studyPoint(...pos, pose, hand, 0),
        q,
      )
      item.z = hand[2] * q
    }
    return { pos, pose, look, dest, phase, item, energy }
  }

  function draw(v, f, t) {
    const { pos, pose, look, dest, item, energy } = f
    const { ctx: c, tilt } = v
    const { disc, R, seg, ringPx } = pixels(c)
    const zoom = detail ? 2 : 1
    const follow = item
      ? mix(pos, item.ground, smooth((t - 0.49) / 0.25) * (1 - smooth((t - 0.78) / 0.2)))
      : pos
    v.scale = zoom
    v.x = detail ? Math.round(follow[0] - 108) : 120
    v.y = detail ? Math.round(follow[1] - 90) : 300
    c.setTransform(zoom, 0, 0, zoom, -v.x * zoom, -v.y * zoom)
    c.imageSmoothingEnabled = false
    const backdrop = swapped ? views.find((other) => other !== v) : v
    c.drawImage(styles ? (item ? backdrop.after : backdrop.ground) : item ? after : ground, 0, 0)
    if (mode !== 'Turn') {
      const [x, y] = dest
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          R(x + 15 * i - (i > 0 ? 5 : 0), y + 15 * j, 7, 2, '#ffe0a1')
          R(x + 15 * i, y + 15 * j - (j > 0 ? 5 : 0), 2, 7, '#ffe0a1')
        }
      if (hover != null) {
        const [u, w] = at(hover)
        R(u - 23, w - 23, 46, 46, '#e8fff322')
      }
    }
    const spirit = styles && ['F', 'C', 'E2'].includes(v.style)
    function shine(x, y, r, color, strength) {
      c.save()
      c.globalCompositeOperation = 'screen'
      c.globalAlpha = strength
      const g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, color)
      g.addColorStop(1, color + '00')
      R(x - r, y - r, 2 * r, 2 * r, g)
      c.restore()
    }
    if (spirit) {
      const [x, y] = pos
      const strength = mode === 'Turn' ? 0.15 : 0.14 + 0.25 * Math.abs(pose.reach)
      shine(x, y, 38, look.acc, strength)
      if (item && item.q < 1) shine(...item.ground, 32, look.acc, 0.55)
    }
    function person(p, lk, rig, member) {
      const [x, y] = p
      if (styles) return drawPiece(c, x, y, lk, rig, v.style, clock, ranks.get(member.id))
      for (let j = -8; j <= 8; j++) {
        const d = Math.sqrt(64 - j * j) * 1.9
        R(x - d, y + j + 3, Math.round(2 * d), 1, '#130e22a6')
      }
      studyFigure(c, x, y, lk, rig, tilt, clock)
    }
    if (grid) {
      const [u, w] = mode === 'Walk' ? pos : home
      const a = Math.floor(u / 48) * 48,
        b = Math.floor(w / 48) * 48
      R(a, b, 48, 48, '#77ffdb26')
      for (const d of [0, 47]) {
        R(a + d, b, 1, 48, '#76ffe0')
        R(a, b + d, 48, 1, '#76ffe0')
      }
    }
    const other = at(partner.at)
    const observer = costume(partner)
    const standing = poseFor(observer, 2.56, clock)
    const lead = () => person(pos, look, pose, actor),
      extra = () => person(other, observer, standing, partner)
    if (pos[1] > other[1]) {
      extra()
      lead()
    } else {
      lead()
      extra()
    }
    if (item) {
      const [x, y] = item.ground
      disc(x, y + 3, 7, '#17112688')
      const top = y - item.z * tilt
      if (item.q > 0 && item.q < 1) {
        if (spirit) {
          const a = Math.atan2(y - home[1], x - home[0])
          for (let i = -1; i <= 1; i++) {
            const u = x - 6 * i * Math.sin(a),
              w = top + 6 * i * Math.cos(a)
            const d = (i === 0 ? 38 : 26) * Math.sin(Math.PI * item.q)
            seg(u, w, u - Math.cos(a) * d, w - Math.sin(a) * d, look.acc + 'bc', i === 0 ? 4 : 2)
          }
        }
        for (let i = 1; i <= 3; i++) {
          const [u, w] = mix([x, top], home, i * 0.035)
          disc(u, w, 4 - i, '#ffe398a6')
        }
      }
      c.save()
      c.translate(Math.round(x), Math.round(top))
      c.rotate(item.q * Math.PI * 2)
      R(-7, -9, 15, 19, '#181225')
      R(-6, -8, 13, 17, '#ffedc2')
      R(-6, -8, 13, 15, item.cover)
      R(-5, -8, 2, 15, '#893f33')
      R(-1, -5, 6, 3, '#fff1c5')
      c.restore()
    }
    if (energy != null && t < 0.72) {
      const hand = studyPoint(...pos, pose, pose.arms[1].hand, tilt)
      const tip = mix(hand, dest, energy)
      if (spirit) {
        seg(...hand, ...tip, look.acc + '36', 15)
        shine(...tip, 40, look.acc, 0.85)
      }
      seg(...hand, ...tip, look.acc, 6)
      seg(...hand, ...tip, '#fffbd7', 2)
      disc(...tip, 5 + 3 * Math.sin(t * 75), look.acc)
      disc(...tip, 4, '#fff')
    }
    if ((item || energy != null) && t >= 0.72 && t < 0.85) {
      const q = (t - 0.72) / 0.13
      const [x, y] = dest
      if (spirit) {
        shine(x, y, 64, look.acc, 0.95 * (1 - q))
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4,
            r = 13 + q * 22,
            d = (1 - q) * (i % 2 ? 13 : 24)
          seg(
            x + r * Math.cos(a),
            y + r * Math.sin(a),
            x + (r + d) * Math.cos(a),
            y + (r + d) * Math.sin(a),
            look.acc,
            Math.max(1, Math.ceil((1 - q) * 4)),
          )
        }
      }
      for (let i = 0; i < 13; i++) {
        const u = i * 2.4,
          r = 9 + (1 - (1 - q) ** 2) * ((i % 4) + 1) * 6
        disc(x + Math.cos(u) * r, y + Math.sin(u) * r, 2 * (1 - q), i % 2 ? '#ffffdb' : look.acc)
      }
      if (q < 0.6) ringPx(x, y, 11 + q * 25, '#fff0bd')
    }
  }
  function frame(now) {
    if (playing) clock = (clock + Math.min(80, now - previous) * (slow ? 0.25 : 1)) % cycle
    previous = now
    const t = clock / cycle
    const f = sample(t)
    $('time').value = t * 1000
    $('phase').textContent = f.phase
    for (const v of views) draw(v, f, t)
    requestAnimationFrame(frame)
  }
  load()
  // The marks stay in this local study and never enter a game command.
  const ranks = new Map()
  if (styles) {
    const titles = {
      A: 'Pocket miniatures',
      C: 'Minimal spirits',
      D: 'Hooded figures',
      E1: 'Chess',
      E2: 'Shōgi seals',
      F: 'Silhouettes',
      G: 'Masked dolls',
    }
    const presets = [
      ['E1', 'E2', 'Chess & seals'],
      ['D', 'G', 'Hoods & dolls'],
      ['F', 'C', 'Shadows & spirits'],
      ['A', 'C', 'Minis & spirits'],
    ]
    const menu = document.createElement('div')
    menu.id = 'presets'
    document.querySelector('.duo small').remove()
    document.querySelector('.duo h1').replaceWith(menu)
    menu.innerHTML = '<div><small>WEST LIBRARY</small><h1>Figure study</h1></div>'
    const thumbnail = (parent, codes, mark = 'Pawn') => {
      const canvas = document.createElement('canvas')
      canvas.width = 104
      canvas.height = 54
      canvas.setAttribute('aria-hidden', 'true')
      const c = canvas.getContext('2d')
      codes.forEach((code, i) => {
        const lk = appearance(s.cast[i ? 'b' : 'a'].look)
        drawPiece(c, 26 + i * 52, 28, lk, piecePose(lk, i ? 2.3 : 0.86, 250), code, 250, mark)
      })
      parent.prepend(canvas)
    }
    const rankBar = document.createElement('div')
    rankBar.id = 'rankBar'
    rankBar.innerHTML = '<div><strong>Piece marks</strong><div id="subjects"></div></div>'
    document.querySelector('.transport').after(rankBar)
    let selected = partner.id
    const subjects = [actor, partner]
    ranks.set(actor.id, 'Pawn')
    ranks.set(partner.id, 'Knight')
    const updateMarks = () => {
      for (const [i, btn] of [...$('subjects').children].entries()) {
        const member = subjects[i]
        btn.textContent = member.name + ' · ' + ranks.get(member.id)
        flag(btn.id, member.id === selected)
      }
      pieceMarks.forEach((mark) => flag('mark' + mark, mark === ranks.get(selected)))
    }
    for (const member of subjects) {
      const btn = document.createElement('button')
      btn.id = 'member' + member.id
      btn.onclick = () => {
        selected = member.id
        updateMarks()
      }
      $('subjects').append(btn)
    }
    for (const mark of pieceMarks) {
      const b = document.createElement('button')
      b.id = 'mark' + mark
      b.textContent = mark
      b.onclick = () => {
        ranks.set(selected, mark)
        updateMarks()
      }
      thumbnail(b, ['E1', 'E2'], mark)
      rankBar.append(b)
    }
    updateMarks()
    const sync = () => {
      for (const v of views) {
        v.style = v.picker.value
        v.canvas.setAttribute('aria-label', titles[v.style])
        v.picker.previousElementSibling.textContent = v.style
      }
      presets.forEach(([a, b], i) => flag('preset' + i, views[0].style === a && views[1].style === b))
      const marked = views.some((v) => v.style.startsWith('E'))
      rankBar.hidden = !marked
      document.querySelector('.duo .foot').textContent = marked
        ? 'Pick a name, then a mark. Both sets use the same five roles. Marks only change the artwork in this study.'
        : 'Click either room to aim. Use the menus above the rooms to compare any two figures. This study leaves the table untouched.'
    }
    views.forEach((v, i) => {
      const picker = document.createElement('select')
      picker.id = i ? 'rightStyle' : 'leftStyle'
      picker.setAttribute('aria-label', i ? 'Right style' : 'Left style')
      for (const [code, name] of Object.entries(titles)) picker.add(new Option(name, code))
      picker.onchange = sync
      const header = v.canvas.previousElementSibling
      header.replaceChildren(document.createElement('b'), picker)
      v.picker = picker
    })
    presets.forEach(([a, b, name], i) => {
      const btn = document.createElement('button')
      btn.id = 'preset' + i
      btn.textContent = name
      thumbnail(btn, [a, b])
      btn.onclick = () => {
        views[0].picker.value = a
        views[1].picker.value = b
        sync()
      }
      menu.append(btn)
    })
    $('preset0').click()
  }
  choose(mode)
  requestAnimationFrame(frame)
}

async function castingStudy() {
  const { platformArt } = await import('./actors.mjs')
  const { W, H, dark, cast, seats, modes, brush, platform, figure } = platformArt()
  const { min, max } = Math
  function casting() {
    document.title = 'CNS · Platform 04'
    document.body.className = 'casting'
    document.body.innerHTML = `<header><strong><span>▤</span> CNS</strong><b>Cast study</b><nav>
    <a href="/#field" target="_blank" rel="noopener">Field test ↗</a><a href="/#styles" target="_blank" rel="noopener">Figure study ↗</a><a href="/">DM table</a></nav></header>
    <div class="castHead"><div><small>KŌBE &nbsp; / &nbsp; AFTER HOURS</small><h1>Platform 04</h1></div>
    <div id="palettes"></div></div>
    <div class="castBody">
    <div class="castScene">
    <div class="castViewport"><div class="sceneStack"><canvas width="440" height="282" id="platform" aria-label="Platform with fifteen performers. Select a figure or use the cast menu."></canvas><canvas width="1320" height="846" id="castLabels" aria-hidden="true"></canvas></div></div>
    <div class="castControls"><button id="freeze">Pause</button><button id="names" aria-pressed="true" class="on">Names</button>
    <button id="crowd" aria-pressed="false">Whole cast</button><span id="hint">Pick a figure to inspect it</span></div></div>
    <div class="castInfo">
    <div class="castCounter"><small id="role"></small><span id="number"></span></div>
    <div class="castSwitch"><button id="back" aria-label="Previous figure">‹</button><select id="character" aria-label="Selected figure"></select><button id="next" aria-label="Next figure">›</button></div>
    <div class="castMagnifier"><canvas id="focus" width="96" height="72" aria-label="Magnified figure"></canvas></div>
    <div id="gestures"></div>
    <small id="credit"></small><h2 id="moveName"></h2><p id="note"></p>
    <button id="again">↻ &nbsp; Replay gesture</button>
    </div></div>
    <div class="castFoot"><span>15 PERFORMERS &nbsp; / &nbsp; PRIVATE STUDY</span>All appearances are provisional. Only the three student techniques come from the roster.</div>`
    const $ = (id) => document.getElementById(id)
    const canvas = $('platform'),
      c = canvas.getContext('2d'),
      fc = $('focus').getContext('2d')
    const maps = [platform(false), platform(true)]
    // One art pixel must occupy a whole number of physical screen pixels.
    const viewport = document.querySelector('.castViewport'),
      lens = document.querySelector('.castMagnifier')
    function fit() {
      const dpr = window.devicePixelRatio || 1
      for (const [host, frame, w, h] of [
        [viewport, canvas.parentElement, W, H],
        [lens, $('focus'), 96, 72],
      ]) {
        const n = max(1, Math.floor((host.clientWidth * dpr) / w))
        frame.style.width = (w * n) / dpr + 'px'
        frame.style.height = (h * n) / dpr + 'px'
        frame.dataset.scale = n
      }
    }
    const resize = new ResizeObserver(fit)
    resize.observe(viewport)
    resize.observe(lens)
    window.addEventListener('resize', fit)
    fit()
    let index = 0,
      mode = 0,
      time = 0,
      last = 0,
      playing = true,
      crowd = false,
      names = true,
      action = 'Signature',
      hover = -1
    const pressed = (btn, on) => {
      btn.classList.toggle('on', on)
      btn.setAttribute('aria-pressed', on)
    }
    function options(id, values, change) {
      const buttons = values.map((name, i) => {
        const btn = document.createElement('button')
        btn.textContent = name
        $(id).append(btn)
        btn.onclick = () => {
          buttons.forEach((other) => pressed(other, btn === other))
          change(i, name)
        }
        return btn
      })
      return buttons
    }
    function run(on) {
      playing = on
      $('freeze').textContent = on ? 'Pause' : 'Play'
    }
    function play() {
      time = 0
      run(true)
    }
    options('palettes', modes, (i) => {
      mode = i
    })[0].click()
    options('gestures', ['Idle', 'Move', 'Signature'], (i, name) => {
      action = name
      play()
    })[0].click()
    for (const [i, p] of cast.entries()) $('character').add(new Option(p.name, i))
    function select(i) {
      index = (i + cast.length) % cast.length
      const p = cast[index]
      $('role').textContent = p.role
      $('number').textContent = String(index + 1).padStart(2, '0') + ' / ' + cast.length
      $('character').value = index
      $('credit').textContent = p.sourced ? 'Notion technique · trial look' : 'Original example'
      $('moveName').textContent = p.signature
      $('note').textContent = p.note
      if (viewport.scrollWidth > viewport.clientWidth) {
        viewport.scrollLeft = (seats[index][0] * canvas.clientWidth) / W - viewport.clientWidth / 2
      }
    }
    $('character').onchange = (e) => select(+e.target.value)
    $('back').onclick = () => select(index - 1)
    $('next').onclick = () => select(index + 1)
    $('again').onclick = play
    $('freeze').onclick = () => run(!playing)
    $('names').onclick = () => pressed($('names'), (names = !names))
    $('crowd').onclick = () => pressed($('crowd'), (crowd = !crowd))
    function locate(ev) {
      const rect = canvas.getBoundingClientRect()
      const x = ((ev.clientX - rect.left) * W) / rect.width,
        y = ((ev.clientY - rect.top) * H) / rect.height
      let hit = -1,
        best = 33
      seats.forEach(([u, v], i) => {
        const d = Math.hypot(u - x, v - y)
        if (d < best) {
          hit = i
          best = d
        }
      })
      return hit
    }
    canvas.onpointermove = (ev) => {
      hover = locate(ev)
    }
    canvas.onpointerleave = () => (hover = -1)
    canvas.onclick = (ev) => {
      const i = locate(ev)
      if (i >= 0) select(i)
    }
    select(0)
    const b = brush(c)
    const labels = $('castLabels').getContext('2d')
    let previousLabels
    function draw() {
      const bg = maps[mode === 1 ? 1 : 0]
      c.drawImage(bg, 0, 0)
      for (const [i, [x, y]] of seats.entries()) {
        c.save()
        c.translate(x, y)
        const selected = i === index
        if (selected || hover === i) {
          const col = mode === 1 ? '#9a261f' : selected ? '#ffdc8f' : '#a5f3e1'
          for (const d of [-1, 1])
            for (const e of [-1, 1]) {
              const u = d * 23,
                v = e * 20
              b.R(u - (d > 0 ? 5 : 0), v, 6, 1, col)
              b.R(u, v - (e > 0 ? 5 : 0), 1, 6, col)
            }
        }
        figure(c, i, mode, time, selected || crowd ? action : 'Idle')
        c.restore()
      }
      const [x, y] = seats[index]
      fc.drawImage(bg, x - 48, y - 36, 96, 72, 0, 0, 96, 72)
      fc.save()
      fc.translate(48, 36)
      figure(fc, index, mode, time, action)
      fc.restore()
      const key = [index, hover, names].join('/')
      if (key === previousLabels) return
      previousLabels = key
      labels.clearRect(0, 0, W * 3, H * 3)
      labels.font = '600 20px "Segoe UI",sans-serif'
      labels.textAlign = 'center'
      seats.forEach(([x, y], i) => {
        if (!names && hover !== i) return
        const name = cast[i].name,
          w = Math.ceil(labels.measureText(name).width / 2) + 9
        labels.fillStyle = i === index ? '#fed18a' : '#100f20df'
        labels.fillRect(x * 3 - w, y * 3 + 66, w * 2, 30)
        labels.fillStyle = i === index ? dark : '#ffeed9'
        labels.fillText(name, x * 3, y * 3 + 88)
      })
    }
    function frame(now) {
      if (playing) time += min(64, now - last)
      last = now
      draw()
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }

  casting()
}

// Isolated visual rehearsal. The fixed example floor is already revealed.
// Neither the live session nor the player mirror participates.
async function fieldStudy(privateNames) {
  const { fieldStyles, fieldAvatar, fieldCast, platformArt, pixels } = await import('./actors.mjs')
  const { building, door, cell, point, routes, gap, T, passable } = await import('./court.mjs')
  const { blocked } = await import('../core/encounter.mjs')
  const { place } = await import('./objects.mjs')
  const { renderer } = await import('./render.mjs')
  const $ = (id) => document.getElementById(id)
  const { sin, cos, round, floor, max, min, PI, atan2, abs } = Math
  const clamp = (x) => max(0, min(1, x))
  const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
  const lerp = (x, y, u) => x + (y - x) * u
  const angle = (a, b) => atan2(b.y - a.y, b.x - a.x)
  const mix = (a, b, u) => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) })
  const facing = (a, b, q) => a + atan2(sin(b - a), cos(b - a)) * smooth(q)
  const canvas = (w, h) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return c
  }
  let map = { ...building('annex'), cast: {}, props: [] }
  for (const t of map.tiles) if (t.kind === 'door') map = door(map, t.at)
  for (const r of map.rooms) r.label = null
  const W = map.width * T,
    H = map.height * T
  const shelf = cell(11, 3),
    foe = cell(11, 7)
  place(map, 'shelf', shelf, 3)
  const art = platformArt(),
    people = fieldCast()
  if (privateNames)
    people.forEach((p, i) => {
      p.name = privateNames[i]
    })
  const spawns = [
    [4, 4],
    [10, 6],
    [10, 8],
    [9, 8],
    [11, 8],
    [6, 3],
    [13, 2],
    [7, 11],
    [18, 11],
    [16, 7],
    [3, 4],
    [6, 10],
    [19, 3],
  ]
  const initial = people.map((p, i) => ({
    ...p,
    at: cell(...spawns[i]),
    angle: i === 0 ? PI : i === 10 ? 0 : atan2(7 - spawns[i][1], 11 - spawns[i][0]),
  }))
  for (const [id, x, y] of [
    [10, 11, 7],
    [11, 13, 8],
    [12, 18, 2],
    [13, 19, 12],
  ]) {
    initial.push({ name: art.cast[id].name, at: cell(x, y), curse: id })
  }
  const roster = initial.filter((f) => !f.npc && !f.curse)
  const personAt = (actors, k, except) => actors.findIndex((a, i) => a.at === k && i !== except)

  function backdrop(taken, grid) {
    const state = structuredClone(map)
    const bookcase = state.objects.find((o) => o.at === shelf)
    if (taken) {
      bookcase.contents.pop()
      bookcase.count--
    }
    const large = canvas(1, 1)
    renderer(large).draw(0, { state, publicView: true, grid })
    const bg = canvas(W, H),
      g = bg.getContext('2d')
    g.imageSmoothingEnabled = false
    g.drawImage(large, 0, 0, W, H)
    return bg
  }
  const floors = [false, true].map((grid) => [backdrop(false, grid), backdrop(true, grid)])

  const summaries = [
    'Compact · high collar',
    'Longer steps · scarf',
    'Eight-way overhead',
    'Turns with the action',
    'Trailing lights',
    'Face and short jacket',
    'Slim with a bright trim',
    'Pawns and rooks',
  ]
  document.body.className = 'field'
  document.title = 'CNS · Annex field test'
  document.body.innerHTML = `<header><strong><span>▤</span> CNS</strong><b>Field test</b><nav>
 <a href="/#casting" target="_blank" rel="noopener">Cast study ↗</a><a href="/">DM table</a></nav></header>
 <div class="fieldHead"><div><small>KŌBE ANNEX &nbsp; / &nbsp; 22 PX PER SQUARE</small><h1>From conversation to combat</h1></div>
 <div class="fieldTools"><button id="grid" class="on" aria-pressed="true">Grid</button><button id="names" aria-pressed="false">Names</button><button id="near" aria-pressed="false">Close-up</button></div></div>
 <div class="fieldLayout"><div class="fieldLeft">
 <div id="fieldPort"><div id="fieldStack"><canvas id="floor" aria-label="Annex practice floor" width="506" height="330"></canvas><canvas id="tags" aria-hidden="true" width="1518" height="990"></canvas></div></div>
 <div class="fieldStatus"><b id="phase"></b><span id="readout"></span></div>
 <div class="fieldTransport"><button id="run">Pause</button><button id="restart">Replay</button><input id="seek" type="range" min="0" max="16000" step="10" aria-label="Rehearsal time"><button id="slow" aria-pressed="false">0.5×</button></div>
 <div id="beats"></div></div>
 <div class="fieldRack"><small>FIGURE STYLE</small><div id="models"></div>
 <button id="moreModels" aria-expanded="false" aria-controls="models">Show earlier styles</button>
 <label>In combat<select id="change" aria-label="In combat"><option value="stance">Ready stance</option><option value="same">No change</option></select></label>
 <hr><small>TRY THE MAP</small>
 <label>Move<select id="pilot" aria-label="Move student"></select></label>
 <div class="fieldTools"><button id="explore">Explore</button><button id="combat">Combat</button></div>
 <p>Click floor to walk, staff to talk, or a curse to approach and strike. Click a student to take control. Right-click to face a spot. Shift-click to share a square.</p>
 <div class="fieldTools"><button id="book">Throw book</button><button id="reset">Reset</button></div></div></div>
 <div class="fieldNote">Private visual study · 10 roster entries · 3 draft staff · 4 sample curses. All rooms are visible. Movement, strikes and throws here spend nothing and change no live game state.</div>`
  if (privateNames) document.querySelector('header nav').textContent = 'Private roster · offline'
  const screens = fieldStyles.map((name, i) => {
    $('change').add(new Option(name, name))
    const btn = document.createElement('button')
    btn.hidden = i >= 5
    btn.innerHTML =
      '<canvas width="52" height="28" aria-hidden="true"></canvas><span>' +
      name +
      '<small>' +
      summaries[i] +
      '</small></span>'
    $('models').append(btn)
    btn.onclick = () => {
      style = name
      if (current?.combat && fieldStyles.includes($('change').value)) $('change').value = 'stance'
      refresh()
    }
    return btn.firstChild.getContext('2d')
  })
  $('moreModels').onclick = () => {
    const more = $('moreModels')
    const open = more.getAttribute('aria-expanded') !== 'true'
    more.setAttribute('aria-expanded', open)
    more.textContent = open ? 'Hide earlier styles' : 'Show earlier styles'
    for (const s of screens.slice(5)) s.canvas.parentElement.hidden = !open
  }
  roster.forEach((p, i) => $('pilot').add(new Option(p.name, i)))
  const main = $('floor'),
    ctx = main.getContext('2d'),
    { R, kite, seg, disc, ringPx, oval } = art.brush(ctx)
  const tags = $('tags').getContext('2d')
  const screen = $('fieldPort'),
    stack = $('fieldStack')
  function resize() {
    const dpr = devicePixelRatio || 1
    const n = max(1, floor((screen.clientWidth * dpr) / W))
    stack.style.width = (W * n) / dpr + 'px'
    stack.style.height = (H * n) / dpr + 'px'
  }
  new ResizeObserver(resize).observe(screen)
  window.addEventListener('resize', resize)
  resize()
  const stages = [
    ['Talk', 850],
    ['Doorway', 2540],
    ['Crowd', 5860],
    ['Impact', 7340],
    ['Book throw', 13250],
  ]
  let aiming = false,
    playing = true,
    slow = false,
    near = false,
    names = false,
    grid = true,
    style = fieldStyles[0],
    hover = null
  let playhead = 0,
    clock = 0,
    previous = 0,
    manual = null,
    active = 0,
    current,
    routeCache
  const flag = (el, on) => {
    el.classList.toggle('on', on)
    el.setAttribute('aria-pressed', on)
  }
  const refresh = () => {
    for (const [i, s] of screens.entries()) flag(s.canvas.parentElement, style === fieldStyles[i])
    $('run').textContent = playing ? 'Pause' : 'Play'
    $('seek').disabled = !!manual
    $('pilot').value = active
  }
  for (const [id, change] of Object.entries({
    slow: () => (slow = !slow),
    grid: () => (grid = !grid),
    names: () => (names = !names),
    near: () => (near = !near),
  })) {
    $(id).onclick = () => flag($(id), change())
  }
  $('run').onclick = () => {
    playing = !playing
    refresh()
  }
  function seek(value, on = false) {
    aiming = false
    manual = null
    active = 0
    playhead = clock = value
    playing = on
    hover = null
    refresh()
  }
  $('restart').onclick = () => seek(0, true)
  $('seek').oninput = (e) => seek(Number(e.target.value))
  for (const [name, t] of stages) {
    const b = document.createElement('button')
    b.textContent = name
    b.onclick = () => seek(t)
    $('beats').append(b)
  }
  // The preview and manual movement share court.mjs routing and the same pose samples.
  const route = (from, to) => routes(map, { id: 'sample', at: from }).get(to)
  const start = initial[0].at,
    encounter = cell(10, 7),
    library = cell(11, 4)
  const hall = [start, ...route(start, encounter)]
  const records = [encounter, ...route(encounter, library)]
  function step(f, path, q) {
    if (path.length < 2) return
    const progress = clamp(q) * (path.length - 1)
    const i = min(path.length - 2, floor(progress))
    const a = point(path[i]),
      b = point(path[i + 1])
    f.pos = mix(a, b, progress - i)
    f.at = path[round(progress)]
    f.angle = angle(a, b)
    f.stride = sin(progress * PI * 2)
  }
  function strike(f, target, t) {
    f.angle = angle(f.pos, point(target))
    const hit = smooth((t - 0.18) / 0.29) * (1 - smooth((t - 0.5) / 0.34))
    const load = smooth(t / 0.18) * (1 - smooth((t - 0.18) / 0.2))
    f.extend = hit - load * 0.45
    const d = 4 * hit - load * 2
    f.pos.x += cos(f.angle) * d
    f.pos.y += sin(f.angle) * d
    if (t > 0.43 && t < 0.78) f.hit = { at: target, q: (t - 0.43) / 0.35 }
  }
  function toss(f, t, destination = foe) {
    const lift = smooth((t - 0.12) / 0.2),
      release = smooth((t - 0.41) / 0.1)
    const q = clamp((t - 0.49) / 0.31)
    f.angle = facing(-PI / 2, angle(f.pos, point(destination)), (t - 0.21) / 0.22)
    f.extend = sin(lift * PI) + (release - smooth((t - 0.55) / 0.25))
    const palm = { x: f.pos.x + cos(f.angle) * 10, y: f.pos.y + sin(f.angle) * 10 }
    const src = point(shelf)
    if (t > 0.12) {
      f.book = mix(mix(src, palm, lift), point(destination), q)
      f.landing = destination
      f.landed = q >= 1
    }
    if (t > 0.8 && t < 0.96) f.hit = { at: destination, q: (t - 0.8) / 0.16 }
  }
  function frameAt(t) {
    const f = {
      actors: initial,
      index: 0,
      at: start,
      pos: point(start),
      angle: PI,
      combat: false,
      talk: null,
      stage: 0,
    }
    if (t < 2000) {
      f.talk = 10
      f.angle = facing(PI, PI / 2, (t - 1640) / 350)
      f.note = 'Aki faces ' + initial[10].name + ' in the meeting room.'
    } else if (t < 5400) {
      step(f, hall, (t - 2000) / 3400)
      f.stage = 1
      f.note = 'Follow Aki through the open door and along the hall.'
    } else if (t < 8840) {
      f.at = encounter
      f.pos = point(encounter)
      f.angle = 0
      f.combat = true
      f.stage = t < 6650 ? 2 : 3
      f.note =
        t < 6650
          ? 'Aki stands between Avery and Violet, beside Fare Eater.'
          : 'Watch the lead hand and the contact square.'
      if (t >= 6650) strike(f, foe, (t - 6650) / 1400)
    } else {
      f.stage = 4
      if (t < 11100) {
        step(f, records, (t - 8840) / 2260)
        f.note = 'Aki heads into Records.'
      } else {
        f.at = library
        f.pos = point(library)
        f.note =
          t < 12300
            ? 'Aki takes one book from the shelf.'
            : 'The book travels through the doorway. Two remain.'
        toss(f, clamp((t - 11100) / 3420))
      }
    }
    return f
  }

  function control(index = active, reset = false) {
    const f = reset ? frameAt(0) : manual ? manualFrame() : frameAt(playhead)
    const actors = f.actors.map((a) => ({ ...a }))
    actors[f.index].at = f.at
    actors[f.index].angle = f.angle
    manual = {
      actors,
      combat: reset ? false : f.combat,
      job: null,
      note: 'Choose floor, a staff member or a curse.',
      book: reset ? null : f.landing != null ? point(f.landing) : f.book,
    }
    active = index
    aiming = false
    routeCache = null
    hover = null
    playing = true
    refresh()
  }
  $('reset').onclick = () => control(0, true)
  $('pilot').onchange = (e) => control(+e.target.value)
  for (const id of ['explore', 'combat'])
    $(id).onclick = () => {
      if (!manual) control()
      manual.combat = id === 'combat'
    }
  function manualFrame() {
    const actor = manual.actors[active],
      j = manual.job
    const f = {
      actors: manual.actors,
      index: active,
      at: actor.at,
      pos: point(actor.at),
      angle: actor.angle,
      combat: manual.combat,
      note: manual.note,
      book: manual.book,
      landed: !!manual.book,
    }
    if (!j) return f
    const elapsed = clock - j.start
    if (elapsed < j.duration) {
      step(f, j.path, elapsed / j.duration)
      f.note = actor.name + ' is moving.'
      return f
    }
    actor.at = f.at = j.path.at(-1)
    f.pos = point(f.at)
    if (j.path.length > 1) f.angle = angle(point(j.path.at(-2)), f.pos)
    const other = f.actors[j.other],
      u = elapsed - j.duration
    if (j.throwAt != null) {
      toss(f, clamp(u / 2300), j.throwAt)
      f.note =
        u < 1150
          ? 'Taking a book in Records.'
          : u < 1900
            ? 'Watch the landing square.'
            : 'Two books remain. Reset to try another throw.'
    } else if (other) {
      f.angle = angle(f.pos, point(other.at))
      if (other.npc) {
        f.talk = j.other
        other.angle = f.angle + PI
        f.note = actor.name + ' is speaking with ' + other.name + '.'
      } else if (other.curse) {
        if (u < 1350) strike(f, other.at, u / 1350)
        f.note = actor.name + ' faces ' + other.name + ' at close range.'
      }
    } else f.note = actor.name + ' arrived. Click another square to continue.'
    actor.angle = f.angle
    return f
  }
  function pathsFrom(at) {
    if (routeCache?.from !== at) routeCache = { from: at, paths: routes(map, { id: 'preview', at }) }
    return routeCache.paths
  }
  $('book').onclick = () => {
    if (!aiming) control()
    aiming = !aiming
    manual.note = aiming
      ? 'Choose a clear spot in sight of the Records doorway. The student will walk to the shelf.'
      : 'Choose floor, a staff member or a curse.'
  }
  function direct(k, share) {
    if (aiming) {
      if (!passable(map, k) || blocked(map, library, k)) {
        manual.note = 'Blocked from Records. Pick floor inside or directly along the door line.'
        return
      }
      aiming = false
      const from = manual.actors[active].at,
        path = [from, ...route(from, library)]
      manual.job = { path, start: clock, duration: (path.length - 1) * 230, throwAt: k }
      playing = true
      refresh()
      return
    }
    control()
    const other = personAt(manual.actors, k, active)
    if (!share && other >= 0 && other < roster.length) {
      control(other)
      return
    }
    const actor = manual.actors[active]
    const paths = pathsFrom(actor.at)
    let target = k
    if (!share && other >= 0) {
      const choices = [...paths.keys()].filter((u) => gap(u, k, map.width) === 1 && !blocked(map, u, k, true))
      target = choices.find((u) => personAt(manual.actors, u, active) < 0) ?? choices[0]
      if (manual.actors[other].curse) manual.combat = true
    }
    if (!paths.has(target)) {
      manual.note = 'That square is blocked. Pick open floor.'
      return
    }
    const path = [actor.at, ...paths.get(target)]
    manual.job = { start: clock, path, other: share ? -1 : other, duration: (path.length - 1) * 230 }
  }
  let camera = { x: 0, y: 0, z: 1 }
  function locate(e) {
    const r = main.getBoundingClientRect()
    return cell(
      floor((camera.x + ((e.clientX - r.left) * W) / r.width / camera.z) / T),
      floor((camera.y + ((e.clientY - r.top) * H) / r.height / camera.z) / T),
    )
  }
  main.onpointermove = (e) => (hover = locate(e))
  main.onpointerleave = () => (hover = null)
  main.onclick = (e) => direct(locate(e), e.shiftKey)
  main.oncontextmenu = (e) => {
    e.preventDefault()
    const at = locate(e)
    control()
    const a = manual.actors[active]
    a.angle = angle(point(a.at), point(at))
    manual.note = a.name + ' turned in place.'
  }
  const scratch = canvas(64, 64),
    sc = scratch.getContext('2d')
  function creature(id, t, impact) {
    sc.clearRect(0, 0, 64, 64)
    sc.save()
    sc.translate(32, 32)
    art.figure(sc, id, 0, t, 'Idle')
    sc.restore()
    const d = id === 12 ? 52 : id === 13 ? 44 : id === 10 ? 40 : 36
    ctx.save()
    ctx.translate(round(2 * impact), 0)
    ctx.drawImage(scratch, -d / 2, -d / 2, d, d)
    ctx.restore()
  }
  function corners(x, y, r, col) {
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        R(x + r * i - (i > 0 ? 4 : 0), y + r * j, 5, 1, col)
        R(x + r * i, y + r * j - (j > 0 ? 4 : 0), 1, 5, col)
      }
  }
  function styleFor(base, combat) {
    const val = $('change').value
    return combat && fieldStyles.includes(val) ? val : base
  }

  function paint(f) {
    const val = $('change').value,
      model = styleFor(style, f.combat)
    const ready = Number(f.combat && val !== 'same')
    const showTime = clock
    const person = f.actors[f.index]
    const body = (g, p, name, angle, lead) =>
      fieldAvatar(g, p, name, angle, showTime, {
        stride: lead ? f.stride : 0,
        extend: lead ? f.extend : 0,
        ready: p.npc ? 0 : ready,
      })
    for (const [i, s] of screens.entries()) {
      s.clearRect(0, 0, 52, 28)
      for (let j = 0; j < 2; j++) {
        s.save()
        s.translate(13 + 26 * j, 14)
        body(s, j ? people[10] : person, fieldStyles[i], j ? PI : f.angle, !j)
        s.restore()
      }
    }
    const z = near ? 2 : 1
    const cx = near ? min(W - W / z, max(0, round(f.pos.x - W / 4))) : 0
    const cy = near ? min(H - H / z, max(0, round(f.pos.y - H / 4))) : 0
    camera = { x: cx, y: cy, z }
    ctx.setTransform(z, 0, 0, z, -cx * z, -cy * z)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(floors[+grid][Number(!!f.book)], 0, 0)
    tags.clearRect(0, 0, W * 3, H * 3)
    const coords = f.actors.map((a, i) => (i === f.index ? f.pos : point(a.at)))
    const cells = f.actors.map((a, i) => (i === f.index ? f.at : a.at))
    const nearby = hover == null ? -1 : cells.indexOf(hover)
    if (hover != null) {
      const { x, y } = point(hover)
      if (aiming) {
        const src = point(library)
        seg(src.x, src.y, x, y, blocked(map, library, hover) ? '#ff746d99' : '#ffdf9899')
      } else if (nearby === -1 && passable(map, hover))
        for (const k of pathsFrom(f.at).get(hover) ?? []) {
          const p = point(k)
          disc(p.x, p.y, 1.5, '#b9ffdb')
        }
      corners(x, y, 10, nearby >= 0 || passable(map, hover) ? '#b1ffdf' : '#ff8378')
    }
    const here = point(f.at)

    if (f.combat) {
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const k = f.at + j * map.width + i
          if ((i || j) && passable(map, k) && !blocked(map, f.at, k, true)) {
            const { x, y } = point(k)
            R(x - 10, y - 10, 21, 21, '#ffc86c1b')
            R(x - 1, y + 8, 3, 1, '#ffe2a6b2')
          }
        }
    }
    const drawOne = (i) => {
      const a = f.actors[i],
        p = coords[i],
        lead = i === f.index
      ctx.save()
      ctx.translate(round(p.x), round(p.y))
      if (a.curse) {
        creature(a.curse, showTime, f.hit?.at === a.at ? sin(f.hit.q * PI) : 0)
      } else {
        const dir = lead ? f.angle : i === f.talk ? angle(p, f.pos) : a.angle
        body(ctx, a, model, dir, lead)
        if (lead) {
          const u = round(10 * cos(dir)),
            v = round(10 * sin(dir))
          diamondMark(u, v)
        }
      }
      ctx.restore()
    }
    function diamondMark(u, v) {
      kite(u, v, 2, '#201a20')
      kite(u, v, 1, '#fff3a6')
    }
    for (let i = 0; i < f.actors.length; i++) if (i !== f.index) drawOne(i)
    drawOne(f.index)
    corners(here.x, here.y, 10, '#fff0a3')
    for (const tile of new Set(cells)) {
      const overlap = cells.filter((k) => k === tile).length
      if (overlap < 2) continue
      const anchor = point(tile)
      const x = anchor.x + 7,
        y = anchor.y - 8
      R(x - 4, y - 4, 9, 9, '#ffd384')
      tags.fillStyle = '#130f20'
      tags.font = 'bold ' + 19 * z + 'px Consolas'
      tags.textAlign = 'center'
      tags.fillText(String(overlap), (x - cx) * 3 * z, (y - cy + 2) * 3 * z)
    }
    if (f.talk != null) {
      const { x, y } = coords[f.talk]
      R(x - 8, y - 21, 17, 10, '#161329')
      R(x - 7, y - 20, 15, 8, '#fff1cf')
      R(x - 1, y - 12, 3, 2, '#fff1cf')
      for (let j = -1; j <= 1; j++)
        R(x + j * 4 - 1, y - 17, 2, 2, j === (floor(showTime / 300) % 3) - 1 ? '#c0573f' : '#211629')
    }
    if (f.book) {
      const occupied = f.landed && coords.some((p) => abs(p.x - f.book.x) < 10 && abs(p.y - f.book.y) < 10)
      const x = round(f.book.x) + (occupied ? 7 : 0),
        y = round(f.book.y) + (occupied ? 6 : 0)
      R(x - 3, y - 4, 7, 9, '#1b1724')
      R(x - 2, y - 3, 5, 7, '#fff1c9')
      R(x - 2, y - 3, 5, 6, '#d3a24c')
      R(x - 1, y - 2, 3, 1, '#fff1c9')
    }
    if (f.hit) {
      const { x, y } = point(f.hit.at),
        q = f.hit.q
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4,
          d = 5 + 9 * q
        seg(
          x + cos(a) * d,
          y + sin(a) * d,
          x + cos(a) * (d + 6 * (1 - q)),
          y + sin(a) * (d + 6 * (1 - q)),
          i % 2 ? '#ffbd5e' : '#fffae7',
          2,
        )
      }
      if (q < 0.3) ringPx(x, y, round(4 + q * 18), '#fff6cf')
    }
    const labels = []
    for (let i = 0; i < cells.length; i++) {
      if (!names && cells[i] !== hover) continue
      if (cells.indexOf(cells[i]) !== i) continue
      const ids = cells.flatMap((k, j) => (k === cells[i] ? [j] : []))
      const label = ids.map((j) => f.actors[j].name).join(' + ')
      const { x, y } = coords[i]
      const tx = (x - cx) * 3 * z,
        ty = (y - cy) * 3 * z
      if (tx < 0 || ty < 0 || tx >= W * 3 || ty >= H * 3) continue
      tags.font = '600 19px "Segoe UI",sans-serif'
      const w = round(tags.measureText(label).width / 2) + 8
      let u, v
      const clear = (x, y) =>
        !labels.some((m) => abs(m.x - x) < m.w + w + 2 && abs(m.y - y) < 29) &&
        !coords.some(
          (p, j) =>
            abs((p.x - cx) * 3 * z - x) < w + 30 * z &&
            abs((p.y - cy) * 3 * z - y - 13) < (j === f.talk ? 62 : 30) * z + 13,
        )
      // Reserve the whole cell, then route captions to the nearest clear margin.
      findPosition: for (let distance = 0; distance < 7; distance++) {
        for (const [dx, dy] of [
          [0, 32 * z],
          [0, -32 * z - 26],
          [w + 32 * z, -13],
          [-w - 32 * z, -13],
        ]) {
          const a = max(w, min(tx + dx + Math.sign(dx) * distance * 31 * z, W * 3 - w))
          const b = ty + dy + (dx ? 0 : Math.sign(dy) * distance * 31 * z)
          if (b < 0 || b > H * 3 - 26 || !clear(a, b)) continue
          u = a
          v = b
          break findPosition
        }
      }
      if (v === undefined) continue
      if (abs(v + 13 - ty) > 50 * z || abs(u - tx) > w + 31 * z) {
        const theta = atan2(v + 13 - ty, u - tx)
        tags.strokeStyle = '#fff4cf8a'
        tags.lineWidth = 1.5
        tags.beginPath()
        tags.moveTo(tx + 27 * z * cos(theta), ty + 27 * z * sin(theta))
        tags.lineTo(u, v + 13)
        tags.stroke()
      }
      labels.push({ x: u, y: v, w })
      tags.fillStyle = ids.includes(f.index) ? '#ffda90' : '#0c0b19ea'
      tags.fillRect(u - w, v, 2 * w, 26)
      tags.textAlign = 'center'
      tags.fillStyle = ids.includes(f.index) ? '#22172a' : '#fff8db'
      tags.fillText(label, u, v + 20)
    }
    $('book').disabled = !!f.book || !!manual?.job?.throwAt
    const bookText = aiming ? 'Cancel throw' : 'Throw book'
    if ($('book').textContent !== bookText) $('book').textContent = bookText
    flag($('book'), aiming)
    const phase = (f.combat ? 'Combat' : 'Explore') + ' · ' + model
    if ($('phase').textContent !== phase) $('phase').textContent = phase
    const note =
      !aiming && nearby >= 0
        ? cells.flatMap((k, i) => (k === hover ? [f.actors[i].name] : [])).join(' + ')
        : f.note
    if ($('readout').textContent !== note) $('readout').textContent = note
    for (const id of ['combat', 'explore']) flag($(id), f.combat === (id === 'combat'))
    ;[...$('beats').children].forEach((b, i) => flag(b, !manual && i === f.stage))
  }
  function loop(now) {
    const dt = min(70, now - previous) * (slow ? 0.5 : 1)
    previous = now
    if (playing) {
      clock += dt
      if (!manual) playhead = clock = clock % 16000
    }
    current = manual ? manualFrame() : frameAt(playhead)
    $('seek').value = playhead
    paint(current)
    if (screen.scrollWidth > screen.clientWidth && playing && !manual && !near) {
      screen.scrollLeft = (current.pos.x * main.clientWidth) / W - screen.clientWidth / 2
    }
    requestAnimationFrame(loop)
  }
  refresh()
  requestAnimationFrame(loop)
}

async function domainStudy() {
  const { renderer } = await import('./render.mjs')
  const { floor } = await import('./fight.mjs')
  const { interior } = await import('./locations.mjs')
  const { transferParty } = await import('./world.mjs')
  const { reveal, door } = await import('./court.mjs')
  const { perceive } = await import('./seats.mjs')
  const { createDomain } = await import('./domain.mjs')

  document.title = 'CNS · Domain Expansion Study'
  document.body.className = 'lab'
  document.body.innerHTML = `<header><strong><span>▤</span> CNS</strong><b>Domain Expansion Study</b><nav><a href="/">Open table</a></nav></header>
  <div class="tests"><small>INCOMPLETE · COMPLETE · OPEN-BARRIER · EXTERIOR SHELL</small>
  <h1>Domain Expansions in 2.5D</h1>
  <div class="controls">
    <select id="dPreset" aria-label="Technique"><option value="fire">Phlogiston · Kiln of Ashes</option><option value="pitch">Black Pitch · Mire of Unending Pitch</option></select>
    <select id="dForm" aria-label="Form"><option value="incomplete">Incomplete (Room-flooding)</option><option value="complete" selected>Complete (Inner World)</option><option value="open">Open-Barrier (Shrine / Sigil)</option><option value="outside">Complete (Exterior Barrier Shell)</option></select>
    <select id="dQuality" aria-label="Quality"><option value="high">High Quality</option><option value="low">Low Quality</option></select>
    <button id="dUnfold" type="button" class="gold">Replay Unfold</button>
    <button id="dReset" type="button">Reset Orbit</button>
  </div>
  <div class="compare"><section class="large"><canvas width="1232" height="792"></canvas><h2 id="dTitle"></h2><p id="dNote">Right-drag or drag to orbit · Scroll to zoom</p></section></div>
  </div>`

  const map = interior({ id: 'domain-study-clinic', type: 'clinic', name: 'Harbor Clinic' })
  for (let i = 0; i < map.rooms.length; i++) reveal(map, i)
  const doorAt = map.tiles.find((t) => t.kind === 'door' && t.leads === 1 && t.solid).at
  const hallFloor = doorAt + map.width
  const recFloor = doorAt - map.width
  let state = perceive(transferParty(floor(), map, { a: hallFloor, b: recFloor }).to)
  state = door(state, doorAt)

  const $ = (id) => document.getElementById(id)
  const canvas = document.querySelector('canvas')
  const view = renderer(canvas)
  let az = -26,
    el = 46,
    zoomScale = 1,
    unfoldStart = 0,
    drag = null

  const updateMeta = () => {
    const p = $('dPreset').value,
      f = $('dForm').value
    $('dTitle').textContent = (p === 'fire' ? 'Kiln of Ashes' : 'Mire of Unending Pitch') + ' · ' + f.toUpperCase()
  }
  updateMeta()
  $('dPreset').onchange = $('dForm').onchange = () => {
    unfoldStart = performance.now()
    updateMeta()
  }
  $('dUnfold').onclick = () => (unfoldStart = performance.now())
  $('dReset').onclick = () => {
    az = -26
    el = 46
    zoomScale = 1
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, az, el }
  }
  canvas.onpointermove = (e) => {
    if (!drag) return
    az = drag.az + (e.clientX - drag.x) * 0.45
    el = Math.max(28, Math.min(72, drag.el + (e.clientY - drag.y) * 0.3))
  }
  canvas.onpointerup = canvas.onpointercancel = () => (drag = null)
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      zoomScale = Math.max(0.85, Math.min(2.4, zoomScale * (e.deltaY < 0 ? 1.1 : 0.91)))
    },
    { passive: false },
  )

  function loop(now) {
    const formRaw = $('dForm').value
    const domainOutside = formRaw === 'outside'
    const form = domainOutside ? 'complete' : formRaw
    const phase = unfoldStart ? Math.min(1, (now - unfoldStart) / 1100) : 1
    if (phase >= 1) unfoldStart = 0
    const caster = $('dPreset').value === 'fire' ? 'a' : 'b'
    const domain = createDomain($('dPreset').value, { caster, form, phase })
    view.draw(now, {
      state,
      viewMode: 'angle',
      camOpts: { az, el, zoomScale },
      quality: $('dQuality').value,
      domain,
      domainOutside,
    })
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
