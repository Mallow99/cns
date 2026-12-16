import { party } from './seats.mjs'
import { renderer } from './render.mjs'
import { make } from './review.mjs'
import { transferParty } from './world.mjs'

// This canvas belongs only to the DM dialog. All placements are rehearsed on
// clones and the session validates them again as a single commit.
export function travelPicker(root, source, target, approve, only) {
  const people = party(source).filter(
    (a) =>
      (!only || a.id === only) &&
      !target.cast[a.id] &&
      !(source.combat && (source.queue.includes(a.id) || source.joining?.includes(a.id))),
  )
  root.replaceChildren()
  if (approve) approve.disabled = true
  const entries = Object.create(null)
  if (!people.length) {
    make(root, 'p', 'No travelers available. Characters already here or in initiative cannot travel.')
    return entries
  }
  make(
    root,
    'p',
    only
      ? 'Choose an entry square if this arrival succeeds.'
      : 'Choose a traveler and click an open square. Anyone you leave unplaced stays behind.',
  )
  const controls = make(root, 'div')
  controls.className = 'travelers'
  const canvas = make(root, 'canvas')
  canvas.tabIndex = 0
  canvas.setAttribute('aria-label', 'Arrival map. Use arrow keys and Enter to place a traveler.')
  const map = renderer(canvas)
  const status = make(root, 'p')
  status.setAttribute('role', 'status')
  const width = target.width
  let selected = people[0].id,
    focus = Math.floor(target.height / 2) * width + Math.floor(width / 2)
  let preview = target
  const coords = (at) => (at % width) + 1 + ', ' + (Math.floor(at / width) + 1)
  const buttons = people.map(({ id }) => {
    const b = make(controls, 'button')
    b.type = 'button'
    b.onclick = () => {
      selected = id
      focus = entries[id] ?? focus
      paint()
    }
    return b
  })
  if (target.site && !only) {
    for (const door of target.tiles.filter((t) => t.kind === 'door' && t.facade)) {
      const west = door.at % width === target.site.edge.left
      const button = make(controls, 'button', west ? 'West entrance' : 'East entrance')
      button.type = 'button'
      button.onclick = () => {
        focus = door.at + (west ? -1 : 1)
        place()
      }
    }
  }
  const clear = make(controls, 'button', 'Leave behind')
  clear.type = 'button'
  clear.onclick = () => {
    delete entries[selected]
    preview = Object.keys(entries).length ? transferParty(source, target, entries).to : target
    paint()
  }
  function paint(message) {
    const count = Object.keys(entries).length
    for (const [i, a] of people.entries()) {
      buttons[i].textContent = a.name + (entries[a.id] == null ? '' : ' · ' + coords(entries[a.id]))
      buttons[i].classList.toggle('on', selected === a.id)
      buttons[i].setAttribute('aria-pressed', String(selected === a.id))
    }
    clear.disabled = entries[selected] == null
    if (approve) approve.disabled = !count
    if (approve) approve.textContent = count ? 'Travel with ' + count : 'Travel'
    status.textContent = message ?? source.cast[selected].name + ' · Square ' + coords(focus)
    const hidden = [
      ...new Set(
        Object.values(entries)
          .map((k) => target.tiles[k].room)
          .filter((r) => r != null && !target.shown.includes(r)),
      ),
    ]
    if (hidden.length)
      status.textContent += ' · Concealed on arrival: ' + hidden.map((r) => target.rooms[r].name).join(', ')
    map.draw(0, { state: preview, focus })
  }
  function place() {
    try {
      preview = transferParty(source, target, { ...entries, [selected]: focus }).to
      entries[selected] = focus
      selected = people.find((a) => entries[a.id] == null)?.id ?? selected
      paint()
    } catch (e) {
      paint(e.message)
    }
  }
  canvas.onclick = (ev) => {
    focus = map.hit(ev).at
    place()
  }
  canvas.onkeydown = (ev) => {
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault()
      return place()
    }
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -width, ArrowDown: width }[ev.key]
    if (!delta) return
    ev.preventDefault()
    const next = focus + delta
    if (target.tiles[next] && Math.abs((next % width) - (focus % width)) <= 1) focus = next
    paint()
  }
  paint()
  return entries
}
