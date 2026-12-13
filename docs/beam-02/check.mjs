import { readFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = fileURLToPath(new URL('../../', import.meta.url))
const hashes = JSON.parse(readFileSync(new URL('sha256.json', import.meta.url), 'utf8'))
const frames = process.argv.includes('--frames')
const prefix = 'docs/beam-02/frames/'
let count = 0, failures = 0
for (const [name, expected] of Object.entries(hashes)) {
  if (frames && !name.startsWith(prefix)) continue
  const path = join(root, frames ? name.replace(prefix, 'local/beam-animatic-02/') : name)
  count++
  if (!existsSync(path) || createHash('sha256').update(readFileSync(path)).digest('hex') !== expected) {
    console.error('Missing or changed', path)
    failures++
  }
}
if (!count || (frames && count !== 23) || failures) process.exitCode = 1
console.log(count - failures, 'of', count, frames ? 'rendered frames match' : 'handoff files match')
