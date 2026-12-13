// Build a self-contained DM preview outside the server allowlist.
// The normal renderer and controller run verbatim with labels supplied locally.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { posix } from 'node:path'
const roster = [
  'Aki',
  'Avery',
  'Violet',
  'Arthur Nise',
  'Rin Kurosawa',
  'Watcher',
  'Ghost',
  'Blah',
  'Sin Miyazaki',
  'Lloyd',
  'Desta',
  'Rio',
  'Dr. Sato',
]
const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const imports = {}
const source = read('arena/app.mjs')
const start = source.indexOf('async function fieldStudy(')
const end = source.indexOf('\n}', start)
if (start < 0 || end < 0) throw Error('Missing field study')
const controller = source.slice(start, end + 2)
for (const path of [
  'arena/actors.mjs',
  'arena/render.mjs',
  'arena/editor.mjs',
  'arena/objects.mjs',
  'arena/court.mjs',
  'arena/plans.mjs',
  'core/encounter.mjs',
  'core/rules.mjs',
  'content/rules.mjs',
  'arena/field.mjs',
]) {
  const text = path === 'arena/field.mjs' ? 'export ' + controller : read(path)
  const mod = text.replace(
    /(from\s+|import\(\s*)['"](\.\.?\/[^'"]+\.mjs)['"]/g,
    (_, head, target) => head + JSON.stringify('cns/' + posix.join(posix.dirname(path), target)),
  )
  imports['cns/' + path] = 'data:text/javascript;base64,' + Buffer.from(mod).toString('base64')
}
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline'; connect-src 'none'">
<title>Private Annex</title><style>${read('arena/game.css')}</style>
<script type="importmap">${JSON.stringify({ imports })}</script></head>
<body><script type="module">
import { fieldStudy } from 'cns/arena/field.mjs'
await fieldStudy(${JSON.stringify(roster)})
</script></body></html>`
mkdirSync(new URL('../local/', import.meta.url), { recursive: true })
writeFileSync(new URL('../local/Annex-private.html', import.meta.url), html)
