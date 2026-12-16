import { party, seatScene, sight, samePlace } from '../seats.mjs'
import { gap } from '../court.mjs'
import { moment } from './moment.mjs'
import { frontage } from './frontage.mjs'
import { prepare } from './prepare.mjs'
import { monsters } from './timeline.mjs'
import { pocketPerson } from '../render.mjs'

const people = ['aki', 'avery', 'watcher', 'medic']
const check = (ok, why) => {
  if (!ok) throw Error(why)
}

// Start from the seat projection. A remembered room or a known floor plan
// never grants a camera through a closed door.
export function witness(state, id) {
  check(
    party(state).some((a) => a.id === id && !a.hidden),
    'Unknown witness',
  )
  const view = seatScene(state, id)
  check(view.me === id, 'Witness has no view')
  const eye = view.cast[id].at
  const peeked = (at) =>
    (state.peek ?? []).includes(at) &&
    [-1, 1, -state.width, state.width].some((d) => {
      const w = state.tiles[at + d]
      return w && gap(at, w.at, state.width) === 1 && w.damage === 'peek' && sight(state, eye, w.at)
    })
  const visible = (at) => view.tiles[at]?.kind !== 'fog' && (sight(state, eye, at) || peeked(at))
  view.tiles = view.tiles.map((t) => (visible(t.at) ? t : { at: t.at, kind: 'fog' }))
  for (const a of Object.values(view.cast)) if (!visible(a.at)) delete view.cast[a.id]
  view.objects = view.objects.filter((o) => (o.carrier ? Object.hasOwn(view.cast, o.carrier) : visible(o.at)))
  view.props = view.props.filter((o) => visible(o.at))
  view.rooms = view.rooms.map((r, i) =>
    r && view.tiles.some((t) => t.room === i) ? { material: r.material } : null,
  )
  view.shown = view.shown.filter((i) => view.rooms[i])
  view.active = null
  return view
}

export function available(state, id) {
  const v = witness(state, id)
  return {
    width: v.width,
    height: v.height,
    cast: Object.values(v.cast).map(({ id, name, at, curse }) => ({ id, name, at, curse })),
    fixtures: v.objects.map(({ id, kind, at }) => ({ id, kind, at })),
    structure: v.tiles
      .filter((t) => t.damage || t.kind === 'door')
      .map(({ at, kind, damage, solid }) => ({ at, kind, damage, solid })),
  }
}

// Compare both profile views using only the opening this witness can see.
// A high angle is the fallback for a pair between tall obstructions.
function pinCamera(board, victim, captor, dx, dz) {
  const obstacles = [
    ...board.objects.filter((o) => !o.carrier && ['shelf', 'stall', 'lamp', 'plant'].includes(o.kind)),
    ...board.props.filter((p) => p.wall),
    ...Object.values(board.cast).filter((a) => a !== victim && a !== captor && a.hp && !a.prone),
  ]
  const score = (side) => {
    let weight = 0
    for (const o of obstacles) {
      const x = (o.at % board.width) - (victim.at % board.width)
      const z = Math.floor(o.at / board.width) - Math.floor(victim.at / board.width)
      const depth = side * (z * dx - x * dz)
      const along = x * dx + z * dz
      if (depth > 0 && depth <= 6 && along >= -1 && along <= 2)
        weight += (along === 0 || along === 1 ? 4 : 1) / depth
    }
    return weight
  }
  const left = score(1),
    right = score(-1)
  return { side: left <= right ? 1 : -1, raised: Math.min(left, right) >= 0.65 }
}

function burst(look) {
  return {
    title: 'Last reserve',
    set: 'interior',
    music: 'off',
    cast: { source: [look, 200, 1, 'guard'] },
    beats: [
      { frames: 16, act: { source: 'coil' }, camera: [200, 149, 2], sound: ['load'] },
      {
        frames: 12,
        act: { source: 'plant' },
        camera: [200, 148, 2.65],
        sound: ['rise'],
        fx: [{ kind: 'charge', point: [211, 153], color: '#ffd98b' }],
      },
      { frames: 8, eye: 'source', sound: ['pulse'] },
    ],
  }
}

