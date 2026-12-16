import { check } from '../core/rules.mjs'
import { placeId } from './seats.mjs'

// Private DM candidates. Provider supplies probabilities as guidance changes.
// 'likely' and 'weak' are explicit overrides, not undocumented cutoffs.
export function prioritize(candidates) {
  const ranked = candidates.filter((c) => !c.weak || c.likely).sort((a, b) => b.probability - a.probability)
  const cutoff = ranked[Math.ceil(ranked.length * 0.4) - 1]?.probability
  return ranked.filter((c) => c.likely || c.probability >= cutoff)
}

// A provider can only return proposals. The caller chooses whether to enter a
// new location. Once it exists, preparation may supply attachments only.
export function preparation(book, generate) {
  const queued = new Map(),
    ready = new Map()
  const find = (id) => {
    const { s, away = [] } = book.current
    return placeId(s) === id ? s : away.find((v) => placeId(v.s) === id)?.s
  }
  function cancel(id) {
    queued.get(id)?.controller.abort()
    queued.delete(id)
    ready.delete(id)
  }
  function request(candidate, scope = 'complete') {
    const { id } = candidate
    check(typeof id === 'string' && /^[\w-]{1,40}$/.test(id), 'Use a persistent place ID.')
    const existing = find(id)
    const spec = structuredClone(candidate)
    const key = JSON.stringify([spec, scope])
    const cached = queued.get(id) ?? ready.get(id)
    if (cached?.key === key && cached.existing === existing) return cached.promise
    cancel(id)
    const controller = new AbortController()
    const job = { key, controller, existing, scope }
    queued.set(id, job)
    job.promise = Promise.resolve()
      .then(async () => {
        controller.signal.throwIfAborted()
        const result = await generate(
          { candidate: spec, scope, existing: structuredClone(existing) },
          controller.signal,
        )
        if (queued.get(id) !== job || existing !== find(id)) return { stale: true }
        if (existing) check(!result.state, 'Cannot replace a visited location.')
        else check(result.state?.placeId === id, 'Provider returned the wrong place.')
        job.result = structuredClone(result)
        ready.set(id, job)
        return { id, scope }
      })
      .finally(() => {
        if (queued.get(id) === job) queued.delete(id)
      })
    return job.promise
  }
  return {
    forecast(candidates, current = []) {
      const selected = [...current, ...prioritize(candidates)]
      const ids = new Set(selected.map((c) => c.id))
      for (const id of [...queued.keys(), ...ready.keys()]) if (!ids.has(id)) cancel(id)
      return Promise.allSettled(selected.map((c) => request(c)))
    },
    async arrival(candidate) {
      const established = find(candidate.id)
      if (established) return { id: candidate.id, established: true }
      if (ready.has(candidate.id) && this.read(candidate.id)?.state)
        return { id: candidate.id, scope: ready.get(candidate.id).scope }
      return request(candidate, 'visible')
    },
    expand(id, nearby) {
      check(placeId(book.current.s) === id, 'Place the party before expanding the area.')
      return this.forecast(
        nearby.filter((c) => c.id !== id),
        [{ id, likely: true, probability: 1 }],
      )
    },
    read(id) {
      const job = ready.get(id)
      if (!job || job.existing !== find(id)) return
      return structuredClone(job.result)
    },
    cancel,
  }
}
