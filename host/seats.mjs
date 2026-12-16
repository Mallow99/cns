// Player seats on the local host.
//
// The DM table posts its full scene here. Each player page holds an event stream for
// one character and receives only that character's projection, built on this host.
// The full scene, the DM log, hidden figures and other characters' knowledge never
// leave this process towards a seat.
//
// Room-layout knowledge is stored per character in SQLite so it survives restarts.
// Local only for now: the server listens on 127.0.0.1 and seats are chosen by URL.
// Remote players will need invitations and authentication before this is exposed.
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { publicFrame } from '../arena/projection.mjs'
import { randomInt } from 'node:crypto'
import { archive } from './archive.mjs'
import { cinema } from './cinema.mjs'
import {
  seatScene,
  seatCard,
  checkRoute,
  knownRooms,
  party,
  perceive,
  samePlace,
  placeId as locationOf,
} from '../arena/seats.mjs'

const DICE = [4, 6, 8, 10, 12, 20, 100]
const KEEP = 40

const defaultFile = fileURLToPath(new URL('../local/seats.sqlite', import.meta.url))
const LIMIT = 4 << 20
const id = (v) => typeof v === 'string' && /^[\w-]{1,40}$/.test(v)
const placeId = (v) => typeof v === 'string' && /^[\w-]{1,40}#(\d{1,4}|\*)$/.test(v)

export function knowledgeStore(file = defaultFile) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
  const db = new DatabaseSync(file)
  db.exec(`CREATE TABLE IF NOT EXISTS knowledge (
    character TEXT NOT NULL,
    place TEXT NOT NULL,
    noted TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (character, place)
  )`)
  const add = db.prepare('INSERT OR IGNORE INTO knowledge (character, place) VALUES (?, ?)')
  const drop = db.prepare('DELETE FROM knowledge WHERE character = ? AND place = ?')
  const dropFloor = db.prepare("DELETE FROM knowledge WHERE character = ? AND place LIKE ? ESCAPE '\\'")
  const one = db.prepare('SELECT place FROM knowledge WHERE character = ? ORDER BY place')
  const all = db.prepare('SELECT character, place FROM knowledge ORDER BY character, place')
  return {
    set(character, place, known) {
      if (known) add.run(character, place)
      else if (place.endsWith('#*'))
        dropFloor.run(character, place.slice(0, -1).replace(/[\\%_]/g, '\\$&') + '%')
      else drop.run(character, place)
    },
    of: (character) => one.all(character).map((r) => r.place),
    all: () => all.all().map(({ character, place }) => ({ character, place })),
    close: () => db.close(),
  }
}

