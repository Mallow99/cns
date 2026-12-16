// Offline bridge for the frozen 04 script. It was written as a CLI with
// top-level file writes. Turn the trusted local source into an isolated
// renderer without editing it or invoking its export loop. New scenes should
// just export createTake() like starter.mjs and never need this conversion.
import { readFileSync } from 'node:fs'
import { look, casting } from './cast.mjs'
import { lens, orbit } from './camera.mjs'
import { stage } from './stage.mjs'
import { drawRescue } from './rescue.mjs'
import { street, rescue } from './cues.mjs'
import { city } from '../beam-animation-04/city.mjs'
import { vehicles, wreck } from '../beam-animation-04/wreckage.mjs'
import { fieldAvatar } from '../actors.mjs'
import { score } from '../beam-04/score.mjs'
import { mix } from '../beam-animation-04/mix.mjs'

export const length = 924,
  fps = 24
export const boards = [
  [18, 'Street geography'],
  [116, 'Open silhouette'],
  [183, 'Rescue'],
  [220, 'Kneel'],
  [276, 'Extreme close-up'],
  [346, 'First arc'],
  [402, 'Reverse side'],
  [535, 'Strain'],
  [839, 'Cost'],
  [915, 'Aftermath'],
]
export function soundtrack(dir) {
  score(dir)
  mix(dir)
}
function drawing() {
  let source = readFileSync(new URL('../beam-animation-04/film.mjs', import.meta.url), 'utf8').replaceAll(
    '\r',
    '',
  )
  const splice = (start, end, instead = '') => {
    const a = source.indexOf(start),
      b = source.indexOf(end, a + start.length)
    if (a < 0 || b < 0) throw Error('Beam 04 has changed. Check ' + start)
    source = source.slice(0, a) + instead + '\n' + source.slice(b)
  }
  splice('// Animation 04.', 'const W=400')
  splice('for(const arg of process.argv', 'function pressure()')
  splice('function rescue(){', 'function shock(){')
  splice('else if(i===3||i===4||i===5||i>=20&&i<=22)rescue()', 'else if(i>=23)', '')
  splice(
    'function P(x,z,h=0){',
    'const face=(pts,color)',
    'const P=lens({az,el,scale,roll,center:[2.5,0,overhead?0:1.28],distance:overhead?300:44})',
  )
  splice(
    'const t=clamp((f-324)/103)',
    'function shock(){',
    'const {az,el,scale,roll}=orbit((f-324)/103);return [az,el,scale,roll] }',
  )
  // Only the checked-in drawing functions are compiled. Cast data is passed
  // as arguments, never as JavaScript. No player text, host API or file access.
  return Function(
    'createCanvas',
    'sprite',
    'avery',
    'medic',
    'city',
    'vehicles',
    'wreck',
    'lens',
    'orbit',
    '"use strict";\n' + source + '\nreturn {canvas,draw}',
  )
}
export function createTake(createCanvas, protectedId = casting.protectedId) {
  const roles = { ...casting, protectedId }
  const plan = rescue(roles).prepare(street(roles))
  const sprite = (ctx, p, style, theta, time, stride, ready, extend) =>
    fieldAvatar(ctx, p, style, theta, time, { stride, ready, extend })
  const { canvas, draw } = drawing()(
    createCanvas,
    sprite,
    look(protectedId),
    look(roles.witnessId),
    city,
    vehicles,
    wreck,
    lens,
    orbit,
  )
  const brush = stage(canvas, createCanvas)
  return (frame) => {
    if (frame >= 135 && frame < 222) drawRescue(brush, plan.view(roles.witnessId, frame - 135))
    else draw(frame)
    return canvas
  }
}
