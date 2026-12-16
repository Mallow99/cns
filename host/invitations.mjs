import { randomBytes, randomUUID } from 'node:crypto'
import { createServer } from 'node:http'

const secret = () => randomBytes(32).toString('hex')
const assets = new Set(
  [
    'seat.css',
    'seat.mjs',
    'playback.mjs',
    'seats.mjs',
    'render.mjs',
    'render25d.mjs',
    'domain.mjs',
    'music.mjs',
    'quality.mjs',
    'actors.mjs',
    'court.mjs',
    'objects.mjs',
    'editor.mjs',
  ].map((p) => '/arena/' + p),
)
for (const p of ['/play', '/core/encounter.mjs', '/core/rules.mjs', '/content/rules.mjs']) assets.add(p)

// This listener has no DM routes. Bind separately behind a dedicated HTTPS
// origin. Invitations stay in the URL fragment until a single POST redeems one.
export function invitations(seat, files) {
  const grants = new Map()
  function revoke(id) {
    const g = grants.get(id)
    if (!g) return false
    grants.delete(id)
    clearTimeout(g.expiry)
    for (const res of g.streams) res.end()
    return true
  }
  function issue(character, mode = 'view', ttl = 8 * 3600000) {
    if (
      !seat.hasSeat(character) ||
      !['view', 'control'].includes(mode) ||
      !Number.isSafeInteger(ttl) ||
      ttl < 1 ||
      ttl > 86400000
    )
      throw Error('Check seat, access and duration')
    const id = randomUUID()
    const grant = {
      character,
      origin: seat.origin(character),
      mode,
      invite: secret(),
      streams: new Set(),
      expires: Date.now() + ttl,
      expiry: setTimeout(() => revoke(id), ttl).unref(),
    }
    grants.set(id, grant)
    return { id, path: '/play#join=' + id + '.' + grant.invite, expires: grant.expires }
  }
  const listener = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Referrer-Policy', 'no-referrer')
    const deny = () => res.writeHead(403).end()
    try {
      if (req.method === 'GET' && assets.has(req.url)) return files(req, res, true)
      if (req.url === '/arena/plans.mjs' && req.method === 'GET')
        return res
          .writeHead(200, { 'Content-Type': 'text/javascript' })
          .end('export const plans={annex:{rooms:[]}}')
      if (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin') return deny()
      const redeem = req.url === '/api/join' && req.method === 'POST'
      const credential = redeem
        ? req.headers['x-cns-invite']
        : req.headers.cookie?.match(/(?:^|; *)__Host-cns=([^;]+)/)?.[1]
      if (!/^[a-f0-9-]{36}\.[a-f0-9]{64}$/.test(credential)) return deny()
      const [id, key] = credential.split('.')
      const grant = grants.get(id)
      if (!grant || grant.expires <= Date.now()) return deny()
      const { character, mode } = grant
      if (redeem) {
        if (grant.invite !== key) return deny()
        delete grant.invite
        grant.session = secret()
        res.setHeader(
          'Set-Cookie',
          '__Host-cns=' + id + '.' + grant.session + '; Secure; HttpOnly; Path=/; SameSite=Strict',
        )
      } else if (grant.session !== key) return deny()
      if (redeem || (req.url === '/api/me' && req.method === 'GET'))
        return res
          .writeHead(200, { 'Content-Type': 'application/json' })
          .end(JSON.stringify({ character, mode }))
      if (req.url === '/api/seats' && req.method === 'GET')
        return res
          .writeHead(200, { 'Content-Type': 'application/json' })
          .end(JSON.stringify([{ id: character, name: 'You' }]))
      const url = new URL(req.url, 'http://localhost')
      if (url.searchParams.get('as') !== character || url.searchParams.getAll('as').length !== 1)
        return deny()
      const read = req.method === 'GET' && ['/api/seat', '/api/seat/cinema'].includes(url.pathname)
      const write = mode === 'control' && req.method === 'POST' && url.pathname === '/api/seat/act'
      if (!read && !write) return deny()
      req.url = url.pathname + url.search
      grant.streams.add(res)
      res.on('close', () => grant.streams.delete(res))
      await seat(req, res, grant.origin)
    } catch {
      if (!res.headersSent) deny()
      else res.end()
    }
  })
  let starting
  async function manage(req, res, publicOrigin) {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Type', 'application/json')
    if (
      req.method !== 'POST' ||
      req.headers['x-cns-dm'] !== '1' ||
      !req.headers['content-type']?.startsWith('application/json')
    )
      return res.writeHead(403).end('{}')
    try {
      let data = ''
      for await (const chunk of req) {
        data += chunk
        if (data.length > 2048) throw Error('Invalid invitation request')
      }
      const input = JSON.parse(data)
      let issued
      if (input.action === 'issue') {
        if (!listener.listening) {
          starting ??= new Promise((ok, fail) => {
            listener.once('error', fail)
            listener.listen(0, '127.0.0.1', () => {
              listener.off('error', fail)
              ok()
            })
          }).finally(() => {
            starting = null
          })
          await starting
        }
        const origin = publicOrigin ? new URL(publicOrigin) : null
        if (origin && (origin.protocol !== 'https:' || origin.pathname !== '/'))
          throw Error('Use a dedicated HTTPS player origin.')
        const grant = issue(input.character, input.mode)
        issued = {
          ...grant,
          link: (origin?.origin ?? 'http://127.0.0.1:' + listener.address().port) + grant.path,
        }
      } else if (input.action === 'revoke') revoke(input.id)
      else if (input.action !== 'list') throw Error('Unknown invitation operation')
      const active = Array.from(grants, ([id, g]) => ({
        id,
        character: g.character,
        mode: g.mode,
        expires: g.expires,
        used: !!g.session,
      }))
      return res.end(JSON.stringify({ issued, active, local: !publicOrigin }))
    } catch (e) {
      return res.writeHead(400).end(JSON.stringify({ error: e.message }))
    }
  }
  return {
    listener,
    manage,
    issue,
    revoke,
    close() {
      for (const id of grants.keys()) revoke(id)
      if (listener.listening) listener.close()
    },
  }
}
