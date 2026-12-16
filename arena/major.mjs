import { make, box, select } from './review.mjs'
import { check } from '../core/rules.mjs'
import { renderer } from './render.mjs'
import { visible } from './court.mjs'
import { resolveOutcome } from './outcome.mjs'

export function outcomeEditor(form, s, words) {
  const actor = s.cast[s.active]
  const title = box(form, 'Approved outcome', 'text', words)
  title.maxLength = 240
  const all = /\b(all|every|remaining|last)\b/i.test(words) && /\b(ce|cursed energy)\b/i.test(words)
  const ce = box(form, 'Spend CE', 'number', all ? (actor.ce ?? 0) : 0)
  ce.min = 0
  ce.max = actor.ce ?? 0
  const spend = make(form, 'button', 'Use remaining CE')
  spend.type = 'button'
  spend.onclick = () => (ce.value = actor.ce ?? 0)
  const tokens = select(
    form,
    'Token',
    [
      ['', 'Free'],
      ['C', 'Copper'],
      ['S', 'Silver'],
      ['G', 'Gold'],
    ],
    '',
  )
  tokens.parentElement.hidden = !s.combat
  const actors = make(form, 'details')
  make(actors, 'summary', 'Figure outcomes')
  const effects = Object.values(s.cast)
    .filter((a) => !a.hidden && !a.dead)
    .map((a) => {
      const row = make(actors, 'fieldset')
      make(row, 'legend', a.name + ' · ' + a.hp + ' HP')
      const loss = box(row, 'HP lost', 'number', 0)
      loss.max = a.hp
      loss.min = 0
      const condition = box(row, 'Condition', 'text', '')
      const prone = box(row, 'Prone', 'checkbox', false)
      const death = box(row, 'Death confirmed by DM', 'checkbox', false)
      let previousLoss
      death.onchange = () => {
        if (death.checked) {
          previousLoss = loss.value
          loss.value = a.hp
        } else loss.value = previousLoss
        loss.disabled = death.checked
      }
      return () => ({
        id: a.id,
        loss: +loss.value,
        condition: condition.value,
        prone: prone.checked,
        dead: death.checked,
      })
    })
  const scenery = make(form, 'details')
  make(scenery, 'summary', 'Wall changes')
  const damage = select(
    scenery,
    'Apply',
    [
      ['chip', 'Chip'],
      ['breach', 'Breach'],
      ['clear', 'Remove edit'],
    ],
    'chip',
  )
  const revealRoom = box(scenery, 'Reveal adjacent rooms on breach', 'checkbox', false)
  make(scenery, 'p', 'Click interior walls on the private map. A chipped wall still blocks movement.')
  const canvas = make(scenery, 'canvas')
  const view = renderer(canvas)
  const walls = new Map()
  const note = make(scenery, 'p')
  function paint() {
    const preview = resolveOutcome(s, {
      source: s.active,
      title: 'Preview',
      ce: 0,
      walls: [...walls.values()],
    })
    view.draw(0, { state: preview })
    note.textContent =
      walls.size + ' wall changes · ' + [...walls.values()].filter((w) => w.revealRoom).length + ' reveals'
  }
  scenery.ontoggle = () => {
    if (scenery.open) paint()
  }
  canvas.onclick = (e) => {
    const { at } = view.hit(e),
      t = s.tiles[at]
    if (t.kind !== 'wall' || t.border || !t.solid || !visible(s, at)) {
      note.textContent = 'Choose a visible, intact interior wall.'
      return
    }
    if (damage.value === 'clear') walls.delete(at)
    else
      walls.set(at, { at, damage: damage.value, revealRoom: damage.value === 'breach' && revealRoom.checked })
    paint()
  }
  const done = box(form, 'Player committed and outcomes decided', 'checkbox', false)
  return () => {
    check(done.checked, 'Finish the decision at the table first.')
    const ruling = {
      title: title.value.trim(),
      source: s.active,
      ce: +ce.value,
      tokens: tokens.value,
      effects: effects.map((read) => read()),
      walls: [...walls.values()],
    }
    resolveOutcome(s, ruling)
    return ruling
  }
}
