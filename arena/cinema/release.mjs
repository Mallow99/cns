import { directMoment } from './moment.mjs'
import { coast } from './coast.mjs'
import { releaseCamera, spatial } from './spatial.mjs'
import { compile } from './timeline.mjs'
import { painter } from './paint.mjs'
import { mixScene, rate } from './sound.mjs'
import { noise } from './sets.mjs'

const { PI } = Math
export function eventPainter(plan, createCanvas) {
  if (plan.shots) {
    const shots = plan.shots.map((s) => ({ ...s, draw: eventPainter(s, createCanvas) }))
    return (f) => {
      const shot = shots.findLast((s) => s.start <= f)
      return shot.draw(f - shot.start)
    }
  }
  if (plan.coast) return coast(plan, createCanvas)
  if (plan.pocket) {
    const draw = spatial(plan, createCanvas)
    const { lead, release, line } = plan.pocket
    return (f) => {
      const pre = f < lead,
        progress = f / lead
      const age = f - lead
      const t = pre ? -12 + 12 * progress : age < 10 ? age : 10 + (29 * (age - 10)) / (release - 10)
      const shot = releaseCamera(t)
      // Keep the interior frame inside the impact when there is no established
      // exterior. Otherwise the camera backs into empty, undisclosed space.
      if (!pre && !plan.exterior) {
        const pull = Math.min(1, t / 18)
        shot.scale += 21 * pull * (2 - pull)
        shot.center[2] -= 0.85 * pull
      }
      if (!pre && age < 7) {
        const fade = (1 - age / 7) ** 2
        shot.scale += 44 * fade
        shot.center[2] += 0.25 * fade
      }
      const source = (plan.opening ?? plan.board).cast[plan.pocket.source]
      const contact = plan.pocket.contact
      if (contact) {
        shot.az =
          (contact.side < 0 ? 180 : 0) +
          contact.side * (shot.az + 28) -
          (Math.atan2(contact.dz, contact.dx) * 180) / Math.PI
        if (pre) {
          shot.el = contact.raised ? 48 - progress * 10 : 21 - progress * 13
          shot.center[0] = contact.dx * 0.19
          shot.center[1] = contact.dz * 0.19
        }
      } else shot.az += 46 - ((source?.face ?? 0) * 180) / Math.PI
      if (pre) {
        shot.scale *= 1 + 0.22 * Math.sin(progress * Math.PI)
        shot.center[2] = 0.85
      }
      if (plan.pocket.subject) {
        const directed=directMoment(shot,plan.pocket.subject,f)
        if(contact)directed.az=(contact.side<0?180:0)-(Math.atan2(contact.dz,contact.dx)*180)/Math.PI
      }
      const canvas = draw(t, shot)
      if (pre && line && progress >= 0.15 && progress < 0.73) {
        const ctx = canvas.getContext('2d')
        ctx.save()
        ctx.font = 'bold 12px Consolas,monospace'
        ctx.textAlign = 'center'
        const split = line.length <= 44 ? -1 : line.lastIndexOf(' ', 42)
        const lines = split < 0 ? [line] : [line.slice(0, split), line.slice(split + 1)]
        ctx.fillStyle = '#100e20df'
        ctx.fillRect(0, 219 - lines.length * 17, 400, 6 + lines.length * 17)
        ctx.fillStyle = '#fff4d1'
        lines.forEach((l, i) => ctx.fillText(l, 200, 214 - 17 * (lines.length - 1 - i), 380))
        ctx.restore()
      }
      return canvas
    }
  }
  const { scene, palette } = plan
  const take = compile(scene)
  for (const [role, portrait] of Object.entries(plan.portraits)) take.scene.actors[role].look = portrait
  const intro = painter(
    take,
    createCanvas,
    plan.automatic
      ? (c, f) => {
          c.fillStyle = '#100e20'
          c.fillRect(-400, -300, 1200, 900)
          c.save()
          c.translate(200, 150)
          for (let i = 0; i < 120; i++) {
            const a = i * 2.4,
              r = 26 + ((noise(i) * 180 + 180 - f * 3) % 180)
            c.fillStyle = palette[i % 3] + '85'
            c.save()
            c.rotate(a)
            c.fillRect(r, 0, 2 + noise(9 * i) * 24, 1)
            c.restore()
          }
          c.restore()
        }
      : undefined,
  )
  if (!plan.blast) return intro
  const draw = spatial(plan, createCanvas)
  return (f) => {
    if (f >= 12 && f < scene.frames + 12) return intro(f - 12)
    return draw(f < 12 ? f - 12 : f - scene.frames - 12)
  }
}
export function eventAudio({ scene, frames, blast, exterior, shots, pocket, coast: road }) {
  if (shots) {
    const sample = (f) => Math.round((f * rate) / 24)
    const track = new Int16Array(sample(frames))
    for (const shot of shots) {
      const offset = sample(shot.start)
      track.set(eventAudio(shot).subarray(0, sample(shot.start + shot.frames) - offset), offset)
    }
    return track
  }
  if (pocket) {
    const hit = pocket.lead
    if(pocket.subject){
      const cues={wall:['crash','chip'],door:['snap','step'],impact:['thump','pulse'],detail:['snap'],portrait:[]}
      return mixScene({frames,music:'off',fx:[],sound:[[0,'wind'],...cues[pocket.subject.kind].map((cue,i)=>[hit+i*7,cue])]})
    }
    return mixScene({
      frames,
      music: 'off',
      fx: [],
      sound: [
        [0, 'wind'],
        [hit - 49, 'pulse'],
        [hit - 32, 'load'],
        [hit - 24, 'rise'],
        [hit, 'rupture'],
        [hit + 2, 'thump'],
        [hit + 7, 'rumble'],
        [hit + 28, 'crash'],
        [hit + 44, 'chip'],
      ],
    })
  }
  if (road) {
    const pcm = mixScene(scene)
    let phase = 0,
      seed = 192,
      air = 0
    for (let i = 0; i < pcm.length; i++) {
      const u = i / pcm.length
      phase += (2 * Math.PI * (47 + 27 * u + 3 * Math.sin(13 * u))) / rate
      seed = (seed * 16807) % 2147483647
      air = 0.95 * air + 0.05 * (seed / 1073741824 - 1)
      const gain = Math.min(1, u * 6, (1 - u) * 9)
      pcm[i] = Math.round(
        29000 *
          Math.tanh(
            pcm[i] / 30000 + gain * (0.064 * Math.sin(phase) + 0.03 * Math.sin(phase * 2) + 0.5 * air),
          ),
      )
    }
    return pcm
  }
  if (!blast) return mixScene(scene)
  const at = scene.frames + (exterior ? 16 : 12)
  return mixScene({
    frames,
    music: scene.music,
    sound: [
      [0, 'wind'],
      ...scene.sound.map(([t, ...cue]) => [t + 12, ...cue]),
      [at, 'rupture'],
      [at + 2, 'thump'],
      [at + 6, 'rumble'],
      [at + 22, 'crash'],
      [at + 40, 'chip'],
    ],
    fx: scene.fx.map((e) => ({ ...e, at: e.at + 12 })),
  })
}
export { rate }
