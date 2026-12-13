// Run from the repository root. Chrome, Playwright and FFmpeg are required only to export a movie.
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import '../host/tower.mjs'
const { chromium } = await import('playwright').catch(() => createRequire(process.execPath)('playwright'))
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage()
const fps = 60
const frameCount = 20 * fps
const shield = process.argv.includes('--shield')
const file = shield ? 'CNS-Tower-Shield.mp4' : 'CNS-Tower.mp4'
try {
  await page.goto(pathToFileURL('CNS-Tower.html').href)
  if (shield) await page.click('#ward')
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
}
