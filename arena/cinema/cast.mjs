import { fieldCast } from '../actors.mjs'

// Names in the private field study are assigned by slot in host/field.mjs.
// These are rehearsal looks. A builder may also pass a complete Stride record.
const slots = { avery: 1, watcher: 5, aki: 0, medic: 12 }
export function look(role) {
  if (typeof role === 'object' && role?.hair?.length === 2 && role.skin && role.coat && role.accent)
    return structuredClone(role)
  if (!Object.hasOwn(slots, role)) throw Error('Missing Stride look for ' + role)
  return { ...fieldCast()[slots[role]], name: role[0].toUpperCase() + role.slice(1) }
}
export const casting = { protectedId: 'avery', escortId: 'escort', witnessId: 'medic' }
export const escortLook = {
  name: 'Escort',
  npc: true,
  hair: ['#256079', '#142840'],
  cut: 'bob',
  skin: '#e6a077',
  accent: '#fff4d1',
  coat: '#d1882d',
  long: true,
}
