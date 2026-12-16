// A temporary overnight ferry terminal. Only ordinary floor-plan data.
import { floor } from '../fight.mjs'
import { perceive } from '../seats.mjs'
export const terminal = {
  name: 'Shio ferry exchange',
  width: 29,
  height: 18,
  rooms: [
    ['Concourse', 'slate', 1, 5, 27, 12],
    ['Radio room', 'oak', 1, 1, 8, 3],
    ['Dispatch', 'stone', 10, 1, 27, 3],
    ['Left luggage', 'brick', 1, 14, 27, 16],
  ],
  doors: [
    [6, 4, 1],
    [21, 4, 2],
    [14, 13, 3],
  ],
  windows: [
    [10, 4],
    [11, 4],
    [12, 4],
    [13, 4],
    [14, 4],
    [15, 4],
  ],
  stairs: [[25, 7, 27, 9]],
  spawns: [
    [13, 8],
    [16, 10],
    [6, 2],
  ],
  furnish(add) {
    add('plant', [
      [9, 5],
      [17, 5],
      [19, 12],
      [7, 12],
    ])
    add('desk', [
      [10, 6],
      [11, 6],
      [12, 6],
      [14, 6],
      [15, 6],
      [16, 6],
      [7, 2],
    ])
    add('chair', [
      [10, 5],
      [15, 5],
      [11, 11],
      [12, 11],
      [14, 11],
      [15, 11],
    ])
    add('crate', [
      [20, 9],
      [21, 9],
      [21, 10],
      [6, 15],
    ])
    add('lamp', [
      [8, 7],
      [18, 7],
      [8, 10],
      [18, 10],
    ])
  },
}
export function study(plan = terminal) {
  const state = plan === terminal ? floor('shio', plan) : floor(plan)
  // Fixture represents an already resolved expenditure, never a ruling engine.
  state.cast.a.ce = 0
  return perceive(state)
}
export const vow = {
  id: 'reserve',
  mode: 'surprise',
  prompt: 'Aki spends all remaining cursed energy on a binding vow.',
  outcome: 'A massive detonation. Leave injuries and any further damage undecided.',
  important: true,
  canAct: false,
  approved: true,
  views: [
    { id: 'witness', audience: 'b', origin: 'a', effect: 'burst', stopAt: 'First response after the pulse' },
  ],
}
