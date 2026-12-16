// Offline director. Read data only. No eval, network access or game session.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { basename } from 'node:path'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { compile, inspect } from './timeline.mjs'
import { painter } from './paint.mjs'
import { mixScene, rate } from './sound.mjs'
import { sheet } from './sheet.mjs'
import { expand } from './beats.mjs'

const [file, ...args] = process.argv.slice(2)
if (!file?.endsWith('.json'))
  throw Error(
    'node arena/cinema/direct.mjs path/to/scene.json [--check | --board | --draft hit|first:last] [--cast role=watcher] [--set place.set.json] [--name take-name]',
  )
const input = JSON.parse(readFileSync(file, 'utf8'))
let spec = expand(input)
const score = spec !== input
let name = (score ? 'score-' : '') + basename(file, '.json'),
  mode = 'movie',
  window,
  place
const changes = []
while (args.length) {
  const flag = args.shift()
  if (flag === '--name') name = args.shift()
  else if (flag === '--set') {
    const path = args.shift()
    if (!path?.endsWith('.json') || place) throw Error('Use --set with one exported set JSON')
    place = JSON.parse(readFileSync(path, 'utf8'))
    if (place?.type !== 'set' || !place.environment) throw Error('Choose a set exported from Sets & props')
  } else if (flag === '--draft') {
    mode = 'draft'
    window = args.shift()
  } else if (flag === '--board' || flag === '--check') mode = flag.slice(2)
  else if (flag === '--cast') {
    const [role, look, extra] = (args.shift() ?? '').split('=')
    if (!Object.hasOwn(spec.actors, role) || !look || extra !== undefined) throw Error('Use --cast role=look')
    if (score) {
      input.cast ??= { runner: 'watcher', curse: 'mire' }
      if (Array.isArray(input.cast[role])) input.cast[role][0] = look
      else input.cast[role] = look
      spec = expand(input)
    } else spec.actors[role].look = look
    changes.push(role + '-' + look)
  } else throw Error('Unknown flag ' + flag)
}
if (place) {
  spec.set = place.set
  spec.environment = place.environment
  if (spec.set !== 'platform' && spec.fx) spec.fx = spec.fx.filter((e) => e.kind !== 'train')
  changes.push(
    'set-' +
      String(place.environment.name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 48),
  )
}
const take = compile(spec),
  hints = inspect(take)
if (typeof name !== 'string' || !/^[a-z][a-z0-9-]{0,64}$/.test(name))
  throw Error('Use --name with lowercase words and hyphens')
let first = 0,
  last = spec.frames - 1
if (mode === 'draft') {
  if (window === 'hit') {
    const f = spec.contacts?.[0]?.[0]
    if (f === undefined) throw Error('No contact. Give --draft first:last instead.')
    first = Math.max(0, f - 12)
    last = Math.min(last, f + 35)
  } else {
    if (!/^\d+:\d+$/.test(window)) throw Error('Use --draft hit or --draft first:last (inclusive)')
    ;[first, last] = window.split(':').map(Number)
    if (first >= last || last >= spec.frames) throw Error('Choose a range inside 0–' + (spec.frames - 1))
  }
}
const draft = mode === 'draft'
const dir =
  'local/cinema/scenes/' +
  [name, ...changes].join('-') +
  '/' +
  (draft ? 'draft-' + first + '-' + last + '/' : '')
console.log(spec.title, spec.frames + ' frames', spec.frames / 24 + ' seconds')
for (const h of hints) console.warn('F' + h.frame + ' ' + h.message)
if (spec.fx?.some((e) => e.kind === 'impact')) console.warn('Brief high-contrast impact frames.')
if (mode === 'check') process.exit(0)
mkdirSync(dir, { recursive: true })
const { createCanvas } = await import('@napi-rs/canvas').catch(() =>
  createRequire(process.execPath)('@napi-rs/canvas'),
)
const draw = painter(take, createCanvas)
writeFileSync(dir + 'scene.json', JSON.stringify(spec, null, 2))
writeFileSync(dir + 'review.json', JSON.stringify(hints, null, 2))
const marks = draft
  ? Array.from({ length: Math.min(6, last - first + 1) }, (_, i) => [
      first + Math.round(((last - first) * i) / Math.min(5, last - first)),
      'Draft',
    ])
  : spec.marks
const board = sheet(createCanvas, draw, spec.frames, marks)
writeFileSync(dir + 'board.png', board.toBuffer('image/png'))
console.log(dir + 'board.png')
if (mode === 'board') process.exit(0)
const audio = mixScene(spec).subarray(Math.round((first * rate) / 24), Math.round(((last + 1) * rate) / 24))
writeFileSync(dir + 'mixed.pcm', audio)
const frames = []
for (let f = first; f <= last; f++) frames.push(draw(f).toBuffer('image/png'))
const out = dir + 'preview.mp4'
execFileSync(
  'ffmpeg',
  [
    '-v',
    'error',
    '-y',
    '-f',
    'image2pipe',
    '-vcodec',
    'png',
    '-framerate',
    '24',
    '-i',
    'pipe:0',
    '-f',
    's16le',
    '-ar',
    String(rate),
    '-ac',
    '1',
    '-i',
    dir + 'mixed.pcm',
    '-vf',
    draft ? 'scale=800:450:flags=neighbor' : 'scale=1600:900:flags=neighbor',
    '-pix_fmt',
    'yuv420p',
    '-c:v',
    'libx264',
    ...(draft ? ['-preset', 'veryfast'] : []),
    '-crf',
    '15',
    '-g',
    '24',
    '-movflags',
    '+faststart',
    '-c:a',
    'aac',
    '-b:a',
    '160k',
    out,
  ],
  { input: Buffer.concat(frames), windowsHide: true },
)
const info = JSON.parse(
  execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'stream=codec_type,duration,nb_frames', '-of', 'json', out],
    { windowsHide: true },
  ),
)
if (
  +info.streams.find((s) => s.codec_type === 'video')?.nb_frames !== last - first + 1 ||
  !info.streams.some((s) => s.codec_type === 'audio') ||
  info.streams.some((s) => Math.abs(+s.duration - (last - first + 1) / 24) > 0.005)
)
  throw Error('Check exported frame count and duration')
console.log(out)
