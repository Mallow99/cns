import { Worker } from 'node:worker_threads'
import { randomUUID } from 'node:crypto'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { available, planEvent } from '../arena/cinema/event.mjs'
import { rate } from '../arena/cinema/sound.mjs'

export async function renderTake(plan, signal, progress) {
  const folder = await mkdtemp(join(tmpdir(), 'cns-shot-'))
  const run = promisify(execFile)
  try {
    signal.throwIfAborted()
    const board = await new Promise((resolve, reject) => {
      const worker = new Worker(new URL('../arena/cinema/event-worker.mjs', import.meta.url), {
        workerData: { plan, folder },
        execArgv: [],
      })
      let image
      const stop = () => worker.terminate()
      signal.addEventListener('abort', stop, { once: true })
      worker.on('message', (value) => {
        if (typeof value === 'string') image = value
        else progress?.(value.frames)
      })
      worker.once('error', reject)
      worker.once('exit', () => {
        signal.removeEventListener('abort', stop)
        if (!image || signal.aborted) reject(Error('Render interrupted'))
        else resolve(image)
      })
    })
    const options = { cwd: folder, signal, windowsHide: true, timeout: 60000 }
    await run(
      'ffmpeg',
      [
        '-v',
        'error',
        '-framerate',
        '24',
        '-i',
        '%d.png',
        '-f',
        's16le',
        '-ar',
        String(rate),
        '-ac',
        '1',
        '-i',
        'sound.pcm',
        '-vf',
        'scale=800:450:flags=neighbor',
        '-pix_fmt',
        'yuv420p',
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '15',
        '-g',
        '24',
        '-movflags',
        '+faststart',
        '-c:a',
        'aac',
        '-b:a',
        '160k',
        'shot.mp4',
      ],
      options,
    )
    const { stdout } = await run(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'stream=codec_type,nb_frames,duration', '-of', 'json', 'shot.mp4'],
      options,
    )
    const { streams } = JSON.parse(stdout)
    if (
      +streams.find((s) => s.codec_type === 'video')?.nb_frames !== plan.frames ||
      !(Math.abs(+streams.find((s) => s.codec_type === 'audio')?.duration - plan.frames / 24) < 0.06)
    )
      throw Error('Incomplete export')
    return { board, video: await readFile(join(folder, 'shot.mp4')) }
  } finally {
    await rm(folder, { recursive: true, force: true, maxRetries: 4 })
  }
}

