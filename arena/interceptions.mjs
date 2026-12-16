import { make, select, box } from './review.mjs'
import { check, integer } from '../core/rules.mjs'
import { library } from '../content/techniques.mjs'
import { travelPicker } from './travel.mjs'
import { perceive, party } from './seats.mjs'

// DM-only. No preview or list of potential reactors is sent to player seats.
export function interceptions(root, state, actor, pending, linked = []) {
  const eligible = Object.values(state.cast).filter((a) => a.id !== actor && a.hp && !a.hidden)
  const remote = new Map()
  for (const floor of linked)
    for (const a of party(floor)) {
      if (!state.cast[a.id] && a.hp && !a.hidden) {
        remote.set(a.id, floor)
        eligible.push(a)
      }
    }
  const rows = new Map()
  const details = make(root, 'details')
  details.className = 'intercepts'
  const heading = make(details, 'summary', 'Interceptions')
  const add = select(
    details,
    'Spoken attempt',
    [
      ['', 'Choose a figure'],
      ...eligible.map((a) => [a.id, remote.has(a.id) ? a.name + ' · ' + remote.get(a.id).name : a.name]),
    ],
    '',
  )
  function row(id) {
    if (rows.has(id)) return rows.get(id)
    const origin = remote.get(id)
    const a = (origin ?? state).cast[id]
    const boxRoot = make(details, 'fieldset')
    make(boxRoot, 'legend', a.name + ' · ' + (a.ce ?? 0) + ' CE · Bank ' + (a.bank || 'empty'))
    const text = box(boxRoot, 'Attempt', 'text', '')
    const choice = select(
      boxRoot,
      'Ruling',
      [
        ['', 'Choose outcome'],
        ['deny', 'Cannot intervene'],
        ['stop', 'Stop the action'],
        ['continue', 'Action continues'],
        ...(origin ? [['other', 'Leave pending at ' + origin.name]] : []),
      ],
      '',
    )
    const arrivals = origin ? travelPicker(make(boxRoot, 'div'), origin, state, null, id) : null
    const feasible = box(boxRoot, 'Can perceive and reach in time', 'checkbox', false)
    const ce = box(boxRoot, 'CE spent', 'number', 0)
    ce.min = 0
    const tokens = select(
      boxRoot,
      'Reaction cost',
      [
        ['', 'No tokens'],
        ['C', 'Copper'],
        ['S', 'Silver'],
        ['G', 'Gold'],
      ],
      '',
    )
    const suggestion = make(boxRoot, 'p')
    const apply = make(boxRoot, 'button', 'Use suggested cost')
    apply.type = 'button'
    function suggest() {
      const action = text.value.toLowerCase()
      const move = library
        .filter((book) => a.grants?.includes(book.id))
        .flatMap((book) => book.moves)
        .find((m) => action.includes(m.name.toLowerCase()))
      const step = state.combat && /\b(move|run|step|dash|punch|strike)\b/i.test(action)
      const amount = move?.ce ?? 0
      const token = move?.tokens ?? (step ? 'S' : '')
      apply.hidden = !token || !['C', 'S', 'G'].includes(token)
      if (apply.hidden) {
        suggestion.textContent = 'No matching cost. Rule on the timing and resources at the table.'
        return
      }
      const banked = state.active !== id
      const available = (banked ? a.bank : a.wallet) ?? ''
      const unavailable = amount > (a.ce ?? 0) || (banked && !available.includes(token))
      suggestion.textContent =
        (move?.name ?? 'Standard action') +
        ' · ' +
        token +
        ' + ' +
        amount +
        ' CE' +
        (move?.window ? ' · check timing (' + move.window + ')' : ' · check reaction timing') +
        (unavailable ? ' · resources unavailable. Rule on an alternative.' : '')
      apply.disabled = unavailable
      apply.onclick = () => {
        tokens.value = token
        ce.value = amount
      }
    }
    text.oninput = suggest
    suggest()
    const remove = make(boxRoot, 'button', 'Remove attempt')
    remove.type = 'button'
    remove.onclick = () => {
      rows.delete(id)
      boxRoot.remove()
    }
    const fields = { text, choice, arrivals, feasible, ce, tokens, remove, boxRoot }
    rows.set(id, fields)
    return fields
  }
  add.onchange = () => {
    if (add.value) row(add.value).text.focus()
    add.value = ''
  }
  function refresh() {
    const incoming = pending().filter((r) => eligible.some((a) => a.id === r.character))
    for (const [id, f] of rows) {
      if (f.request && !incoming.some((r) => r.id === f.request)) {
        f.boxRoot.remove()
        rows.delete(id)
      }
    }
    for (const r of incoming) {
      const f = row(r.character)
      if (f.request === r.id) continue
      f.request = r.id
      f.text.value = r.text
      f.text.oninput()
      f.text.readOnly = true
      f.remove.hidden = true
      f.choice.value = ''
      details.open = true
    }
    heading.textContent = incoming.length
      ? 'Interceptions · ' + incoming.length + ' from players'
      : 'Interceptions'
  }
  refresh()
  return {
    refresh,
    resolve(window, run) {
      const rulings = Object.create(null),
        replies = []
      let stop = false
      for (const [id, f] of rows) {
        check(f.choice.value && f.text.value.trim(), 'Describe and rule on each interception.')
        if (f.choice.value === 'other') continue
        window.intercept(id, f.text.value)
        const allowed = f.choice.value !== 'deny'
        rulings[id] = {
          allowed,
          entry: f.arrivals?.[id],
          perceived: f.feasible.checked,
          reachable: f.feasible.checked,
          ce: integer(+f.ce.value),
          tokens: f.tokens.value,
        }
        if (f.request) replies.push([f.request, allowed ? 'approved' : 'declined'])
        if (f.choice.value === 'stop') stop = true
      }
      const view = window.approve(
        window.review(),
        rulings,
        (n) => {
          if (stop) return n
          const result = run(n)
          result.state = perceive(result.state, result.action)
          return result
        },
        stop ? 'Interception stopped the proposed action' : undefined,
      )
      return { view, replies, stop }
    },
    get count() {
      return rows.size
    },
  }
}
