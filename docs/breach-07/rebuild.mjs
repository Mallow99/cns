// Run the rehearsal in a new folder so the approved HTML and MP4s stay untouched.
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const baseline = JSON.parse(readFileSync(new URL('baseline.json', import.meta.url), 'utf8'))
const digest = path => createHash('sha256').update(readFileSync(path)).digest('hex')
const mode = process.argv[2] ?? '--check'
if (!['--check', '--html', '--full'].includes(mode))
  throw Error('Choose --check, --html or --full')
const entries = Object.keys(baseline)
for (const name of entries) {
  if (!/^(?:(?:arena(?:\/breach)?|host|qa)\/[\w.-]+\.(?:js|mjs|html)|CNS-Breach-07(?:-Avery|-Tower)?\.(?:mp4|html))$/.test(name))
    throw Error('Unexpected manifest path ' + name)
}
const check = (dir, names, label) => {
  const differences = names.filter(name => {
    const path = resolve(dir, name)
    return !existsSync(path) || digest(path) !== baseline[name]
  })
  console.log(label, names.length - differences.length, 'of', names.length, 'byte matches')
  if (differences.length) {
    console.log('Missing or different', differences)
    process.exitCode = 1
  }
}
check(root, entries, 'Snapshot')
if (mode !== '--check') {
  const local = join(root, 'local')
  mkdirSync(local, { recursive: true })
  const dir = mkdtempSync(join(local, 'breach-07-'))
  console.log('Rebuild folder', dir)
  for (const name of entries.filter(n => n.includes('/'))) {
    const to = join(dir, name)
    mkdirSync(dirname(to), { recursive: true })
    copyFileSync(join(root, name), to)
  }
  const run = (file, ...args) =>
    execFileSync(process.execPath, [file, '--perspectives', ...args], { cwd: dir, stdio: 'inherit' })
  run('host/breach.mjs')
  if (mode === '--full') {
    run('qa/breach.mjs')
    run('qa/breach-export.mjs')
    run('qa/breach-export.mjs', '--tower')
  }
  check(dir, entries.filter(n => !n.includes('/') && (mode === '--full' || n.endsWith('.html'))), 'Rebuilt')
}
