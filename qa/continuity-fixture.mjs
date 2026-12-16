import { floor } from '../arena/fight.mjs'
import { interior } from '../arena/locations.mjs'
import { transferParty } from '../arena/world.mjs'
import { reveal } from '../arena/court.mjs'
import { resolveOutcome } from '../arena/outcome.mjs'
import { session } from '../arena/session.mjs'
import { vow } from '../arena/cinema/session-study.mjs'
import { planEvent } from '../arena/cinema/event.mjs'

export function continuity() {
  const make = (id) => interior({ type: 'clinic', id, name: 'Harbor Clinic' })
  const other = make('clinic-west')
  const clinic = make('clinic-east')
  const at = clinic.tiles.filter((t) => t.facade && t.window)[1].at
  const w = clinic.width
  reveal(clinic, clinic.tiles[at + w].room)
  reveal(clinic, clinic.site.outside)
  const { to: before } = transferParty(floor(), clinic, { a: at + w, b: at + 3 * w })
  // Avery already walked along the street before going into the clinic.
  before.sees.b = [...new Set([...before.sees.b, clinic.site.outside])]
  const book = session(before)
  const outcome = {
    title: 'The window opens onto the street.',
    source: 'a',
    ce: before.cast.a.ce,
    walls: [{ at, damage: 'breach', revealRoom: true }],
  }
  book.commit(book.current, resolveOutcome(before, outcome), outcome.title)
  const saved = JSON.parse(JSON.stringify(book.snapshot()))
  const restored = session(null, saved).current.s
  const brief = {
    ...vow,
    fromRevision: 1,
    outcome: outcome.title,
    views: [{ ...vow.views[0], direction: 'pocket', exterior: 'site' }],
  }
  const plan = planEvent(restored, brief, { state: before, revision: 1 }).takes[0]
  return { before, after: book.current.s, restored, plan, at, other, brief }
}
