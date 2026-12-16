// Local rehearsal. A cue prepares a single outcome. Sampling a frame never
// applies it. The host owns this object. Only view() can cross to a viewer.
export function rehearse(cue, scene) {
  const { fps, length } = cue
  if (![fps, length].every((n) => Number.isSafeInteger(n) && n > 0)) throw Error('Invalid clock')
  const before = structuredClone(scene)
  const plan = cue.prepare(structuredClone(before))
  let frame = 0,
    phase = plan.reason ? 'blocked' : 'ready',
    result
  let start, base
  const current = () => result ?? before
  function finish() {
    if (phase === 'blocked' || phase === 'cancelled') return
    if (!result) result = plan.commit()
    frame = length
    phase = 'ended'
  }
  function seek(n) {
    if (phase === 'blocked' || phase === 'cancelled' || !Number.isFinite(n)) return
    // Scrubbing, even to the last image, never approves the outcome.
    frame = Math.max(0, Math.min(length - 1, Math.floor(n)))
    phase = 'paused'
  }
  return {
    get frame() {
      return frame
    },
    get phase() {
      return phase
    },
    get reason() {
      return plan.reason
    },
    get settled() {
      return result !== undefined
    },
    get scene() {
      return structuredClone(current())
    },
    view(id) {
      if (phase === 'blocked' || phase === 'cancelled') return null
      return plan.view(id, Math.min(frame, length - 1), frame === length)
    },
    play(now) {
      if (phase === 'blocked' || phase === 'cancelled' || phase === 'playing') return
      if (phase === 'ended') frame = 0
      base = frame
      start = now
      phase = 'playing'
    },
    tick(now) {
      if (phase !== 'playing') return
      const elapsed = Math.max(0, now - start)
      frame = base + Math.floor((elapsed * fps) / 1000)
      if (frame >= length) finish()
    },
    pause() {
      if (phase === 'playing') phase = 'paused'
    },
    seek,
    skip: finish,
    cancel() {
      if (result || phase === 'blocked') return
      frame = 0
      phase = 'cancelled'
    },
  }
}
