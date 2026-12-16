import { floor } from '../arena/fight.mjs'
import { interior } from '../arena/locations.mjs'
import { transferParty } from '../arena/world.mjs'
import { passable, reveal } from '../arena/court.mjs'
import { perceive } from '../arena/seats.mjs'
import { addFigure } from '../arena/editor.mjs'
import { resolveOutcome } from '../arena/outcome.mjs'
import { vow } from '../arena/cinema/session-study.mjs'
import { planEvent } from '../arena/cinema/event.mjs'

function person(state, at, name, seed, color, hostile = true) {
  addFigure(state, at, {
    name,
    hostile,
    grade: 3,
    agility: 3,
    mind: 1,
    pool: 'Steady',
    hidden: false,
    seed,
    color,
    grants: [],
  })
  return Object.keys(state.cast).at(-1)
}
export function reserve(type = 'terminal', reverse = false) {
  const map = interior({ id: 'tide-' + type, type, name: reverse ? 'Hillside clinic' : 'East pier' })
  const room = reverse ? 2 : 0
  if (reverse) reveal(map, room)
  const w = map.width,
    step = reverse ? -1 : w,
    side = reverse ? w : 1
  const cells = map.tiles.filter(
    (t) =>
      t.room === room &&
      !map.tiles[t.at - step].border &&
      map.tiles[t.at - step].kind === 'wall' &&
      map.tiles[t.at - step].solid &&
      [0, step, 2 * step - 2 * side, 2 * step + 2 * side].every(
        (d) => map.tiles[t.at + d]?.room === room && passable(map, t.at + d),
      ),
  )
  const at = cells[Math.floor(cells.length / 2)].at
  const { from, to } = transferParty(floor(), map, { a: at })
  to.cast.a.hp = 5
  const pin = person(to, at + step, 'Warden', 745, '#af4255')
  person(to, at + 2 * step - 2 * side, 'Lookout', 11, '#815886')
  person(to, at + 2 * step + 2 * side, 'Prior', 1645, '#aa644a')
  const before = perceive(to)
  const title = 'The vow spends the last of the source’s energy and life. The wall breaks.'
  const after = resolveOutcome(before, {
    source: 'a',
    title,
    ce: before.cast.a.ce,
    effects: [{ id: 'a', loss: 5, dead: true }],
    walls: [{ at: at - step, damage: 'breach' }],
  })
  const brief = {
    ...vow,
    outcome: title,
    fromRevision: 1,
    views: [
      {
        ...vow.views[0],
        audience: 'a',
        direction: 'pocket',
        exterior: type === 'terminal' ? 'quay' : undefined,
        pin,
        line: 'Keep driving.',
        stopAt: 'The light fills the hall',
      },
    ],
  }
  return { before, after, from, brief, pin }
}
export function splitReserve() {
  const fixture = reserve()
  const driver = person(fixture.from, fixture.from.cast.b.at - 1, 'Rin', 3344, '#467684', false)
  const road = perceive(fixture.from)
  const coast = {
    audience: 'b',
    id: 'outside',
    effect: 'witness',
    direction: 'coast',
    disclosed: true,
    driver,
    stopAt: 'Passenger reacts',
  }
  fixture.brief.views.push(coast)
  return { ...fixture, road, driver }
}
// DM rehearsal only. Each shot is first restricted to its own witness.
export function rehearsal(clinic = false) {
  const { before, after, from, brief } = clinic ? reserve('clinic', true) : reserve()
  const inside = planEvent(after, brief, { state: before, revision: 1 }).takes[0]
  if (clinic) return inside
  const driver = person(from, from.cast.b.at - 1, 'Rin', 3344, '#467684', false)
  const outside = planEvent(perceive(from), {
    ...vow,
    views: [
      {
        audience: 'b',
        id: 'outside',
        effect: 'witness',
        direction: 'coast',
        disclosed: true,
        driver,
        stopAt: 'Passenger reacts',
      },
    ],
  }).takes[0]
  return {
    id: 'private',
    frames: inside.frames + outside.frames,
    shots: [
      { ...inside, start: 0 },
      { ...outside, start: inside.frames },
    ],
  }
}
