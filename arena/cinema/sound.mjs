// The mixer and image sampler use the same integer frame clock.
// Render PCM directly for both the browser rehearsal and the movie.
export const rate = 44100
export function mixScene(scene) {
  const n = Math.round((scene.frames * rate) / 24),
    out = new Float32Array(n)
  const { sin, PI, exp } = Math
  let seed = 5853
  function note(at, frames, hz, end, gain, wave = 'sine', decay = 2, attack = 0.005) {
    const start = Math.round((at * rate) / 24),
      samples = Math.round((frames * rate) / 24)
    let phase = 0,
      low = 0
    for (let i = 0; i < samples && i + start < n; i++) {
      const u = i / samples
      phase += (hz * (end / hz) ** u) / rate
      const env = Math.min(1, i / (attack * rate), (samples - i) / 300) * exp(-decay * u)
      let v = sin(2 * PI * phase)
      if (wave === 'triangle') v = 1 - 4 * Math.abs((phase % 1) - 0.5)
      if (wave === 'chip') v = phase % 1 < 0.28 ? 1 : -0.389
      if (wave === 'noise') {
        seed = (seed * 16807) % 2147483647
        low += Math.min(0.99, (6 * (hz + (end - hz) * u)) / rate) * (seed / 1073741824 - 1 - low)
        v = low
      }
      out[start + i] += gain * v * env
    }
  }
  const blow = (scene.fx ?? []).find((e) => e.kind === 'impact')
  const hit = blow?.at
  if (scene.music && scene.music !== 'off') {
    const drive = scene.music === 'drive'
    const progression = [0, -4, -2, -5],
      arp = [0, 7, 12, 15, 19, 15, 12, 7]
    let j = 0
    for (let at = 0; at < scene.frames; at += drive ? 5 : 8, j++) {
      const distance = hit === undefined ? Infinity : hit - at
      if (distance <= 3 && distance >= -22) continue
      const root = 73.416 * 2 ** (progression[Math.floor(j / 8) % 4] / 12)
      const gain = drive ? 0.1 : 0.066,
        step = drive ? 5 : 8
      if (j % 4 === 0) note(at, step * 4, root, root, gain * 1.8, 'triangle', 0.9)
      const freq = 2 * root * 2 ** (arp[j % 8] / 12)
      note(at, step * 1.6, freq, freq, gain, 'chip', 2.3)
      note(at + 2.5, step * 1.4, freq / 2, freq / 2, gain * 0.45, 'triangle', 2)
      if (drive) {
        if (j % 4 === 0) note(at, 5, 137, 39, 0.37, 'sine', 3)
        if (j % 4 === 2) note(at, 4, 6400, 190, 0.27, 'noise', 4)
        note(at, 2, 6200, 3000, 0.09, 'noise', 5)
        if (distance < 40 && distance > 4) note(at + 2.5, 2, 4600, 440, 0.22, 'noise')
      }
    }
  }
  // Cut the music bed only. Contact, air and delayed rubble have their own tails.
  if (blow?.style) {
    const cut = blow.style === 'crush' ? 14 : 10
    for (let i = 0; i < n; i++) {
      const f = (i * 24) / rate - hit
      out[i] *= Math.max(0, Math.min(1, Math.max((-cut - f) / 2, (f - 37) / 9)))
    }
  }
  for (const [t, type] of scene.sound ?? []) {
    switch (type) {
      case 'load':
        note(t, 14, 90, 343, 0.19, 'triangle', 0.9, 0.34)
        note(t, 14, 170, 2700, 0.27, 'noise', 0.9, 0.36)
        break
      case 'snap':
        note(t, 2, 3300, 146, 0.68, 'noise', 3, 0.001)
        note(t, 3, 724, 51, 0.37, 'triangle', 3, 0.001)
        break
      case 'thump':
        note(t, 9, 154, 37, 0.89, 'sine', 3, 0.001)
        note(t, 3, 2400, 130, 0.5, 'noise', 4, 0.001)
        break
      case 'rupture':
        note(t, 20, 109, 35, 1.12, 'sine', 2.7, 0.001)
        note(t, 7, 350, 53, 0.47, 'triangle', 3, 0.001)
        note(t, 10, 8700, 850, 1.16, 'noise', 4, 0.001)
        for (let j = 0; j < 7; j++)
          note(t + j * 0.67, 1, 6800 - j * 470, 130, 0.75 / (1 + j * 0.17), 'noise', 4, 0.0006)
        note(t + 1.4, 19, 2100, 89, 0.75, 'noise', 3, 0.009)
        break
      case 'rumble':
        note(t, 23, 64, 33, 0.41, 'sine', 3)
        note(t, 27, 380, 75, 0.96, 'noise', 3)
        break
      case 'chip':
        note(t, 2.2, 940, 367, 0.09, 'triangle', 4)
        note(t, 2, 3400, 340, 0.27, 'noise', 3, 0.001)
        break
      case 'bell':
      case 'chime':
        for (const m of [1, 2.006, 3.02]) note(t, 38, 587 * m, 587 * m, 0.19 / m, 'sine', 4)
        note(t + 5, 31, 880, 880, 0.15, 'sine', 4)
        break
      case 'wind':
        note(t, 18, 310, 4300, 0.25, 'noise', 1, 0.23)
        break
      case 'step':
        note(t, 3, 200, 42, 0.24)
        note(t, 2, 3400, 560, 0.16, 'noise')
        break
      case 'rise':
        note(t, 26, 110, 790, 0.19, 'triangle', 0, 0.91)
        note(t, 26, 330, 5400, 0.25, 'noise', 0, 0.85)
        break
      case 'hit':
        note(t, 19, 161, 31, 0.87, 'sine', 3, 0.001)
        note(t, 7, 6300, 320, 0.84, 'noise', 5, 0.001)
        note(t, 4, 720, 37, 0.49, 'triangle', 3, 0.001)
        break
      case 'crash':
        note(t, 22, 3300, 150, 0.58, 'noise', 3)
        for (let j = 0; j < 12; j++) note(t + j * 1.3, 2, 3500 - j * 179, 230, 0.3 / (1 + j * 0.21), 'noise')
        break
      case 'pulse':
        note(t, 10, 88, 46, 0.44)
        note(t + 3, 7, 124, 57, 0.22)
        break
      case 'hiss':
        note(t, 8, 5600, 560, 0.23, 'noise')
        break
    }
  }
  const pcm = new Int16Array(n)
  for (let i = 0; i < n; i++)
    pcm[i] = Math.round(29000 * Math.tanh(out[i] * 1.24) * Math.min(1, (n - i) / 3300))
  return pcm
}