// Production owns the immutable plan. Only an attached, reviewed cut can publish.
export function cinema(table, notify, render = renderTake, now = Date.now, archive, finished = () => {}) {
  const pending = new Set()
  const failures = []
  let event, job, timer
  function clear(cancel = true) {
    clearTimeout(event?.fallback)
    const active = job?.live
    if (cancel) event?.controller.abort()
    event = job = null
    clearTimeout(timer)
    if (active) notify()
  }
  function end() {
    clear(false)
    finished()
  }
  const elapsed = () => job.offset + (job.paused ? 0 : now() - job.started)
  function cue(id) {
    const take = job?.live && job.takes.get(id)
    if (!take) return null
    const position = elapsed() - take.delay
    if (position < 0 || position >= take.duration) return null
    return { token: take.token, position, paused: job.paused, clock: now() }
  }
  function tick() {
    clearTimeout(timer)
    const at = elapsed()
    const remaining = [...job.takes.values()]
      .flatMap((t) => [t.delay - at, t.delay + t.duration - at])
      .filter((d) => d > 0)
    if (!remaining.length) return end()
    if (!job.paused) timer = setTimeout(tick, Math.ceil(Math.min(...remaining)))
    notify()
  }
  function pause() {
    job.offset = elapsed()
    job.paused = true
    tick()
  }
  function estimate(cut) {
    if (cut.ready) return 0
    if (!cut.done) return null
    return Math.max(1000, Math.round(((now() - cut.started) * (cut.total - cut.done)) / cut.done))
  }
  function scheduleShort(owner, full) {
    if (
      !owner.quick ||
      !owner.autoShort ||
      owner.attempted ||
      owner !== event ||
      job ||
      full.ready ||
      owner.cuts.size !== 1 ||
      !owner.cuts.has(full.token)
    )
      return
    const elapsed = now() - owner.started
    const remaining = estimate(full)
    const target = owner.budget * (remaining == null || remaining + elapsed >= owner.budget ? 0.4 : 0.7)
    clearTimeout(owner.fallback)
    if (elapsed >= target) {
      owner.attempted = true
      command({ action: 'short', quick: true, revision: owner.revision, token: full.token }).catch((e) => {
        owner.shortError = e.message
      })
    } else owner.fallback = setTimeout(() => scheduleShort(owner, full), Math.ceil(target - elapsed)).unref()
  }
  function summary(cut) {
    return {
      token: cut.token,
      cut: cut.name,
      ready: cut.ready,
      framesDone: cut.done,
      framesTotal: cut.total,
      estimateMs: estimate(cut),
      views: [...cut.takes].map(([id, { board, warnings, stopAt, duration, delay }]) => ({
        id,
        board,
        warnings,
        stopAt,
        duration,
        delay,
      })),
    }
  }
  async function produce(owner, cut, plan) {
    const { controller, revision, location, id } = owner
    cut.controller = controller
    pending.add(cut)
    try {
      const release = Math.max(0, ...plan.takes.map((t) => t.pocket?.lead ?? 0))
      for (const take of plan.takes) {
        const base = cut.done
        const result = await render(take, controller.signal, (frames) => {
          cut.done = base + Math.min(take.frames - 1, frames)
        })
        cut.done = base + take.frames
        if (controller.signal.aborted) throw Error('Stale render')
        const view = {
          ...result,
          token: randomUUID(),
          duration: (take.frames * 1000) / 24,
          delay: take.coast ? (release * 1000) / 24 : 0,
          warnings: take.warnings,
          stopAt: take.stopAt,
        }
        archive?.put(id, cut.name, take.id, location, revision, view)
        if (event === owner) cut.takes.set(take.id, view)
      }
      cut.ready = true
      if (event !== owner || table()?.revision !== revision)
        return { status: 'archived', production: id, revision }
      return { status: plan.status, production: id, revision, ...summary(cut) }
    } catch (e) {
      if (!controller.signal.aborted) {
        failures.unshift({ production: id, cut: cut.name, error: e.message })
        failures.length = Math.min(10, failures.length)
      }
      if (event === owner) {
        owner.cuts.delete(cut.token)
        if (!owner.cuts.size) clear()
      }
      throw e
    } finally {
      pending.delete(cut)
    }
  }
  async function command(input) {
    const { action, revision, token } = input
    if (action === 'archive')
      return { entries: archive?.list(input.offset) ?? [], rendering: pending.size, failures }
    const current = table()
    if (!current || current.curtain || current.motion) throw Error('Wait for a settled table')
    if (action === 'inspect')
      return {
        revision: current.revision,
        priorRevision: current.prior?.revision,
        view: available(current.state, input.as),
      }
    if (revision !== current.revision) throw Error('Stale table')
    if (action === 'replay') {
      if (event || job) throw Error('Finish or cancel the active screening first')
      const entry = archive?.get?.(input.production, input.cut, input.as)
      if (!entry) throw Error('Archived clip unavailable')
      const present = current.bySeat
        ? current.bySeat.has(input.as)
        : Boolean(current.state.cast[input.as] && !current.state.cast[input.as].hidden)
      if (!present) throw Error('Viewer is not at the table')
      if (input.reviewed !== true || input.audienceConfirmed !== true)
        throw Error('Preview and confirm audience before showing an archived clip')
      if (input.share && (input.share !== input.as || input.publicApproved !== true))
        throw Error('Approve a public view explicitly')
      const take = {
        token: randomUUID(),
        duration: entry.duration,
        delay: 0,
        video: entry.media,
        warnings: [],
        stopAt: 'DM archive replay',
      }
      const cut = {
        name: entry.cut,
        token: randomUUID(),
        takes: new Map([[entry.audience, take]]),
        ready: true,
        started: now(),
        done: 1,
        total: 1,
        live: true,
        offset: 0,
        paused: false,
        shared: input.share || null,
      }
      event = {
        id: entry.production,
        revision,
        location: current.state.placeId ?? current.state.key,
        durations: new Map([[entry.audience, Math.max(1, Math.round((entry.duration * 24) / 1000))]]),
        quick: null,
        started: now(),
        budget: 10000,
        autoShort: false,
        deadline: now() + 10000,
        controller: new AbortController(),
        cuts: new Map([[cut.token, cut]]),
      }
      job = cut
      tick()
      return { ok: true, token: cut.token }
    }
    if (action === 'prepare' || action === 'short') {
      const short = action === 'short'
      if (!short && event) throw Error('Cancel the previous take first')
      if (short && (!event || job || !event.cuts.has(token) || event.cuts.size !== 1))
        throw Error('Stale event')
      if (short && input.quick === true) {
        if (!event.quick) throw Error('Choose a shorter authored brief')
        input = { ...input, brief: event.quick }
      }
      const plan = planEvent(current.state, input.brief, current.prior, current.bySeat)
      if (!plan.takes.length || plan.status === 'needs-assets') return plan
      const durations = new Map(plan.takes.map((t) => [t.id, t.frames]))
      if (
        short &&
        (durations.size !== event.durations.size ||
          !plan.takes.every((t) => t.frames < event.durations.get(t.id)))
      )
        throw Error('Check shorter cut')
      if (!short) {
        const frames = plan.takes.reduce((n, t) => n + t.frames, 0)
        const budget = Math.min(180000, Math.max(10000, frames * (input.major ? 350 : 150)))
        event = {
          id: randomUUID(),
          revision,
          location: current.state.placeId ?? current.state.key,
          durations,
          quick: input.brief.views.every(
            (v) => ['pocket', 'coast'].includes(v.direction) && !v.quick && !v.shots,
          )
            ? {
                ...structuredClone(input.brief),
                views: input.brief.views.map((v) => ({ ...v, quick: true })),
              }
            : null,
          started: now(),
          budget,
          autoShort: input.autoShort === true,
          deadline: now() + budget,
          controller: new AbortController(),
          cuts: new Map(),
        }
      }
      const cut = { name: short ? 'short' : 'full', token: randomUUID(), takes: new Map(), ready: false }
      Object.assign(cut, { started: now(), done: 0, total: plan.takes.reduce((n, t) => n + t.frames, 0) })
      event.cuts.set(cut.token, cut)
      if (!short) scheduleShort(event, cut)
      else {
        event.attempted = true
        clearTimeout(event.fallback)
      }
      return produce(event, cut, plan)
    }
    if (action === 'status') {
      if (!event) return { phase: 'idle' }
      const full = [...event.cuts.values()].find((c) => c.name === 'full')
      if (full) scheduleShort(event, full)
      const cuts = [...event.cuts.values()]
      const preferred = job ?? cuts.find((c) => c.ready) ?? cuts[0]
      return {
        token: preferred.token,
        production: event.id,
        phase: job ? (job.paused ? 'paused' : 'playing') : preferred.ready ? 'review' : 'preparing',
        quick: !!event.quick,
        overdue: !job && !full?.ready && now() >= event.deadline,
        shortError: event.shortError,
        waitMs: Math.max(0, event.deadline - now()),
        deadline: event.deadline,
        cuts: cuts.map(summary),
      }
    }
    const cut = event?.cuts.get(token)
    if (!cut || (job && job !== cut)) throw Error('Stale event')
    if (action === 'extend' && !job) event.deadline = Math.max(now(), event.deadline) + 60000
    else if (action === 'narrate' && !job) end()
    else if (action === 'cancel') clear()
    else if (action === 'skip') end()
    else if (action === 'play' && cut.ready && !job && input.reviewed === true) {
      if (input.share && (!cut.takes.has(input.share) || input.publicApproved !== true))
        throw Error('Approve a public view explicitly')
      job = Object.assign(cut, {
        live: true,
        offset: 0,
        started: now(),
        paused: false,
        shared: input.share || null,
      })
      tick()
    } else if (action === 'pause' && job?.live) pause()
    else if (action === 'resume' && job?.paused) {
      job.started = now()
      job.paused = false
      tick()
    } else if (
      action === 'rewind' &&
      job?.paused &&
      Number.isInteger(input.frame) &&
      input.frame >= 0 &&
      (input.frame * 1000) / 24 <= job.offset
    ) {
      job.offset = (input.frame * 1000) / 24
      tick()
    } else throw Error('Invalid transition')
    return { ok: true }
  }
  return {
    command,
    clear,
    cue,
    stageCue() {
      const signal = job?.shared && cue(job.shared)
      return signal ? { ...signal, audience: job.shared } : null
    },
    close() {
      for (const cut of pending) cut.controller.abort()
      clear()
    },
    interrupt(id, token) {
      if (!token || cue(id)?.token !== token) return false
      pause()
      return true
    },
    media(id, token) {
      if (token && cue(id)?.token === token) return job.takes.get(id).video
    },
    preview(as, token) {
      return event?.cuts.get(token)?.takes.get(as)?.video
    },
  }
}
