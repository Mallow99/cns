// Both takes share the same world, camera track and room. Beats are measured
// in frames from the window. The renderer and sound use the same crossing times.
const steady = cinema || document.querySelector('main').dataset.edition === '05'
const comparing = !!$('chase')
const exit = split ? 387/60 : cinema ? 351/60 : steady ? 276 / 60 : comparing ? 279 / 60 : 4.8
const release = split ? 378/60 : cinema ? 342/60 : steady ? 273 / 60 : comparing ? 269 / 60 : 4.63
let land = 7.5, fast = false
const sweepFrame = split ? 74 : cinema ? 53 : 51
const launch = split ? [[0,0],[9,24],[40,40],[54,68],[96,85],[126,120]]
  : cinema ? [[0,0],[6,24],[29,40],[38,68],[69,85],[90,120]]
  : [[0,0],[8,24],[28,40],[40,68],[66,85],[87,120]]
if (steady) {
  land = (R(exit*60) + launch.at(-1)[0])/60
  end = land + (split ? 7.45 : cinema ? 2.85 : 2.55)
  $('seek').max = end
}
const routes = [
  [[0,0],[19,24],[30,40],[46,54.24],[63,68],[76,85],[120,120]],
  [[0,0],[9,24],[14,40],[22,54.24],[30,68],[36,85],[54,120]],
]
function selectCut(blitz) {
  fast = blitz
  land = (279 + routes[+fast].at(-1)[0]) / 60
  end = land + 1.9
  $('seek').max = end
  $('chase').setAttribute('aria-pressed', String(!fast))
  $('snap').setAttribute('aria-pressed', String(fast))
}
if (comparing) selectCut(false)
function atWall(x) {
  if (steady) return (R(exit*60) + launch.find((k) => k[1] === x)[0])/60
  if (!comparing) return exit + (land - exit) * x / 120
  return (279 + routes[+fast].find((k) => k[1] === x)[0]) / 60
}
function distanceAt(t) {
  if (!comparing && !steady) return 120 * min(1,(t - exit)/(land - exit))
  const f = (t - exit) * 60 + 1e-8
  const route = steady ? launch : routes[+fast]
  for (let i = 1; i < route.length; i++) {
    const [b, x1] = route[i], [a, x0] = route[i-1]
    if (f >= b) continue
    const u = clamp((f-a)/(b-a))
    // Front-load the launch. The last pass accelerates down into the road.
    const v = cinema ? u : steady ? (x1 === 120 ? u + 0.33*u*(1-u) : u) :
      i === 1 ? u + 0.32*u*(1-u) : x1 === 120 ? u*(0.55+0.45*u) : u
    return mix(x0,x1,v)
  }
  return 120
}
