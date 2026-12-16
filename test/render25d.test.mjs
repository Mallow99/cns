import test from 'node:test'
import assert from 'node:assert/strict'
import { interior } from '../arena/locations.mjs'
import { create25dCamera, windowInwardDir, computeLightPolygon } from '../arena/render25d.mjs'
import { door } from '../arena/court.mjs'
import { floor } from '../arena/fight.mjs'
import { transferParty } from '../arena/world.mjs'
import { detectDeviceQuality, resolveQuality, qualityLabel } from '../arena/quality.mjs'

test('windowInwardDir points inward on all exterior walls of generated locations', () => {
  const clinic = interior({ id: 'win-test', type: 'clinic', name: 'Harbor Clinic' })
  const W = clinic.width
  const outsideId = clinic.site?.outside ?? null
  const visAt = (gx, gy) =>
    gx >= 0 && gx < W && gy >= 0 && gy < clinic.height ? clinic.tiles[gy * W + gx] : null
  visAt.width = W

  const wins = clinic.tiles.filter((t) => t.window && t.solid)
  assert.ok(wins.length >= 2, 'Expected windows on generated clinic')
  for (const wTile of wins) {
    const gx = wTile.at % W,
      gy = Math.floor(wTile.at / W)
    const dir = windowInwardDir(visAt, outsideId, gx, gy)
    const targetTile = visAt(gx + dir.dx, gy + dir.dy)
    assert.ok(targetTile && targetTile.kind === 'floor', 'Expected inward neighbor to be a floor tile')
    if (outsideId != null) {
      assert.notEqual(
        targetTile.room,
        outsideId,
        `Window at (${gx},${gy}) pointed outward to street instead of inward`,
      )
    }
  }
})

test('create25dCamera project/unproject round-trips cleanly with and without focusCenter', () => {
  const W = 28,
    H = 18
  for (const az of [0, 45, 135, 225, 315]) {
    for (const camOpts of [
      { az, el: 46, zoomScale: 1 },
      { az, el: 46, zoomScale: 1.32, focusCenter: [14.5, 9] },
    ]) {
      const cam = create25dCamera(W, H, 1232, 792, 'angle', null, camOpts)
      for (const [wx, wy] of [
        [6.5, 8.5],
        [14.2, 9.4],
        [22.7, 13.1],
      ]) {
        const p = cam.project(wx, wy, 0)
        const back = cam.unproject(p.sx, p.sy)
        assert.ok(Math.abs(back.wx - wx) < 0.01, `wx drift ${Math.abs(back.wx - wx)} at az=${az}`)
        assert.ok(Math.abs(back.wy - wy) < 0.01, `wy drift ${Math.abs(back.wy - wy)} at az=${az}`)
      }
    }
  }
})

test('quality tier helpers resolve explicit and auto device tiers safely in Node', () => {
  assert.equal(detectDeviceQuality(), 'high')
  assert.equal(resolveQuality('auto'), 'high')
  assert.equal(resolveQuality('high'), 'high')
  assert.equal(resolveQuality('low'), 'low')
  assert.equal(qualityLabel('auto', 'high'), 'Auto · High')
  assert.equal(qualityLabel('auto', 'low'), 'Auto · Low')
  assert.equal(qualityLabel('low', 'low'), 'Low')
})

test('computeLightPolygon blocks rays at closed doors/walls and spills light when opened', () => {
  const clinic = interior({ id: 'ray-test', type: 'clinic', name: 'Ray Clinic' })
  const closedDoor = clinic.tiles.find((t) => t.kind === 'door' && t.leads === 1 && t.solid)
  const W = clinic.width,
    H = clinic.height
  const dxDoor = (closedDoor.at % W) + 0.5,
    dyDoor = Math.floor(closedDoor.at / W) + 0.5
  const hallTile = [-1, 1, -W, W]
    .map((d) => clinic.tiles[closedDoor.at + d])
    .find((t) => t?.room === 0 && t.kind === 'floor')
  const ox = (hallTile.at % W) + 0.5,
    oy = Math.floor(hallTile.at / W) + 0.5

  const makeVisAt = (s) => {
    const fn = (gx, gy) => (gx >= 0 && gx < W && gy >= 0 && gy < H ? s.tiles[gy * W + gx] : null)
    fn.width = W
    return fn
  }

  // Find the ray direction pointing straight through the closed doorway
  const closedPoly = computeLightPolygon(makeVisAt(clinic), W, H, ox, oy, 5.0, 32)
  const roomFloor = [-1, 1, -W, W]
    .map((d) => clinic.tiles[closedDoor.at + d])
    .find((t) => t?.room === 1 && t.kind === 'floor')
  const rx = (roomFloor.at % W) + 0.5,
    ry = Math.floor(roomFloor.at / W) + 0.5

  // With door closed, no polygon vertex reaches deep into Room 1 past the doorway
  const closedInRoom = closedPoly.some(([px, py]) => Math.hypot(px - rx, py - ry) < 0.7)
  assert.equal(closedInRoom, false)

  // Open the door and confirm rays spill across the doorway into Room 1
  const { to } = transferParty(floor(), clinic, { a: hallTile.at, b: hallTile.at + 1 })
  const opened = door(to, closedDoor.at)
  const openPoly = computeLightPolygon(makeVisAt(opened), W, H, ox, oy, 5.0, 32)
  const avgDist = (poly) =>
    poly.reduce((sum, [px, py]) => sum + Math.hypot(px - ox, py - oy), 0) / poly.length
  assert.ok(avgDist(openPoly) > avgDist(closedPoly), 'Opening door must extend light rays')
  assert.ok(Math.hypot(dxDoor - ox, dyDoor - oy) <= 1.1)
})
