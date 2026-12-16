// Local rehearsal seats share the host's wall clock. Only the current
// audience's rendered clip reaches this page. Never cache a previous take.
export function playback() {
  let active, dismissed
  function clear() {
    if (!active) return
    const { video, box, url } = active
    active = null
    video.pause()
    video.removeAttribute('src')
    video.load()
    box.remove()
    URL.revokeObjectURL(url)
  }
  function sync() {
    if (!active) return
    const { video, cue, button } = active
    button.textContent = cue.paused ? 'Paused' : 'Pause'
    button.disabled = cue.paused
    if (cue.paused) video.pause()
    if (video.readyState < 1) return
    const pos = (cue.position + (cue.paused ? 0 : Math.max(0, Date.now() - cue.clock))) / 1000
    if (pos >= video.duration) return clear()
    if (Math.abs(video.currentTime - pos) > 0.065 || cue.paused) video.currentTime = pos
    if (!cue.paused && video.paused)
      video.play().catch(() => {
        if (active?.video === video && !active.cue.paused && video.paused) clear()
      })
  }
  async function show(id, cue, viewer = false) {
    if (!cue) {
      dismissed = null
      return clear()
    }
    if (cue.token === dismissed) return
    if (active?.cue.token === cue.token) {
      active.cue = cue
      return sync()
    }
    clear()
    const box = document.createElement('div'),
      video = document.createElement('video')
    const button = document.createElement('button'),
      sound = document.createElement('button')
    const close = document.createElement('button')
    const item = (active = { box, video, button, cue })
    box.style.cssText =
      'position:fixed;inset:0;z-index:9999;background:#0c0a16;display:grid;place-items:center'
    video.style.cssText =
      'width:100%;height:100%;position:absolute;object-fit:contain;image-rendering:pixelated'
    video.muted = true
    video.playsInline = true
    video.onloadedmetadata = sync
    video.onended = video.onerror = () => {
      if (active === item) clear()
    }
    const controls = document.createElement('div')
    controls.style.cssText =
      'position:absolute;bottom:max(12px,env(safe-area-inset-bottom));display:flex;gap:8px'
    sound.textContent = 'Sound off'
    sound.onclick = () => {
      video.muted = !video.muted
      sound.textContent = video.muted ? 'Sound off' : 'Sound on'
    }
    close.textContent = 'Return to map'
    close.onclick = () => {
      dismissed = cue.token
      clear()
    }
    button.onclick = async () => {
      video.pause()
      button.disabled = true
      try {
        const res = await fetch('/api/seat/act?as=' + encodeURIComponent(id), {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-cns-seat': '1' },
          body: JSON.stringify({ kind: 'pause-film', token: cue.token }),
        })
        if (!res.ok) throw Error()
      } catch {
        if (active === item) clear()
      }
    }
    if (!viewer) controls.append(button)
    controls.append(sound, close)
    box.append(video, controls)
    try {
      const res = await fetch('/api/seat/cinema?' + new URLSearchParams({ as: id, token: cue.token }), {
        cache: 'no-store',
      })
      if (!res.ok) throw Error()
      const blob = await res.blob()
      if (active !== item) return
      item.url = URL.createObjectURL(blob)
      video.src = item.url
      document.body.append(box)
      sync()
    } catch {
      if (active === item) clear()
    }
  }
  document.addEventListener('visibilitychange', sync)
  return { show, clear }
}
