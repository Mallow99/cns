import { check, integer, value } from './rules.mjs'
import { rules } from '../content/rules.mjs'

const word = (x) => typeof x === 'string' && /^[a-z][\w-]{0,40}$/i.test(x)
function ladder(xs) {
  check(Array.isArray(xs) && xs.length === rules.grades.length, 'Expected eight grade values')
  xs.forEach((x) => integer(x, 1, 1000))
}
export function validate(book) {
  check(
    word(book.id) && typeof book.name === 'string' && Array.isArray(book.moves) && book.moves.length,
    'Invalid technique',
  )
  if (book.reserve) {
    check(word(book.reserve.key))
    integer(book.reserve.minimum, 1)
    integer(book.reserve.lifetime)
  }
  if (book.material) {
    const m = book.material
    ladder(m.cap)
    integer(m.reach)
    integer(m.breakAt, 1)
    if (m.exitCost !== undefined) value(m.exitCost)
    if (m.holdPenalty !== undefined) check(['adv', 'dis'].includes(m.holdPenalty), 'Invalid hold modifier')
    for (const flag of [m.releaseOnEmpty, m.attractedToCE])
      if (flag !== undefined) check(typeof flag === 'boolean')
    for (const t of [m.tear, m.remelt, m.escape.liquid, m.escape.set]) value(t)
  }
  const ids = new Set()
  for (const m of book.moves) {
    check(
      word(m.id) && !ids.has(m.id) && typeof m.name === 'string' && m.name.trim(),
      'Missing or duplicate move',
    )
    ids.add(m.id)
    value(m.tokens)
    integer(m.ce)
    for (const flag of [m.direct, m.physical, m.requiresCE, m.heavy])
      if (flag !== undefined) check(typeof flag === 'boolean', 'Invalid flag')
    if (m.direct) check(m.test === 'attack', 'Direct hit needs an attack')
    for (const n of [m.hitBonus, m.bonus, m.fixed]) if (n !== undefined) integer(n, -1000, 1000)
    if (m.visual) {
      const { color, travel, impact, size } = m.visual
      check(
        word(travel) &&
          word(impact) &&
          /^#[a-f0-9]{6}$/i.test(color) &&
          Number.isFinite(size) &&
          size >= 0.5 &&
          size <= 2,
        'Invalid visual',
      )
    }
    check(['one', 'spot', 'source', 'self', 'held', 'point', 'empty'].includes(m.target), 'Unknown selector')
    if (['one', 'spot', 'point', 'empty'].includes(m.target)) integer(m.range, 0, 100)
    if (m.window) check(['before', 'melee-hit'].includes(m.window) && m.tokens === 'G', 'Invalid reaction')
    if (m.target === 'source') check(m.window === 'melee-hit', 'Missing trigger')
    if (m.origin) check(book.material && ['patch', 'either'].includes(m.origin), 'Invalid origin')
    if (m.dice || m.test) {
      check(['auto', 'attack'].includes(m.test) && Array.isArray(m.dice), 'Invalid test')
      integer(m.dice[0], 1, 100)
      ladder(m.dice[1])
    }
    check(Array.isArray(m.steps), 'Missing steps')
    for (const step of m.steps) {
      switch (step.op) {
        case 'drain':
          integer(step.amount, 1)
          break
        case 'scale':
          check(m.window === 'before' && step.factor > 0 && step.factor <= 1)
          break
        case 'clear':
          check(m.target === 'spot' && Array.isArray(step.tags) && step.tags.every(word))
          break
        case 'place':
          check(book.material && ['liquid', 'set'].includes(step.phase))
          break
        case 'hold':
          check(m.origin === 'patch')
          break
        default:
          throw new Error('Unknown effect')
      }
    }
  }
  return book
}

// Compact editor for damage moves. Non-tabular effects stay in the template.
export function table(book) {
  check(
    book.moves.every((m) => m.dice),
    'Use JSON for moves without damage dice',
  )
  return book.moves
    .map((m) =>
      [
        m.name,
        m.tokens,
        m.ce,
        m.range ?? '-',
        m.dice[0],
        m.dice[1].join(' '),
        m.steps.find((s) => s.op === 'drain')?.amount ?? '-',
      ].join(' | '),
    )
    .join('\n')
}
export function compile(template, source, format) {
  if (format === 'json') return validate(JSON.parse(source))
  check(format === 'table')
  const result = structuredClone(template)
  const rows = source.trim().split(/\r?\n/)
  check(rows.length === result.moves.length, 'Keep one row per move')
  rows.forEach((row, i) => {
    const fields = row.split('|').map((s) => s.trim())
    check(fields.length === 7 && fields.every(Boolean), 'Expected seven columns')
    const [name, tokens, ce, range, count, sides, drain] = fields
    const m = result.moves[i]
    Object.assign(m, { name, tokens, ce: Number(ce), dice: [Number(count), sides.split(/\s+/).map(Number)] })
    if (m.range !== undefined) m.range = Number(range)
    else check(range === '-', 'Reaction uses the attacker')
    const effect = m.steps.find((s) => s.op === 'drain')
    if (effect) effect.amount = Number(drain)
    else check(drain === '-')
  })
  return validate(result)
}
