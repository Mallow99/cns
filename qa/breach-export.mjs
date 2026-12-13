// Run from the repository root. Chrome, Playwright and FFmpeg are required only to export a movie.
import { writeFileSync, mkdtempSync, unlinkSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import '../host/breach.mjs'
const { chromium } = await import('playwright').catch(() => createRequire(process.execPath)('playwright'))
const fps = 60
const compare = process.argv.includes('--compare')
const split = process.argv.includes('--perspectives')
const towerView = process.argv.includes('--tower')
const cinema = split || process.argv.includes('--cinematic')
const steady = process.argv.includes('--steady') || cinema
const blitz = process.argv.includes('--blitz')
if (blitz && !compare) throw Error('Use --compare with --blitz')
const shield = process.argv.includes('--shield')
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage()
const file = split ? 'CNS-Breach-07-' + (shield ? 'Shield' : towerView ? 'Tower' : 'Avery') + '.mp4' :
  steady ? (cinema ? 'CNS-Breach-06' : 'CNS-Breach-05') + (shield ? '-Shield' : '') + '.mp4' : compare
  ? 'CNS-Breach-04-' + (blitz ? 'Blitz' : 'Chase') + (shield ? '-Shield' : '') + '.mp4'
  : shield ? 'CNS-Breach-03-Shield.mp4' : 'CNS-Breach-03.mp4'
const dir = mkdtempSync(join(tmpdir(), 'cns-sfx-')),
  audio = join(dir, 'audio.raw')
try {
  await page.goto(pathToFileURL(split ? 'CNS-Breach-07.html' : cinema ? 'CNS-Breach-06.html' : steady ? 'CNS-Breach-05.html' : compare ? 'CNS-Breach-04.html' : 'CNS-Breach-03.html').href)
  if (split && towerView) await page.selectOption('#view',{label:'Tower'})
  if (blitz) await page.click('#snap')
  if (shield) await page.click('#ward')
  const frameCount = compare || steady ? Math.round((await page.evaluate(() => end)) * fps) + 30 : 10 * fps
  const sound = await page.evaluate(() => {
    const bytes = new Uint8Array(score(shield, tower).buffer)
    let raw = ''
    for (let i = 0; i < bytes.length; i += 16384) raw += String.fromCharCode(...bytes.subarray(i, i + 16384))
    return btoa(raw)
  })
  writeFileSync(audio, Buffer.from(sound, 'base64').subarray(0, frameCount * (44100/fps) * 4))
  const out = spawn(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-i',
      '-',
      '-f',
      'f32le',
      '-ar',
      '44100',
      '-ac',
      '1',
      '-i',
      audio,
      '-c:a',
      'aac',
      '-b:a',
      '160k',
      '-vf',
      'scale=1280:720:flags=neighbor',
      '-c:v',
      'libx264',
      '-crf',
      '15',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      file,
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  )
  const finished = once(out, 'close')
  try {
    for (let i = 0; i < frameCount; i++) {
      const frame = await page.evaluate((t) => {
        jump(t)
        return canvas.toDataURL().split(',')[1]
      }, i / fps)
      if (!out.stdin.write(Buffer.from(frame, 'base64'))) await once(out.stdin, 'drain')
    }
  } finally {
    out.stdin.end()
  }
  const [status] = await finished
  if (status !== 0) throw Error('Encoder exited with ' + status)
  console.log(file, frameCount, 'frames')
} finally {
  await browser.close()
  try {
    unlinkSync(audio)
  } catch (e) {
    if (e.code !== 'ENOENT') throw e
  }
  rmdirSync(dir)
}
