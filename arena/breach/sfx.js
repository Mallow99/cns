// Original, deterministic foley. One timeline for offline renders and the timed player.
function score(blocked, witness) {
  const hz = 44100,
    data = new Float32Array((split ? 17 : cinema ? 11 : 10) * hz)
  let seed = 4171
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function sound(start, len, vol, bass, high, noise = 0.0, rise = 0.004) {
    let index = R(start * hz),
      ph = 0,
      filt = 0
    for (let j = 0; j < len * hz; j++) {
      let t = j / hz,
        p = t / len
      ph += ((bass + high * (1 - p) ** 6) * PI * 2) / hz
      let env = min(1, t / rise) * (1 - p) ** 3
      filt += (random() * 2 - 1 - filt) * min(1, (bass * 5) / hz)
      data[index + j] += vol * env * ((1 - noise) * sin(ph) + noise * filt * min(15, Math.sqrt(hz / bass)))
    }
  }
  function thud(t, power) {
    sound(t, 0.79, 0.53 * power, 44, 80, 0.23)
    sound(t, 0.31, 0.4 * power, 142, 550, 0.86)
    sound(t, 0.17, 0.26 * power, 2222, 330, 1)
    sound(t + 0.042, 0.88, 0.39 * power, 66, 28, 0.93)
  }
  function scatter(t, vol, glass) {
    for (let j = 0; j < 50; j++)
      sound(
        t + random() ** 2 * 0.59,
        0.08 + random() * 0.22,
        vol * random() * 0.046,
        glass ? 1450 + random() * 4800 : 75 + random() * 340,
        0,
        glass ? 0.38 : 0.9,
      )
  }
  sound(0.045, 2.5, 0.12, 57, 12, 0.79, 0.29)
  sound(0.17, 1.4, 0.1, 328, 20, 0.04)
  sound(0.27, 1.2, 0.065, 492, 0, 0)
  sound(1.2, 0.9, 0.11, 250, 50, 1, 0.12)
  sound(1.68, 1.46, 0.16, 680, -480, 0.05, 0.55)
  thud(2.21, 0.43)
  sound(2.31, 1.8, 0.35, 120, -58, 0.96, 0.44)
  thud(3.04, 0.65)
  scatter(3.06, 0.42, false)
  sound(split ? 4.04 : cinema ? 3.83 : 3.59, 0.62, 0.092, 1720, -520, 0.15)
  if (cinema) {
    // Sparse minor ninth chord. Drop the bed out just before the lunge.
    for (const [i,f] of [73.42,110,146.83,174.61,220,329.63].entries()) {
      sound(0.78+i*0.075,3.4,0.079/(1+i*0.38),f,0,0.02,0.55)
      sound(reveal+i*0.025,1.88,0.098/(1+i*0.29),f*0.75,0,0.05,0.11)
    }
    sound(reaction+0.04,0.33,0.24,57,26,0.22)
    sound(reaction+0.25,0.32,0.12,71,46,0.24)
    sound(reaction+0.25,0.33,0.09,935,-230,1,0.07)
    sound(impact-0.34,0.15,0.17,190,15,0.8)
  }
  sound(impact-0.16, 0.22, 0.48, 680, 230, 1, 0.09)
  thud(impact, 1.3)
  if (blocked) {
    scatter(impact, 0.95, true)
    for (let f of [415, 622, 830, 1251]) sound(impact, 2.1, 0.13, f, 5)
  } else {
    sound(comparing || steady ? release : 4.55, steady ? 0.55 : 1.2, 0.36, 203, 83, 1, steady ? 0.01 : comparing ? 0.045 : 0.18)
    if (steady) {
      sound(release, 0.09, 0.34, 1820, 800, 0.98, 0.001)
      sound(release, 0.23, 0.24, 289, 977, 0.62)
    }
    thud(exit, cinema ? 0.49 : 0.73)
    scatter(exit, 0.91, true)
    if (split && witness) {
      // Only distant street noise reaches the survivors. Glass underfoot and
      // the wind through the gap anchor the sound on this side of the wall.
      sound(exit+0.12,6.9,0.27,117,32,1,1.34)
      for(let j=1;j<=6;j++) {
        let a=walkIn,b=arrival
        for(let k=0;k<14;k++){
          const mid=(a+b)/2
          if(walkProgress(mid)<j/6)a=mid
          else b=mid
        }
        sound(a,0.23,0.14,89,90,0.5)
        sound(a+0.01,0.16,0.072,436,32,1)
        if(j>=5) scatter(a,0.22,true)
      }
      for (const note of [73.42,110,155.56]) sound(arrival+0.22,4.65,0.072,note,0,0.09,0.23)
      sound(overheadAt-0.25,0.8,0.063,440,2,0.04,0.08)
    }
    if (!witness) {
      sound(exit + 0.1, comparing || steady ? land-exit+0.1 : 3.9, 0.27, 175, 126, 1, comparing || steady ? (fast ? 0.12 : 0.4) : 0.63)
      const pass = fast ? 0.1 : 0.26
      const sweep = steady ? exit + sweepFrame/60 - pass : comparing ? atWall(54.24)-pass : 5.71
      sound(sweep, comparing ? pass*3.2 : 0.84, 0.46, 114, 86, 0.99, pass)
      for (let [d, entry] of strikes.slice(1)) {
        let at = atWall(d)
        thud(at, (entry ? 0.57 : 0.8) * (fast ? 0.78 : 1))
        scatter(at, fast ? 0.42 : 0.62, true)
      }
      sound(land - (fast ? 0.29 : 0.61), fast ? 0.58 : 1.2, 0.28, 395, 0, 1, fast ? 0.21 : 0.47)
      thud(land, 1.23)
      thud(land + 0.103, 0.7)
      scatter(land + 0.14, 1, false)
      sound(land + 0.13, 1.88, 0.42, 49, 25, 0.98)
      if (cinema) {
        for (let i=R((aftermath-0.065)*hz);i<data.length;i++)
          data[i] *= 1-ease(aftermath-0.065,aftermath+0.01,i/hz)
        for (const gap of [0.96,1.09,1.52,1.58,1.88]) {
          sound(land+gap,0.12,0.052,760+random()*560,102,0.81)
          sound(land+gap,0.23,0.041,154,56,0.47)
        }
        sound(land+1.12,1.6,0.048,110,0,0.07,0.32)
        sound(land+1.12,1.6,0.026,165,0,0.03,0.32)
        if(split) {
          sound(reverseCut,5.1,0.12,155,13,1,0.55)
          sound(reverseCut+0.09,3.5,0.115,55,12,0.93,0.28)
          for(const [j,f] of [110,164.81,220,261.63,329.63].entries()) {
            sound(reverseCut+0.14*j,4.4,0.065/(1+j*0.27),f,0,0.04,0.55)
          }
          sound(shoulderCut+0.25,0.68,0.089,368,-84,1,0.17)
          scatter(shoulderCut+0.37,0.14,false)
          sound(shoulderCut+0.85,2.24,0.061,146.83,0,0.04,0.28)
        }
      }
    }
  }
  for (let i = 0; i < data.length; i++) data[i] = 0.79 * Math.tanh(data[i])
  return data
}
let ac, source, started, offset
const sounds = new Map()
function syncSound() {
  if (source) {
    source.stop()
    source = null
  }
  if (!playing || !$('sound').checked || !window.AudioContext) return
  ac ??= new AudioContext()
  ac.resume()
  const key = shield ? 'shield' : tower ? 'tower' : fast ? 'blitz' : 'launch'
  if (!sounds.has(key)) {
    const samples = score(shield, tower),
      buffer = ac.createBuffer(1, samples.length, 44100)
    buffer.copyToChannel(samples, 0)
    sounds.set(key, buffer)
  }
  source = ac.createBufferSource()
  source.buffer = sounds.get(key)
  source.playbackRate.value = +$('speed').value
  source.connect(ac.destination)
  offset = time
  started = ac.currentTime
  source.start(started, time)
}
