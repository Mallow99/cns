import { fighter } from './core/rules.mjs'
import { scene } from './core/encounter.mjs'
import { resolve } from './core/resolve.mjs'
import { desk, opportunities } from './host/desk.mjs'
import { student, protector, bond } from './host/prelude.mjs'

export function corner() {
  const ward = student('lloyd', { grade: 1, agility: 2, mind: 1, team: 'school' })
  Object.assign(ward, { handle: 'a', label: 'Lloyd', seat: 'one' })
  const foe = fighter({ id: 'foe', grade: 3, agility: 1, mind: 0, pool: 'Lean' })
  Object.assign(foe, { handle: 'b', label: 'Stranger' })
  const guard = fighter(protector)
  let s = scene(ward, guard, foe)
  s.bonds = [bond]
  // A prior ordinary turn leaves the protector a legal bank.
  for (const [type, actor] of [
    ['start', guard.id],
    ['end', guard.id],
    ['start', foe.id],
  ])
    s = resolve(s, { type, actor })
  return s
}
export const incoming = { type: 'strike', actor: 'foe', target: 'lloyd', rolls: { hit: 14, damage: 8 } }
export const intervention = {
  type: 'intercept',
  incoming,
  agent: protector.id,
  observation: 'A wing folds across the alley. The blow lands against it.',
}

if (import.meta.main) {
  console.log('DM training scene | provisional sheet and example rolls')
  const dm = desk(corner())
  console.log('Private options', opportunities(dm.read(), { kind: 'danger', target: 'lloyd' }))
  const pass = dm.propose(incoming)
  console.log('Decline protection → Lloyd HP', pass.preview.cast.lloyd.hp)
  dm.reject(pass.id)
  const act = dm.propose(intervention)
  dm.approve(act.id)
  const g = dm.read().cast[protector.id]
  console.log('Approved → protector HP', g.hp, '/', g.hpMax, 'bank', g.bank)
  console.log('Player sees', dm.view('one'))
  dm.undo()
  console.log('Undo → protector HP', dm.read().cast[protector.id].hp)

  const rival = student('avery')
  rival.ce = 2
  let s = scene(student('aki'), rival)
  s = resolve(s, { type: 'start', actor: 'aki' })
  for (const move of ['tap', 'tap', 'shot']) {
    s = resolve(s, {
      type: 'cast',
      actor: 'aki',
      book: 'fire',
      move,
      target: 'avery',
      rolls: { avery: { hit: 14, damage: 3 } },
    })
    console.log(
      move,
      '| Aki CE',
      s.cast.aki.ce,
      '| fuel',
      s.cast.aki.resources.reduce((n, r) => n + r.amount, 0),
      '| target CE',
      s.cast.avery.ce,
    )
  }
}
