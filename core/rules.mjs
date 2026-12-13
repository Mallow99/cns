import { rules as R } from '../content/rules.mjs'

export function check(ok, message = 'Invalid input') {
  if (!ok) throw new Error(message)
}
export function integer(n, min = 0, max = Number.MAX_SAFE_INTEGER) {
  check(Number.isSafeInteger(n) && min <= n && n <= max, 'Number outside bounds')
  return n
}
export function squares(a, b, w) {
  if (!w) return Math.abs(a - b)
  return Math.max(Math.abs((a % w) - (b % w)), Math.abs(Math.floor(a / w) - Math.floor(b / w)))
}
export function distance(a, b) {
  const w = a.width ?? b.width
  const n = squares(a.at, b.at, w)
  return w ? Math.ceil(Math.max(0, n - 1) / 3) : n
}
export const wavering = (a) => a.ce === 0 && a.ceMax !== null
export const sensed = (a) => a.ceMax !== null
export const trackedByDomain = (a, open = false) => open || sensed(a)

export function fighter(sheet) {
  const {
    id,
    name = id,
    grade,
    agility,
    mind,
    pool,
    traits = [],
    grants = [],
    curse = false,
    team = id,
    at = 0,
    rct = null,
  } = sheet
  check(typeof id === 'string' && /^[a-z][\w-]*$/i.test(id) && !(id in {}), 'Invalid identifier')
  check(typeof name === 'string' && Array.isArray(grants) && grants.every((g) => typeof g === 'string'))
  integer(mind, 0, R.mind.length - 1)
  integer(at, -10000, 10000)
  const complete = traits.includes('complete'),
    partial = traits.includes('partial')
  check(!(complete && partial) && !(curse && rct), 'Conflicting traits')
  let base
  if (complete) {
    check(!rct && !grants.length && !curse, 'Incompatible grant')
    base = { ...R.complete }
  } else {
    integer(grade, 0, R.grades.length - 1)
    integer(agility, 0, R.agility.length - 1)
    const [tokens, ac] = R.agility[agility]
    const pools = Object.keys(R.pools)
    const tier = pools.indexOf(pool)
    check(tier > 0, 'Use the rolled CE pool')
    const effective = tier - Number(partial) + Number(curse)
    const ceMax = effective === pools.length ? R.pools[pools.at(-1)] + R.overflow : R.pools[pools[effective]]
    base = {
      tokens,
      ac: ac + Number(partial) + Number(traits.includes('lightFeet')),
      initiative: agility,
      hpMax: R.hp[grade],
      punch: (partial ? R.raised : R.punch)[grade],
      speed: R.speed[grade],
      ceMax,
    }
  }
  const inventory = structuredClone(sheet.inventory ?? [])
  check(
    Array.isArray(inventory) && inventory.every((item) => item && Object.hasOwn(R.tools, item.tier)),
    'Invalid inventory',
  )
  return {
    id,
    name,
    team,
    at,
    inventory,
    grade: complete ? null : grade,
    mind,
    dc: R.mind[mind],
    curse,
    rct,
    grants: [...grants],
    traits: [...traits],
    ...base,
    hp: base.hpMax,
    ce: base.ceMax,
    wallet: '',
    bank: '',
    turn: 0,
    zone: 0,
    quiet: 0,
    flashed: false,
    burnout: 0,
    dead: false,
    used: [],
    effects: [],
    resources: [],
    conditions: [],
  }
}

export function value(tokens) {
  check(typeof tokens === 'string' && /^[GSC]*$/.test(tokens), 'Invalid tokens')
  return [...tokens].reduce((sum, t) => sum + R.tokens[t], 0)
}
export function trade(wallet, wanted) {
  check(value(wallet) === value(wanted), 'Unequal trade')
  return wanted
}
// Preserve unspent denominations. Break larger tokens only for the shortfall.
export function pay(wallet, cost) {
  check(value(wallet) >= value(cost), 'Not enough tokens')
  for (const token of cost) {
    if (wallet.includes(token)) {
      wallet = wallet.replace(token, '')
      continue
    }
    const units = R.tokens[token]
    let spent = 0
    for (const t of ['C', 'S', 'G']) {
      while (spent < units && wallet.includes(t)) {
        wallet = wallet.replace(t, '')
        spent += R.tokens[t]
      }
      if (spent >= units) break
    }
    let change = spent - units
    for (const t of ['S', 'C'])
      while (change >= R.tokens[t]) {
        wallet += t
        change -= R.tokens[t]
      }
  }
  return wallet
}

