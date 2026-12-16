import { cost, settle, spend } from '../core/encounter.mjs'
import { check, integer } from '../core/rules.mjs'
import { reveal } from './court.mjs'
import { perceive } from './seats.mjs'

// A staged event describes only what was resolved at the table. No blast
// radius, injury, death or new room visibility is inferred from the artwork.
export function resolveOutcome(state, ruling) {
  const { source, title, ce, tokens = '', effects = [], walls = [] } = ruling
  check(typeof title === 'string' && title.trim() && title.length <= 240, 'Describe the approved outcome.')
  const s = structuredClone(state),
    actor = s.cast[source]
  check(actor?.hp && !actor.hidden && !actor.dead, 'Choose a present source.')
  check(['', 'C', 'S', 'G'].includes(tokens), 'Check token cost.')
  integer(ce, 0, actor.ce ?? 0)
  if (s.combat) cost(s, actor, { tokens, ce })
  else spend(actor, ce)
  const seen = new Set()
  for (const effect of effects) {
    const a = s.cast[effect.id]
    check(a && !a.hidden && !a.dead && !seen.has(a.id), 'Check affected figures.')
    seen.add(a.id)
    const loss = integer(effect.loss ?? 0, 0, a.hp)
    a.hp -= loss
    if (effect.dead === true) {
      check(a.hp === 0, 'Only confirm death at zero HP.')
      a.dead = true
    }
    if (effect.prone) a.prone = true
    if (effect.condition?.trim())
      a.conditions = [...(a.conditions ?? []), effect.condition.trim().slice(0, 80)]
  }
  const used = new Set()
  for (const { at, damage, revealRoom } of walls) {
    const tile = s.tiles[at]
    check(
      Number.isInteger(at) &&
        tile?.kind === 'wall' &&
        tile.solid &&
        !tile.border &&
        !used.has(at) &&
        ['chip', 'breach'].includes(damage),
      'Choose an intact interior wall once.',
    )
    used.add(at)
    if (tile.damage !== 'peek' || damage === 'breach') tile.damage = damage
    if (damage === 'breach') {
      tile.solid = false
      if (revealRoom)
        for (const offset of [-1, 1, -s.width, s.width]) {
          const room = s.tiles[at + offset]?.room
          if (room != null) reveal(s, room)
        }
    }
  }
  settle(s)
  return perceive(s)
}
