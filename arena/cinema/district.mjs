// Turn the same ground coordinates through Beam 04's lens. One street unit
// equals the height of 1/0.085 native sprite pixels at the default scale.
import { lens, orbit } from './camera.mjs'
const units = 3.65 / 0.085
const street = (x, foot) => [2.5 + (x - 200) / units, (foot - 186) / units]
export function district(shot, arc) {
  const [first, last, start, sweep] = arc
  const camera = orbit((shot.f - first) / (last - first), { start, sweep })
  camera.scale *= 2.05
  const P = lens(camera)
  const a = (camera.az * Math.PI) / 180
  const actors = {}
  for (const [id, r] of Object.entries(shot.actors)) {
    const [x, z] = street(r.x, r.y)
    const [u, v, k] = P(x, z)
    const [ahead, below] = P(x + r.dir * 0.12, z)
    const theta = Math.atan2((below - v) / Math.sin((camera.el * Math.PI) / 180), ahead - u)
    actors[id] = {
      ...r,
      x: u,
      y: v,
      dir: Math.cos(theta) < 0 ? -1 : 1,
      theta,
      groundAngle: Math.atan2(below - v, ahead - u),
      scale: (r.scale * k) / units,
      lift: (r.lift * k) / units,
      depth: k,
    }
  }
  const fx = shot.fx.map((e) => {
    const role = shot.actors[e.target]
    const ground = role?.y ?? 186
    const [x, y, k] = P(...street(e.x, ground), (ground - e.y) / units)
    return { ...e, x, y, ratio: k / units }
  })
  return {
    ...shot,
    actors,
    fx,
    project: (x, y) => [x, y],
    cx: 200,
    cy: 112.5,
    zoom: 1,
    district: { camera, P, ground: shot.actors },
  }
}
