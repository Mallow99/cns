// Every student pose starts with the same native 32-square Stride atlas.
const tile = document.createElement('canvas')
tile.width = 80
tile.height = 56
const ctx = tile.getContext('2d', { willReadFrequently: true })
const palette = {
  i: '#120e22',
  v: '#321a38',
  m: '#703050',
  r: '#eb3452',
  p: '#ffa372',
  a: '#ffe1b5',
  w: '#fffee0',
  s: '#b97f7e',
  g: '#ffad41',
}
function setTile() {
  ctx.setTransform(1, 0, 0, 1, 40, 46)
  ctx.clearRect(-40, -46, 80, 56)
}
function stamp(x, y, rows) {
  rows.forEach((row, j) =>
    [...row].forEach((v, i) => {
      if (palette[v]) {
        ctx.fillStyle = palette[v]
        ctx.fillRect(R(x + i), R(y + j), 1, 1)
      }
    }),
  )
}
function placeTile(x, y, k, angle = 0, pivot = -10) {
  c.save()
  c.translate(R(x), R(y))
  c.scale(k, k)
  c.translate(0, pivot)
  c.rotate(angle)
  c.translate(0, -pivot)
  c.drawImage(tile, -40, -46)
  c.restore()
}
function human(p, x, y, k, theta, step = 0, guard = 0, roll = 0, air = false) {
  setTile()
  ctx.translate(0, -10)
  fieldSprite(ctx, p, 'Stride', theta, now * 1000, step, guard, 0)
  if (air) {
    // Strip only the translucent floor shadow painted by the field renderer.
    const pic = ctx.getImageData(0, 0, 80, 56)
    for (let i = 3; i < pic.data.length; i += 4) if (pic.data[i] < 255) pic.data[i] = 0
    ctx.putImageData(pic, 0, 0)
  }
  placeTile(x, y, k, roll)
}
const skull = [
  '...ii........',
  '..iai....ii..',
  '..isai..iai..',
  '..issaiasi...',
  '...iawaaaai..',
  '..iaawsawaai.',
  '..issaaaaaai.',
  '..iavviivvii.',
  '...isirpriri.',
  '...iaiivvvvi.',
  '...isaaiaai..',
  '....isiiai...',
  '.....iiii....',
]
const torso = [
  '...iaaai...',
  '..ivrrvi...',
  '.iavrrvaai.',
  'iasvprvsasi',
  'isivrrvivsi',
  '.ivsaasivi.',
  '..ivrrvi...',
  '..iaisai..',
  '..ivvvvi...',
  '..immrmi...',
  '..ivvivi...',
]
const shell = [
  '........i...i........',
  '..ii...iai.iai.......',
  '..iai.iisiissi..ii...',
  '.iisaaivviiiviiaai...',
  '.imssavrrrrrvassaai..',
  'iismiaavpipvaaissvi..',
  'ivvvviaavrviaavvmvi..',
  'imrviivaavvaavivrii..',
  'iivmiivvsassvviimvi..',
  '.iivrviviaviivrvii...',
  '...iimviivivvmii.....',
  '.....iiiiiiii........',
]
const leg = [
  '..ivvvi',
  '..ivmvi',
  '..iavi.',
  '..isvi.',
  '..ivvi.',
  '..ivi..',
  '..iri..',
  '..ivi..',
  '..iviai',
  '..iiiii',
]
const talon = [
  '.ii..',
  'iavi.',
  'isvi.',
  'ivvi.',
  'ivri.',
  'iavi.',
  'isvi.',
  'irvi.',
  'iavi.',
  'isii.',
  'iiai.',
  '..i..',
]
const thrust = [
  '...........iiiii',
  'iii...iiiiawwaai',
  'aasiiaawvrrrpsai',
  'vraaaasviiiaaasi',
  'vviivvii..iiiii.',
  'iii.............',
]
const bones = pixels(ctx)
function bone(x, y, u, v, d, tone, light) {
  bones.seg(x, y, u, v, palette.i, d + 2)
  bones.seg(x, y, u, v, palette[tone], d)
  if (light) bones.seg(x, y - 1, u, v - 1, palette[light], 1)
}
// Pixel key poses. The exposed core and split mask persist through the molt.
function curse(x, y, k, t, pose, shielded = false) {
  setTile()
  const gulp = ease(1.6, 2.23, t),
    rise = ease(2.45, 3.36, t)
  const lean = pose === 'lean' ? ease(4.08, 4.23, t) : 0,
    punch = pose === 'punch' ? 1 : 0
  let hx = 1 + 5 * lean + 6 * punch,
    hy = -29 + 3 * lean + 4 * punch
  let fx = hx + 3,
    fy = hy + 12,
    gem
  if (rise < 1) {
    const heave = R(sin(t * 9) * 0.68)
    for (let j of [0, 1, 2]) {
      let dx = -13 + j * 4
      bone(-4, -8, dx, -11 - j, 3, 'v', 'm')
      bone(dx, -11 - j, dx - 4, -2, 2, 'm', 's')
      bones.R(dx - 6, -2, 4, 2, ink)
    }
    stamp(-13, -14 + heave, shell)
    bone(0, -7, 7, -2, 4, 'v', 's')
    bone(7, -2, 10, -1, 2, 'm')
    for (let j = 0; j < 4; j++) bones.R(-10 + j, -9 + j, 2, 1, red)
    hx = 5
    hy = -18 + heave - R(gulp * 3)
    if (rise > 0.28) {
      const yy = -R(rise * 12)
      stamp(-7, -10, leg)
      stamp(1, -10, leg)
      stamp(-4, -10 + yy, torso)
      hx = R(mix(5, 1, rise))
      hy = R(mix(-19, -29, rise))
    }
    stamp(hx - 6, hy, skull)
    gem = [15 - R(5 * gulp), -5 - R(gulp * 7)]
    bone(3, -7, 12, -3, 3, 'v', 'm')
    bone(12, -3, gem[0], gem[1], 2, 'm', 's')
    if (t < 2.22) stamp(gem[0] - 2, gem[1] - 5, ['..i..', '.iri.', 'irpri', 'irwri', '.iri.', '..i..'])
    else gem = null
  } else {
    const lowered = lean + punch
    const sway = sin(t * 7)
    const pelvis = -10 + lowered * 3
    // Split crimson streamers and a narrow waist keep the stance legible.
    for (let j of [1, 2]) {
      let tip = -9 - 6 * lowered - j * 3
      let my = hy + 9 + j * 3 + sway
      bone(hx - 1, hy + 11, -6, my, 1, 'r')
      bones.seg(-6, my, tip, my + (j === 1 ? -3 : 4) + sway, palette.r, 1)
      bones.R(tip, my + (j === 1 ? -3 : 4) + sway, 1, 1, white)
    }
    if (pose==='walk') {
      const s=stepPhase(time)
      for (const d of [-1,1]) {
        const x=R(d*4.8*cos(s))
        const y=R(-2-2*max(0,-d*sin(s)))
        bone(d,-10,x*0.5+1,-6,3,'v','m')
        bone(x*0.5+1,-6,x,y,2,'m','s')
        stamp(x-2,y-1,['iivvi','ivvai','iiiii'])
      }
    } else if (lowered > 0.72) {
      bone(1, pelvis, -5, -5, 3, 'v', 'm')
      bone(-5, -5, -10, -2, 2, 'v', 's')
      bone(2, pelvis, 8, -7, 3, 'v', 'r')
      bone(8, -7, 7, -2, 2, 'v', 's')
      stamp(-12, -3, ['iivvi', 'ivvvai', 'iiiiii'])
      stamp(6, -3, ['ivvi.', 'ivvai', 'iiiii'])
    } else {
      stamp(-5, -10, leg)
      stamp(1, -10, leg)
    }
    const chestY = hy + 10
    if (!punch) stamp(hx + 2, chestY + 1, talon)
    bone(0, pelvis, hx - 1, chestY + 3, 5, 'v', 'm')
    stamp(hx - 6, chestY, torso)
    stamp(hx - 6, hy, skull)
    if (punch) {
      stamp(hx - 2, chestY + 1, thrust)
      fx = hx + 12
      fy = chestY + 3
    } else if (lean) {
      bone(hx - 2, chestY + 2, -4, -10, 3, 'v', 's')
      bone(-4, -10, 1, -10, 3, 'm', 'a')
    } else stamp(hx - 7, chestY + 2, talon)
  }
  placeTile(x, y, k)
  const point = (u, v) => [x + u * k, y + v * k]
  if (gem) glow(...point(gem[0], gem[1] - 3), k * 6, '#ff263bc2')
  return { eye: point(hx + 3, hy + 8), fist: point(fx, fy) }
}
