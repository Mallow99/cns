// Copy this file to a new name, then run node arena/cinema/render.mjs NAME watcher.
// The movie only knows the actors and their marks. No DM or player data needed.
import { casting } from './cast.mjs'
import { stage } from './stage.mjs'
import { drawRescue } from './rescue.mjs'
import { street, rescue } from './cues.mjs'

export const fps = 24,
  length = 87
export const boards = [
  [0, 'Danger'],
  [37, 'Approach'],
  [48, 'Shout'],
  [66, 'Contact'],
  [74, 'Displacement'],
  [86, 'Plant'],
]
export function createTake(createCanvas, protectedId = casting.protectedId) {
  const roles = { ...casting, protectedId }
  const set = street(roles)
  const take = rescue(roles).prepare(set)
  if (take.reason) throw Error(take.reason)
  const canvas = createCanvas(400, 225)
  const brush = stage(canvas, createCanvas)
  return (frame) => {
    const packet = take.view(roles.witnessId, frame)
    drawRescue(brush, packet)
    return canvas
  }
}
