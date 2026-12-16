import { look } from './cast.mjs'
import { clamp, track } from './camera.mjs'

// Match the saved 04 take at the default marks. For a small change of
// blocking, keep the point of contact framed and cheat the distant plane.
// This function has no access to the board, damage, rolls or private notes.
export function drawRescue(stage, packet, art = {}) {
  const { begin, c, street, signal, person, lead, litter, ease, arc, light, line, r, rush, warning, box } =
    stage
  const { floor: F, round: R, abs, sin, PI } = Math
  const f = 135 + packet.frame
  begin(f)
  if (f < 191) {
    const zoom = 1 + (1 - ease(148, 190)) * (0.23 + 0.035 * ease(135, 147))
    c.translate(98, 108)
    c.scale(zoom, zoom)
    c.translate(-98, -108)
  }
  const subject = art.subject ?? look(packet.protectedId),
    medic = art.witness ?? look(packet.witnessId)
  const { runner, target, witness } = packet
  const pan = (9 - target.x) * 32
  street(pan)
  signal(91 + pan, 144, 1.16)
  const bystanderX = 266 + 32 * (witness.x - target.x - 4)
  const bystanderY = 151 + 16 * (witness.y - target.y + 2)
  const approach = (runner.x - target.x - 9) * 41
  const step = ease(150, 166)
  person(
    medic,
    bystanderX + 13 * step,
    bystanderY,
    4.4,
    f >= 156 && f < 165 ? 2.36 : PI,
    arc(150, 166),
    1,
    0.05 * arc(143, 158),
  )
  litter((f - 135) * 0.14)
  let t = F(f / 2) * 2
  const x =
    track(
      [
        [164, 507],
        [170, 452],
        [175, 395],
        [185, 286],
        [197, 210],
        [201, 192],
        [205, 186],
        [211, 180],
        [221, 179],
      ],
      f,
    )[0] +
    approach * (1 - ease(164, 197))
  const y = 182 + R(2 * abs(sin(t * 0.41))) * (1 - ease(193, 199))
  const [ax, ay, as, tilt] = track(
    [
      [173, 137, 183, 5.55, 0],
      [201, 137, 191, 5.8, 0],
      [204, 125, 194, 5.95, -0.105],
      [209, 66, 207, 6.22, -0.24],
      [215, 12, 224, 6.65, -0.49],
      [221, -68, 261, 7, -0.48],
    ],
    f,
  )
  // Both arms are painted by fieldSprite. No drawn sleeve, elbow, palm or extension overlay.
  const recoil = ease(143, 152)
  const protectedPose = () =>
    person(
      subject,
      ax - 14 * (1 - recoil),
      ay,
      as,
      PI,
      f < 173 ? -arc(143, 152) : f < 203 ? 0 : sin(t * 0.55),
      (f >= 155 && f < 169) || f >= 204 ? 1 : 0,
      tilt + 0.12 * arc(139, 161),
    )
  if (f <= 202) protectedPose()
  if (f >= 164) lead(x, y, 5.25, f < 194 ? 1 : 3)
  if (f > 202) protectedPose()
  const dust = arc(195, 218)
  if (dust > 0)
    for (let j = 0; j < 14; j++) {
      let u = clamp((f - 195 - r(6)) / 17),
        dx = 222 + r(70) * u,
        dy = 182 - r(19) * sin(u * PI)
      line(dx, dy, dx + 9 * dust, dy - 2, '#feb88a')
    }
  if (f > 202 && f < 216)
    for (let j = 0; j < 12; j++) {
      let v = r(120) + 67
      line(ax + 19, v, ax + 25 + r(48), v - 14, '#ffe9c462')
    }
  light(-24, 100, 237, '#ff155558')
  if (f < 197) {
    c.save()
    c.globalAlpha = 0.58 + 0.42 * ease(166, 176)
    rush('#ffc18c55', 32)
    c.restore()
  }
  if (f >= 173 && f < 197) {
    c.save()
    c.translate(-320 * (1 - ease(173, 176)), 0)
    warning()
    c.restore()
  }
  if (f < 197) {
    // Isolate this stream from actor and street drawing.
    let seed = 153
    const rand = (n) => {
      seed = (seed * 16807) % 2147483647
      return (seed / 2147483647) * n
    }
    for (let p = 0; p < 32; p++) {
      let x = ((rand(470) + f * 2) % 470) - 28,
        y = (rand(270) + 540 - f * 0.49) % 270
      box(x, y, 1 + rand(1.4), 1, p % 2 ? '#ffbc8877' : '#afffff77')
    }
  }
  c.resetTransform()
}
