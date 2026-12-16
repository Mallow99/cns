// Render the same pose cycle and pixel-scale check for the four looks.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { compile, monsters } from './timeline.mjs'
import { painter } from './paint.mjs'
import { stage } from './stage.mjs'
import { perform } from './perform.mjs'
import { fieldAvatar } from '../actors.mjs'
import { look } from './cast.mjs'
const { createCanvas } = await import('@napi-rs/canvas').catch(() =>
  createRequire(process.execPath)('@napi-rs/canvas'),
)
const dir = 'local/cinema/creatures/'
mkdirSync(dir, { recursive: true })
const spec = JSON.parse(readFileSync('arena/cinema/scenes/curse-study.json'))
const roles = monsters.map((name, i) => {
  const scene = structuredClone(spec)
  scene.actors.curse.look = name
  const take = compile(scene)
  return {
    name,
    draw: painter(take, createCanvas),
    take,
    label: ['Original', 'Hunched brute', 'Lean humanoid', 'Six arms under a veil'][i],
  }
})
const card = createCanvas(1664, 1232),
  ctx = card.getContext('2d')
ctx.imageSmoothingEnabled = false
function text(x, y, body, font, color = '#fff2e2') {
  ctx.font = font
  ctx.fillStyle = color
  ctx.fillText(body, x, y)
}
function page(frame) {
  ctx.fillStyle = '#100f19'
  ctx.fillRect(0, 0, 1664, 1232)
  text(24, 54, 'CNS   /   CURSE STUDIES', 'bold 29px Consolas', '#ffc585')
  const beat = spec.marks.findLast(([f]) => frame >= f)?.[1] ?? 'Rest'
  text(
    1210,
    54,
    'WATCHER    /    ' + beat.toUpperCase().padEnd(9) + '  F' + String(frame).padStart(3, '0'),
    'bold 24px Consolas',
    '#c1b8d4',
  )
  for (const [i, { name, draw, take, label }] of roles.entries()) {
    const x = 24 + (i % 2) * 816,
      y = 84 + Math.floor(i / 2) * 571
    ctx.drawImage(draw(frame), x, y, 800, 450)
    ctx.fillStyle = '#211e30'
    ctx.fillRect(x, y + 450, 800, 100)
    text(x + 22, y + 497, name[0].toUpperCase() + name.slice(1), 'bold 32px system-ui')
    text(x + 22, y + 530, label, '22px system-ui', '#c4bbcf')
    text(x + 394, y + 501, 'BOARD SIZE', 'bold 19px Consolas', '#ffc585')
    text(x + 394, y + 526, '2× VIEW', '18px Consolas', '#c4bbcf')
    const mini = createCanvas(400, 225),
      b = stage(mini, createCanvas)
    b.begin(frame)
    for (let j = 0; j < 7; j++) for (let k = 0; k < 3; k++) b.box(22 * j, 22 * k, 21, 21, '#39354d')
    b.c.save()
    b.c.translate(33, 24)
    fieldAvatar(b.c, look('watcher'), 'Pocket', 0, 0)
    b.c.restore()
    perform(b, { ...take.sample(frame).actors.curse, x: 94, y: 35, scale: 0.92 }, frame)
    ctx.drawImage(mini, 0, 0, 132, 44, x + 523, y + 456, 264, 88)
  }
}
page(5)
writeFileSync(dir + 'lineup.png', card.toBuffer('image/png'))
if (!process.argv.includes('--board')) {
  const frames = []
  for (let f = 0; f < spec.frames; f++) {
    page(f)
    frames.push(card.toBuffer('image/png'))
  }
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
      '-pix_fmt',
      'yuv420p',
      '-c:v',
      'libx264',
      '-crf',
      '16',
      '-movflags',
      '+faststart',
      dir + 'movement.mp4',
    ],
    { windowsHide: true, input: Buffer.concat(frames) },
  )
}
