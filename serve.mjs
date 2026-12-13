import { referee } from './host/referee.mjs'
import { seats } from './host/seats.mjs'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const allowed = new Set([
  '/arena/prep.mjs',
  '/arena/review.mjs',
  '/arena/plans.mjs',
  '/arena/objects.mjs',
  '/arena/session.mjs',
  '/arena/editor.mjs',
  '/arena/projection.mjs',
  '/arena/advice.mjs',
  '/arena/app.mjs',
  '/arena/seats.mjs',
  '/arena/seat.mjs',
  '/arena/seat.css',
  '/arena/style-test.mjs',
  '/arena/render.mjs',
  '/arena/actors.mjs',
  '/arena/court.mjs',
  '/arena/game.css',
  '/arena/fight.mjs',
  '/arena/panel.mjs',
  '/content/techniques.mjs',
  '/content/rules.mjs',
  '/core/format.mjs',
  '/core/rules.mjs',
  '/core/resolve.mjs',
  '/core/encounter.mjs',
])
export function server(options) {
  const advise = referee(options)
  // Tests get an in-memory knowledge store unless they ask for a file.
  const seat = seats({ file: options?.seatsFile ?? ':memory:' })
  const app = createServer(async (req, res) => {
    if (req.url === '/favicon.ico') return res.writeHead(204).end()
    if (req.url === '/api/ruling' || req.url === '/api/codex') return advise(req, res)
    if (/^\/api\/(table|knowledge|seats|seat)(\/(act|requests|resolve))?(\?|$)/.test(req.url)) return seat(req, res)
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
            "default-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
        })
        .end(bytes)
    } catch {
      res.writeHead(500).end()
    }
  })
  // Open player streams would otherwise keep close() waiting.
  const close = app.close.bind(app)
  app.close = (done) => {
    seat.close()
    return close(done)
  }
  return app
}
if (import.meta.main) {
  const port = Number(process.argv[2] ?? 4187)
  // Optional second argument: another knowledge file, e.g. for a throwaway rehearsal.
  const file = process.argv[3] ?? fileURLToPath(new URL('./local/seats.sqlite', import.meta.url))
  server({ seatsFile: file }).listen(port, '127.0.0.1', () =>
    console.log(
      'CNS arena  http://127.0.0.1:' + port + '  ·  Player seats http://127.0.0.1:' + port + '/play  ·  Ctrl+C to stop',
    ),
  )
}
