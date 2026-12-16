import { stage } from './stage.mjs'
import { approach } from './approach.mjs'
import { sprites } from './pocket-ride.mjs'
import { shoreline } from './road.mjs'
import { space, plume } from './volume.mjs'
import { smooth } from './camera.mjs'

// An explicitly approved distant view needs no map, origin or room data.
export function coast(plan, createCanvas) {
  const out = createCanvas(400, 225)
  const b = stage(out, createCanvas)
  b.sprite = sprites(createCanvas, b.c)
  const { passenger, driver } = plan.coast
  return (f) => {
    const u = f / (plan.frames - 1)
    const pull = smooth(u / 0.38)
    const approachTime = 518 + u * 272
    const shot = {
      az: 12 + 16 * u,
      el: 4 - 3 * pull,
      distance: 44 + 86 * pull,
      scale: 14 - 8 * pull - 1.1 * u,
      center: [0, 0, 5],
      origin: [193 - 83 * pull - 36 * u, 106 - 30 * pull - 12 * u],
      backdrop: shoreline(approachTime),
    }
    b.begin(f)
    const world = space(out, shot)
    world.march(plume(21 + 13 * smooth(u) + 7 * pull, plan.palette))
    world.finish()
    b.c.save()
    b.c.globalAlpha = smooth((u - 0.04) / 0.1)
    approach(b, approachTime, passenger, driver, true)
    b.c.restore()
    return out
  }
}
