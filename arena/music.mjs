// Procedural ambient tabletop soundtrack (Web Audio API, zero external assets).
// Starts muted ('off') until the DM or player cycles Soft / On.

const MODES = { off: 0, soft: 0.09, on: 0.22 }

export function createSoundtrack() {
  const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext
  let ctx = null,
    master = null,
    echoBus = null,
    rainGain = null,
    lfo = null,
    timer = null
  let mode = 'off',
    scene = { combat: false, treatment: 'lantern' },
    ducked = false,
    step = 0,
    disposed = false

  function targetGain() {
    if (disposed || mode === 'off') return 0
    return (MODES[mode] ?? 0) * (ducked ? 0.22 : 1)
  }

  function applyGain() {
    if (!ctx || !master) return
    const now = ctx.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.setTargetAtTime(targetGain(), now, 0.24)
    if (rainGain) {
      rainGain.gain.cancelScheduledValues(now)
      rainGain.gain.setTargetAtTime(scene.combat ? 0.1 : 0.34, now, 0.4)
    }
  }

  function ensureAudio() {
    if (disposed || !Ctx) return false
    if (!ctx) {
      ctx = new Ctx()
      master = ctx.createGain()
      master.gain.value = 0
      master.connect(ctx.destination)

      // Subtle warm ping-pong-like filtered echo send
      const delay = ctx.createDelay(1.0)
      delay.delayTime.value = 0.38
      const fb = ctx.createGain()
      fb.gain.value = 0.34
      const echoLP = ctx.createBiquadFilter()
      echoLP.type = 'lowpass'
      echoLP.frequency.value = 1100
      echoBus = ctx.createGain()
      echoBus.gain.value = 0.45
      echoBus.connect(delay)
      delay.connect(echoLP)
      echoLP.connect(fb)
      fb.connect(delay)
      echoLP.connect(master)

      // Filtered room rain / air bed
      const len = Math.max(1, Math.floor(ctx.sampleRate * 2))
      const buf = ctx.createBuffer(1, len, ctx.sampleRate)
      const data = buf.getChannelData(0)
      let prev = 0
      for (let i = 0; i < len; i++) {
        prev = prev * 0.965 + (Math.random() * 2 - 1) * 0.075
        data[i] = prev
      }
      const noise = ctx.createBufferSource()
      noise.buffer = buf
      noise.loop = true
      const lp = ctx.createBiquadFilter()
      lp.type = 'bandpass'
      lp.frequency.value = 560
      lp.Q.value = 0.65
      rainGain = ctx.createGain()
      rainGain.gain.value = 0.32
      noise.connect(lp)
      lp.connect(rainGain)
      rainGain.connect(master)
      noise.start()

      // Slow subtle filter shimmer LFO
      lfo = ctx.createOscillator()
      lfo.frequency.value = 0.11
      lfo.start()

      timer = setInterval(tick, 517) // ~116 BPM eighth-note pulse in combat
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    return true
  }

  function voice(freq, dur, { type = 'sine', vol = 0.18, cutoff = 900, detune = 0, wet = 0.3 } = {}) {
    if (!ctx || !master || mode === 'off' || ctx.state !== 'running') return
    const now = ctx.currentTime
    const oscA = ctx.createOscillator()
    const oscB = detune ? ctx.createOscillator() : null
    const filter = ctx.createBiquadFilter()
    const g = ctx.createGain()
    oscA.type = type
    oscA.frequency.setValueAtTime(freq, now)
    if (oscB) {
      oscB.type = type
      oscB.frequency.setValueAtTime(freq, now)
      oscA.detune.setValueAtTime(-detune, now)
      oscB.detune.setValueAtTime(detune, now)
    }
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(cutoff, now)
    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(vol, now + Math.min(0.28, dur * 0.22))
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur)
    oscA.connect(filter)
    if (oscB) oscB.connect(filter)
    filter.connect(g)
    g.connect(master)
    if (wet > 0 && echoBus) {
      const send = ctx.createGain()
      send.gain.value = wet
      g.connect(send)
      send.connect(echoBus)
    }
    oscA.start(now)
    oscA.stop(now + dur + 0.06)
    if (oscB) {
      oscB.start(now)
      oscB.stop(now + dur + 0.06)
    }
  }

  const exploreChords = [
    [146.83, 220.0, 261.63, 329.63], // Dm9
    [116.54, 174.61, 220.0, 293.66], // Bbmaj7
    [196.0, 233.08, 293.66, 349.23], // Gm7
    [110.0, 164.81, 220.0, 277.18], // A7sus/add
  ]
  const exploreNotes = [440, 523.25, 587.33, 659.25, 783.99]
  const combatBass = [73.42, 73.42, 87.31, 65.41]
  const combatArp = [293.66, 349.23, 440, 329.63, 261.63, 349.23, 392, 440]

  function tick() {
    if (disposed || mode === 'off' || !ctx || ctx.state !== 'running') return
    const idx = step++
    if (scene.combat) {
      if (idx % 2 === 0) voice(combatBass[(idx >> 2) % combatBass.length], 0.42, { type: 'sawtooth', vol: 0.26, cutoff: 260, wet: 0.1 })
      voice(combatArp[idx % combatArp.length], 0.3, { type: 'triangle', vol: 0.12, cutoff: 1200, detune: 3, wet: 0.4 })
      if (idx % 4 === 0) voice(88, 0.14, { type: 'sine', vol: 0.24, cutoff: 200, wet: 0 })
      if (idx % 4 === 2) voice(124, 0.09, { type: 'sine', vol: 0.14, cutoff: 260, wet: 0.05 })
    } else {
      const pitchMul = scene.treatment === 'violet' ? 0.94387 : scene.treatment === 'morning' ? 1.05946 : 1
      const bright = scene.treatment === 'morning' ? 1.25 : scene.treatment === 'violet' ? 0.85 : 1
      if (idx % 8 === 0) {
        const chord = exploreChords[(idx >> 3) % exploreChords.length]
        for (const f of chord) {
          voice(f * pitchMul, 4.2, { type: 'sine', vol: 0.12, cutoff: 760 * bright, detune: 4, wet: 0.25 })
        }
      }
      if (idx % 3 === 1 && (idx * 7) % 5 < 3) {
        const note = exploreNotes[(idx * 3) % exploreNotes.length]
        voice(note * pitchMul, 1.4, { type: 'triangle', vol: 0.075, cutoff: 1320 * bright, detune: 2, wet: 0.5 })
      }
    }
  }

  return {
    setMode(next) {
      if (!Object.hasOwn(MODES, next)) return
      mode = next
      if (mode !== 'off') ensureAudio()
      applyGain()
    },
    getMode: () => mode,
    setScene(next = {}) {
      scene = { combat: !!next.combat, treatment: next.treatment ?? 'lantern' }
      applyGain()
    },
    setDucked(on) {
      ducked = !!on
      applyGain()
    },
    dispose() {
      disposed = true
      if (timer) clearInterval(timer)
      timer = null
      if (lfo) try { lfo.stop() } catch {}
      if (ctx) ctx.close().catch(() => {})
      ctx = master = echoBus = rainGain = lfo = null
    },
  }
}
