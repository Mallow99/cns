import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { writeFileSync, mkdirSync } from 'node:fs'
import { sheet } from './sheet.mjs'
import { lastRide, length, marks, audio } from './pocket-ride.mjs'
import { rate } from './sound.mjs'
const { createCanvas } = await import('@napi-rs/canvas').catch(() =>
  createRequire(process.execPath)('@napi-rs/canvas'),
)
const draw = lastRide(createCanvas)
const dir = 'local/cinema/pocket-ride/'
mkdirSync(dir, { recursive: true })
const board = sheet(createCanvas, draw, length, marks)
writeFileSync(dir + 'board.png', board.toBuffer('image/png'))
if (process.argv.includes('--board')) process.exit()
const folder = dir + Date.now().toString(36) + '/'
mkdirSync(folder)
console.log(folder)
writeFileSync(folder + 'mix.pcm', audio())
for (let f = 0; f < length; f++) writeFileSync(folder + f + '.png', draw(f).toBuffer('image/png'))
const ff = (...args) => execFileSync('ffmpeg', ['-v', 'error', ...args], { cwd: folder, windowsHide: true })
const encode = [
  '-pix_fmt',
  'yuv420p',
  '-c:v',
  'libx264',
  '-preset',
  'veryfast',
  '-crf',
  '15',
  '-movflags',
  '+faststart',
  '-c:a',
  'aac',
  '-b:a',
  '160k',
]
for (const caption of [false, true]) {
  if (caption)
    for (let f = 132; f < 202; f++) {
      const frame = draw(f),
        c = frame.getContext('2d')
      c.font = 'bold 14px Consolas,monospace'
      c.textAlign = 'center'
      c.lineWidth = 4
      c.lineJoin = 'round'
      c.strokeStyle = '#0d0a1e'
      c.fillStyle = '#fff9dd'
      c.strokeText('Keep driving.', 200, 204)
      c.fillText('Keep driving.', 200, 204)
      writeFileSync(folder + f + '.png', frame.toBuffer('image/png'))
    }
  const path = caption ? 'Keep-driving.mp4' : 'Open-dialogue.mp4'
  ff(
    '-framerate',
    '24',
    '-i',
    '%d.png',
    '-f',
    's16le',
    '-ar',
    String(rate),
    '-ac',
    '1',
    '-i',
    'mix.pcm',
    '-vf',
    'scale=1600:900:flags=neighbor,setsar=1',
    ...encode,
    path,
  )
}
