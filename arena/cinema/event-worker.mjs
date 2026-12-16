import { parentPort, workerData } from 'node:worker_threads'
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { eventPainter, eventAudio } from './release.mjs'
import { sheet } from './sheet.mjs'
const { createCanvas } = await import('@napi-rs/canvas').catch(() =>
  createRequire(process.execPath)('@napi-rs/canvas'),
)
const { plan, folder } = workerData
const draw = eventPainter(plan, createCanvas)
const marks = plan.shots
  ? plan.shots.flatMap((s) => [
      [s.start, ''],
      [s.start + s.frames - 1, ''],
    ])
  : plan.pocket
    ? [0, Math.floor(plan.pocket.lead / 2), ...[-4, 1, 10, 22, 42, 65].map((n) => plan.pocket.lead + n)].map(
        (f) => [f, ''],
      )
    : plan.blast
      ? [
          0,
          24,
          plan.scene.frames + 10,
          plan.scene.frames + 14,
          plan.scene.frames + 20,
          plan.scene.frames + 33,
          plan.scene.frames + 49,
          plan.frames - 1,
        ].map((f) => [f, ''])
      : undefined
const selected = marks?.filter(([f])=>f>=0 && f<plan.frames)
if (selected && !selected.some(([f])=>f===plan.frames-1)) selected.push([plan.frames-1,''])
const board = sheet(createCanvas, draw, plan.frames, selected).toBuffer('image/png')
writeFileSync(join(folder, 'sound.pcm'), eventAudio(plan))
for (let i = 0; i < plan.frames; i++) {
  writeFileSync(join(folder, i + '.png'), draw(i).toBuffer('image/png'))
  if ((i + 1) % 12 === 0) parentPort.postMessage({ frames: i + 1 })
}
parentPort.postMessage(board.toString('base64'))
