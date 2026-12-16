// Private pre-production. The future prompt adapter supplies data, never executable code.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { expand } from './beats.mjs'
import { compile, inspect, monsters, poses, sounds, effects } from './timeline.mjs'
import { assets, rooms, themes } from '../scenery.mjs'
import { stamps } from './stamps.mjs'

const requireField = (v, key) => {
  if (!v) throw Error('Check brief · ' + key)
}
const words = (s) => typeof s === 'string' && s.trim().length > 0 && s.length <= 1600
const id = (s) => typeof s === 'string' && /^[a-z][a-z0-9-]{0,29}$/.test(s)
export function inventory() {
  const scripts = {}
  for (const folder of ['scores', 'scenes']) {
    for (const f of readdirSync(new URL('./' + folder + '/', import.meta.url)).sort()) {
      if (!f.endsWith('.json')) continue
      const source = JSON.parse(readFileSync(new URL('./' + folder + '/' + f, import.meta.url)))
      const s = compile(expand(source)).scene
      scripts[folder + '/' + f.slice(0, -5)] = {
        frames: s.frames,
        set: s.set,
        roles: Object.fromEntries(Object.entries(s.actors).map(([role, a]) => [role, a.look])),
      }
    }
  }
  return {
    scripts,
    people: ['avery', 'watcher', 'aki', 'medic'],
    monsters,
    poses,
    sounds,
    effects,
    props: Object.keys(assets),
    stencils: Object.keys(stamps),
    themes: Object.keys(themes),
    rooms: rooms.map((r) => r.name),
  }
}
export function prepare(brief) {
  requireField(brief && id(brief.id), 'lowercase id')
  requireField(['planned', 'surprise'].includes(brief.mode) && words(brief.prompt), 'mode and prompt')
  requireField(
    typeof brief.important === 'boolean' && typeof brief.canAct === 'boolean',
    'importance and opportunity to act',
  )
  const result = { id: brief.id, mode: brief.mode, private: true }
  if (!brief.important || brief.canAct) return { ...result, status: 'stay-in-play', takes: [] }
  requireField(words(brief.outcome), 'DM-defined consequence')
  requireField(Array.isArray(brief.views) && brief.views.length > 0 && brief.views.length <= 12, 'views')
  const seen = new Set()
  const takes = brief.views.map((view) => {
    requireField(id(view.id) && !seen.has(view.id), 'unique view id')
    seen.add(view.id)
    requireField(words(view.audience) && words(view.stopAt), 'audience and first decision or hold')
    requireField(Array.isArray(view.missing) && view.missing.every(words), 'missing assets')
    const take = { id: view.id, audience: view.audience, stopAt: view.stopAt, missing: view.missing }
    if (view.missing.length) return take
    requireField(!!view.script !== !!view.use, 'one inline script or catalog reference')
    let script = view.script
    if (view.use) {
      requireField(
        typeof view.use === 'string' && /^(scores|scenes)\/[a-z][a-z0-9-]*$/.test(view.use),
        'local script key',
      )
      script = JSON.parse(readFileSync(new URL('./' + view.use + '.json', import.meta.url)))
    }
    script = structuredClone(script)
    for (const [role, look] of Object.entries(view.cast ?? {})) {
      const actors = script.actors ?? script.cast
      requireField(actors && Object.hasOwn(actors, role) && typeof look === 'string', 'cast ' + role)
      if (script.actors) actors[role].look = look
      else if (Array.isArray(actors[role])) actors[role][0] = look
      else actors[role] = look
    }
    if (view.room !== undefined) {
      const room = rooms.find((r) => r.name === view.room)
      requireField(room, 'prepared room')
      script.set = 'interior'
      script.environment = structuredClone(room)
      if (script.fx) script.fx = script.fx.filter((e) => e.kind !== 'train')
    }
    const compiled = compile(expand(script))
    const warnings = inspect(compiled)
    return { ...take, scene: compiled.scene, warnings }
  })
  return {
    ...result,
    status: takes.some((t) => t.missing.length)
      ? 'needs-assets'
      : takes.some((t) => t.warnings.length)
        ? 'check-framing'
        : 'review',
    takes,
  }
}
if (import.meta.main) {
  const file = process.argv[2]
  if (file === '--list') console.log(JSON.stringify(inventory(), null, 2))
  else {
    if (!file?.endsWith('.json')) throw Error('Use --list or pass a brief JSON path')
    const result = prepare(JSON.parse(readFileSync(file, 'utf8')))
    console.log(result.status)
    if (result.takes.length) {
      const parent = join('local', 'cinema', 'prep', result.id)
      mkdirSync(parent, { recursive: true })
      const rev = Date.now().toString(36)
      const folder = join(parent, rev)
      mkdirSync(folder)
      console.log(folder)
      const { takes, ...meta } = result
      const report = takes.map(({ scene, ...view }) => {
        if (!scene) {
          console.log(view.id, 'needs', view.missing.join(', '))
          return view
        }
        const path = join(folder, view.id + '.json')
        writeFileSync(path, JSON.stringify(scene, null, 2))
        console.log(
          'node arena/cinema/direct.mjs "' +
            path +
            '" --board --name ' +
            result.id.slice(0, 24) +
            '-' +
            view.id +
            '-' +
            rev,
        )
        return { ...view, path }
      })
      writeFileSync(join(folder, 'review.json'), JSON.stringify({ ...meta, takes: report }, null, 2))
    }
  }
}
