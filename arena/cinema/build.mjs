// Private, single-file casting desk. The two full movies open separately.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { posix } from 'node:path'
import { execFileSync } from 'node:child_process'
import { soundtrack } from './beam.mjs'
const imports = {}
for (const path of [
  'arena/actors.mjs',
  'arena/seats.mjs',
  'arena/court.mjs',
  'arena/plans.mjs',
  'arena/objects.mjs',
  'core/rules.mjs',
  'content/rules.mjs',
  'core/encounter.mjs',
  ...['camera', 'cast', 'cues', 'director', 'stage', 'rescue', 'desk'].map(
    (name) => 'arena/cinema/' + name + '.mjs',
  ),
]) {
  const text = readFileSync(path, 'utf8').replace(
    /(from\s+|import\s+)['"](\.\.?\/[^'"]+\.mjs)['"]/g,
    (_, head, target) => head + JSON.stringify('cns/' + posix.join(posix.dirname(path), target)),
  )
  imports['cns/' + path] = 'data:text/javascript;base64,' + Buffer.from(text).toString('base64')
}
const dir = 'local/cinema/desk/'
mkdirSync(dir, { recursive: true })
soundtrack(dir)
const wav = execFileSync(
  'ffmpeg',
  [
    '-v',
    'error',
    '-f',
    's16le',
    '-ar',
    '44100',
    '-ac',
    '1',
    '-i',
    dir + 'mixed.pcm',
    '-ss',
    '5.625',
    '-t',
    '3.625',
    '-af',
    'afade=in:d=0.035,afade=out:st=3.54:d=0.085',
    '-f',
    'wav',
    'pipe:1',
  ],
  { windowsHide: true },
)
const html = readFileSync('arena/cinema/desk.html', 'utf8')
  .replace('IMPORT_MAP', JSON.stringify({ imports }))
  .replace('STEM', wav.toString('base64'))
writeFileSync('CNS-Casting-Room.html', html)
