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
import { seatScene, seatCard, checkRoute, knownRooms, party, perceive } from '../arena/seats.mjs'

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

export function seats({ file, store = knowledgeStore(file) } = {}) {
  let table = null // { state, motion, curtain, revision }
  let revision = 0,
    nextRequest = 1
  const watchers = new Map() // res → character id
  const tables = new Set() // DM request streams
  // Player requests: moves, typed actions and dice. Nothing here changes the scene.
  // The DM table applies or declines each one and reports back.
  let requests = []
  const mine = (character) =>
    requests
      .filter((r) => r.character === character)
      .slice(-12)
      .map(({ id, kind, status, note, text, sides, results, total, needsDM, at, path }) => ({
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
    const known = knownRooms(table.state, store.of(character))
    return (s) => seatScene(s, character, known)
  }

  function frameFor(character) {
    if (!table) return { waiting: true }
    if (table.curtain) return { curtain: true }
    const { state, motion } = table
    if (!party(state).some((a) => a.id === character)) return { absent: true }
    const frame = publicFrame({ state, motion, grid: true }, seatView(character))
    return {
      frame,
      card: seatCard(state, character),
      mine: mine(character),
      playing: !!frame.motion,
      revision: table.revision,
    }
  }
  function send(res, character) {
    res.write('data: ' + JSON.stringify(frameFor(character)) + '\n\n')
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
    const me = table.state.cast[character]
    if (!party(table.state).some((a) => a.id === character) || me.hidden)
      return { error: 'Not on this floor right now.' }
    const base = { id: nextRequest++, character, name: me.name, kind: input?.kind, at: Date.now() }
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
      const check = checkRoute(seatView(character)(table.state), character, input.path)
      if (!check.ok) return { error: check.reason }
      // A newer route replaces one still waiting.
      for (const r of requests)
        if (r.character === character && r.kind === 'move' && r.status === 'pending') {
          r.status = 'replaced'
          r.note = 'Replaced by a newer route.'
        }
      // Every move waits for the DM (Mallow, 13 December 2026). The figure only
      // walks once the DM approves, along exactly this route.
      request = { ...base, status: 'pending', path: input.path, needsDM: true, door: check.door }
    } else if (input?.kind === 'say') {
      const text = typeof input.text === 'string' ? input.text.trim() : ''
      if (!text || text.length > 300) return { error: 'Write up to 300 characters.' }
      request = { ...base, status: 'pending', text, needsDM: true }
    } else if (input?.kind === 'cancel') {
      const r = requests.find((x) => x.id === input.id && x.character === character && x.status === 'pending')
      if (!r) return { error: 'Nothing to cancel.' }
      r.status = 'cancelled'
      announce(character)
      return { ok: true, id: r.id }
    } else return { error: 'Unknown request.' }
    requests = [...requests, request].slice(-KEEP)
    announce(character)
    return { ok: true, id: request.id }
  }
  const json = (res, code, data) =>
    res
      .writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
      .end(JSON.stringify(data))

  async function handle(req, res) {
    const url = new URL(req.url, 'http://127.0.0.1')
    try {
      if (url.pathname === '/api/table' && req.method === 'POST') {
        if (!fromTable(req)) return json(res, 403, { error: 'forbidden' })
        const { state, motion, curtain } = await body(req)
        if (!validScene(state)) return json(res, 400, { error: 'invalid scene' })
        // The table records sight as it commits. Only a scene without any record yet
        // (a fresh floor or an older save) gets its starting sight worked out here.
        const scene = state.sees ? state : perceive(state)
        const before = motion?.before && validScene(motion.before) ? motion.before : null
        table = {
          state: scene,
          motion: before && motion.action ? { before, action: motion.action, start: 0 } : null,
          curtain: !!curtain,
          revision: ++revision,
        }
        broadcast()
        return json(res, 200, { revision })
      }
      if (url.pathname === '/api/knowledge') {
        if (req.method === 'GET') return json(res, 200, store.all())
        if (req.method !== 'POST' || !fromTable(req)) return json(res, 403, { error: 'forbidden' })
        const { character, place, known } = await body(req)
        if (!id(character) || !placeId(place) || typeof known !== 'boolean')
          return json(res, 400, { error: 'invalid' })
        store.set(character, place, known)
        broadcast(character)
        return json(res, 200, store.all())
      }
      if (url.pathname === '/api/seat/act' && req.method === 'POST') {
        if (!fromSeat(req)) return json(res, 403, { error: 'forbidden' })
        const character = url.searchParams.get('as')
        if (!id(character)) return json(res, 400, { error: 'choose a character' })
        const result = act(character, await body(req))
        return json(res, result.error ? 409 : 200, result)
      }
      if (url.pathname === '/api/table/resolve' && req.method === 'POST') {
        if (!fromTable(req)) return json(res, 403, { error: 'forbidden' })
        const { id: which, status, note } = await body(req)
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
        const ping = setInterval(() => res.write(': ping\n\n'), 20000)
        req.on('close', () => {
          clearInterval(ping)
          tables.delete(res)
        })
        return
      }
      // The seat list carries names only, and only for party members.
      if (url.pathname === '/api/seats' && req.method === 'GET') {
        const list = table ? party(table.state).map(({ id, name }) => ({ id, name })) : []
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
    for (const res of watchers.keys()) res.end()
    for (const res of tables) res.end()
    watchers.clear()
    tables.clear()
    store.close()
  }
  handle.frameFor = frameFor
  return handle
}
