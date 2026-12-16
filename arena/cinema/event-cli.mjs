// Agent-side local control. Inspection and rendering never start presentation.
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'

const [action, arg, rev, extra] = process.argv.slice(2)
const port = Number(process.env.CNS_PORT ?? 4187)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid local port')
async function request(body) {
  const response = await fetch('http://127.0.0.1:' + port + '/api/table/cinema', {
    method: 'POST',
    redirect: 'error',
    headers: { 'content-type': 'application/json', 'x-cns-dm': '1' },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw Error((await response.json()).error)
  return ['preview','archived'].includes(body.action) ? new Uint8Array(await response.arrayBuffer()) : response.json()
}
if (action === 'study') {
  const { study, vow } = await import('./session-study.mjs')
  const { planEvent } = await import('./event.mjs')
  const { renderTake } = await import('../../host/cinema.mjs')
  const dir = join('local', 'cinema', 'vow-' + randomUUID())
  await mkdir(dir, { recursive: true })
  for (const [name, plan] of [
    ['terminal', undefined],
    ['annex', 'annex'],
  ]) {
    const state = study(plan)
    const before = structuredClone(state)
    before.cast.a.ce = 72
    // One independently approved wall failure in the study. No inferred casualties.
    const wall = state.tiles[name === 'terminal' ? 4 * state.width + 18 : 5 * state.width + 5]
    wall.damage = 'breach'
    wall.solid = false
    const views =
      name === 'terminal'
        ? vow.views.map((v) => ({
            ...v,
            exterior: 'quay',
            palette: ['#a6232f', '#ff411d', '#ffbe47', '#fffee0'],
          }))
        : vow.views
    const [take] = planEvent(state, { ...vow, views, fromRevision: 1 }, { state: before, revision: 1 }).takes
    if (take.board.tiles[wall.at].damage !== 'breach') throw Error('Witness missed the breach')
    const { board, video } = await renderTake(take, new AbortController().signal)
    await writeFile(join(dir, name + '.png'), Buffer.from(board, 'base64'))
    await writeFile(join(dir, name + '.mp4'), video)
    console.log(name, take.at, wall.at, take.warnings)
  }
  console.log(dir)
} else {
  const input = { action, revision: Number(rev) }
  if (action === 'inspect') input.as = arg
  else if (action === 'prepare' || action === 'short') {
    input.brief = JSON.parse(await readFile(arg, 'utf8'))
    if (action === 'short') input.token = extra
    else input.major = extra === '--major'
  } else if (['hold','release'].includes(action)) input.revision = Number(arg)
  else if (action === 'archived') Object.assign(input, { production: arg, cut: rev, as: extra })
  else if (action === 'status') input.revision = Number(arg)
  else {
    input.token = arg
    if (action === 'play') input.reviewed = extra === '--reviewed'
    if (action === 'rewind') input.frame = Number(extra)
  }
  const result = await request(input)
  if (action === 'archived') {
    const dir = join('local', 'cinema', 'review', randomUUID())
    await mkdir(dir, { recursive: true })
    await writeFile(join(dir, 'take.mp4'), result)
    console.log(dir)
    process.exitCode = 0
  } else if (['short','prepare'].includes(action) && result.token) {
    const dir = join('local', 'cinema', 'review', randomUUID())
    await mkdir(dir, { recursive: true })
    for (const [i, view] of result.views.entries()) {
      await writeFile(join(dir, i + '.png'), Buffer.from(view.board, 'base64'))
      delete view.board
      const clip = await request({ action: 'preview', as: view.id, token: result.token })
      await writeFile(join(dir, i + '.mp4'), clip)
    }
    console.log(dir)
  }
  if (action !== 'archived') {
    for (const cut of result.cuts ?? []) for (const v of cut.views) delete v.board
    console.log(result)
  }
}
