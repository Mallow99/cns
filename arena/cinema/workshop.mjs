import { assets, prop, rooms, dimensions, validateEnvironment, swatches } from '../scenery.mjs'
import { drawProp, layer, interior } from './scenery.mjs'
import { backdrop } from './sets.mjs'
import { stage } from './stage.mjs'
import { perform } from './perform.mjs'
import { compile } from './timeline.mjs'
import { stamps, stamp } from './stamps.mjs'

const $ = (id) => document.getElementById(id),
  copy = structuredClone
const bases = ['interior', 'roof', 'street', 'platform']
const storageKey = 'cns.scenery.v1'
const blank = () => Array(16).fill('................')
const empty = () => ({ name: 'New room', theme: 'amber', props: [] })
const clamp = (n, a, b) => Math.max(a, Math.min(n, b))
function status(text, bad = false) {
  $('workStatus').textContent = text
  $('workStatus').classList.toggle('notice', bad)
}
function verify(data) {
  if (data?.type === 'prop') {
    validateEnvironment({ ...empty(), props: [data.prop] })
  } else if (data?.type === 'set' && bases.includes(data.set)) {
    validateEnvironment(data.environment)
  } else throw Error('Choose an exported set or prop JSON file.')
  return data
}
function exportRecord(record) {
  const name = record.type === 'set' ? record.environment.name : record.prop.name
  const a = document.createElement('a')
  a.download = (name || record.type).toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.' + record.type + '.json'
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(verify(record), null, 2)], { type: 'application/json' }),
  )
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}
export function workshop(createCanvas, apply) {
  const modal = $('workshop'),
    canvas = $('stageEdit'),
    ctx = canvas.getContext('2d')
  const tile = createCanvas(400, 225),
    brush = stage(tile, createCanvas)
  let draft,
    selection,
    shot,
    drag,
    history = [],
    library = [],
    drawing,
    offset = 0
  const env = () => draft.environment,
    selected = () => env().props.find((p) => p.id === selection)
  function remember() {
    history.push({ draft: copy(draft), selection, offset })
    if (history.length > 50) history.shift()
    $('undoSet').disabled = false
  }
  function render() {
    const c = brush.c
    brush.begin(shot.f)
    c.save()
    c.translate(-offset, 0)
    if (draft.set === 'interior') interior(c, 200 + offset, env().theme)
    else backdrop(brush, draft.set, { ...shot, cx: 200 + offset, fx: [] })
    layer(c, env())
    if ($('showCast').checked)
      for (const a of Object.values(shot.actors).sort((a, b) => a.y - b.y)) perform(brush, a, shot.f)
    layer(c, env(), true)
    c.restore()
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(tile, 0, 0, 800, 450)
    if ($('snapSet').checked) {
      ctx.fillStyle = '#ebecff29'
      for (let x = 0; x < 800; x += 20) ctx.fillRect(x, 0, 1, 450)
      for (let y = 0; y < 450; y += 20) ctx.fillRect(0, y, 800, 1)
    }
    const p = selected()
    if (p) {
      const [w, h] = dimensions(p)
      ctx.strokeStyle = '#151323'
      ctx.lineWidth = 4
      const outline = () => ctx.strokeRect((p.x - offset) * 2 - w - 4, (p.y - h) * 2 - 4, w * 2 + 8, h * 2 + 8)
      outline()
      ctx.strokeStyle = '#73ffeb'
      ctx.lineWidth = 2
      outline()
      ctx.fillStyle = '#73ffeb'
      ctx.fillRect((p.x - offset) * 2 - 4, p.y * 2, 8, 8)
      $('propX').value = p.x
      $('propY').value = p.y
    }
    $('setReadout').textContent = env().props.length + ' props  ·  x ' + offset + ' to ' + (offset + 400)
  }
  function refresh() {
    $('setName').value = env().name
    $('setBase').value = draft.set
    $('setTheme').value = env().theme
    $('viewOffset').value = offset
    $('undoSet').disabled = !history.length
    const p = selected()
    $('propList').replaceChildren(
      new Option('Select a prop…', ''),
      ...env().props.map((q) => new Option((q.name ?? assets[q.kind][0]) + '  ·  ' + q.id, q.id)),
    )
    $('propList').value = p?.id ?? ''
    $('propId').textContent = p?.id ?? ''
    $('propFields').hidden = !p
    if (p) {
      $('propName').value = p.name ?? assets[p.kind][0]
      $('propColor').hidden = p.kind === 'pixel' || p.kind === 'window'
      $('propColor').value = p.tint ?? assets[p.kind][4]
      $('propFlip').checked = !!p.flip
      $('propFront').checked = !!p.front
      $('propSize').value = p.size ?? (p.kind === 'pixel' ? 2 : 1)
      $('shelfControls').hidden = p.kind !== 'shelf'
      $('doorControls').hidden = p.kind !== 'door'
      $('editDrawing').hidden = p.kind !== 'pixel'
      $('bookCount').value = p.count ?? 3
      $('doorOpen').checked = !!p.open
    }
    render()
  }
  function card(p, add) {
    const button = document.createElement('button'),
      thumb = createCanvas(58, 50)
    const [w, h] = dimensions(p),
      zoom = Math.min(50 / w, 43 / h, 2)
    const c = thumb.getContext('2d')
    c.translate(29, 25 + (h * zoom) / 2)
    c.scale(zoom, zoom)
    drawProp(c, { ...p, x: 0, y: 0 }, 'amber', true)
    button.append(thumb, p.name ?? assets[p.kind][0])
    button.onclick = add
    return button
  }
  function shelf() {
    $('roomChoice').replaceChildren(
      new Option('Load a set…', ''),
      new Option('Blank room', 'blank'),
      ...rooms.map((room, i) => new Option(room.name, 'r' + i)),
    )
    $('library').replaceChildren()
    library.forEach((item, i) => {
      if (item.type === 'set') $('roomChoice').add(new Option('Saved · ' + item.environment.name, 's' + i))
      else $('library').append(card(item.prop, () => place(item.prop)))
    })
    $('libraryHint').hidden = !!$('library').childElementCount
  }
  function save(record) {
    try {
      verify(record)
      const next = [...library, copy(record)]
      localStorage.setItem(storageKey, JSON.stringify(next))
      library = next
      shelf()
      status(record.type === 'set' ? 'Saved in Load a set.' : 'Saved in My props.')
    } catch {
      status('Browser storage unavailable. Use Export for a file copy.', true)
    }
  }
  function replace(data) {
    remember()
    draft = copy(verify(data))
    selection = null
    offset = 0
    refresh()
    status('Loaded ' + env().name + '. Undo restores the previous layout.')
  }
  function place(template, duplicate = false) {
    if (drawing) return status('Finish your drawing first.', true)
    if (env().props.length >= 96) return status('This set has reached 96 props.', true)
    const p = copy(template)
    let i = 1
    while (env().props.some((a) => a.id === p.kind + '-' + i)) i++
    p.id = p.kind + '-' + i
    p.x = clamp(duplicate ? p.x + 20 : offset + 200, -1800, 1800)
    if (!duplicate) p.y = clamp(p.y, 20, 220)
    remember()
    env().props.push(p)
    selection = p.id
    refresh()
    status('Drag to place. Arrow keys move one pixel.')
  }
  for (const kind of Object.keys(assets).filter((k) => k !== 'pixel')) {
    const p = prop(kind, 200, kind)
    $('parts').append(card(p, () => place(p)))
  }
  $('roomChoice').onchange = (e) => {
    const v = e.target.value
    if (!v) return
    if (v.startsWith('s')) replace(library[Number(v.slice(1))])
    else
      replace({
        type: 'set',
        set: 'interior',
        environment: v === 'blank' ? empty() : rooms[Number(v.slice(1))],
      })
    e.target.value = ''
  }
  $('propList').onchange = (e) => {
    selection = e.target.value
    const p = selected()
    if (p && (p.x < offset || p.x > offset + 400))
      offset = clamp(Math.round((p.x - 200) / 20) * 20, -1600, 1600)
    refresh()
  }
  $('undoSet').onclick = () => {
    if (!history.length) return
    ;({ draft, selection, offset } = history.pop())
    refresh()
    status('Last change undone.')
  }
  for (const [key, fn] of Object.entries({
    setName: (v) => (env().name = v.trim() || 'Untitled set'),
    setTheme: (v) => (env().theme = v),
    setBase: (v) => (draft.set = v),
    propName: (v) => (selected().name = v.trim() || assets[selected().kind][0]),
    propColor: (v) => (selected().tint = v),
    propX: (v) => (selected().x = clamp(Math.round(+v), -1800, 1800)),
    propY: (v) => (selected().y = clamp(Math.round(+v), -300, 500)),
    propSize: (v) => (selected().size = clamp(+v, 0.25, 6)),
    propFlip: (v) => (selected().flip = v),
    propFront: (v) => (selected().front = v),
    bookCount: (v) => (selected().count = clamp(Math.round(+v), 0, 12)),
    doorOpen: (v) => (selected().open = v),
  })) {
    $(key).onchange = (e) => {
      remember()
      fn(e.target.type === 'checkbox' ? e.target.checked : e.target.value)
      refresh()
      status('Editing ' + env().name)
    }
  }
  $('showCast').onchange = $('snapSet').onchange = render
  $('viewOffset').oninput = (e) => {
    offset = +e.target.value
    render()
  }
  $('centerSet').onclick = () => {
    offset = 0
    refresh()
  }
  $('duplicateProp').onclick = () => place(selected(), true)
  $('removeProp').onclick = () => {
    remember()
    env().props = env().props.filter((p) => p.id !== selection)
    selection = null
    refresh()
  }
  $('keepProp').onclick = () => save({ type: 'prop', prop: selected() })
  $('exportProp').onclick = () => exportRecord({ type: 'prop', prop: selected() })
  $('saveSet').onclick = () => save(draft)
  $('exportSet').onclick = () => exportRecord(draft)
  $('readSet').onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    try {
      if (file.size > 500000) throw Error('Choose a JSON file under 500 kB.')
      const item = verify(JSON.parse(await file.text()))
      if (!modal.open) return
      if (item.type === 'set') replace(item)
      else place(item.prop)
    } catch (err) {
      status(err.message, true)
    } finally {
      e.target.value = ''
    }
  }
  function coords(el, e, width, height) {
    const box = el.getBoundingClientRect()
    return [((e.clientX - box.left) * width) / box.width, ((e.clientY - box.top) * height) / box.height]
  }
  function shift(x, y) {
    const p = selected(),
      unit = $('snapSet').checked ? 10 : 1
    p.x = clamp(Math.round(x / unit) * unit, -1800, 1800)
    p.y = clamp(Math.round(y / unit) * unit, -300, 500)
    render()
  }
  canvas.onpointerdown = (e) => {
    if (drawing || e.button !== 0) return
    const [u, y] = coords(canvas, e, 400, 225),
      x = u + offset
    const p = [...env().props]
      .sort((a, b) => Number(!!a.front) - Number(!!b.front))
      .reverse()
      .find((q) => {
        const [w, h] = dimensions(q)
        return Math.abs(x - q.x) <= w / 2 + 1 && y >= q.y - h - 1 && y <= q.y + 1
      })
    selection = p?.id
    refresh()
    if (!p) return
    canvas.setPointerCapture(e.pointerId)
    drag = { dx: x - p.x, dy: y - p.y, moved: false }
  }
  canvas.onpointermove = (e) => {
    if (!drag || !canvas.hasPointerCapture(e.pointerId)) return
    if (!drag.moved) {
      remember()
      drag.moved = true
    }
    const [x, y] = coords(canvas, e, 400, 225)
    shift(x + offset - drag.dx, y - drag.dy)
  }
  canvas.onlostpointercapture = () => {
    drag = null
  }
  modal.addEventListener('keydown', (e) => {
    if (drawing || e.target.matches('input,select,textarea') || !selected()) return
    const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (!delta) return
    e.preventDefault()
    if (!e.repeat) remember()
    const p = selected(),
      unit = $('snapSet').checked || e.shiftKey ? 10 : 1
    shift(p.x + delta[0] * unit, p.y + delta[1] * unit)
  })
  const grid = $('drawGrid'),
    gc = grid.getContext('2d')
  let stroke
  function showDrawing() {
    const { pixels, palette, active } = drawing
    $('inkColor').value = palette[active]
    $('erase').setAttribute('aria-pressed', String(drawing.erase))
    $('undoDrawing').disabled = !drawing.history.length
    for (let i = 0; i < 256; i++) {
      const x = i % 16,
        y = Math.floor(i / 16),
        v = pixels[y][x]
      gc.fillStyle = v === '.' ? ((x + y) % 2 ? '#252334' : '#343146') : palette[parseInt(v, 16)]
      gc.fillRect(x * 16, y * 16, 16, 16)
    }
    for (const [i, el] of [...$('swatches').children].entries()) {
      el.style.background = palette[i]
      el.setAttribute('aria-pressed', String(!drawing.erase && i === active))
    }
  }
  function penMode(on) {
    $('inspectProp').hidden = on
    $('drawPanel').hidden = !on
    $('undoSet').disabled = on || !history.length
    for (const id of ['roomChoice', 'readSet', 'newDrawing', 'saveSet', 'exportSet', 'commitSet'])
      $(id).disabled = on
    if (!on) {
      drawing = null
      stroke = null
    }
  }
  function begin(p, edit = !!p) {
    drawing = {
      edit,
      active: 6,
      pixels: copy(p?.pixels ?? blank()),
      palette: copy(p?.palette ?? swatches),
      history: [],
    }
    $('drawingName').value = p?.name ?? 'New prop'
    penMode(true)
    showDrawing()
    status('Pick a color and draw. Changing a swatch recolors every pixel using it.')
  }
  for (const name of Object.keys(stamps)) {
    const p = prop('pixel', 200, 'drawing', { name, pixels: stamp(name) })
    const b = card(p, () => {
      if (!drawing) begin(p, false)
    })
    b.querySelector('canvas').style.cssText = 'width:30px;height:26px'
    $('stamps').append(b)
  }
  for (let i = 0; i < 16; i++) {
    const button = document.createElement('button')
    button.setAttribute('aria-label', 'Color ' + (i + 1))
    button.onclick = () => {
      drawing.active = i
      drawing.erase = false
      showDrawing()
    }
    $('swatches').append(button)
  }
  function snapshot() {
    drawing.history.push({ pixels: [...drawing.pixels], palette: [...drawing.palette] })
    if (drawing.history.length > 64) drawing.history.shift()
  }
  function paint(e) {
    const [x, y] = coords(grid, e, 16, 16).map((v) => clamp(Math.floor(v), 0, 15))
    const [ax, ay] = stroke ?? [x, y],
      len = Math.max(1, Math.abs(ax - x), Math.abs(ay - y))
    for (let j = 0; j <= len; j++) {
      const a = Math.round(ax + ((x - ax) * j) / len),
        b = Math.round(ay + ((y - ay) * j) / len),
        row = drawing.pixels[b]
      drawing.pixels[b] =
        row.slice(0, a) + (drawing.erase ? '.' : drawing.active.toString(16)) + row.slice(a + 1)
    }
    stroke = [x, y]
    showDrawing()
  }
  grid.onpointerdown = (e) => {
    if (e.button !== 0) return
    grid.setPointerCapture(e.pointerId)
    stroke = null
    snapshot()
    paint(e)
  }
  grid.onpointermove = (e) => {
    if (grid.hasPointerCapture(e.pointerId)) paint(e)
  }
  grid.onlostpointercapture = () => {
    stroke = null
  }
  $('inkColor').onchange = (e) => {
    snapshot()
    drawing.erase = false
    drawing.palette[drawing.active] = e.target.value
    showDrawing()
  }
  $('newDrawing').onclick = () => begin()
  $('editDrawing').onclick = () => begin(selected())
  $('erase').onclick = () => {
    drawing.erase = !drawing.erase
    showDrawing()
  }
  $('undoDrawing').onclick = () => {
    Object.assign(drawing, drawing.history.pop())
    showDrawing()
  }
  $('clearDrawing').onclick = () => {
    snapshot()
    drawing.pixels = blank()
    showDrawing()
  }
  $('discardDrawing').onclick = () => {
    penMode(false)
    status('Drawing discarded.')
  }
  $('makeDrawing').onclick = () => {
    const { pixels, palette, edit } = drawing
    if (!pixels.some((row) => row !== '.'.repeat(16)))
      return status('Add a pixel before placing the drawing.', true)
    if (!edit && env().props.length >= 96) return status('Remove a prop before adding another.', true)
    const changes = { pixels, palette, name: $('drawingName').value.trim() || 'Drawing' }
    penMode(false)
    if (edit) {
      remember()
      Object.assign(selected(), changes)
      refresh()
      status('Updated this copy.')
    } else place(prop('pixel', 200, 'tile', changes))
  }
  $('closeSet').onclick = () => modal.close()
  $('commitSet').onclick = () => {
    try {
      verify(draft)
      if (apply(copy(draft))) modal.close()
      else status('Could not apply. Check scene settings.', true)
    } catch (err) {
      status(err.message, true)
    }
  }
  return (scene, frame) => {
    shot = compile(scene).sample(frame)
    draft = {
      type: 'set',
      set: scene.set,
      environment: copy(scene.environment ?? { ...empty(), name: 'New set' }),
    }
    selection = null
    drag = null
    offset = clamp(Math.round((shot.cx - 200) / 20) * 20, -1600, 1600)
    history = []
    penMode(false)
    library = []
    try {
      library = JSON.parse(localStorage.getItem(storageKey) ?? '[]').map(verify)
    } catch {}
    shelf()
    refresh()
    status('Choose a layout or add props to the current set. Cancel leaves the scene unchanged.')
    modal.showModal()
  }
}
