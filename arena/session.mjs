import { check } from '../core/rules.mjs'

import { reveal } from './court.mjs'
import { perceive } from './seats.mjs'
import { transferParty, resolution } from './world.mjs'
import { placeId, party } from './seats.mjs'

// Only actual travel links locations. Independent maps may reuse template IDs. Each history entry
// shares its immutable list until a switch. Never nest a directory inside itself.
export const arrival = (s) => ({ s, focus: s.cast[s.active].at, target: null, last: null })

// History holds immutable scenes. The last animation refers to its own before/after
// snapshots, so playing it never invokes a resolver or spends resources.
export function session(state, saved) {
  let current = saved?.current ?? arrival(state)
  const capture = (view) => (current.away ? { ...view, away: current.away, group: current.group } : view)
  // Round boundaries advance shared time. Returning to an older scene brings
  // its clock forward without granting turns, moving figures or replaying effects.
  function synchronize(s) {
    const clock = Math.max(current.s.clock ?? 0, s.clock ?? 0)
    return clock === (s.clock ?? 0) ? s : { ...s, clock, outside: {} }
  }
  const past = saved?.past ?? [],
    future = saved?.future ?? []
  let revision = 0
  function swap(from, to, previous) {
    check(from.length, 'Nothing left in this direction.')
    to.push(capture(previous))
    revision++
    return (current = from.pop())
  }
  return {
    get current() {
      return current
    },
    get revision() {
      return revision
    },
    get canUndo() {
      return !!past.length
    },
    get canRedo() {
      return !!future.length
    },
    get liveFloors() {
      return current.group
        ? current.away
            .filter((v) => v.group === current.group && party(v.s).length)
            .map((v) => synchronize(v.s))
        : []
    },
    get timed() {
      return (
        !!current.s.combat ||
        !!(current.group && current.away.some((v) => v.group === current.group && v.s.combat))
      )
    },
    get locations() {
      return (current.away ?? []).map(({ s }) => ({ id: placeId(s), name: s.name }))
    },
    propose(previous, intent) {
      check(previous.s === current.s || previous.s.cast === current.s.cast, 'Table changed.')
      return resolution(this, previous, intent)
    },
    travel(previous, destination, entries, revealArrivals = false) {
      check(previous.s.cast === current.s.cast, 'Travel request is stale.')
      const saved = current.away?.find((v) => placeId(v.s) === destination)
      check(
        saved || (destination?.cast && !current.away?.some((v) => placeId(v.s) === placeId(destination))),
        'Use the saved location ID for a return visit.',
      )
      const { from, to } = transferParty(previous.s, synchronize(saved?.s ?? destination), entries)
      if (revealArrivals)
        for (const at of Object.values(entries)) {
          const room = to.tiles[at].room
          if (room != null && !to.shown.includes(room)) reveal(to, room)
        }
      const group = current.group ?? saved?.group ?? crypto.randomUUID()
      const others = (current.away ?? [])
        .filter((v) => v !== saved)
        .map((v) => (saved?.group && v.group === saved.group ? { ...v, group } : v))
      const ids = new Set()
      for (const state of [from, to, ...others.filter((v) => v.group === group).map((v) => v.s)]) {
        for (const a of party(state)) {
          check(!ids.has(a.id), 'This trip would duplicate a party member across locations.')
          ids.add(a.id)
        }
      }
      others.push({ group, s: from, focus: from.cast[from.active]?.at ?? null, target: null, last: null })
      const entered = synchronize(revealArrivals ? perceive(to) : to)
      this.commit(previous, entered)
      return (current = { ...arrival(entered), group, away: others })
    },
    walkAway(previous, floorId, result) {
      check(previous.s.cast === current.s.cast, 'Stale table.')
      const view = current.away?.find((v) => v.group && v.group === current.group && placeId(v.s) === floorId)
      check(view && !view.s.combat && placeId(result.state) === floorId, 'Check the other location.')
      const moved = { ...view, s: result.state, last: { before: view.s, action: result.action } }
      const away = current.away.map((v) => (v === view ? moved : v))
      this.commit(previous, previous.s)
      return (current = { ...previous, group: view.group, away })
    },
    open(previous, view, replace = false) {
      const { away, ...leaving } = capture(previous)
      const others = (away ?? []).filter((v) => placeId(v.s) !== placeId(view.s))
      if (!replace && placeId(previous.s) !== placeId(view.s)) others.push(leaving)
      const entered = synchronize(view.s)
      this.commit(previous, entered)
      return (current = { ...view, ...(replace ? { group: leaving.group } : {}), s: entered, away: others })
    },
    revisit(previous, id) {
      const view = current.away?.find((v) => placeId(v.s) === id)
      check(view?.s.active, 'Travel to this location with a character first.')
      return this.open(previous, view)
    },
    load(previous, savedView) {
      this.commit(previous, savedView.s)
      return (current = savedView)
    },
    commit(previous, result, title, expected = revision, departures) {
      check(expected === revision, 'The table changed. Review this action again.')
      const { action } = result
      const before = previous.s
      const next = result.state ?? result
      let message = title
      if (action && !message) {
        const outcome = action.events
          .filter((e) => !action.scene || action.check)
          .map((e) =>
            action.check
              ? e.kind === 'miss'
                ? 'check failed'
                : 'check passed'
              : e.damage
                ? '−' + e.damage + ' HP'
                : e.kind,
          )
          .join(' · ')
        message = [before.cast[action.actor].name, action.title, outcome].filter(Boolean).join(' · ')
      }
      if (message && action?.rolls) {
        const dice = Object.entries(action.rolls).flatMap(([id, row]) =>
          Object.entries(row).map(
            ([key, val]) =>
              (before.cast[key === 'check' ? action.actor : id]?.name ?? id) + ' ' + key + ' ' + val,
          ),
        )
        if (dice.length) message += ' · ' + dice.join(' / ')
      }
      const ended =
        before.combat &&
        !next.combat &&
        placeId(before) === placeId(next) &&
        !current.away?.some((v) => current.group && v.group === current.group && v.s.combat)
      let s = message ? { ...next, log: [...before.log, message].slice(-100) } : next
      if (ended) s = { ...s, outside: {} }
      let away = departures?.size
        ? current.away.map((v) => {
            const updated = departures.get(placeId(v.s))
            if (!updated || v.group !== current.group) return v
            return {
              group: v.group,
              s: updated,
              focus: updated.cast[updated.active]?.at ?? null,
              target: null,
              last: null,
            }
          })
        : current.away
      if (ended && current.group)
        away = away.map((v) => (v.group === current.group ? { ...v, s: { ...v.s, outside: {} } } : v))
      past.push(capture(previous))
      if (past.length > 50) past.shift()
      future.length = 0
      revision++
      const view = capture({
        s,
        focus: previous.focus,
        target: previous.target,
        last: action ? { action, before } : null,
      })
      return (current = away ? { ...view, away } : view)
    },
    undo: (previous) => swap(past, future, previous),
    redo: (previous) => swap(future, past, previous),
    snapshot(view = current) {
      return { version: 1, current: capture(view), past: [...past], future: [...future] }
    },
  }
}

let connection
function database() {
  return (connection ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('cns-private-table', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('sessions')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  }))
}
export async function save(slot, data) {
  const db = await database()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('sessions', 'readwrite')
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
    tx.objectStore('sessions').put(data, slot)
    // Queue the commit now, even if the page is reloaded before the success event.
    tx.commit?.()
  })
}
export async function restore(slot = 'current') {
  const db = await database()
  return new Promise((resolve, reject) => {
    const req = db.transaction('sessions').objectStore('sessions').get(slot)
    req.onerror = () => reject(req.error)
    req.onsuccess = () => resolve(req.result?.version === 1 ? req.result : null)
  })
}
export async function slots() {
  const db = await database()
  return new Promise((resolve, reject) => {
    const req = db.transaction('sessions').objectStore('sessions').getAllKeys()
    req.onerror = () => reject(req.error)
    req.onsuccess = () => resolve(req.result.filter((k) => k !== 'current'))
  })
}
