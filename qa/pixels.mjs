import assert from 'node:assert/strict'
export default async function ({ page, stage, shot, sleep }) {
  const checks = await page.evaluate(async () => {
    const { renderer, duration } = await import('/arena/render.mjs')
    const { publicFrame } = await import('/arena/projection.mjs')
    const { floor, transferPlan, perform } = await import('/arena/fight.mjs')
    const { door, move, reveal } = await import('/arena/court.mjs')
    const { onFloor } = await import('/arena/objects.mjs')
    const canvas = document.createElement('canvas')
    const render = renderer(canvas)
    const k = (x, y) => 19 * y + x
    const s = floor('stacks')
    function image(state, motion, zoom) {
      render.draw(555, publicFrame({ state, motion, zoom, grid: true }))
      return canvas.toDataURL()
    }
    const f1 = image(s)
    s.rooms[3].name = 'private'
    s.cast.c.name = 'private'
    s.cast.c.at = k(8, 3)
    s.cast.c.look = { seed: 450 }
    s.objects.find((o) => o.at === k(13, 1)).count = 0
    s.tiles[k(8, 3)].note = 'private'
    const change = image(s) === f1
    const hidden = move(s, 'c', k(9, 4), true)
    const moveHidden = image(hidden.state, { before: s, action: hidden.action, start: 432 }) === f1
    const before = move(door(s, k(7, 9)), 'a', k(5, 9)).state
    const obj = onFloor(before, k(5, 8))[0]
    const { state, action } = perform(before, transferPlan(before, obj, 'throw', k(10, 9)).cmd)
    const digest = JSON.stringify(state)
    const frames = [0, 0.2, 0.39, 0.58, 0.72, 0.83, 1].map((t) =>
      image(state, { before, action, start: 555 - duration(action) * t }),
    )
    const replay = frames[3] === image(state, { before, action, start: 555 - duration(action) * 0.58 })
    const untouched = JSON.stringify(state) === digest
    reveal(state, 2, false)
    const protectedReplay = image(state, { before, action, start: 100 }) === image(state)
    const protectedCamera = image(state, undefined, k(5, 8)) === image(state)
    return {
      change,
      moveHidden,
      replay,
      untouched,
      protectedReplay,
      protectedCamera,
      distinct: new Set(frames).size,
    }
  })
  console.log(checks)
  assert.deepEqual(checks, {
    change: true,
    moveHidden: true,
    replay: true,
    untouched: true,
    protectedReplay: true,
    protectedCamera: true,
    distinct: 7,
  })
  await stage.bringToFront()
  const data = await stage.evaluate(async () => {
    const channel = new BroadcastChannel('cns-annex-v1')
    const packets = []
    channel.onmessage = (e) =>
      e.data !== 'ready' && packets.push(e.data instanceof ImageData ? 'pixels' : typeof e.data)
    channel.postMessage('ready')
    await new Promise((r) => setTimeout(r, 1400))
    channel.close()
    return {
      packets,
      body: document.body.innerText,
      elements: [...document.body.children].map((n) => n.tagName),
    }
  })
  console.log(data)
  assert.ok(data.packets.length >= 3 && data.packets.every((k) => k === 'pixels'))
  assert.equal(data.body, '')
  assert.deepEqual(data.elements, ['CANVAS'])
}