async function body(req) {
  let size = 0
  const chunks = []
  for await (const c of req) {
    size += c.length
    if (size > LIMIT) throw Error('too large')
    chunks.push(c)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

function validScene(s) {
  return (
    s &&
    typeof s === 'object' &&
    Number.isInteger(s.width) &&
    Number.isInteger(s.height) &&
    Array.isArray(s.tiles) &&
    s.tiles.length === s.width * s.height &&
    Array.isArray(s.rooms) &&
    Array.isArray(s.objects) &&
    Array.isArray(s.props) &&
    Array.isArray(s.shown) &&
    s.cast &&
    typeof s.cast === 'object' &&
    typeof s.key === 'string'
  )
}

export function seats({ file, render, store = knowledgeStore(file) } = {}) {
  let table = null // { state, motion, curtain, revision }
  let revision = 0,
    nextRequest = 1
  const watchers = new Map() // res → character id
  const showing = new WeakSet()
  const stages = new Set()
  function sendStage(res) {
    res.write('data: ' + JSON.stringify({ held: !!hold && !table?.curtain, cue: movies.stageCue() }) + '\n\n')
  }
  const vault = archive(file)
  // A restart during a hold must never publish a restored, post-event autosave.
  let hold = vault.locked() ? { frames: new Map(), list: [] } : null
  function stage(res) {
    res.write('event: publication\ndata: ' + JSON.stringify({ held: !!hold, revision }) + '\n\n')
  }
  function release() {
    if (!hold) return
    vault.lock(false)
    hold = null
    for (const res of stages) sendStage(res)
    broadcast()
    for (const res of tables) stage(res)
  }
  // Local rehearsal uses a character selector. Private grants additionally
  // bind to the original party, even across travel and map switches.
  const grants = new WeakMap()
  function origin(character) {
    const s = table?.bySeat.get(character)
    return s && (s.cast[character].seatOrigin ?? locationOf(s))
  }
  function permitted(res, character) {
    return !grants.has(res) || grants.get(res) === origin(character)
  }
  function roster() {
    return table && !table.curtain
      ? Array.from(table.bySeat, ([id, state]) => ({ id, name: state.cast[id].name }))
      : []
  }
  function publication(input) {
    if (!table || input.revision !== revision) throw Error('Stale table')
    if (input.action === 'hold') {
      if (input.checkInterceptions) {
        const ids = requests
          .filter(
            (r) =>
              table &&
              (input.includeLinked || r.place === locationOf(table.state)) &&
              r.intercept &&
              r.status === 'pending',
          )
          .map((r) => r.id)
        if (JSON.stringify(ids) !== JSON.stringify(input.checkInterceptions))
          throw Error('Review the new interception.')
      }
      if (hold || table.motion || table.curtain) throw Error('Wait for a settled table')
      const list = roster()
      const frames = new Map(list.map(({ id }) => [id, structuredClone(frameFor(id))]))
      vault.lock(true)
      hold = { frames, list, opening: { state: table.state, revision } }
      movies.clear(false)
      for (const res of stages) sendStage(res)
      broadcast()
      for (const res of tables) stage(res)
    } else {
      movies.clear(false)
      release()
    }
    return { held: !!hold, revision }
  }
  const movies = cinema(
    () => table,
    () => {
      for (const res of stages) sendStage(res)
      for (const [res, character] of watchers)
        if (showing.has(res) || movies.cue(character)) sendCue(res, character)
    },
    render,
    Date.now,
    vault,
    release,
  )
  function sendCue(res, character) {
    const cue = permitted(res, character) ? movies.cue(character) : null
    if (cue) showing.add(res)
    else showing.delete(res)
    res.write('event: cinema\ndata: ' + JSON.stringify(cue) + '\n\n')
  }
  const tables = new Set() // DM request streams
  // Player requests: moves, typed actions and dice. Nothing here changes the scene.
  // The DM table applies or declines each one and reports back.
  let requests = []
  function recent(list, limit) {
    let history = 0
    return list
      .slice()
      .reverse()
      .filter((r) => r.status === 'pending' || ++history <= limit)
      .reverse()
  }
  const mine = (character) =>
    recent(
      requests.filter((r) => r.character === character),
      12,
    ).map(({ id, kind, status, note, text, sides, results, total, needsDM, at, path }) => ({
      id,
      path,
      kind,
      status,
      note,
      text,
      sides,
      results,
      total,
      needsDM,
      at,
    }))
  function announce(character) {
    const data = 'data: ' + JSON.stringify(requests) + '\n\n'
    for (const res of tables) res.write(data)
    broadcast(character)
  }
  function seatView(character) {
    const known = knownRooms(table.bySeat.get(character), store.of(character))
    return (s) => seatScene(s, character, known)
  }

  function frameFor(character) {
    if (!table) return { waiting: true }
    if (table.curtain) return { curtain: true }
    if (hold) return { ...(hold.frames.get(character) ?? { curtain: true }), holding: true }
    const state = table.bySeat.get(character)
    if (!state) return { absent: true }
    const motion = state === table.state ? table.motion : null
    const frame = publicFrame({ state, motion, grid: true }, seatView(character))
    return {
      frame,
      place: locationOf(state),
      card: seatCard(state, character),
      mine: mine(character),
      playing: !!frame.motion,
      revision: table.revision,
    }
  }
  function send(res, character) {
    res.write(
      'data: ' + JSON.stringify(permitted(res, character) ? frameFor(character) : { absent: true }) + '\n\n',
    )
  }
  function broadcast(only) {
    for (const [res, character] of watchers) if (!only || only === character) send(res, character)
  }
  // A tab on another site cannot add this header without a CORS preflight, which
  // this server never grants. That keeps other web pages from posting scenes.
  const fromTable = (req) =>
    req.headers['x-cns-dm'] === '1' && /^application\/json\b/.test(req.headers['content-type'] ?? '')
  const fromSeat = (req) =>
    req.headers['x-cns-seat'] === '1' && /^application\/json\b/.test(req.headers['content-type'] ?? '')
  function act(character, input) {
    if (!table || table.curtain) return { error: 'The DM has paused the table.' }
    if (input?.kind === 'pause-film')
      return movies.interrupt(character, input.token) ? { ok: true } : { error: 'No active shot.' }
    if (hold || movies.cue(character)) return { error: 'Wait for the DM to resume.' }
    const state = table.bySeat.get(character)
    if (!state) return { error: 'Not on this floor right now.' }
    if (input?.place !== undefined && input.place !== locationOf(state))
      return { error: 'Your location changed. Try again.' }
    const me = state.cast[character]
    const base = {
      id: nextRequest++,
      place: locationOf(state),
      character,
      name: me.name,
      kind: input?.kind,
      at: Date.now(),
    }
    let request
    if (input?.kind === 'roll') {
      const sides = Number(input.sides),
        count = Number(input.count ?? 1)
      if (!DICE.includes(sides) || !Number.isInteger(count) || count < 1 || count > 4)
        return { error: 'Choose a die.' }
      // Rolled here, on the host, so a result cannot be edited on the player's device.
      const results = Array.from({ length: count }, () => randomInt(1, sides + 1))
      request = { ...base, status: 'done', sides, results, total: results.reduce((a, b) => a + b, 0) }
    } else if (input?.kind === 'move') {
      const check = checkRoute(seatView(character)(state), character, input.path)
      if (!check.ok) return { error: check.reason }
      // A newer route replaces one still waiting.
      for (const r of requests)
        if (r.character === character && r.kind === 'move' && r.status === 'pending') {
          r.status = 'replaced'
          r.note = 'Replaced by a newer route.'
        }
      // The DM table rechecks the full private state before applying a routine walk.
      request = {
        ...base,
        status: 'pending',
        path: input.path,
        intent: input.intent === 'committed' ? 'committed' : 'cautious',
        needsDM: true,
        routine: !check.needsDM,
        door: check.door,
      }
    } else if (input?.kind === 'say') {
      const text = typeof input.text === 'string' ? input.text.trim() : ''
      if (!text || text.length > 300) return { error: 'Write up to 300 characters.' }
      if (
        input.intercept !== true &&
        requests.filter(
          (r) => r.character === character && r.kind === 'say' && !r.intercept && r.status === 'pending',
        ).length >= KEEP
      )
        return { error: 'Please wait for the DM to review your pending actions.' }
      if (input.intercept === true) {
        for (const r of requests)
          if (r.character === character && r.intercept && r.status === 'pending') r.status = 'replaced'
      }
      request = { ...base, status: 'pending', text, needsDM: true, intercept: input.intercept === true }
    } else if (input?.kind === 'cancel') {
      const r = requests.find((x) => x.id === input.id && x.character === character && x.status === 'pending')
      if (!r) return { error: 'Nothing to cancel.' }
      r.status = 'cancelled'
      announce(character)
      return { ok: true, id: r.id }
    } else return { error: 'Unknown request.' }
    // Never evict another floor's pending decisions when rolling dice.
    requests = recent([...requests, request], KEEP)
    announce(character)
    return { ok: true, id: request.id }
  }
  const json = (res, code, data) =>
    res
      .writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
      .end(JSON.stringify(data))

  async function handle(req, res, grantOrigin) {
    if (grantOrigin !== undefined) grants.set(res, grantOrigin)
    const url = new URL(req.url, 'http://127.0.0.1')
    try {
      if (req.method === 'GET' && url.pathname === '/api/stage') {
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' })
        stages.add(res)
        sendStage(res)
        const ping = setInterval(() => res.write(': ping\n\n'), 20000)
        req.on('close', () => {
          clearInterval(ping)
          stages.delete(res)
        })
        return
      }
      if (url.pathname === '/api/table/cinema' && req.method === 'POST') {
        if (!fromTable(req)) return json(res, 403, { error: 'forbidden' })
        const input = await body(req)
        if (input.action === 'preview' || input.action === 'archived') {
          const clip =
            input.action === 'archived'
              ? vault.read(input.production, input.cut, input.as)
              : movies.preview(input.as, input.token)
          if (!clip) return json(res, 404, { error: 'No preview' })
          return res.writeHead(200, { 'Content-Type': 'video/mp4', 'Cache-Control': 'no-store' }).end(clip)
        }
        try {
          if (input.action === 'hold' || input.action === 'release') return json(res, 200, publication(input))
          if (input.action === 'publication') return json(res, 200, { held: !!hold, revision })
          if (input.action === 'replay' && !hold) throw Error('Hold views before showing an archived clip')
          return json(res, 200, await movies.command(input))
        } catch (e) {
          return json(res, 409, { error: e.message })
        }
      }
      if (url.pathname === '/api/seat/cinema' && req.method === 'GET') {
        if (!permitted(res, url.searchParams.get('as'))) return json(res, 403, { error: 'Unavailable' })
        const clip = movies.media(url.searchParams.get('as'), url.searchParams.get('token'))
        if (!clip) return json(res, 404, { error: 'Unavailable' })
        return res
          .writeHead(200, {
            'Content-Type': 'video/mp4',
            'Cache-Control': 'no-store',
            'Cross-Origin-Resource-Policy': 'same-origin',
          })
          .end(clip)
      }
      if (url.pathname === '/api/table' && req.method === 'POST') {
        if (!fromTable(req)) return json(res, 403, { error: 'forbidden' })
        const { state, motion, curtain, linked = [] } = await body(req)
        if (!validScene(state)) return json(res, 400, { error: 'invalid scene' })
        // The table records sight as it commits. Only a scene without any record yet
        // (a fresh floor or an older save) gets its starting sight worked out here.
        const scene = state.sees ? state : perceive(state)
        const before = motion?.before && validScene(motion.before) ? motion.before : null
        if (before && !samePlace(before, scene)) return json(res, 400, { error: 'invalid motion' })
        if (!Array.isArray(linked) || !linked.every(validScene))
          return json(res, 400, { error: 'invalid locations' })
        const bySeat = new Map(),
          places = new Set()
        for (const floor of [scene, ...linked]) {
          if (places.has(locationOf(floor))) return json(res, 400, { error: 'duplicate place' })
          places.add(locationOf(floor))
          const view = floor.sees ? floor : perceive(floor)
          for (const a of party(view)) {
            if (a.hidden) continue
            if (bySeat.has(a.id)) return json(res, 400, { error: 'duplicate seat' })
            bySeat.set(a.id, view)
          }
        }
        const remaining = requests.filter(
          (r) => bySeat.has(r.character) && locationOf(bySeat.get(r.character)) === r.place,
        )
        if (remaining.length !== requests.length) {
          requests = remaining
          for (const res of tables) res.write('data: ' + JSON.stringify(requests) + '\n\n')
        }
        movies.clear(false)
        const prior =
          table && !table.curtain && !curtain && samePlace(table.state, scene)
            ? hold?.opening && samePlace(hold.opening.state, scene)
              ? hold.opening
              : table.motion
                ? table.prior
                : { state: table.state, revision: table.revision }
            : null
        table = {
          prior,
          state: scene,
          bySeat,
          motion: before && motion.action ? { before, action: motion.action, start: 0 } : null,
          curtain: !!curtain,
          revision: ++revision,
        }
        broadcast()
        for (const res of stages) sendStage(res)
        return json(res, 200, { revision, held: !!hold })
      }
      if (url.pathname === '/api/knowledge') {
        if (req.method === 'GET') return json(res, 200, store.all())
        if (req.method !== 'POST' || !fromTable(req)) return json(res, 403, { error: 'forbidden' })
        const { character, place, known } = await body(req)
        if (!id(character) || !placeId(place) || typeof known !== 'boolean')
          return json(res, 400, { error: 'invalid' })
        store.set(character, place, known)
        if (hold) delete hold.opening
        movies.clear(false)
        if (table) {
          table.prior = null
          table.revision = ++revision
        }
        broadcast(character)
        return json(res, 200, store.all())
      }
      if (url.pathname === '/api/seat/act' && req.method === 'POST') {
        if (!fromSeat(req)) return json(res, 403, { error: 'forbidden' })
        const character = url.searchParams.get('as')
        if (!id(character)) return json(res, 400, { error: 'choose a character' })
        const data = await body(req)
        if (!permitted(res, character)) return json(res, 403, { error: 'Unavailable' })
        const result = act(character, data)
        return json(res, result.error ? 409 : 200, result)
      }
      if (url.pathname === '/api/table/resolve' && req.method === 'POST') {
        if (!fromTable(req)) return json(res, 403, { error: 'forbidden' })
        const decision = await body(req)
        if (Array.isArray(decision.checkInterceptions)) {
          const ids = requests
            .filter(
              (r) =>
                table &&
                (decision.includeLinked || r.place === locationOf(table.state)) &&
                r.intercept &&
                r.status === 'pending',
            )
            .map((r) => r.id)
          const ok =
            table &&
            (table.state.placeId ?? table.state.key) === decision.place &&
            JSON.stringify(ids) === JSON.stringify(decision.checkInterceptions)
          return json(res, ok ? 200 : 409, { ok: !!ok })
        }
        const { id: which, status, note } = decision
        const r = requests.find((x) => x.id === which)
        if (!r || !['approved', 'declined', 'done', 'failed', 'taken'].includes(status))
          return json(res, 400, { error: 'invalid' })
        r.status = status
        r.note = typeof note === 'string' ? note.slice(0, 160) : undefined
        announce(r.character)
        return json(res, 200, { ok: true })
      }
      // Local only: any page on this computer could open this stream. Remote seats
      // need DM authentication before the server is reachable from elsewhere.
      if (url.pathname === '/api/table/requests' && req.method === 'GET') {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-store',
          Connection: 'keep-alive',
        })
        tables.add(res)
        res.write('data: ' + JSON.stringify(requests) + '\n\n')
        stage(res)
        const ping = setInterval(() => res.write(': ping\n\n'), 20000)
        req.on('close', () => {
          clearInterval(ping)
          tables.delete(res)
        })
        return
      }
      // The seat list carries names only, and only for party members.
      if (url.pathname === '/api/seats' && req.method === 'GET') {
        const list = table?.curtain ? [] : (hold?.list ?? roster())
        return json(res, 200, list)
      }
      if (url.pathname === '/api/seat' && req.method === 'GET') {
        const character = url.searchParams.get('as')
        if (!id(character)) return json(res, 400, { error: 'choose a character' })
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-store',
          Connection: 'keep-alive',
          'X-Content-Type-Options': 'nosniff',
        })
        watchers.set(res, character)
        send(res, character)
        if (movies.cue(character)) sendCue(res, character)
        const ping = setInterval(() => res.write(': ping\n\n'), 20000)
        req.on('close', () => {
          clearInterval(ping)
          watchers.delete(res)
        })
        return
      }
      json(res, 404, { error: 'not found' })
    } catch {
      if (!res.headersSent) json(res, 400, { error: 'bad request' })
    }
  }
  handle.close = () => {
    movies.close()
    vault.close()
    for (const res of stages) res.end()
    stages.clear()
    for (const res of watchers.keys()) res.end()
    for (const res of tables) res.end()
    watchers.clear()
    tables.clear()
    store.close()
  }
  handle.origin = origin
  handle.hasSeat = (id) => !hold && roster().some((a) => a.id === id)
  handle.frameFor = frameFor
  return handle
}