export function keepMode(flags = []) {
  return Number(flags.includes('adv')) - Number(flags.includes('dis'))
}
// One total per complete dice pool, including mixed tool dice. Bonuses are separate.
export function roll(sides, supplied, flags = []) {
  check(Array.isArray(sides) && sides.length > 0 && sides.length <= 100, 'Missing dice')
  const max = sides.reduce((s, d) => s + integer(d, 1, 1000), 0)
  const mode = keepMode(flags)
  const values = Array.isArray(supplied) ? supplied : [supplied]
  check(values.length === (mode ? 2 : 1), 'Wrong number of rolls')
  for (const v of values) integer(v, sides.length, max)
  return mode < 0 ? Math.min(...values) : Math.max(...values)
}
export const d20 = (n, flags) => roll([20], n, flags)

export function initiative(actors, results) {
  const entries = actors
    .map((a) => ({ id: a.id, total: d20(results[a.id]) + a.initiative }))
    .sort((a, b) => b.total - a.total)
  const ties = entries.filter((x) => entries.some((y) => x !== y && x.total === y.total)).map((x) => x.id)
  return { order: ties.length ? null : entries.map((x) => x.id), reroll: ties }
}
export function contest(user, target, left, right, bonus = 0) {
  const gap = integer(user.grade) - integer(target.grade)
  return d20(left) + gap * R.contestStep + bonus >= d20(right)
}
export function impact(damage, physical, focus = false) {
  const [, dc, steps, prone] = R.impact.findLast(([min]) => integer(damage) >= min)
  return { dc: focus ? dc : null, steps: physical ? steps : 0, prone: !!physical && prone }
}
export function threat(a) {
  return (a.traits.includes('sparks') ? R.flash.sparks : R.flash.start) - a.zone
}
export function attackGrade(a, target, natural, { direct = false, hitBonus = 0 } = {}) {
  if (natural === null) return 'hit'
  if (natural !== 20 && natural + hitBonus < target.ac) return 'miss'
  const threshold = threat(a)
  if (direct && sensed(a) && natural >= threshold) return a.zone ? 'flash' : 'confirm'
  if (natural === 20) return 'max'
  return natural + hitBonus >= threshold - 1 ? 'dirty' : 'hit'
}
export function attack(a, target, move, rolls = {}) {
  const { dice, direct = false, hitBonus = 0, bonus = 0, fixed = 0, attackFlags = [], damageFlags = [] } = move
  const natural = move.auto ? null : d20(rolls.hit, attackFlags)
  let kind = attackGrade(a, target, natural, { direct, hitBonus })
  if (kind === 'miss') return { kind, damage: 0 }
  if (kind === 'confirm') {
    const confirm = d20(rolls.confirm)
    kind = confirm === 20 || confirm + hitBonus >= target.ac ? 'flash' : 'max'
  }
  const max = dice.reduce((s, n) => s + integer(n, 1, 1000), 0)
  const flags = [...damageFlags]
  if (kind === 'dirty') flags.push('adv')
  if (move.bare && wavering(a)) flags.push('dis')
  const immune = target.curse && move.bare && (!sensed(a) || wavering(a)) && kind !== 'flash'
  const amount = kind === 'flash' || kind === 'max' ? max : roll(dice, rolls.damage, flags)
  const damage = immune
    ? 0
    : Math.max(0, (amount + bonus) * (kind === 'flash' ? R.flash.multiplier : 1) + fixed)
  return { kind, damage }
}
export function toolStrike(a, target, tool, rolls, options = {}) {
  const dice = [a.punch]
  if (tool) {
    check(Object.hasOwn(R.tools, tool.tier), 'Unknown tool tier')
    dice.push(R.tools[tool.tier])
  }
  return attack(a, target, { ...options, dice, direct: !tool?.ranged, bare: !tool }, rolls)
}
