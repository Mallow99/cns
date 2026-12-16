// Bundle only the example scenes and renderer, without live seat or host modules.
import { readFileSync, writeFileSync } from 'node:fs'
import { posix } from 'node:path'
import { validate } from './timeline.mjs'
import { compose } from './beats.mjs'
const imports = {}
const encode = (source) => 'data:text/javascript;base64,' + Buffer.from(source).toString('base64')
const names = ['curse-study', 'last-train', 'roof-call', 'flash-a', 'flash-b', 'flash-c']
const examples = names.map((name) =>
  validate(JSON.parse(readFileSync('arena/cinema/scenes/' + name + '.json'))),
)
for (const id of ['relay', 'crossing']) {
  examples.push(compose(JSON.parse(readFileSync('arena/cinema/scores/' + id + '.json', 'utf8'))))
}
examples.push(compose(JSON.parse(readFileSync('arena/cinema/scores/archive.json', 'utf8'))))
imports['cns/arena/cinema/examples.mjs'] = encode('export default ' + JSON.stringify(examples))
imports['cns/arena/cinema/references.mjs'] = encode(
  'import examples from "cns/arena/cinema/examples.mjs";export default {stylized:examples[' +
    names.indexOf('flash-b') +
    '],aftershock:examples[' +
    names.indexOf('flash-c') +
    ']}',
)
for (const path of [
  'arena/actors.mjs',
  'arena/scenery.mjs',
  'arena/beam-animation-04/city.mjs',
  'arena/beam-animation-04/wreckage.mjs',
  ...[
    'cast',
    'beats',
    'blocking',
    'shots',
    'district',
    'stage',
    'camera',
    'sheet',
    'creatures',
    'timeline',
    'perform',
    'paint',
    'reaction',
    'impact',
    'sets',
    'scenery',
    'workshop',
    'stamps',
    'sound',
    'studio',
  ].map((x) => 'arena/cinema/' + x + '.mjs'),
]) {
  let source = readFileSync(path, 'utf8')
  if (path === 'arena/beam-animation-04/city.mjs') {
    source = source.replace(
      /^import \{createRequire\} from 'node:module'\r?\nconst \{createCanvas\}=[^\n]+/m,
      "const createCanvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height})",
    )
    if (source.includes('node:module')) throw Error('Check the city browser adapter')
  }
  const src = source.replace(
    /(from\s+)['"](\.\.?\/[^'"]+\.mjs)['"]/g,
    (_, head, target) => head + JSON.stringify('cns/' + posix.join(posix.dirname(path), target)),
  )
  imports['cns/' + path] = encode(src)
}
writeFileSync(
  'CNS-Cinema.html',
  readFileSync('arena/cinema/studio.html', 'utf8').replace('IMPORT_MAP', JSON.stringify({ imports })),
)
