// Run from the project root. Every recipe gets its own export folder.
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { casting } from './cast.mjs'
import { sheet as makeBoard } from './sheet.mjs'

const [recipe = 'starter', id = casting.protectedId] = process.argv.slice(2)
if (![recipe, id].every((s) => /^[a-z][a-z0-9-]*$/.test(s)))
  throw Error('Use short names such as starter watcher')
const { createCanvas } = await import('@napi-rs/canvas').catch(() =>
  createRequire(process.execPath)('@napi-rs/canvas'),
)
const { createTake, length, fps, soundtrack, boards } = await import('./' + recipe + '.mjs')
const draw = createTake(createCanvas, id)
const dir = 'local/cinema/' + recipe + '-' + id + '/'
mkdirSync(dir, { recursive: true })
if (process.argv.includes('--board')) {
  const sheet = makeBoard(createCanvas, draw, length, boards)
  writeFileSync(dir + 'board.png', sheet.toBuffer('image/png'))
  console.log(dir + 'board.png')
  process.exit(0)
}
for (let f = 0; f < length; f++) {
  const png = draw(f).toBuffer('image/png')
  writeFileSync(dir + String(f).padStart(4, '0') + '.png', png)
}
if (soundtrack) soundtrack(dir)
const file = dir + 'preview.mp4'
const audio = soundtrack
  ? ['-f', 's16le', '-ar', '44100', '-ac', '1', '-i', dir + 'mixed.pcm', '-c:a', 'aac', '-b:a', '160k']
  : []
execFileSync(
  'ffmpeg',
  [
    '-v',
    'error',
    '-y',
    '-framerate',
    String(fps),
    '-i',
    dir + '%04d.png',
    ...audio,
    '-frames:v',
    String(length),
    '-vf',
    'scale=1600:900:flags=neighbor',
    '-pix_fmt',
    'yuv420p',
    '-c:v',
    'libx264',
    '-crf',
    '15',
    '-g',
    String(fps),
    '-movflags',
    '+faststart',
    file,
  ],
  { windowsHide: true },
)
console.log(file)
