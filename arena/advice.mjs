import { reachable, source, noun, onFloor } from './objects.mjs'
import { gap, visible } from './court.mjs'
import { active, scenePlan } from './fight.mjs'
import { blocked } from '../core/encounter.mjs'
import { rules } from '../content/rules.mjs'

export function context(s, words, target, focus) {
  const a = active(s)
  const seen = Object.values(s.cast).filter((t) => !t.hidden && t.hp > 0 && visible(s, t.at))
  if (!seen.includes(a)) throw Error('Select a visible actor first.')
  return {
    words,
    ...(visible(s, focus)
      ? {
          site: {
            kind: onFloor(s, focus)[0]?.kind ?? s.tiles[focus].kind,
            squares: gap(a.at, focus, s.width),
            solid: !!s.tiles[focus].solid,
          },
        }
      : {}),
    combat: !!s.combat,
    actor: a.name,
    figures: seen.map((t) => ({
      name: t.name,
      selected: t.id === target,
      physical: rules.grades[t.grade],
      agility: t.initiative,
      curse: !!t.curse,
      ac: t.ac,
      punchDie: t.punch,
      ce: t.ce,
      squares: gap(a.at, t.at, s.width),
      blocked: blocked(s, a.at, t.at) ? true : false,
    })),
    objects: s.objects
      .filter((p) => reachable(s, a, p) && visible(s, source(p, a)))
      .sort((p, q) => Number(!!q.carrier) - Number(!!p.carrier))
      .slice(0, 12)
      .map((p) => ({
        id: p.id,
        kind: noun(p),
        held: !!p.carrier,
        count: p.count,
        selected: p.at === focus,
      })),
  }
}
export function proposal(s, ctx, d, focus) {
  if (d.kind === 'clarify') throw Error(d.reason)
  if (d.kind === 'wall') return { wall: true, reinforced: d.reinforced, reason: d.reason }
  if (
    ['scene', 'brace', 'self', 'take', 'drop', 'wedge'].includes(d.kind) ||
    (!d.target && !d.die && !d.push && !d.direct)
  ) {
    if (d.object !== -1 && !ctx.objects.some((p) => p.id === d.object))
      throw Error('That object is unavailable.')
    const brace = d.kind === 'brace'
    if (d.die || d.push || d.phase || d.direct || (d.object !== -1 && d.kind === 'self'))
      throw Error('Review the scene action without attack effects.')
    const self = d.kind === 'self'
    const sourceItem = s.objects[d.object]
    const operation = ['take', 'drop', 'wedge'].includes(d.kind) ? d.kind : undefined
    if (operation && !sourceItem) throw Error('Choose an available object.')
    const aimed =
      operation === 'take'
        ? false
        : !self && (d.object !== -1 || !ctx.site || !visible(s, focus) || (brace && ctx.site.kind !== 'door'))
    const plan = scenePlan(
      s,
      d.title,
      operation === 'take' ? sourceItem.at : self || aimed ? active(s).at : focus,
      {
        operation,
        aimKind: self ? 'self' : sourceItem ? 'object' : 'square',
        tokens: d.token,
        ce: d.ce,
        condition: d.condition,
        dc: d.dc,
        travel: d.travel,
        impact: d.impact,
        brace,
        objectId: d.object === -1 ? undefined : d.object,
      },
    )
    return { ...plan, aim: aimed, ai: true, reason: d.reason }
  }
  const t = Object.values(s.cast).find(
    (t) => t.name === d.target && ctx.figures.some((f) => f.name === t.name),
  )
  if (!t) throw Error('The proposed figure is concealed or missing. Describe the action again.')
  const item = ctx.objects.find((p) => p.id === d.object)
  if (d.object !== -1 && !item) throw Error('That object is unavailable.')
  if (d.direct && gap(active(s).at, t.at, s.width) > 1) throw Error('Move adjacent for direct contact.')
  if (item && d.direct) throw Error('A throw cannot count as direct contact.')
  return {
    name: d.title,
    reason: d.reason,
    ai: true,
    cmd: {
      type: 'custom',
      actor: active(s).id,
      target: t.id,
      title: d.title,
      tokens: d.token,
      ce: d.ce,
      die: d.die,
      dc: d.dc,
      condition: d.condition,
      push: d.push,
      phase: d.phase,
      direct: d.direct,
      travel: item ? 'throw' : d.travel,
      impact: d.impact,
      objectId: item?.id,
      color: { fire: '#ff8229', lightning: '#8ddaff', shards: '#c7ae91' }[d.impact] ?? '#91dffc',
    },
  }
}
