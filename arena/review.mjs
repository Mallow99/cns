import {
  maneuver,
  scenePlan,
  areaFigures,
  shortcut,
  needs,
  targets,
  rollAll,
  perform,
  diceFor,
} from './fight.mjs'
import { gap, visible } from './court.mjs'
import { travels, impacts } from './render.mjs'
export { $, make, box, select }
const $ = (id) => document.getElementById(id)
function make(parent, tag, text = '') {
  const node = document.createElement(tag)
  node.textContent = text
  parent.append(node)
  return node
}
function box(parent, name, type, val) {
  const input = make(make(parent, 'label', name), 'input')
  input.type = type
  if (type === 'checkbox') input.checked = val
  else input.value = val ?? ''
  return input
}
function select(parent, name, choices, current) {
  const select = make(make(parent, 'label', name), 'select')
  for (const [v, display] of choices) select.add(new Option(display, v))
  select.value = current
  return select
}
export function review(s, item, commit, beforeApproval) {
  $('approve').textContent = 'Approve & play'
  const c = { ...item.cmd },
    a = s.cast[c.actor],
    t = s.cast[c.target],
    form = $('form'),
    panel = $('panel')
  const custom = c.type === 'custom'
  $('title').textContent = item.name
  $('kind').textContent =
    a.name +
    '  /  ' +
    (item.ai
      ? 'AI draft · ' + (t?.name ?? c.aimKind)
      : custom
        ? 'DM ruling'
        : (item.tokens || 'Free') + '  ·  ' + (item.ce || 0) + ' CE')
  form.replaceChildren()
  let rolls = {},
    result,
    hold,
    remember
  let fields = []
  function preview() {
    try {
      result = perform(s, c, rolls, { hold: hold?.checked })
      const { events, force } = result.action
      $('summary').textContent =
        events
          .map((e) => {
            const name =
              c.scene && (c.aimKind !== 'self' || c.at !== a.at)
                ? (s.objects.find((o) => o.at === c.at && o.count)?.kind ?? s.tiles[c.at].kind) +
                  ' · ' +
                  gap(a.at, c.at, s.width) * 5 +
                  ' ft'
                : s.cast[e.target ?? c.actor].name
            return (
              name +
              '  ·  ' +
              {
                miss: c.dc ? 'Check failed' : 'Miss',
                phase: 'Passes through',
                max: 'Max damage',
                flash: 'BLACK FLASH',
                dirty: 'Dirty crit',
                hit: 'Hit',
                effect: c.dc
                  ? 'Check passed'
                  : c.brace
                    ? 'Door braced'
                    : c.objectId != null
                      ? ({ take: 'In hand', wedge: 'Door held open', drop: 'Set down', return: 'On shelf' }[
                          c.operation
                        ] ?? 'Lands here')
                      : c.scene
                        ? 'Ready'
                        : 'Effect',
              }[e.kind] +
              (e.damage ? '  ·  ' + e.damage + ' damage' : '')
            )
          })
          .join('\n') || 'Ready to resolve.'
      if (force && !hold?.checked) $('summary').textContent += '  ·  Knockback'
      if (result.action.object && result.action.operation === 'throw') {
        const at = result.action.landing
        $('summary').textContent +=
          '\n' +
          result.action.object.kind +
          ' lands ' +
          gap(a.at, at, s.width) * 5 +
          ' ft away · column ' +
          ((at % s.width) + 1) +
          ', row ' +
          (Math.floor(at / s.width) + 1)
      }
      if (c.aimKind === 'area')
        $('summary').textContent +=
          '\nIn area · ' +
          (areaFigures(s, c)
            .map((t) => t.name)
            .join(', ') || 'no visible figures')
      if (remember?.checked) {
        const q = shortcut(c)
        result.state.shortcuts = result.state.shortcuts.filter(
          (p) => p.actor !== q.actor || p.title !== q.title,
        )
        result.state.shortcuts.push(q)
      }
      $('approve').disabled = false
    } catch (err) {
      result = null
      $('approve').disabled = true
      $('summary').textContent =
        err.message === 'Number outside bounds' ? 'Enter the dice shown or click Roll dice.' : err.message
    }
  }
  function sync() {
    const parsed = {}
    for (const { id, key, inputs } of fields) {
      parsed[id] ??= {}
      parsed[id][key] = inputs.length === 1 ? Number(inputs[0].value) : inputs.map((el) => Number(el.value))
    }
    rolls = parsed
    preview()
  }
  if (custom) {
    make(form, 'p', item.reason)
    if (c.objectId == null && !c.brace && c.switchId == null && !c.ai && item.focus != null) {
      const aims = [
        ['self', 'Self'],
        ['square', 'Selected square · ' + gap(a.at, item.focus, s.width) * 5 + ' ft'],
        ...Object.values(s.cast)
          .filter((f) => f !== a && !f.dead && !f.hidden && visible(s, f.at))
          .map((f) => [f.id, f.name]),
      ]
      const aim = select(form, 'Applies to', aims, c.target ?? (c.at === a.at ? 'self' : 'square'))
      aim.onchange = () => {
        const t = s.cast[aim.value]
        const next = t
          ? maneuver(s, c.title, t)
          : scenePlan(s, c.title, aim.value === 'self' ? a.at : item.focus, { aimKind: aim.value })
        Object.assign(next.cmd, { condition: c.condition, dc: c.dc, tokens: c.tokens, ce: c.ce })
        panel.close()
        review(s, { ...next, focus: item.focus }, commit, beforeApproval)
      }
    }
    const desc = make(form, 'p')
    const options = make(form, 'details')
    make(options, 'summary', 'Adjust ruling')
    const tokens = select(
      options,
      'Token',
      [
        ['', 'Free'],
        ['C', 'Copper'],
        ['S', 'Silver'],
        ['G', 'Gold'],
      ],
      c.tokens,
    )
    tokens.parentElement.hidden = !s.combat
    const ce = box(options, 'CE', 'number', c.ce)
    const die = box(options, 'Damage die', 'number', c.die)
    const push = box(options, 'Push squares', 'number', c.push ?? 0)
    const phase = box(options, 'Pass through', 'checkbox', c.phase)
    const condition = box(options, 'Condition', 'text', c.condition ?? '')
    const posture = select(
      options,
      'Posture on success',
      [
        ['', 'Unchanged'],
        ['down', 'Prone'],
        ['up', 'Standing'],
      ],
      c.posture ?? '',
    )
    posture.parentElement.hidden = c.scene && !['self', 'area'].includes(c.aimKind)
    const dc = box(options, 'Check DC (0 = automatic)', 'number', c.dc ?? 0)
    const travel = select(
      options,
      'Motion',
      travels.map((k) => [k, k]),
      c.travel,
    )
    const direct = box(options, 'Direct contact', 'checkbox', c.direct)
    const impact = select(
      options,
      'Effect',
      impacts.map((k) => [k, k]),
      c.impact,
    )
    if (c.scene) for (const el of [die, push, phase, direct]) el.parentElement.hidden = true
    if (c.objectId != null) {
      direct.parentElement.hidden = true
      travel.parentElement.hidden = true
    }
    if (c.objectId == null && !c.brace && c.switchId == null) {
      remember = box(options, 'Save shortcut for ' + a.name, 'checkbox', false)
      remember.onchange = preview
    }
    const update = () => {
      Object.assign(c, {
        tokens: tokens.value,
        ce: +ce.value,
        die: phase.checked ? 0 : +die.value,
        dc: phase.checked || +die.value ? 0 : +dc.value,
        travel: travel.value,
        direct: direct.checked,
        push: +push.value,
        condition: condition.value,
        posture: posture.value,
        phase: phase.checked,
        impact: impact.value,
      })
      die.disabled = phase.checked
      dc.disabled = c.phase || !!c.die
      desc.textContent =
        (s.combat ? { G: 'Gold', C: 'Copper', S: 'Silver', '': 'Free' }[c.tokens] : 'Exploration') +
        ' · ' +
        c.ce +
        ' CE · ' +
        (c.phase ? 'Pass through' : c.die ? 'd' + c.die + ' damage' : c.dc ? 'd20 vs ' + c.dc : 'No damage') +
        ' · ' +
        c.travel +
        ' / ' +
        c.impact +
        (c.posture && !c.phase ? ' · ' + (c.posture === 'down' ? 'Prone' : 'Stand') : '') +
        (c.phase ? '' : (c.condition ? ' · ' + c.condition : '') + (c.push ? ' · push ' + c.push : ''))
    }
    for (const el of [tokens, ce, push, condition, impact, travel, posture])
      el.oninput = () => {
        update()
        preview()
      }
    dc.onchange =
      direct.oninput =
      die.oninput =
      phase.oninput =
        () => {
          update()
          rolls = {}
          build()
        }
    update()
  }
  if (c.type === 'strike') hold = box(form, 'Keep target in place on impact', 'checkbox', false)
  if (hold) hold.onchange = preview
  const pool = make(form, 'div')
  function build() {
    fields = []
    pool.replaceChildren()
    try {
      const dice = diceFor(s, c)
      const affected = targets(s, c)
      $('reroll').hidden = !dice.length || !affected.length
      if (dice.length && affected.length) {
        make(pool, 'p', 'Roll here or enter your own dice. Use the total before bonuses.')
        for (const target of affected) {
          const group = make(pool, 'fieldset')
          make(
            group,
            'legend',
            c.dc ? a.name + ' · check vs ' + c.dc : target.name + '   /   AC ' + target.ac,
          )
          const row = rolls[target.id] ?? {}
          let specs
          try {
            specs = needs(s, c, target, row)
          } catch {
            specs = needs(s, c, target)
          }
          for (const spec of specs) {
            const { sides, count, key } = spec
            const notation = sides.map((d) => 'd' + d).join(' + ')
            const prompt = {
              check: 'Check',
              hit: 'Hit',
              damage: c.type === 'heal' ? 'Healing' : 'Damage',
              confirm: 'Confirm Black Flash',
            }[key]
            const label = make(
              group,
              'label',
              prompt + ' · ' + notation + (count > 1 ? (spec.mode === 1 ? ' · higher' : ' · lower') : ''),
            )
            const inputs = []
            for (let j = 0; j < count; j++) {
              const input = make(label, 'input')
              input.setAttribute(
                'aria-label',
                prompt + (count > 1 ? ' ' + (j + 1) : '') + ' for ' + target.name,
              )
              input.type = 'number'
              input.min = sides.length
              input.max = sides.reduce((n, d) => n + d, 0)
              input.placeholder = '—'
              input.value = (count > 1 ? row[key]?.[j] : row[key]) ?? ''
              input.oninput = () => {
                sync()
                if (key === 'hit') {
                  const v = Number(input.value)
                  if (v > 0 && v <= 20) {
                    const newRow = rolls[target.id]
                    let next
                    try {
                      next = needs(s, c, target, newRow)
                    } catch {
                      return
                    }
                    if (
                      next.map((x) => x.key + x.count).join() !== specs.map((x) => x.key + x.count).join()
                    ) {
                      build()
                      const focus = fields.find((f) => f.key === key && f.id === target.id)?.inputs[j]
                      focus?.focus()
                    }
                  }
                }
              }
              inputs.push(input)
            }
            fields.push({ id: target.id, key, inputs })
          }
        }
      }
      sync()
    } catch (e) {
      $('summary').textContent = e.message
      $('approve').disabled = true
      result = null
    }
  }
  $('reroll').textContent = 'Roll dice'
  $('reroll').onclick = () => {
    try {
      rolls = rollAll(s, c)
      build()
      $('reroll').textContent = 'Roll again'
      for (const { inputs } of fields) for (const input of inputs) input.classList.add('roll')
    } catch (e) {
      $('summary').textContent = e.message
    }
  }
  const gate = beforeApproval?.(form, c.actor)
  $('approve').onclick = async () => {
    if (!result) return
    const reviewed = result
    try {
      if (gate) {
        $('approve').disabled = true
        const applied = await gate(() => result === reviewed && panel.open, (state) => {
          const next = perform(state, c, rolls, { hold: hold?.checked })
          if (remember?.checked) next.state.shortcuts = reviewed.state.shortcuts
          return next
        })
        if (applied) return panel.close()
      }
      panel.close()
      commit(reviewed, undefined, s)
    } catch (e) {
      $('summary').textContent = e.message
    } finally {
      if (panel.open && result) $('approve').disabled = false
    }
  }
  $('close').onclick = () => panel.close()
  build()
  panel.showModal()
}