// Each view is its own explicitly authored shot list. No ambient copies of
// another audience's script, prompt, ruling or fallback camera.
export function planEvent(state, brief, prior, bySeat) {
  if (brief?.important !== true || brief.canAct !== false) return prepare(brief)
  check(brief.approved === true, 'Resolve the outcome first')
  check(Array.isArray(brief.views) && brief.views.length > 0 && brief.views.length <= 6, 'Check witnesses')
  if (brief.views.some((v) => v.shots)) return sequence(state, brief, prior)
  const seen = new Set(),
    plans = []
  const views = brief.views.map((v) => {
    const id = v.audience
    check(!seen.has(id), 'Duplicate witness')
    seen.add(id)
    // Only the explicitly disclosed highway angle can use a different
    // floor. Never add the interior, opening or another party to this shot.
    const local = v.direction === 'coast' ? (bySeat?.get(id) ?? state) : state
    const board = witness(local, id)
    let opening
    const distant = v.effect === 'witness'
    if (distant)
      check(
        v.origin === undefined && !v.exterior && v.disclosed === true,
        'Approve only the distant observation, without an origin',
      )
    if (!distant && brief.fromRevision !== undefined) {
      check(
        prior &&
          prior.revision === brief.fromRevision &&
          samePlace(prior.state, state) &&
          prior.state.width === state.width &&
          prior.state.height === state.height,
        'Stale opening',
      )
      opening = witness(prior.state, id)
      check(
        Object.hasOwn(opening.cast, v.origin) && opening.cast[v.origin].at === board.cast[v.origin]?.at,
        'Origin moved or changed visibility',
      )
      // Never replay old secrets. Use only geometry and occupants still permitted.
      opening.tiles = opening.tiles.map((t, k) => (board.tiles[k].kind === 'fog' ? board.tiles[k] : t))
      for (const actor of Object.keys(opening.cast))
        if (!Object.hasOwn(board.cast, actor)) delete opening.cast[actor]
      opening.objects = opening.objects.filter(
        (o) =>
          board.objects.some((a) => a.id === o.id) &&
          (o.carrier ? Object.hasOwn(opening.cast, o.carrier) : opening.tiles[o.at].kind !== 'fog'),
      )
      opening.props = opening.props.filter((o) => opening.tiles[o.at].kind !== 'fog')
    }
    const source = distant ? board.cast[id] : board.cast[v.origin]
    check(distant || (Object.hasOwn(board.cast, v.origin) && source), 'Origin outside permitted sight')
    const missing = [...(v.missing ?? [])]
    const road = v.direction === 'coast'
    if (road)
      check(
        distant &&
          !v.script &&
          !v.use &&
          v.driver !== id &&
          Object.hasOwn(board.cast, v.driver) &&
          !board.cast[v.driver].curse &&
          board.cast[v.driver].hp > 0 &&
          board.cast[id].hp > 0,
        'Choose a visible driver and a distinct passenger',
      )
    const bindings = road
      ? { passenger: id, driver: v.driver }
      : distant
        ? { witness: id }
        : (v.roles ?? { source: v.origin })
    const cast = {},
      portraits = {}
    for (const [role, actor] of Object.entries(bindings)) {
      check(
        /^[a-z][a-z0-9_-]{0,30}$/.test(role) && Object.hasOwn(board.cast, actor),
        'Role outside permitted sight',
      )
      const a = board.cast[actor]
      let look = brief.looks?.[actor] ?? a.name.toLowerCase()
      if (!a.curse && !people.includes(look) && !Object.hasOwn(brief.looks ?? {}, actor) && a.look) {
        // Existing score validation needs a human rig. The sampler replaces
        // its portrait with this actor's table art before drawing any frame.
        portraits[role] = pocketPerson(a)
        look = 'watcher'
      }
      if (!(a.curse ? monsters : people).includes(look)) missing.push('Look for ' + a.name)
      cast[role] = look
    }
    const blast = v.effect === 'burst'
    if (v.exterior !== undefined) {
      check(
        blast &&
          (v.exterior === 'quay' || (v.exterior === 'site' && v.direction === 'pocket')) &&
          opening &&
          board.tiles.some(
            (tile) =>
              tile.damage === 'breach' &&
              opening.tiles[tile.at].solid &&
              opening.tiles[tile.at].kind === 'wall',
          ),
        'Exterior needs a witnessed breach',
      )
    }
    const insert=v.effect==='moment' && v.direction==='pocket'
    check(distant || blast || insert || v.effect === 'score', 'Unknown event effect')
    const automatic = !road && !v.script && !v.use
    if (automatic) check((blast||insert) && bindings.source === v.origin, 'Give the shot a source')
    const pocket = v.direction === 'pocket'
    if (pocket)
      check(
        automatic && typeof (v.line ?? '') === 'string' && (v.line ?? '').length <= 64,
        'Check Pocket staging and spoken line',
      )
    let contact
    if (v.pin) {
      const original = opening ?? board
      const captor = original.cast[v.pin],
        victim = original.cast[v.origin]
      check(
        pocket &&
          Object.hasOwn(original.cast, v.pin) &&
          !captor.curse &&
          !victim.curse &&
          !captor.prone &&
          captor.hp &&
          !victim.prone &&
          victim.hp,
        'Check the visible standing performers in the opening',
      )
      const dx = (captor.at % original.width) - (victim.at % original.width)
      const dz = Math.floor(captor.at / original.width) - Math.floor(victim.at / original.width)
      const wall = original.tiles[victim.at - dx - dz * original.width]
      check(
        Math.abs(dx) + Math.abs(dz) === 1 && wall?.kind === 'wall' && wall.solid,
        'The source needs a visible wall behind them and an adjacent captor opposite it.',
      )
      if (v.exterior)
        check(board.tiles[wall.at].damage === 'breach', 'The pinned wall must be the witnessed breach.')
      contact = { captor: v.pin, dx, dz, ...pinCamera(original, victim, captor, dx, dz) }
    }
    let outside
    if (v.exterior === 'site') {
      const openingAt = board.tiles.find(
        (t) =>
          t.facade &&
          t.damage === 'breach' &&
          opening.tiles[t.at].solid &&
          (!contact || t.at === source.at - contact.dx - contact.dz * board.width),
      )?.at
      check(openingAt !== undefined, 'The reverse angle needs a witnessed breach in the exterior wall.')
      outside = frontage(state, id, openingAt)
    }
    const subject=insert?moment(board,opening,v.origin,v.line?.trim(),v.quick,v.pace):undefined
    const script = insert ? {title:'At the table',set:'interior',music:'off',
      cast:{source:[cast.source,200,1,'guard']},beats:[{frames:24,act:{source:'guard'}}]} : automatic ? burst(cast.source) : v.script
    check(!v.pace || ['brisk','standard','linger'].includes(v.pace),'Choose a supported pace')
    const tempo= v.quick ? 1 : v.pace==='linger'?1.35:v.pace==='brisk'?.82:1
    const palette = v.palette ?? ['#7b36fb', '#ff3779', '#ffb64b', '#fff7cb']
    check(
      Array.isArray(palette) && palette.length === 4 && palette.every((c) => /^#[0-9a-f]{6}$/i.test(c)),
      'Check burst colors',
    )
    plans.push({
      id,
      ...(distant ? { distant: true } : { board, opening, at: source.at }),
      ...(road
        ? { coast: { passenger: pocketPerson(board.cast[id]), driver: pocketPerson(board.cast[v.driver]) } }
        : {}),
      blast,
      exterior: v.exterior,
      ...(outside ? { outside } : {}),
      automatic,
      ...(pocket
        ? {
            pocket: {
              lead: subject?.lead ?? (v.quick ? 54 : Math.round(150*tempo)),
              release: subject?.release ?? (v.quick ? 78 : Math.round(114*tempo)),
              ...(subject?{subject}:{}),
              source: v.origin,
              contact,
              line: (v.line ?? '').trim(),
            },
          }
        : {}),
      palette,
      portraits,
      roles: Object.keys(cast),
    })
    return {
      id: v.id,
      audience: id,
      stopAt: v.stopAt,
      missing,
      script,
      use: road ? 'scores/distant-light' : v.use,
      cast,
    }
  })
  const result = prepare({ ...brief, views })
  if (result.status === 'needs-assets') return { ...result, takes: result.takes.map(({ scene, ...t }) => t) }
  const takes = result.takes.map(({ scene, warnings, stopAt }, i) => {
    const plan = plans[i]
    check(
      Object.keys(scene.actors).every((k) => plan.roles.includes(k)),
      'Unbound performer',
    )
    if (plan.coast && brief.views[i].quick) {
      scene = {
        ...scene,
        frames: 108,
        sound: scene.sound.map(([at, ...cue]) => [Math.round((at * 108) / scene.frames), ...cue]),
      }
    }
    const frames = plan.pocket ? plan.pocket.lead + plan.pocket.release : scene.frames + (plan.blast ? 84 : 0)
    check(frames <= 2880, 'Split long events at a decision')
    return { ...plan, scene, warnings, stopAt, frames }
  })
  check(takes.reduce((sum, t) => sum + t.frames, 0) <= 8640, 'Split the rehearsal')
  return { status: result.status, takes }
}

// A directed sequence shares one decision boundary. Each shot is planned
// separately for this witness. No other audience's script enters its worker.
function sequence(state, brief, prior) {
  const ids = new Set()
  let frames = 0,
    status = 'review'
  const takes = brief.views.map((v) => {
    check(!ids.has(v.audience), 'Duplicate witness')
    ids.add(v.audience)
    const list = v.shots ?? [v]
    check(Array.isArray(list) && list.length && list.length <= 12, 'Check shot list')
    let start = 0
    const missing = [],
      warnings = []
    const shots = list.map((shot) => {
      check(!shot.shots && (!shot.audience || shot.audience === v.audience), 'Cannot switch audience')
      const view = { ...shot, audience: v.audience, id: v.id, stopAt: v.stopAt }
      const result = planEvent(state, { ...brief, views: [view] }, prior)
      const take = result.takes[0]
      if (result.status === 'needs-assets') {
        missing.push(...take.missing)
        status = 'needs-assets'
        return
      }
      if (result.status === 'check-framing' && status === 'review') status = result.status
      warnings.push(...take.warnings)
      const segment = { ...take, start }
      start += take.frames
      return segment
    })
    check(start <= 2880, 'Split long events at a decision')
    frames += start
    return { id: v.audience, shots, missing, frames: start, warnings, stopAt: v.stopAt }
  })
  check(frames <= 8640, 'Split the rehearsal')
  if (status === 'needs-assets') return { status, takes: takes.map(({ id, missing }) => ({ id, missing })) }
  return { status, takes }
}
