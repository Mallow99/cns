import { referee } from './host/referee.mjs'
import { invitations } from './host/invitations.mjs'
import { seats } from './host/seats.mjs'
import { createServer } from 'node:http'
import { mkdirSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const allowed = new Set([
  '/arena/prep.mjs',
  '/arena/review.mjs',
  '/arena/plans.mjs',
  '/arena/objects.mjs',
  '/arena/session.mjs',
  '/arena/world.mjs',
  '/arena/travel.mjs',
  '/arena/screening.mjs',
  '/arena/interceptions.mjs',
  '/arena/outcome.mjs',
  '/arena/major.mjs',
  '/arena/preparation.mjs',
  '/arena/locations.mjs',
  '/arena/editor.mjs',
  '/arena/projection.mjs',
  '/arena/advice.mjs',
  '/arena/app.mjs',
  '/arena/seats.mjs',
  '/arena/seat.mjs',
  '/arena/playback.mjs',
  '/arena/seat.css',
  '/arena/style-test.mjs',
  '/arena/render.mjs',
  '/arena/render25d.mjs',
  '/arena/domain.mjs',
  '/arena/music.mjs',
  '/arena/quality.mjs',
  '/arena/actors.mjs',
  '/arena/court.mjs',
  '/arena/game.css',
  '/arena/fight.mjs',
  '/arena/panel.mjs',
  '/content/techniques.mjs',
  '/content/curses.mjs',
  '/content/rules.mjs',
  '/core/format.mjs',
  '/core/rules.mjs',
  '/core/resolve.mjs',
  '/core/encounter.mjs',
])
export function server(options) {
  const advise = referee(options)
  // Tests get an in-memory knowledge store unless they ask for a file.
  const seat = seats({ render: options?.render, file: options?.seatsFile ?? ':memory:' })
  const access = invitations(seat, files)
  const app = createServer(async (req, res) => {
    if (req.url === '/api/table/invitations') return access.manage(req,res,options?.playerOrigin)
    if (req.url === '/favicon.ico') return res.writeHead(204).end()
    if (req.url === '/api/ruling' || req.url === '/api/codex') return advise(req, res)
    if (req.url === '/api/stage') return seat(req,res)
    if (/^\/api\/(table|knowledge|seats|seat)(\/(act|requests|resolve|cinema))?(\?|$)/.test(req.url)) return seat(req, res)
    return files(req, res)
  })
  app.players = access
  async function files(req, res, privateSeat = false) {
    const path =
      req.url === '/'
        ? '/arena/index.html'
        : /^\/play(\?[\w=&-]*)?$/.test(req.url)
          ? '/arena/seat.html'
          : allowed.has(req.url)
            ? req.url
            : null
    if (!path || req.method !== 'GET') {
      res.writeHead(404).end()
      return
    }
    try {
      const bytes = await readFile(new URL('.' + path, import.meta.url))
      res
        .writeHead(200, {
          'Content-Type':
            (path.endsWith('.mjs') ? 'text/javascript' : path.endsWith('css') ? 'text/css' : 'text/html') +
            '; charset=utf-8',
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'no-store',
          'Content-Security-Policy':
            "default-src 'self'; connect-src 'self'; media-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
        })
        .end(privateSeat && path === '/arena/seat.html'
          ? bytes.toString().replace('<head>', '<head><meta name="cns-private" content="1">') : bytes)
    } catch {
      res.writeHead(500).end()
    }
  }
  // Open player streams would otherwise keep close() waiting.
  const close = app.close.bind(app)
  app.close = (done) => {
    access.close()
    seat.close()
    return close(done)
  }
  return app
}
if (import.meta.main) {
  const port = Number(process.argv[2] ?? process.env.PORT ?? 4187)
  const host = process.env.CNS_HOST ?? (process.env.PORT ? '0.0.0.0' : '127.0.0.1')
  // Optional second argument: another knowledge file, e.g. for a throwaway rehearsal.
  const file =
    process.argv[3] ??
    process.env.CNS_SEATS_FILE ??
    fileURLToPath(new URL('./local/seats.sqlite', import.meta.url))
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
  const table = server({ seatsFile: file, playerOrigin: process.env.CNS_PLAYER_ORIGIN })
  const playerPort = Number(process.env.CNS_PLAYER_PORT)
  const playerHost = process.env.CNS_PLAYER_HOST ?? '127.0.0.1'
  if (process.env.CNS_PLAYER_ORIGIN && (!Number.isInteger(playerPort) || playerPort < 1 || playerPort > 65535 || playerPort === port))
    throw Error('Configure a separate CNS_PLAYER_PORT for the player listener.')
  if (playerPort) table.players.listener.listen(playerPort, playerHost)
  table.listen(port, host, () =>
    console.log(
      'CNS arena  http://' + host + ':' + port + '  ·  Player seats http://' + host + ':' + port + '/play  ·  Ctrl+C to stop',
    ),
  )
}
