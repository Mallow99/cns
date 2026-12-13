import test from 'node:test'
import assert from 'node:assert/strict'
import { appearance, studyPoint, studyPose } from '../arena/actors.mjs'

test('both character angles keep ground contacts and project the same moving hand', () => {
  for (const width of [0.9, 1.1]) {
    const look = appearance({ width })
    for (let i = 0; i < 37; i++) {
      const angle = (i * 2 * Math.PI) / 37
      const pose = studyPose(look, angle, 321, { step: angle, stride: 1, reach: 1, twist: 0.42 })
      const point = (joint, tilt) => studyPoint(264, 456, pose, joint, tilt)
      for (const {
        boot: [f, s],
      } of pose.legs) {
        assert.deepEqual(point([f, s, 0], 0), point([f, s, 0], 0.78))
      }
      const hand = pose.arms[1].hand
      const [x, y] = point(hand, 0)
      assert.ok(Number.isFinite(x + y))
      assert.deepEqual(point(hand, 0.78), [x, y - hand[2] * 0.78])
      assert.ok(Math.abs(Math.hypot(x - 264, y - 456) - Math.hypot(...hand.slice(0, 2))) < 1e-9)
    }
  }
})
