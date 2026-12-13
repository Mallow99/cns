// Private campaign data. Never import from a served module.
import { fighter } from '../core/rules.mjs'
export const students = {
  watcher: { grade: 2, agility: 0, mind: 0, pool: 'Steady', rct: 'self', grants: ['ruin'] },
  ghost: { pending: [2, 2, 2], pool: 'Steady', grants: ['miasma'] },
  blah: { grade: 0, agility: 1, mind: 0, pool: 'Deep', traits: ['lightFeet'], grants: ['graft'] },
  arthur: { grade: 1, agility: 1, mind: 0, pool: 'Steady', traits: ['fastLearner'], grants: ['manipulation'] },
  rin: { pending: [3, 3, 2], pool: 'Steady', grants: ['poltergeist', 'style'] },
  avery: { grade: 2, agility: 0, mind: 2, pool: 'Steady', grants: ['pitch'] },
  violet: { pending: [3, 3, 1], pool: 'Deep', grants: ['hunt'] },
  aki: { grade: 1, agility: 0, mind: 0, pool: 'Bottomless', grants: ['fire'] },
  sin: { pending: 'reroll', traits: ['partial'], grants: [] },
  lloyd: { pending: [2, 3, 2], pool: 'Deep', grants: [] },
}
// Training fixtures never change pending sheets.
export function student(id, allocation = {}) {
  return fighter({ id, ...students[id], ...allocation })
}
export const protector = {
  id: 'g01',
  name: 'Bound protector',
  curse: true,
  grade: 6,
  agility: 4,
  mind: 4,
  pool: 'Deep',
  team: 'school',
  grants: [], // No unapproved kit.
}
export const bond = {
  dependent: 'lloyd',
  agent: protector.id,
  triggers: ['danger', 'provoked', 'plea'],
  forms: ['partial', 'full'],
  defaultForm: 'partial',
  tokens: 'G',
  ce: 0,
}
