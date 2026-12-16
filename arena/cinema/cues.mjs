import { seatScene } from '../seats.mjs'
import { casting, look } from './cast.mjs'

// The dimensions and the five-cell throw belong only to this rehearsal.
export function street({ offset = 0, wall = false, hidden = false, protectedId = casting.protectedId } = {}) {
  const width = 20,
    height = 6
  const at = (x, y) => y * width + x
  const actor = (id, name, x, y) => ({ id, name, at: at(x, y) })
  const cast = {
    [protectedId]: actor(protectedId, look(protectedId).name, 9 + offset, 4),
    escort: actor('escort', 'Escort', 18, 4),
    medic: actor('medic', 'Medic', 13, 2),
  }
  if (hidden) cast.escort.hidden = true
  const tiles = Array.from({ length: width * height }, (_, i) => {
    const solid = wall && i === cast[protectedId].at - 5
    return { at: i, kind: solid ? 'wall' : 'floor', solid, room: 0 }
  })
  return {
    width,
    height,
    cast,
    tiles,
    rooms: [{ name: 'Arcade Street' }],
    props: [],
    objects: [],
    sees: { [protectedId]: [0], medic: [0] },
  }
}

// Horizontal staging only. Reject a different axis or obstructed travel
// before offering the take. Figures may share a cell under CNS rules.
export function rescue(options = {}) {
  const { protectedId, escortId, witnessId } = { ...casting, ...options }
  return {
    fps: 24,
    first: 135,
    length: 87,
    contact: 66,
    prepare(s) {
      const roles = [protectedId, escortId, witnessId]
      const [a, e, m] = roles.map((id) => s.cast[id])
      if (new Set(roles).size !== 3 || !a || !e || !m) return { reason: 'Choose three different figures.' }
      const x = (n) => n % s.width,
        y = (n) => Math.floor(n / s.width)
      const landing = a.at - 5,
        plant = a.at + 1
      if (
        ![a, e, m].every((p) => Number.isSafeInteger(p.at) && s.tiles[p.at]) ||
        y(landing) !== y(a.at) ||
        y(e.at) !== y(a.at) ||
        e.at <= plant
      )
        return { reason: 'This take needs room on the left and a clear approach from the right.' }
      const path = Array.from({ length: e.at - landing + 1 }, (_, i) => landing + i)
      if (path.some((at) => !s.tiles[at] || s.tiles[at].solid || s.props.some((p) => p.wall && p.at === at)))
        return { reason: 'The path is blocked. Choose a clear landing before playing.' }
      // Only stage a complete shot when the viewer has seen all three actors
      // and the whole path. Memory of a floor plan alone is insufficient.
      const positions = roles.map((id) => ({ x: x(s.cast[id].at), y: y(s.cast[id].at) }))
      const viewers = new Set(
        Object.keys(s.sees ?? {}).filter((id) => {
          const v = seatScene(s, id)
          return (
            v.me &&
            roles.every((key) => Object.hasOwn(v.cast, key)) &&
            path.every((at) => v.tiles[at].kind !== 'fog' && !v.tiles[at].known)
          )
        }),
      )
      return {
        view(id, frame) {
          if (!viewers.has(id)) return null
          const [target, runner, witness] = structuredClone(positions)
          return {
            frame,
            target,
            runner,
            witness,
            protectedId,
            witnessId,
            landing: x(landing),
            plant: x(plant),
          }
        },
        commit() {
          a.at = landing
          e.at = plant
          return s
        },
      }
    },
  }
}

// These are the two already-edited local movies. Each viewer is assigned a
// single cut even during the common opening. Never send a list of both URLs.
export const breach = {
  fps: 60,
  length: 990,
  split: 387,
  overhead: 819,
  hold: 960,
  prepare(scene) {
    const cuts = new Map([
      ['avery', 'Avery'],
      ['medic', 'Tower'],
    ])
    return {
      view(id, frame, ended) {
        if (!cuts.has(id)) return null
        const cut = cuts.get(id)
        const beat =
          frame < breach.split
            ? 'Tower'
            : cut === 'Avery'
              ? frame >= breach.hold
                ? 'Waiting for DM'
                : frame < 513
                  ? 'Flight'
                  : 'Landing'
              : frame >= breach.overhead
                ? 'Overhead'
                : 'Breach'
        return {
          frame,
          clip: 'CNS-Breach-07-' + cut + '.mp4',
          beat,
          hold: (ended || frame >= breach.hold) && cut === 'Avery',
        }
      },
      commit: () => scene,
    }
  },
}
