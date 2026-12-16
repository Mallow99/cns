// Time is local to the take. Use frames for authored poses and seconds to
// align audio and cuts of different rates. Interpolation clamps at each end.
export const clamp = (u) => Math.min(1, Math.max(0, u))
export const mix = (a, b, u) => a + (b - a) * u
export function smooth(u) {
  u = clamp(u)
  return u * u * (3 - 2 * u)
}
export function track(keys, t) {
  let i = 0
  while (i < keys.length - 2 && t > keys[i + 1][0]) ++i
  const a = keys[i],
    b = keys[i + 1]
  return a.slice(1).map((n, k) => mix(n, b[k + 1], clamp((t - a[0]) / (b[0] - a[0]))))
}

// A real perspective projection. All layers, including foreground obstructions,
// use the same lens. Roll is radians. Elevation and azimuth are degrees.
export function lens({ az, el, scale, roll = 0, center = [2.5, 0, 1.28], origin = [200, 114], distance = 44 }) {
  const a = (az * Math.PI) / 180,
    b = (el * Math.PI) / 180
  const { sin, cos } = Math
  return (x, z, h = 0) => {
    x -= center[0]
    z -= center[1]
    const across = x * cos(a) - z * sin(a),
      depth = z * cos(a) + x * sin(a),
      u = h - center[2]
    const k = scale / (1 - (cos(b) * depth + sin(b) * u) / distance),
      v = depth * sin(b) - u * cos(b)
    return [
      origin[0] + (across * cos(roll) - v * sin(roll)) * k,
      origin[1] + (across * sin(roll) + v * cos(roll)) * k,
      k,
    ]
  }
}
export function orbit(
  progress,
  {
    start = -24,
    sweep = -164,
    profile = [
      [0, 35, 10.45, -0.13],
      [0.25, 22, 11.5, -0.06],
      [0.41, 18, 13.5, 0],
      [0.66, 29, 10.8, 0.1],
      [1, 14, 10, 0.04],
    ],
  } = {},
) {
  const t = clamp(progress),
    u = smooth(t) * 0.48 + t * 0.52
  const [el, scale, roll] = track(profile, u)
  return { az: start + sweep * u, el, scale, roll }
}
