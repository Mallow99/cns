import { check, integer } from '../core/rules.mjs'
import { actor, cost, settle } from '../core/encounter.mjs'
import { resolve } from '../core/resolve.mjs'

export function opportunities(s, fact) {
  return (s.bonds ?? [])
    .filter((b) => b.dependent === fact.target && b.triggers.includes(fact.kind))
    .filter((b) => actor(s, b.agent).hp > 0 && !actor(s, b.agent).dead)
    .map((b) => {
      const agent = actor(s, b.agent)
      let bank = agent.bank
      const hasTokens = [...b.tokens].every((t) => {
        if (!bank.includes(t)) return false
        bank = bank.replace(t, '')
        return true
      })
      return {
        agent: b.agent,
        form: b.defaultForm,
        canPay: hasTokens && agent.ce >= b.ce && agent.id !== s.active,
      }
    })
}
function intercept(s, c) {
  const { incoming, agent, observation, form } = c
  check(
    incoming.type === 'strike' && incoming.actor === s.active && !incoming.window,
    'Expected a pending strike',
  )
  const subject = actor(s, incoming.target)
  const link = s.bonds.find(
    (b) => b.dependent === subject.id && b.agent === agent && b.triggers.includes('danger'),
  )
  check(link && link.forms.includes(form ?? link.defaultForm), 'Unavailable response')
  const guard = actor(s, agent)
  check(guard.id !== subject.id && guard.id !== s.active && subject.hp > 0, 'Invalid interception')
  cost(s, guard, { window: 'before', tokens: link.tokens, ce: link.ce })
  guard.at = subject.at
  guard.form = form ?? link.defaultForm
  const next = resolve(s, { ...incoming, target: guard.id })
  if (observation) {
    check(typeof observation === 'string' && observation.length <= 240)
    ;(next.publicLog ??= []).push(observation)
  }
  return next
}
function apply(s, c) {
  if (c.type === 'intercept') return intercept(s, c)
  if (c.type !== 'override') return resolve(s, c)
  const a = actor(s, c.actor)
  check(typeof c.reason === 'string' && c.reason.trim(), 'Record the ruling')
  if (c.condition) {
    check(typeof c.condition === 'string')
    a.conditions.push(c.condition)
  }
  for (const [key, n] of Object.entries(c.numbers ?? {})) {
    check(Object.hasOwn(a, key) && typeof a[key] === 'number', 'Expected numeric field')
    a[key] = integer(n, -10000, 100000)
  }
  settle(s)
  return s
}

// Construct recipient-specific primitives from scratch, including the log.
// Seat bindings and public handles are assigned by the host.
export function project(s, seat = null) {
  const board = []
  let sheet = null
  for (const a of Object.values(s.cast)) {
    if (typeof a.handle !== 'string' || typeof a.label !== 'string') continue
    board.push({ id: a.handle, name: a.label, at: integer(a.at, -10000, 10000) })
    if (seat && a.seat === seat) {
      for (const n of [a.hp, a.hpMax, a.ce, a.ceMax, a.zone]) if (n !== null) integer(n)
      check(typeof a.wallet === 'string' && typeof a.bank === 'string')
      sheet = {
        id: a.handle,
        hp: a.hp,
        hpMax: a.hpMax,
        ce: a.ce,
        ceMax: a.ceMax,
        tokens: a.wallet,
        bank: a.bank,
        zone: a.zone,
      }
    }
  }
  return { board, sheet, log: (s.publicLog ?? []).filter((line) => typeof line === 'string') }
}
export function declare(s, seat, handle, text) {
  check(
    seat &&
      typeof handle === 'string' &&
      Object.values(s.cast).some(
        (a) => a.handle === handle && a.seat === seat && typeof a.label === 'string',
      ) &&
      typeof text === 'string' &&
      text.trim(),
    'Unavailable action',
  )
  return { seat, handle, text: text.slice(0, 1000) }
}

// Keep this entire object on the host. A client cannot choose a reducer or approve.
export function desk(initial) {
  let state = structuredClone(initial),
    revision = 0
  const history = [],
    drafts = new Map()
  return {
    read: () => structuredClone(state),
    view: (seat) => project(state, seat),
    propose(command) {
      const next = apply(structuredClone(state), command)
      const id = Symbol()
      drafts.set(id, { revision, next })
      return { id, preview: structuredClone(next) }
    },
    reject(id) {
      drafts.delete(id)
    },
    approve(id) {
      const d = drafts.get(id)
      check(d && d.revision === revision, 'Stale or missing proposal')
      history.push(state)
      state = d.next
      drafts.clear()
      revision++
    },
    undo() {
      check(history.length, 'Nothing to undo')
      state = history.pop()
      drafts.clear()
      revision++
    },
  }
}
