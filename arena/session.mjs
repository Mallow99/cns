import { check } from '../core/rules.mjs'

// History holds immutable scenes. The last animation refers to its own before/after
// snapshots, so playing it never invokes a resolver or spends resources.
export function session(state, saved) {
  let current = saved?.current ?? { s: state, focus: state.cast[state.active].at, target: null, last: null }
  const past = saved?.past ?? [],
    future = saved?.future ?? []
  let revision = 0
  function swap(from, to, previous) {
    check(from.length, 'Nothing left in this direction.')
    to.push(previous)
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
    commit(previous, result, title, expected = revision) {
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
      const s = message ? { ...next, log: [...before.log, message].slice(-100) } : next
      past.push(previous)
      if (past.length > 50) past.shift()
      future.length = 0
      revision++
      return (current = {
        s,
        focus: previous.focus,
        target: previous.target,
        last: action ? { action, before } : null,
      })
    },
    undo: (previous) => swap(past, future, previous),
    redo: (previous) => swap(future, past, previous),
    snapshot(view = current) {
      return { version: 1, current: view, past: [...past], future: [...future] }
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
