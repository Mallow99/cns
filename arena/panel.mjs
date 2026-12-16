import { attachPrep } from './prep.mjs'
import { $, make, box, select, review as actionReview } from './review.mjs'
import { held, reachable, onFloor, noun, palette } from './objects.mjs'
import { plans } from './plans.mjs'
import { interceptions } from './interceptions.mjs'
import { preparation } from './preparation.mjs'
import { settings, candidates, generate, interior } from './locations.mjs'
import { outcomeEditor } from './major.mjs'
import { resolveOutcome } from './outcome.mjs'
import { screening } from './screening.mjs'
import { travelPicker } from './travel.mjs'
import { destination, traceRoute, overrun, encounterHint } from './world.mjs'
import { arrival, session, restore, slots, save } from './session.mjs'
import { addRoom, addFigure, materials, paint } from './editor.mjs'
import { publicFrame } from './projection.mjs'
import { perceive, setSees, party, places, wholeFloor, samePlace, placeId } from './seats.mjs'

import { context, proposal } from './advice.mjs'

import { renderer, duration } from './render.mjs'
import { createSoundtrack } from './music.mjs'
import { detectDeviceQuality, readQualitySetting, writeQualitySetting, resolveQuality } from './quality.mjs'
import { door, move, walk, visible, reveal, speed, degree, breakWall, routes, gap, passable } from './court.mjs'
import {
  floor,
  active,
  maneuver,
  transferPlan,
  moveDef,
  ruling,
  scenePlan,
  actions,
  bankOptions,
  startCombat, joinCombat,
  nextTurn,
  randomDie,
  portable,
} from './fight.mjs'
import { check, integer, threat } from '../core/rules.mjs'
import { library } from '../content/techniques.mjs'
import { curses, curseById } from '../content/curses.mjs'
import { rules } from '../content/rules.mjs'
export async function run(channel) {
  let failure = false
  const saved = await restore().catch(() => {
    failure = true
  })
  let book = session(floor(), saved),
    order,
    editing = false,
    curtain = !!saved?.curtain,
    saveId = 0
  const board = $('board'),
    dm = renderer(board),
    screen = document.createElement('canvas'),
    player = renderer(screen)
  let { s, focus, target, last } = book.current
  let hover = null,
    drag = null,
    preview = false,
    placing = false,
    zoom = null,
    grid = true,
    viewMode = ['flat', 'tilt', 'angle'].includes(new URLSearchParams(location.search).get('view'))
      ? new URLSearchParams(location.search).get('view')
      : 'flat',
    camAz = null,
    targetAz = null,
    camEl = null,
    targetEl = null,
    camZoom = 1,
    orbiting = null,
    paths,
    mode = null,
    motion = null,
    timer,
    stageUntil = 0
  const actor = () => active(s)
  function tell(msg) {
    clearTimeout(timer)
    $('notice').hidden = false
    $('notice').textContent = msg
    timer = setTimeout(() => ($('notice').hidden = true), 2600)
  }
  const attempt = (fn) => {
    try {
      return fn()
    } catch (e) {
      tell(e.message)
    }
  }
  function btn(parent, title, fn, cls = '') {
    const el = make(parent, 'button', title)
    el.className = cls
    el.onclick = () => attempt(fn)
    return el
  }
  const snapshot = () => ({ s, focus, target, last })
  function persist() {
    const id = ++saveId
    $('saved').textContent = 'Saving…'
    save('current', { ...book.snapshot(snapshot()), curtain })
      .then(() => {
        if (saveId === id) $('saved').textContent = 'Saved'
      })
      .catch(() => {
        $('saved').textContent = 'Unsaved'
        tell('Local save failed. Keep this tab open.')
      })
  }
  const workshop = preparation(book, generate)
  let nearby = []
  let forecasting, origin
  function forecast() {
    const signals = requests.filter(r => r.kind === 'say' && r.place === placeId(s) &&
      ['pending','taken'].includes(r.status)).map(r=>r.text)
    nearby = candidates(s, book.locations, signals, origin === placeId(s) ? nearby : [])
    origin = placeId(s)
    forecasting = workshop.expand(origin, nearby).then(results => {
      if (results.some(r=>r.status === 'rejected' && r.reason?.name !== 'AbortError'))
        tell('Some locations could not be prepared. Manual travel still works.')
    })
  }
  function show(view, play = false) {
    const switched = !samePlace(s, view.s)
    if (switched) zoom = null
    ;({ s, focus, target, last } = view)
    mode = drag = hover = null
    placing = false
    motion = play && last ? { ...last, start: performance.now() } : null
    forecast()
    update()
    persist()
  }
  // Every committed change updates what each party member has seen, except a DM's
  // direct edit to a seat, which must not be undone by line of sight.
  function commit(result, title, expected = s, look = true) {
    if (motion || expected !== s) return tell('Table changed. Review the action again.')
    if (look)
      result = result.state
        ? { ...result, state: perceive(result.state, result.action) }
        : perceive(result)
    show(book.commit(snapshot(), result, title), !!result.action)
  }
  function change(fn, title, look = true) {
    const n = structuredClone(s)
    fn(n)
    commit(n, title, s, look)
  }
  function modal(title, info, init) {
    const panel = $('panel'),
      form = $('form')
    form.replaceChildren()
    $('kind').textContent = info
    $('title').textContent = title
    $('summary').textContent = ''
    $('approve').disabled = false
    $('approve').textContent = 'Approve'
    $('reroll').hidden = true
    $('close').onclick = () => panel.close()
    const submit = init(form)
    $('approve').onclick = async () => {
      try {
        const result = submit()
        if (result?.then) await result
        panel.close()
      } catch (e) {
        $('summary').textContent = e.message
      }
    }
    panel.showModal()
  }
  function rollButton(fn) {
    $('reroll').hidden = false
    $('reroll').textContent = 'Roll dice'
    $('reroll').onclick = fn
  }
  function initiativeDialog() {
    modal('Roll initiative', 'd20 + Agility', (form) => {
      const entries = order
        .filter((id) => !s.cast[id].hidden && s.cast[id].hp)
        .map((id) => [id, box(form, s.cast[id].name + '  +' + s.cast[id].initiative, 'number', '')])
      rollButton(() => {
        for (const [, el] of entries) el.value = randomDie(20)
      })
      make(
        form,
        'p',
        'Enter natural d20 rolls. Leave anyone outside the encounter blank.',
      )
      return () => {
        const participants = entries.filter(([, el]) => el.value !== '')
        const rolls = Object.fromEntries(participants.map(([id, el]) => [id, +el.value]))
        commit(startCombat(s, rolls, Object.keys(rolls)),
          'Initiative · ' + participants.map(([id, el]) => s.cast[id].name + ' ' + el.value).join(' / '))
      }
    })
  }
  function wall(k, reinforced = true, reason) {
    const a = actor()
    check(gap(a.at, k, s.width) === 1, 'Move beside the selected wall first.')
    modal(
      'Break through the wall',
      a.name + ' · ' + rules.grades[a.grade] + ' · ' + (s.combat ? 'Silver' : 'Exploration'),
      (form) => {
        const mat = box(form, 'Reinforced concrete', 'checkbox', reinforced)
        const roll = box(form, 'Physical check · d20', 'number', '')
        const override = select(
          form,
          'DM decision',
          [
            ['', 'Use suggestion'],
            ['chip', 'Chip'],
            ['peek', 'Viewing hole'],
            ['breach', 'Breach'],
          ],
          '',
        )
        const suggest = () => degree(a, +roll.value, mat.checked, s.tiles[k].damage)
        const update = () => {
          try {
            $('summary').textContent = {
              chip: 'Chip only. Passage stays blocked.',
              peek: 'Viewing hole. Show one square beyond the wall.',
              breach: 'A person can pass through. Reveal the room.',
            }[override.value || suggest()]
          } catch {
            $('summary').textContent = 'Enter a roll or choose an outcome.'
          }
        }
        roll.oninput = mat.onchange = override.onchange = update
        rollButton(() => {
          roll.value = randomDie(20)
          update()
        })
        update()
        if (reason) make(form, 'p', reason)
        make(form, 'p', 'Local suggestion based on grade, resistance and prior damage. Override any outcome.')
        return () => {
          const result = breakWall(s, a.id, k, override.value || suggest())
          if (roll.value) result.action.rolls = { [a.id]: { wall: integer(+roll.value, 1, 20) } }
          commit(result)
        }
      },
    )
  }
  let resolvedEvent
  function majorEvent() {
    check(!curtain && !editing && !motion && !preview, 'Resume a settled live table first.')
    const state = s, source = actor()
    check(source.hp && !source.hidden && !source.dead, 'Select a conscious source.')
    modal('Resolve a major event', source.name + ' · ' + (source.ce ?? 0) + ' CE', form => {
      const read = outcomeEditor(form,state,$('words').value)
      const pending = () => requests.filter(r=>r.intercept && r.status === 'pending' && !handled.has(r.id))
      const editor = interceptions(form,state,source.id,pending,book.liveFloors)
      activeReview = editor
      $('panel').addEventListener('close',()=>{ if(activeReview===editor) activeReview=null },{once:true})
      $('approve').textContent = 'Hold views and resolve'
      return async () => {
        const ruling = read()
        const ids = pending().map(r=>r.id)
        const priorHold = heldStage
        $('approve').disabled = true
        $('form').inert = true
        try {
          await publication
          check(s === state && approved === sent && activeReview === editor, 'Table changed. Review again.')
          if (!heldStage) await changeHold('hold', ids)
          check(heldStage && s === state && editor === activeReview &&
            JSON.stringify(ids) === JSON.stringify(pending().map(r=>r.id)), 'Wait for the hold and check interceptions.')
          const outcome = editor.resolve(book.propose(snapshot(), ruling.title),
            n=>({state:resolveOutcome(n,ruling)}))
          show(outcome.view)
          for (const [id,status] of outcome.replies) resolve(id,status)
          $('words').value = ''
          await publication
          if (!outcome.stop) {
            resolvedEvent = { state:s, title:ruling.title, source:source.id }
            tell('Event resolved. Open Cinema to review a cut or release player views.')
          } else {
            if (!priorHold) await changeHold('release')
            tell('Interception stopped the event.')
          }
        } finally {
          $('form').inert = false
          $('approve').disabled = false
        }
      }
    })
  }
  $('major').onclick = () => attempt(majorEvent)
  function improv(text) {
    check(text.trim(), 'Describe what the character tries.')
    if (/\bbinding vow\b/i.test(text) && /\b(explo\w+|burst|detonat\w+|blow up)\b/i.test(text)) return majorEvent()
    const picked = held(s, s.active).length ? undefined : s.objects.find((p) => p.count && p.at === focus)
    const plan = ruling(s, text, target, picked?.id, focus)
    if (plan.cmd?.scene && !plan.aim && plan.cmd.at === actor().at) plan.focus = focus
    present(plan)
  }
  let activeReview, pendingApproval = false
  function review(state, item, accept) {
    const revision = book.revision
    const pending = () => requests.filter(r => r.intercept && r.status === 'pending' && !handled.has(r.id))
    actionReview(state, item, accept, (form, actor) => {
      const editor = interceptions(form, state, actor, pending, book.liveFloors)
      activeReview = editor
      $('panel').addEventListener('close', () => {
        if (activeReview === editor && !$('panel').open) activeReview = null
      }, { once: true })
      return async (unchanged, run) => {
        check(!pendingApproval, 'Already checking for interceptions.')
        pendingApproval = true
        document.querySelector('aside').inert = true
        try {
        if (hostSeats) {
          await publication
          const ids = pending().map(r => r.id)
          const response = await fetch('/api/table/resolve', { method: 'POST', headers: dmHeaders,
            body: JSON.stringify({ checkInterceptions: ids, includeLinked: true, place: placeId(state) }) })
          check(response.ok && JSON.stringify(ids) === JSON.stringify(pending().map(r => r.id)),
            'New interception. Review the updated attempts.')
        }
        check(activeReview === editor && unchanged() && state === s && revision === book.revision && !motion,
          'Table or ruling changed. Review before approving.')
        if (!editor.count) return false
        const outcome = editor.resolve(book.propose(snapshot(), item.name + ' · interception'), run)
        show(outcome.view, !outcome.stop)
        for (const [id, status] of outcome.replies) resolve(id, status)
        $('words').value = ''
        return true
        } finally {
          pendingApproval = false
          update()
        }
      }
    })
  }
  function present(plan) {
    if (plan.aim) {
      mode = plan
      update()
      return
    }
    if (plan.wall) {
      const t = s.tiles[focus]
      if (t?.kind === 'wall' && !t.border && t.solid) return wall(focus, plan.reinforced, plan.reason)
      mode = { wall: true, reinforced: plan.reinforced, reason: plan.reason }
      update()
      return
    }
    check(!plan.error, plan.error)
    review(s, plan, (r) => {
      commit(r)
      $('words').value = ''
    })
  }
  function manual(preset, title = $('words').value.trim()) {
    modal(preset?.title ?? 'Make a ruling', actor().name + ' · optional check or effect', (form) => {
      const text = box(form, 'Action', 'text', preset?.title ?? title)
      text.maxLength = 600
      const figures = Object.values(s.cast).filter(
        (t) => t.id !== s.active && !t.hidden && visible(s, t.at) && !t.dead,
      )
      const targetOptions = [
        ['self', 'Self'],
        ['square', 'Pick a square or prop'],
        ['area', 'Pick an area'],
        ...figures.map((c) => [c.id, c.name]),
      ]
      const who = select(
        form,
        'Applies to',
        targetOptions,
        preset?.aim === 'figure' ? (target ?? figures[0]?.id ?? 'self') : (preset?.aim ?? 'self'),
      )
      const radius = box(form, 'Radius in squares', 'number', preset?.radius ?? 1)
      radius.min = 1
      radius.max = 6
      who.onchange = () => {
        radius.parentElement.hidden = who.value !== 'area'
      }
      who.onchange()
      const note = box(form, 'Note on success', 'text', preset?.condition ?? '')
      const dc = box(form, 'Check DC · optional', 'number', preset?.dc || '')
      make(
        form,
        'p',
        'Blank means automatic. Adjust the cost, posture, push or damage in review. You can save the ruling for this figure there.',
      )
      $('approve').textContent = 'Continue'
      return () => {
        check(text.value.trim(), 'Give this ruling a name.')
        const t = s.cast[who.value]
        const plan = t ? maneuver(s, text.value, t) : scenePlan(s, text.value, actor().at)
        const c = plan.cmd
        if (preset) {
          const { aim, ...rules } = preset
          Object.assign(c, rules)
        }
        c.title = text.value.trim()
        c.condition = note.value.trim()
        c.dc = integer(+dc.value, 0, 20)
        if (!t) Object.assign(c, { die: 0, phase: false, direct: false, push: 0 })
        if (c.dc) Object.assign(c, { die: 0, phase: false })
        if (who.value === 'square') c.posture = ''
        if (!t) c.aimKind = who.value
        if (who.value === 'area') c.radius = integer(+radius.value, 1, 6)
        plan.aim = !t && who.value !== 'self'
        plan.reason = t
          ? 'Maneuver · ' + t.name
          : who.value === 'self'
            ? 'Self · ' + actor().name
            : 'Choose a visible location.'
        queueMicrotask(() => attempt(() => present(plan)))
      }
    })
  }
  $('manual').onclick = () => manual()
  $('codex').onclick = () => ask(true)
  $('ask').onclick = () => ask(false)
  async function ask(useCodex) {
    const words = $('words').value.trim()
    if (!words) return tell('Describe the attempt and any DM guidance first.')
    const before = s,
      panel = $('panel')
    const pending = document.createElement('p')
    modal('Drafting a ruling…', useCodex ? 'Codex · ChatGPT plan' : 'OpenAI · GPT-4.1 mini', (form) => {
      pending.textContent = 'Nothing changes until you approve. Closing discards the reply.'
      form.append(pending)
      $('approve').disabled = true
      return () => {}
    })
    const current = () => panel.open && pending.isConnected && s === before
    try {
      const ctx = context(s, words, target, focus)
      const res = await fetch(useCodex ? '/api/codex' : '/api/ruling', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ctx),
        signal: AbortSignal.timeout(useCodex ? 95000 : 22000),
      })
      const data = await res.json()
      if (!current()) return
      $(useCodex ? 'codex' : 'ask').title =
        (useCodex ? 'Codex · ' : 'OpenAI API · ') + data.remaining + ' test requests left this server run'
      if (!res.ok) throw Error(data.error)
      const plan = proposal(s, ctx, data.draft, focus)
      panel.close()
      attempt(() => present(plan))
    } catch (e) {
      if (!current()) return
      $('title').textContent = 'No ruling applied'
      pending.textContent =
        e instanceof TypeError || e instanceof SyntaxError
          ? 'Check that the local server is running the latest build.'
          : e.message
      $('approve').disabled = false
      $('approve').textContent = 'Back to action'
    }
  }
  $('idea').onsubmit = (e) => {
    e.preventDefault()
    attempt(() => improv($('words').value))
  }
  $('zoom').onclick = () => {
    zoom = zoom == null ? actor().at : null
    $('zoom').textContent = zoom == null ? 'Close-up' : 'Full map'
    hover = null
    update()
  }
  $('settings').onclick = () =>
    modal('Table & display settings', 'Grid · 5 feet per square · local graphics', (form) => {
      const detected = detectDeviceQuality()
      const qSelect = select(
        form,
        'Graphics quality',
        [
          ['auto', `Auto (detected: ${detected === 'low' ? 'Low' : 'High'})`],
          ['high', 'High (dynamic lighting, 4-sided shadows & vignette)'],
          ['low', 'Low (fast flat shading)'],
        ],
        qualitySetting,
      )
      const input = box(form, 'Base squares + Agility', 'number', s.base)
      const auto = box(form, 'Allow routine walks in known rooms', 'checkbox', s.autoWalk !== false)
      make(form, 'p', 'Trial rule. Agility also determines tokens. Exploration has no movement limit.')
      const list = make(form, 'p')
      input.oninput = () =>
        (list.textContent = order
          .map((id) => s.cast[id].name + ' ' + (+input.value + s.cast[id].initiative) * 5 + ' ft')
          .join(' · '))
      input.oninput()
      return () => {
        qualitySetting = writeQualitySetting(qSelect.value)
        quality = resolveQuality(qualitySetting)
        const nextBase = integer(+input.value, 1, 30)
        const nextAuto = auto.checked
        if (nextBase !== s.base || nextAuto !== (s.autoWalk !== false)) {
          change((n) => {
            n.base = nextBase
            n.autoWalk = nextAuto
          }, 'Movement settings updated')
        } else {
          tell('Graphics quality: ' + (qualitySetting === 'auto' ? 'Auto (' + quality + ')' : quality))
        }
      }
    })
  function toggleFigure(id) {
    const a = s.cast[id]
    change(
      (n) => {
        const c = n.cast[id]
        c.hidden = !c.hidden
        if (!c.hidden) {
          if (!visible(n, c.at) && n.tiles[c.at].room != null) reveal(n, n.tiles[c.at].room)
        }
      },
      a.name + (a.hidden ? ' revealed' : ' concealed'),
    )
  }
  $('initiative').onclick = initiativeDialog
  $('peace').onclick = () =>
    change((n) => {
      n.combat = false
      n.queue = []
      for (const a of Object.values(n.cast)) a.bank = a.wallet = ''
      n.active = order.find((id) => n.cast[id].team !== 'curse' && !n.cast[id].curse && !n.cast[id].hidden && n.cast[id].hp) ?? n.active
    }, 'Back to exploration')
  $('end').onclick = () => attempt(() => commit(nextTurn(s, $('bank').value), 'Turn ended'))
  $('grid').onclick = () => {
    grid = !grid
    update()
  }
  const viewModes = ['flat', 'tilt', 'angle']
  const viewLabels = { flat: 'View: 3/4', tilt: 'View: 2.5D', angle: 'View: Angle' }
  const presetCam = (mode) => (mode === 'angle' ? { az: -26, el: 46 } : { az: 0, el: 54 })
  function resetCamera(mode = viewMode) {
    const p = presetCam(mode)
    targetAz = p.az
    targetEl = p.el
    if (camAz == null) camAz = p.az
    if (camEl == null) camEl = p.el
    camZoom = 1
  }
  resetCamera(viewMode)
  const spinBy = (deg) => {
    if (viewMode === 'flat') viewMode = 'angle'
    targetAz = (targetAz ?? presetCam(viewMode).az) + deg
    update()
  }
  $('viewMode').onclick = () => {
    viewMode = viewModes[(viewModes.indexOf(viewMode) + 1) % viewModes.length]
    resetCamera(viewMode)
    camAz = targetAz
    camEl = targetEl
    update()
  }
  $('rotLeft').onclick = () => spinBy(-45)
  $('rotRight').onclick = () => spinBy(45)
  $('rotReset').onclick = () => {
    resetCamera(viewMode)
    update()
  }
  const soundtrack = createSoundtrack()
  let qualitySetting = readQualitySetting(),
    quality = resolveQuality(qualitySetting)
  const musicModes = ['off', 'soft', 'on']
  const musicLabels = { off: '♪ Music: Off', soft: '♪ Music: Soft', on: '♪ Music: On' }
  $('music').onclick = () => {
    const next = musicModes[(musicModes.indexOf(soundtrack.getMode()) + 1) % musicModes.length]
    soundtrack.setMode(next)
    $('music').textContent = musicLabels[next]
    $('music').className = next === 'off' ? '' : 'on'
  }
  $('place').onclick = () => {
    placing = !placing
    mode = null
    update()
  }
  $('preview').onclick = () => {
    preview = !preview
    document.body.classList.toggle('preview', preview)
    mode = null
    drag = null
    placing = false
    update()
  }
  $('undo').onclick = () => attempt(() => show(book.undo(snapshot())))
  $('redo').onclick = () => attempt(() => show(book.redo(snapshot())))
  $('replay').onclick = () => {
    if (last && !motion) {
      motion = { ...last, start: performance.now() }
      update()
    }
  }
  function newLocation(key, name, replace = false) {
    const fresh = floor(key)
    if (name) fresh.name = name
    show(book.open(snapshot(), arrival(fresh), replace))
  }
  $('reset').onclick = () =>
    modal('Reset ' + s.name + '?', 'Restart from the floor plan', (form) => {
      make(form, 'p', 'This clears all edits on this floor. You can undo the reset.')
      return () => {
        if (s.key !== 'generated') return newLocation(s.key, s.name, true)
        const clean = interior({ id: s.placeId, type: s.setting, name: s.name })
        check(Object.values(s.cast).every(a => passable(clean, a.at)), 'Move figures off the original furniture first.')
        const next = { ...s, ...clean, cast: s.cast, active: s.active, log: s.log }
        for (const a of party(s)) for (const item of held(s, a.id)) {
          check(item.origin?.place !== s.placeId && item.origin, 'Return local items before resetting this location.')
          next.objects.push({ ...item, uid: ++next.sequence, id: next.objects.length })
        }
        show(book.open(snapshot(), arrival(next), true))
      }
    })
  function selectFigure(id) {
    if (s.combat || s.cast[id].curse || s.cast[id].hidden) {
      if (id !== s.active) target = id
    } else {
      s = { ...s, active: id }
      if (target === id) target = null
    }
    mode = null
    focus = s.cast[id].at
    update()
    persist()
  }
  if (failure) $('saved').textContent = 'Storage unavailable'
  else if (saved) $('saved').textContent = 'Restored'
  else persist() // Preserve the first place ID even if only host knowledge changes.
  $('destinations').onclick = () => {
    modal('Likely destinations','DM suggestions · private to this map',form => {
      make(form,'p','Suggestions follow this location and recent actions. Name an expected place, prioritize it, or exclude it. Existing places stay available under Travel.')
      const entries = Object.entries(settings).map(([type,[name]]) => {
        const row = make(form,'div')
        row.className = 'lead'
        const lead = s.leads?.[type]
        const field = box(row,name,'text',lead?.name ?? '')
        field.placeholder = name
        field.maxLength = 60
        const rank = select(row,'Priority',[['auto','Automatic'],['likely','Prepare'],['skip','Exclude']],lead?.rank ?? 'auto')
        return () => [type,{ name:field.value.trim(),rank:rank.value,
          id:lead?.name === field.value.trim() ? lead.id : crypto.randomUUID() }]
      })
      $('approve').textContent = 'Update suggestions'
      return () => change(n=>{n.leads=Object.fromEntries(entries.map(read=>read()))},'DM travel suggestions updated',false)
    })
  }
  $('sessions').onclick = async () => {
    const keys = await slots().catch(() => [])
    await forecasting
    modal('Floors & saves', 'Private · this browser', (form) => {
      const previous = s
      const others = (book.current.away ?? []).map((v) => v.s)
      const label = (t) => t.name + ' (' + placeId(t).slice(0, 6) + ')'
      const which = select(
        form,
        'Open',
        [
          ['save', 'Save a named copy'],
          ['generate', 'Create a place and travel…'],
          ...nearby.filter(c => workshop.read(c.id)?.state)
            .map(c => ['ready:' + c.id, 'Suggested · ' + c.name]),
          ...others.map((t) => ['travel:' + placeId(t), 'Travel to · ' + label(t)]),
          ...Object.entries(plans).map(([key, p]) => ['depart:' + key, 'Travel to new · ' + p.name]),
          ...others.filter((t) => t.active).map((t) => ['visit:' + placeId(t), 'Return · ' + label(t)]),
          ...keys.map((k) => ['load:' + k, 'Load · ' + k]),
          ...Object.entries(plans).map(([key, p]) => ['new:' + key, 'New · ' + p.name]),
        ],
        'save',
      )
      const field = box(form, 'Save name', 'text', s.name)
      field.maxLength = 40
      const locationName = box(form, 'Location name', 'text', '')
      locationName.maxLength = 60
      const type = select(form, 'Setting', Object.entries(settings).map(([k, labels]) => [k, labels[0]]), 'terminal')
      const reroll = make(form, 'button', 'Try another layout')
      reroll.type = 'button'
      const picker = make(form, 'div')
      const revealArrival = box(form,'Reveal rooms occupied by arrivals','checkbox',false)
      const note = make(form, 'p')
      let trip
      const refresh = () => {
        trip = null
        picker.replaceChildren()
        $('approve').disabled = false
        revealArrival.checked=false
        revealArrival.parentElement.hidden=!/^(generate|ready|travel|depart)/.test(which.value)
        const [mode, key] = which.value.split(':')
        field.parentElement.hidden = which.value !== 'save'
        type.parentElement.hidden = reroll.hidden = mode !== 'generate'
        locationName.parentElement.hidden = !['new', 'depart', 'generate', 'ready'].includes(mode)
        locationName.placeholder = plans[key]?.name ?? ''
        if (mode === 'generate' || mode === 'ready') {
          const target = mode === 'ready' ? workshop.read(key).state :
            interior({id: crypto.randomUUID(), type:type.value, name:settings[type.value][0]})
          locationName.placeholder = target.name
          note.textContent = 'Private proposal. The stage pauses on arrival. Changing the layout clears placements.'
          trip = { target, fresh: true, entries: travelPicker(picker, s, target, $('approve')) }
          return
        }
        if (mode === 'travel' || mode === 'depart') {
          const fresh = mode === 'depart'
          const target = fresh ? destination(floor(key)) : others.find((t) => placeId(t) === key)
          note.textContent = 'The stage pauses on arrival. Review the destination before resuming.'
          trip = { target, fresh, entries: travelPicker(picker, s, target, $('approve')) }
          return
        }
        $('approve').textContent = which.value === 'save' ? 'Save copy' : 'Open floor'
        note.textContent =
          which.value === 'save'
            ? 'A copy includes all locations, positions, visibility, rolls and undo history. Choose a new name for each copy.'
            : !which.value.startsWith('load:')
              ? 'Switch maps without moving characters. Use Travel to carry characters and their belongings.'
              : 'This replaces the current table. The player stage will pause until you resume it. Undo brings the previous table back.'
      }
      which.onchange = () => { locationName.value = ''; refresh() }
      type.onchange = reroll.onclick = refresh
      refresh()
      return () => {
        if (trip) {
          const name = locationName.value.trim() || trip.target.name
          if (trip.fresh && trip.target.setting) check(![s,...others].some(t =>
            t.name.trim().toLowerCase() === name.toLowerCase()),'This place already exists. Use Travel to or give the new place a distinct name.')
          check(previous === s && !motion, 'The table changed. Reopen travel.')
          const { target, fresh, entries } = trip
          if (fresh && locationName.value.trim()) target.name = locationName.value.trim()
          const view = book.travel(snapshot(), fresh ? target : placeId(target), entries, revealArrival.checked)
          curtain = true
          editing = false
          show(view)
          return
        }
        if (which.value === 'save') {
          const name = field.value.trim()
          check(name && name !== 'current' && !keys.includes(name), 'Use a new save name.')
          save(name, { ...book.snapshot(snapshot()), curtain })
            .then(() => tell('Saved ' + name))
            .catch(() => tell('Save failed. Keep this tab open.'))
        } else {
          curtain = true
          editing = false
          if (which.value.startsWith('new:')) return newLocation(which.value.slice(4), locationName.value.trim())
          if (which.value.startsWith('visit:')) return show(book.revisit(snapshot(), which.value.slice(6)))
          const expected = s
          restore(which.value.slice(5))
            .then((data) => {
              if (expected !== s || !data) return tell('Table changed or save missing.')
              zoom = null
              show(book.load(snapshot(), data.current))
            })
            .catch(() => tell('Could not load this save.'))
        }
      }
    })
  }
  $('style').onchange = () =>
    change((n) => {
      n.treatment = $('style').value
    }, 'Lighting changed')
  $('curtain').onclick = () => {
    if (editing) return tell('Finish building before resuming the stage.')
    curtain = !curtain
    update()
    persist()
  }
  function finish() {
    editing = false
    mode = null
    update()
    if (curtain) tell('Stage still paused. Resume when ready.')
  }
  $('finish').onclick = finish
  $('build').onclick = () => {
    if (editing) return finish()
    editing = true
    curtain = true
    persist()
    mode = null
    placing = false
    update()
  }
  for (const kind of ['inspect', ...palette, 'erase', 'wall', 'door', 'floor']) {
    const name =
      { inspect: 'Select a square', erase: 'Remove object', floor: 'Restore floor' }[kind] ?? 'Place ' + kind
    $('brush').add(new Option(name, kind))
  }
  $('brush').onchange = () => {
    mode = null
    update()
  }
  $('room').onclick = () => {
    mode = { build: 'room' }
    update()
  }
  $('figure').onclick = () => {
    mode = { build: 'figure' }
    update()
  }
  $('rename').onclick = () =>
    attempt(() => {
      const id = s.tiles[focus].room
      check(id != null, 'Select a room floor first.')
      modal('Edit room', 'Selected square becomes the room label', (form) => {
        const name = box(form, 'Name', 'text', s.rooms[id].name)
        name.maxLength = 24
        const material = select(
          form,
          'Floor',
          materials.map((k) => [k, k]),
          s.rooms[id].material,
        )
        return () =>
          change((n) => {
            check(name.value.trim(), 'Enter a name.')
            Object.assign(n.rooms[id], { name: name.value.trim(), material: material.value, label: focus })
          }, 'Room updated')
      })
    })
  attachPrep(() => s, modal, change)
  function buildAt(k) {
    focus = k
    if (mode?.build === 'room') {
      if (mode.from == null) {
        mode.from = k
        return update()
      }
      const from = mode.from
      mode = null
      update()
      return modal('New room', 'Outer corners include the walls', (form) => {
        const name = box(form, 'Name', 'text', 'Room ' + s.rooms.length)
        name.maxLength = 24
        const material = select(
          form,
          'Floor',
          materials.map((k) => [k, k]),
          'oak',
        )
        const side = select(
          form,
          'Door',
          ['south', 'north', 'west', 'east'].map((k) => [k, k]),
          'south',
        )
        return () =>
          change((n) => addRoom(n, from, k, name.value, material.value, side.value), 'Built ' + name.value)
      })
    }
    if (mode?.build === 'figure') {
      mode = null
      update()
      return modal('New figure', 'Private until revealed', (form) => {
        const preset = select(
          form,
          'Bestiary preset',
          [
            ['', 'Custom figure'],
            ...curses.map((c) => {
              const tech = c.grants.length
                ? ' · ' + (library.find((b) => b.id === c.grants[0])?.name ?? c.grants[0])
                : ''
              return [c.id, `${rules.grades[c.grade]} · ${c.name}${tech}`]
            }),
          ],
          '',
        )
        const presetNote = make(form, 'p', 'Choose a curse preset to auto-fill stats, or leave custom.')
        const name = box(form, 'Name', 'text', '')
        name.maxLength = 22
        const type = select(
          form,
          'Side',
          [
            ['class', 'Party'],
            ['hostile', 'Human opponent'],
            ['curse', 'Curse'],
          ],
          'class',
        )
        const grade = select(
          form,
          'Physical',
          rules.grades.map((g, i) => [i, g]),
          1,
        )
        const agility = select(
          form,
          'Agility',
          rules.agility.map((_, i) => [i, i]),
          0,
        )
        const mind = select(
          form,
          'Mind',
          rules.mind.map((_, i) => [i, i]),
          0,
        )
        const pool = select(
          form,
          'CE pool',
          Object.keys(rules.pools).map((k) => [k, k]),
          'Steady',
        )
        const kit = select(form, 'Technique', [['', 'None'], ...library.map((b) => [b.id, b.name])], '')
        const seed = box(form, 'Look seed', 'number', s.sequence + 1)
        const color = box(form, 'Accent', 'color', '#adbbff')
        const hidden = box(form, 'Concealed', 'checkbox', true)
        preset.onchange = () => {
          const entry = curseById(preset.value)
          if (!entry) {
            presetNote.textContent = 'Choose a curse preset to auto-fill stats, or leave custom.'
            return
          }
          const taken = new Set(Object.values(s.cast).map((a) => a.name.toLowerCase()))
          let unique = entry.name
          for (let n = 2; taken.has(unique.toLowerCase()); n++) unique = `${entry.name} ${n}`
          name.value = unique.slice(0, 22)
          type.value = 'curse'
          grade.value = String(entry.grade)
          agility.value = String(entry.agility)
          mind.value = String(entry.mind)
          pool.value = entry.pool
          kit.value = entry.grants[0] ?? ''
          seed.value = String(entry.seed)
          color.value = entry.color
          presetNote.textContent = `${entry.role} — ${entry.notes}`
        }
        return () =>
          change(
            (n) =>
              addFigure(n, k, {
                name: name.value,
                curse: type.value === 'curse',
                hostile: type.value === 'hostile',
                grade: +grade.value,
                agility: +agility.value,
                mind: +mind.value,
                pool: pool.value,
                grants: kit.value ? [kit.value] : [],
                seed: integer(+seed.value, 0, 999999),
                color: color.value,
                hidden: hidden.checked,
              }),
            'Added ' + name.value,
          )
      })
    }
    const kind = $('brush').value
    if (kind === 'inspect') return update()
    change((n) => paint(n, k, kind), kind === 'erase' ? 'Removed object' : 'Placed ' + kind)
  }
  function aimThrow(o) {
    mode = { ...transferPlan(s, o, 'throw', actor().at), aim: true }
    update()
  }
  function surroundings() {
    const host = $('inspect')
    host.replaceChildren()
    const t = s.tiles[focus],
      a = actor(),
      d = gap(a.at, focus, s.width)
    const objects = onFloor(s, focus)
    const name =
      t.kind === 'door'
        ? s.rooms[t.leads].name + ' door'
        : t.kind === 'wall'
          ? 'Concrete · ' + (t.damage ?? 'intact')
          : s.rooms[t.room].name
    make(host, 'div', name + ' · ' + d * 5 + ' ft' + (visible(s, focus) ? '' : ' · concealed'))
    if (t.note) make(host, 'div', t.note)
    if (t.braced)
      btn(host, 'Release brace', () =>
        change((n) => {
          delete n.tiles[focus].braced
          delete n.tiles[focus].note
        }, 'Brace released'),
      )
    else if (t.kind === 'door' && !t.wedge)
      btn(host, t.solid ? 'Open door' : 'Close door', () =>
        commit(door(s, focus), 'Door ' + (t.solid ? 'opened' : 'closed')),
      )
    if (t.kind === 'door' && t.solid && !t.braced && d <= 1)
      btn(host, 'Brace door', () => improv('Brace this door'))
    if (t.kind === 'wall' && t.solid && !t.border) btn(host, 'Break wall', () => wall(focus))
    for (const p of objects) {
      const row = make(host, 'div')
      make(
        row,
        'span',
        p.contents ? 'Shelf · ' + p.count + ' books' : p.kind + (t.wedge === p.uid ? ' · wedged' : ''),
      )
      if (!reachable(s, a, p)) continue
      btn(row, t.wedge === p.uid ? 'Remove wedge' : 'Take ' + noun(p), () =>
        present(transferPlan(s, p, 'take', focus)),
      )
      btn(row, 'Throw', () => aimThrow(p))
      if (p.kind === 'lamp')
        btn(row, p.off ? 'Light' : 'Extinguish', () =>
          present(scenePlan(s, 'Switch lamp', focus, { switchId: p.id })),
        )
    }
    for (const p of held(s, a.id)) {
      const row = make(host, 'div')
      make(row, 'span', 'In hand · ' + p.kind)
      btn(row, 'Throw', () => aimThrow(p))
      btn(row, 'Drop', () => present(transferPlan(s, p, 'drop', d <= 1 && passable(s, focus) ? focus : a.at)))
      if (t.kind === 'door' && !t.solid && !t.wedge && d <= 1)
        btn(row, 'Wedge', () => present(transferPlan(s, p, 'wedge', focus)))
      if (p.kind === 'book' && objects.some((o) => o.contents && o.count < 3) && d <= 1)
        btn(row, 'Return', () => present(transferPlan(s, p, 'return', focus)))
    }
    if (d > 0 && paths.has(focus)) btn(host, 'Move here', () => guidedMove(s.active, focus))
  }
  // Player seats. The host builds each character's view from the scene sent here.
  // Layout knowledge lives on the host, so it survives restarts and other browsers.
  let knowledge = [],
    seatFor = null,
    sent = {},
    hostSeats = true
  const dmHeaders = { 'content-type': 'application/json', 'x-cns-dm': '1' }
  function hostReply(ok) {
    if (hostSeats === ok) return
    hostSeats = ok
    update()
  }
  // The shared screen bypasses seat projections, so it must wait for the
  // host's publication decision too. Never send a speculative frame.
  let publication = Promise.resolve(), approved, heldStage = true, lastPixels
  let changingHold = false
  function publicationStatus(status) {
    heldStage = status.held
    const button = $('hold')
    button.disabled = changingHold || approved !== sent || !!motion || (!heldStage && (curtain || editing))
    button.textContent = changingHold ? 'Updating…' : heldStage ? 'Release views…' : 'Hold views'
    button.classList.toggle('gold', heldStage && !changingHold)
  }
  async function changeHold(action, checkInterceptions) {
    if (changingHold) return
    changingHold = true
    publicationStatus({ held: heldStage })
    const expected = sent
    const command = async (action, revision) => {
      const r = await fetch('/api/table/cinema', {
        method: 'POST', headers: dmHeaders, body: JSON.stringify({ action, revision, checkInterceptions, includeLinked: true }),
      })
      const result = await r.json()
      check(r.ok, result.error ?? 'Cannot change player views.')
      return result
    }
    try {
      const status = await command('publication')
      check(expected === sent && approved === sent && status.held === (action === 'release'),
        'The table changed. Check the player views again.')
      const result = await command(action, status.revision)
      publicationStatus(result)
      tell(result.held ? 'Views held. You can now stage the outcome.' :
        curtain ? 'Hold released. Stage still paused.' : 'Player views released.')
    } catch (e) {
      tell(e.message)
    } finally {
      changingHold = false
      publicationStatus({ held: heldStage })
    }
  }
  $('cinema').onclick = () => screening(s, resolvedEvent?.state === s ? resolvedEvent : null, book.liveFloors)
  $('hold').onclick = () => {
    if (!heldStage) return changeHold('hold')
    const expected = sent
    modal('Release player views?', 'Cinematic hold', (form) => {
      make(form, 'p', 'This ends any current playback. Players will see the latest allowed map and character sheets when the stage is live.')
      $('approve').textContent = 'Release views'
      return () => {
        check(expected === sent && heldStage, 'The table changed. Review again.')
        changeHold('release')
      }
    })
  }
  function syncSeats() {
    const paused = curtain || editing
    if (sent.s === s && sent.paused === paused && sent.motion === motion && sent.directory === book.current.away) return
    sent = { s, paused, motion, directory:book.current.away }
    const state = s.sees ? s : perceive(s)
    const body = JSON.stringify({
      state,
      linked: book.liveFloors,
      curtain: paused,
      motion: motion ? { before: motion.before, action: motion.action } : null,
    })
    $('hold').disabled = true
    const posted = sent
    publication = publication.then(async () => {
      const r = await fetch('/api/table', { method: 'POST', headers: dmHeaders, body })
      if (!r.ok) throw Error('Table rejected')
      const status = await r.json()
      approved = posted
      publicationStatus(status)
      hostReply(true)
      routineWalk()
    }).catch(() => hostReply(false))
  }
  function loadKnowledge() {
    fetch('/api/knowledge')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((k) => {
        knowledge = k
        hostReply(true)
        update()
      })
      .catch(() => hostReply(false))
  }
  function know(character, place, known) {
    fetch('/api/knowledge', {
      method: 'POST',
      headers: dmHeaders,
      body: JSON.stringify({ character, place, known }),
    })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((k) => {
        knowledge = k
        update()
      })
      .catch(() => tell('Could not save that knowledge. Is the CNS server running?'))
  }
  // Requests from player seats. Open-area walking during exploration plays at once.
  // Doors, combat moves and typed actions wait for the DM. Dice are shown as rolled.
  let requests = [],
    handled = new Set()
  function resolve(id, status, note) {
    handled.add(id)
    fetch('/api/table/resolve', {
      method: 'POST',
      headers: dmHeaders,
      body: JSON.stringify({ id, status, note }),
    }).catch(() => {})
  }
  function listen() {
    const stream = new EventSource('/api/table/requests')
    stream.addEventListener('publication', ({ data }) => {
      publicationStatus(JSON.parse(data))
    })
    stream.onmessage = ({ data }) => {
      requests = JSON.parse(data)
      if (!$('panel').open) forecast()
      activeReview?.refresh()
      update()
    }
  }
  // Pending routes are drawn on the DM map too, so the DM sees where a player
  // wants to go before deciding.
  const pendingRoutes = () =>
    requests
      .filter((r) => r.place === placeId(s) && r.kind === 'move' && r.status === 'pending' && !handled.has(r.id))
      .map((r) => ({ id: r.character, path: r.path, state: 'pending' }))
  function guidedMove(id, to) {
    if (!party(s).some(a=>a.id===id)) return commit(move(s,id,to))
    const path = routes(s,s.cast[id],book.timed).get(to)
    check(path?.length,'Beyond movement range or blocked.')
    const route = traceRoute(s,id,[s.cast[id].at,...path],{timed:book.timed})
    commit(route.result)
    if (route.decision==='stop') tell('Stopped at a discovery. Ask the player how to proceed.')
  }
  function spokenRoute() {
    const original=s
    modal('Trace a spoken route','DM control · no movement until approval',form=>{
      const eligible=party(s).filter(a=>!a.hidden && a.hp)
      const who=select(form,'Traveler',eligible.map(a=>[a.id,a.name]),eligible.some(a=>a.id===s.active)?s.active:eligible[0].id)
      const intent=select(form,'Movement intent',[['cautious','Cautious'],['committed','Committed']],'cautious')
      make(form,'p','Click each square in order, including doors. Click an earlier square to shorten the route.')
      const canvas=make(form,'canvas')
      canvas.setAttribute('aria-label','Spoken route map')
      const map=renderer(canvas)
      let path
      function paint(){
        $('approve').disabled=path.length<2
        $('summary').textContent=(path.length-1)*5+' ft · A closed door on the route will open on arrival.'
        map.draw(0,{state:s,focus:path.at(-1),routes:[{path,id:who.value,state:'pending'}]})
      }
      who.onchange=()=>{path=[s.cast[who.value].at];paint()}
      who.onchange()
      canvas.onclick=e=>{
        const {at}=map.hit(e)
        if(path.includes(at)) path=path.slice(0,path.indexOf(at)+1)
        else if(gap(at,path.at(-1),s.width)===1) path.push(at)
        else { $('summary').textContent='Choose an adjacent square.'; return }
        paint()
      }
      return ()=>{
        check(original===s && !motion,'The table changed.')
        const route=traceRoute(s,who.value,path,{openDoors:true,intent:intent.value,timed:book.timed})
        if(route.decision==='ruling') return queueMicrotask(()=>stopRuling({character:who.value,path},route))
        commit(route.result)
        if(route.decision==='stop')tell('Stopped at a discovery. Ask the player how to proceed.')
      }
    })
  }
  function stopRuling(request, route) {
    const original = s
    const id = request.character, actor = s.cast[id]
    const distance = route.result.action.path.length
    modal('Can ' + actor.name + ' stop?', 'Committed movement · ' + distance * 5 + ' ft', (form) => {
      const rooms = route.result.state.sees[id].filter(r => !s.sees?.[id]?.includes(r))
      make(form, 'p', 'New sight into ' + rooms.map(r => s.rooms[r].name).join(', ') +
        '. Ask for a roll only if stopping is uncertain.')
      const rule = select(form, 'Timing', [['roll','Player roll'], ['yes','Can stop'], ['no','Too late']], 'roll')
      const roll = box(form, 'Reported d20', 'number', '')
      const bonus = box(form, 'Modifier', 'number', actor.initiative)
      const dc = box(form, 'DM difficulty', 'number', '')
      const advice = overrun(route)
      make(form,'p',advice.reason)
      const extra = box(form, 'Extra squares on failure', 'number', advice.steps)
      extra.min = 0
      extra.max = route.remaining.length - 1
      const effect = box(form, 'Condition on failure · optional', 'text', '')
      const down = box(form, 'Fall prone on failure', 'checkbox', false)
      const result = make(form, 'p')
      const success = () => rule.value === 'yes' || (rule.value === 'roll' &&
        integer(+roll.value, 1, 20) + integer(+bonus.value, -50, 50) >= integer(+dc.value, 1, 100))
      const refresh = () => {
        for (const el of [roll, bonus, dc]) el.parentElement.hidden = rule.value !== 'roll'
        try {
          const stops = success()
          result.textContent = stops ? 'Stops at the discovery.' : 'Too late. Choose the consequence below.'
          for (const el of [extra, effect, down]) el.parentElement.hidden = stops
          $('approve').disabled = false
        } catch {
          result.textContent = 'Enter the roll and difficulty or decide the timing directly.'
          $('approve').disabled = true
        }
      }
      for (const el of [rule, roll, bonus, dc]) el.oninput = refresh
      refresh()
      return () => {
        check(s === original && !motion && (!request.id || requests.some(r => r.id === request.id && r.status === 'pending')),
          'The route changed. Request a new move.')
        const stops = success()
        const steps = stops ? 0 : integer(+extra.value, 0, route.remaining.length - 1)
        const outcome = steps ? walk(original, id, request.path.slice(0, distance + steps + 1), { openDoors: true, timed:book.timed })
          : structuredClone(route.result)
        const traveler = outcome.state.cast[id]
        if (!stops && down.checked) traveler.prone = true
        if (!stops && effect.value.trim()) traveler.conditions = [...(traveler.conditions ?? []), effect.value.trim()]
        const message = stops ? 'Stopped at a discovery.' : 'Too late to stop · ' + steps * 5 + ' extra ft'
        const dice = rule.value === 'roll' ? ' · ' + roll.value + ' + ' + bonus.value + ' vs ' + dc.value : ''
        commit(outcome, actor.name + ' · ' + message + dice)
        if(request.id) resolve(request.id, 'approved', message)
      }
    })
  }
  function routineWalk() {
    if (s.autoWalk === false || motion || drag || editing || mode || preview ||
        curtain || heldStage || changingHold || approved !== sent || document.querySelector('dialog[open]')) return
    for (const r of requests) {
      if (r.kind !== 'move' || r.status !== 'pending' || !r.routine || handled.has(r.id)) continue
      const floor = r.place === placeId(s) ? s : book.liveFloors.find(v=>placeId(v)===r.place)
      if (!floor || floor.combat || floor.autoWalk === false || !floor.cast[r.character]) continue
      const visible = (floor.sees ? floor : perceive(floor)).sees
      if (r.path.some(k => !visible[r.character]?.includes(floor.tiles[k]?.room) ||
          floor.props.some(p => p.at === k) ||
          Object.values(floor.cast).some(a => a.id !== r.character && a.at === k))) continue
      try {
        const route = traceRoute(floor, r.character, r.path,{timed:book.timed})
        if (route.decision !== 'arrived') continue
        if (floor === s) commit(route.result)
        else {
          book.walkAway(snapshot(),r.place,route.result)
          persist()
          update()
        }
        handled.add(r.id)
        resolve(r.id, 'approved')
        return
      } catch {
        // Leave an invalidated or contested route for the DM.
      }
    }
  }
  function requestPanel() {
    const host = $('requestList')
    host.replaceChildren()
    const open = requests.filter((r) => r.status === 'pending' && !handled.has(r.id))
    const rolls = requests.filter((r) => r.kind === 'roll').slice(-5).reverse()
    $('requests').hidden = !open.length && !rolls.length
    for (const r of open) {
      const card = make(host, 'div', '')
      card.className = 'request'
      if (r.place !== placeId(s)) {
        const other = book.liveFloors.find(v=>placeId(v)===r.place)
        if (!other) { card.remove(); continue }
        make(card,'p',other.name + ' · ' + r.name + (r.kind === 'move' ? ' requested movement' :
          (r.intercept ? ' wants to intercept · ' : ' · ') + r.text))
        btn(card,'Review at ' + other.name,()=>attempt(()=>{
          check(!motion && !heldStage && !editing && !preview && !activeReview, 'Finish the current action first.')
          const view = book.revisit(snapshot(),r.place)
          curtain = true
          show(view)
        }),'gold')
        btn(card,'Decline',()=>resolve(r.id,'declined'))
        continue
      }
      const who = s.cast[r.character]?.name ?? r.name
      if (r.kind === 'move') {
        make(
          card,
          'p',
          who + (r.intent === 'committed' ? ' commits to ' : ' moves cautiously · ') + (r.path.length - 1) * 5 + ' ft' + (r.door ? ' through a closed door' : '') +
            (s.combat && s.queue.includes(r.character) ? ' (costs a Silver)' : '') + '. Route shown in amber.',
        )
        btn(card, 'Approve', () => {
          try {
            check(r.place === (s.placeId ?? s.key), 'This request belongs to a different location.')
            check(!motion, 'Wait for movement to finish.')
            const route = traceRoute(s, r.character, r.path, { openDoors: true, intent: r.intent, timed:book.timed })
            if (route.decision === 'ruling') {
              return stopRuling(r, route)
            }
            commit(route.result)
            resolve(r.id, 'approved', route.decision === 'stop' ? 'Stopped at a discovery.' : undefined)
          } catch (e) {
            tell(e.message)
            resolve(r.id, 'failed', e.message)
          }
        }, 'gold')
        btn(card, 'Decline', () => resolve(r.id, 'declined') || update())
      } else if (r.kind === 'say') {
        make(card, 'p', who + (r.intercept ? ' wants to intercept · ' : ': ') + '“' + r.text + '”')
        if (!r.intercept) btn(card, 'Rule…', () => {
          if (s.cast[r.character]) selectFigure(r.character)
          $('words').value = r.text
          $('words').focus()
          resolve(r.id, 'taken', 'The DM is ruling on it.')
          update()
        }, 'gold')
        btn(card, 'Dismiss', () => resolve(r.id, 'declined') || update())
      }
    }
    for (const r of rolls) {
      const row = make(host, 'div', (s.cast[r.character]?.name ?? r.name) + ' rolled ' +
        (r.results.length > 1 ? r.results.length : '') + 'd' + r.sides + ' → ' +
        (r.results.length > 1 ? r.results.join(' + ') + ' = ' : '') + r.total)
      row.className = 'roll'
    }
  }
  $('invite').onclick = () => {
    modal('Player invitations', 'DM only · one use per link', (form) => {
      const character = select(form,'Seat',[s,...book.liveFloors].flatMap(floor=>party(floor).filter(a=>!a.hidden)
        .map(a=>[a.id,floor===s?a.name:a.name+' · '+floor.name])),seatFor)
      const mode = select(form,'Access',[['view','View only'],['control','Control and requests']],'view')
      const note = make(form,'p')
      const output = make(form,'div')
      const list = make(form,'div')
      const create = make(form,'button','Create link')
      create.disabled = true
      $('approve').textContent = 'Done'
      async function manage(action, id) {
        create.disabled = true
        try {
          const r = await fetch('/api/table/invitations', {method:'POST', headers:dmHeaders,
            body: JSON.stringify({action, id, character:character.value, mode:mode.value})})
          const data = await r.json()
          check(r.ok,data.error)
          note.textContent = data.local ? 'Local rehearsal only. This link works on this computer. Use a separate browser profile for each seat.' :
            'Share privately with this player. Links expire in eight hours or on restart.'
          output.replaceChildren()
          if (data.issued) {
            const link = box(output,'Private link','text',data.issued.link)
            link.readOnly = true
            const copy = make(output,'button','Copy link')
            copy.onclick = async () => {
              link.select()
              try { await navigator.clipboard.writeText(link.value); copy.textContent = 'Copied' }
              catch { copy.textContent = 'Select and copy the link' }
            }
          }
          list.replaceChildren()
          for (const g of data.active) {
            const row = make(list,'p',(s.cast[g.character]?.name ?? g.character) + ' · ' + g.mode +
              (g.used ? ' · redeemed ' : ' · unused '))
            const remove = make(row,'button','Revoke')
            remove.onclick = () => manage('revoke',g.id)
          }
        } catch(e) { note.textContent = e.message }
        finally { create.disabled = !character.value || curtain || heldStage }
      }
      create.onclick = () => manage('issue')
      manage('list')
      return () => output.replaceChildren()
    })
  }
  function seatPanel() {
    const members = party(s).filter((a) => !a.hidden)
    if (!members.some((a) => a.id === seatFor)) seatFor = members[0]?.id ?? null
    const pick = $('seatFor')
    pick.replaceChildren(...members.map((a) => new Option(a.name, a.id, false, a.id === seatFor)))
    pick.onchange = () => {
      seatFor = pick.value
      update()
    }
    $('seatLink').href = '/play?as=' + (seatFor ?? '')
    $('seatLink').hidden = !seatFor
    const host = $('seatRooms')
    host.replaceChildren()
    if (!hostSeats) {
      make(host, 'div', 'Seats need the CNS server. Restart it with Start CNS.cmd.')
      return
    }
    if (!seatFor) return
    const name = s.cast[seatFor].name
    const mine = new Set(knowledge.filter((k) => k.character === seatFor).map((k) => k.place))
    const floorKnown = mine.has(wholeFloor(s))
    const sees = new Set((s.sees ? s : perceive(s)).sees[seatFor] ?? [])
    btn(
      host,
      (floorKnown ? '● ' : '○ ') + 'Knows whole floor plan',
      () => know(seatFor, wholeFloor(s), !floorKnown),
      floorKnown ? 'on' : '',
    ).title = 'Shapes and names of every room on this floor. Never contents.'
    for (const { place, room, name: room_name } of places(s)) {
      const row = make(host, 'div', '')
      row.className = 'seatRow'
      make(row, 'span', room_name)
      const known = floorKnown || mine.has(place)
      const layout = btn(
        row,
        known ? 'Layout ✓' : 'Layout',
        () => know(seatFor, place, !mine.has(place)),
        known ? 'on' : '',
      )
      layout.disabled = floorKnown
      layout.title = 'Saved on this computer. ' + name + ' sees the shape and name, not the contents.'
      const inside = sees.has(room)
      btn(
        row,
        inside ? 'Sees inside ✓' : 'Sees inside',
        () =>
          change(
            (n) => {
              // Record everyone's current sight first, so a fresh floor keeps it.
              if (!n.sees) n.sees = perceive(n).sees
              setSees(n, seatFor, room, !inside)
            },
            (inside ? 'Hid ' : 'Showed ') + room_name + (inside ? ' from ' : ' to ') + name,
            false,
          ),
        inside ? 'on' : '',
      ).title = 'Current contents for ' + name + ' only. Undo works.'
    }
  }
  function update() {
    dm.resize(s)
    dm.camera(zoom)
    order = Object.keys(s.cast)
    const a = actor(),
      busy = !!motion || pendingApproval
    $('scene').textContent = s.name
    $('zoom').textContent = zoom == null ? 'Close-up' : 'Full map'
    $('style').value = s.treatment
    $('build').className = editing ? 'on' : ''
    $('build').disabled = s.combat
    $('tools').hidden = !editing
    $('curtain').textContent = curtain ? 'Resume stage' : 'Pause stage'
    $('curtain').className = curtain ? 'on' : ''
    $('redo').disabled = !book.canRedo
    $('initiative').disabled = editing
    $('tools').inert = busy
    $('replay').disabled = editing || !last || busy
    $('preview').disabled = editing
    $('guide').className = mode ? 'strip choosing' : 'strip'
    paths = routes(s, a, book.timed)
    if (!s.cast[target]?.hp || s.cast[target]?.hidden || !visible(s, s.cast[target].at) || target === a.id)
      target = order.find(
        (id) =>
          s.cast[id].hp && !s.cast[id].hidden && visible(s, s.cast[id].at) && s.cast[id].team !== a.team,
      )
    const t = s.cast[target]
    $('mode').textContent = preview
      ? 'Player preview'
      : s.combat
        ? 'Combat · Round ' + s.round
        : 'Exploration'
    $('metric').textContent = '5 ft / square'
    $('grid').textContent = grid ? 'Grid on' : 'Grid off'
    $('viewMode').textContent = viewLabels[viewMode]
    $('viewMode').className = viewMode === 'flat' ? '' : 'on'
    const is3d = viewMode !== 'flat'
    $('rotLeft').hidden = $('rotRight').hidden = $('rotReset').hidden = !is3d
    soundtrack.setScene({ combat: s.combat, treatment: s.treatment })
    $('place').className = placing ? 'on' : ''
    $('preview').textContent = preview ? 'Back to DM' : 'Player view'
    $('preview').className = preview ? 'on' : ''
    $('guide').textContent = preview
      ? 'Only the canvas in Pop out is safe to share.'
      : mode
        ? mode.punch
          ? 'Punch · Click an adjacent figure, wall or prop. Esc cancels.'
          : mode.inspect
            ? 'Inspect · Click a square or object. Esc cancels.'
            : mode.pick
              ? 'Throw · Click a nearby object, then its destination. Esc cancels.'
              : mode.aim
                ? 'Click a figure or square · Shift-click for ground under a figure · Esc cancels.'
                : 'Pick ' + (mode.wall ? 'an adjacent wall' : 'a square for ' + mode.name) + ' · Esc cancels'
        : placing
          ? 'Drag any figure to an open square · Free DM placement'
          : a.name +
            ' · ' +
            (s.combat ? speed(s, a) * 5 + ' ft / Silver · ' + (a.wallet || 'No tokens') :
              book.timed ? Math.max(0,speed(s,a)-(s.outside?.[a.id]??0))*5+' ft left this round' : 'Free movement') +
            (t ? ' · ' + t.name + ' ' + gap(a.at, t.at, s.width) * 5 + ' ft away' : '') +
            ' · Click floor to walk, objects to inspect.'
    if (editing)
      $('guide').textContent =
        mode?.build === 'room'
          ? mode.from == null
            ? 'Click one outer corner, then the opposite corner.'
            : 'Click the opposite corner · Esc to cancel'
          : mode?.build === 'figure'
            ? 'Click a square for the new figure.'
            : 'Stage paused · Pick a tool, then click the map. Esc selects. Undo reverses edits.'
    $('cast').replaceChildren()
    $('order').textContent = s.combat ? 'Turn order' : 'Figures'
    const ids = s.combat ? [...new Set([...s.queue, ...order])] : order
    for (const id of ids) {
      const c = s.cast[id],
        row = btn($('cast'), '', () => selectFigure(id), 'row' + (a === c ? ' active' : ''))
      const who = make(row, 'div')
      who.className = 'who'
      make(who, 'strong', c.name).style.color = c.color
      make(
        who,
        'span',
        c.hidden
          ? 'Hidden'
          : !c.hp
            ? 'Down'
            : a === c
              ? 'Active'
              : t === c
                ? 'Target'
                : 'Agility ' + c.initiative,
      ).className = 'role'
      const bars = make(row, 'div')
      bars.className = 'bars'
      for (const key of ['hp', 'ce']) {
        const val = make(bars, 'span', key.toUpperCase() + ' ' + c[key] + '/' + c[key + 'Max'])
        const bar = make(make(val, 'i'), 'b')
        bar.style.width = (c[key] / c[key + 'Max']) * 100 + '%'
        bar.style.background = key === 'hp' ? '#ea6a68' : '#64bcd9'
      }
      const status = [
        c.zone ? 'Zone ' + threat(c) + '+' : '',
        c.prone ? 'Prone' : '',
        c.bank ? 'Bank ' + c.bank : '',
        ...held(s, c.id).map((o) => 'Holding ' + o.kind),
        ...c.conditions,
        ...c.resources.map((r) => r.key + ' ' + r.amount),
      ].filter(Boolean)
      if (status.length) make(row, 'div', status.join(' · '))
    }
    $('turn').hidden = !s.combat
    $('initiative').hidden = s.combat
    const suggestion = !editing && !preview && !motion && encounterHint(s)
    $('encounterHint').hidden = !suggestion
    $('encounterHint').textContent = suggestion || ''
    $('bank').replaceChildren(...bankOptions(a).map((v) => new Option(v ? 'Bank ' + v : 'Empty', v)))
    $('quick').replaceChildren()
    for (const preset of s.shortcuts.filter((q) => q.actor === a.id)) {
      const b = btn($('quick'), preset.title, () => manual(preset))
      b.title = 'Reuse ' + a.name + '’s ruling'
      btn($('quick'), '×', () =>
        change((n) => {
          n.shortcuts = n.shortcuts.filter((q) => q.actor !== a.id || q.title !== preset.title)
        }, 'Removed shortcut'),
      ).title = 'Remove shortcut'
    }
    $('actions').replaceChildren()
    btn(
      $('actions'),
      'Punch' + (s.combat ? ' · S' : ''),
      () => {
        if (t && visible(s, t.at) && gap(a.at, t.at, s.width) <= 1) return punch(t)
        mode = { punch: true, name: 'Punch' }
        update()
      },
      'gold',
    )
    if (party(s).some(a=>!a.hidden && a.hp)) btn($('actions'),'Trace route',spokenRoute)
    btn($('actions'), 'Inspect', () => {
      mode = { inspect: true, name: 'Inspect' }
      update()
    })
    btn($('actions'), 'Throw', () => {
      if (held(s, a.id).length) return aimThrow(held(s, a.id).at(-1))
      mode = { pick: true, name: 'Throw' }
      update()
    })
    function punch(t) {
      review(
        s,
        {
          name: 'Punch · ' + t.name,
          tokens: s.combat ? 'S' : '',
          cmd: { type: 'strike', unarmed: true, actor: a.id, target: t.id },
        },
        commit,
      )
    }

    if (s.combat)
      for (const item of actions(s, t)) {
        if (item.name === 'Punch') continue
        const m = moveDef(item.cmd)
        const b = btn(
          $('actions'),
          item.name + ' · ' + (item.tokens || 'Free') + (item.ce ? ' ' + item.ce + ' CE' : ''),
          () => {
            if (item.point || m?.target === 'spot') {
              mode = item
              update()
            } else review(s, item, commit)
          },
        )
        b.disabled = !!item.reason
        b.title = item.reason || item.detail
      }
    const lastHit = s.log.length && s.combat ? last?.action : null
    if (lastHit?.actor === a.id) {
      for (const e of lastHit.events) {
        const b = s.cast[e.target]
        if (!b?.hp || a === b) continue
        const cmd = { actor: b.id, target: a.id, against: b.id, source: a.id }
        if (!lastHit.check && e.kind === 'miss' && b.bank.includes('S') && gap(a.at, b.at, s.width) <= 1) {
          const reaction = {
            name: 'Counterstrike',
            tokens: 'S',
            cmd: { ...cmd, type: 'strike', window: 'miss' },
          }
          btn($('actions'), b.name + ' · Counter', () => review(s, reaction, commit))
        }
        if (e.damage && lastHit.direct && b.bank.includes('G')) {
          for (const book of library.filter((x) => b.grants.includes(x.id)))
            for (const m of book.moves.filter((m) => m.window === 'melee-hit')) {
              const reaction = {
                name: m.name,
                tokens: m.tokens,
                ce: m.ce,
                cmd: { ...cmd, type: 'cast', book: book.id, move: m.id, window: m.window },
              }
              btn($('actions'), b.name + ' · ' + m.name, () => review(s, reaction, commit))
            }
        }
      }
    }
    $('rooms').replaceChildren()
    s.rooms.slice(1).forEach(({ name }, i) => {
      const show = s.shown.includes(i + 1)
      btn(
        $('rooms'),
        (show ? '● ' : '○ ') + name,
        () => change((n) => reveal(n, i + 1, !show), (show ? 'Concealed ' : 'Revealed ') + name),
        show ? 'on' : '',
      )
    })
    $('visibility').replaceChildren()
    for (const c of Object.values(s.cast)) {
      const b = btn($('visibility'), (c.hidden ? 'Reveal ' : 'Conceal ') + c.name, () => toggleFigure(c.id))
      b.disabled = !c.hidden && (s.combat || c === a)
      if (s.combat && !c.hidden && c.hp && !s.queue.includes(c.id) && !s.joining?.includes(c.id))
        btn($('visibility'), 'Join next round · ' + c.name, () =>
          modal('Join next round', c.name, (form) => {
            const roll = box(form, 'Natural d20', 'number', '')
            return () => commit(joinCombat(s, c.id, +roll.value), c.name + ' joins next round · ' + roll.value)
          }))
    }
    seatPanel()
    requestPanel()
    syncSeats()
    if (requests.some(r => r.kind === 'move' && r.status === 'pending')) queueMicrotask(routineWalk)
    surroundings()
    $('log').replaceChildren()
    if (!s.log.length) make($('log'), 'div', 'Ready · ' + s.name)
    for (const entry of s.log.slice(-12).reverse()) make($('log'), 'div', entry)
    $('undo').disabled = !book.canUndo

    for (const el of document.querySelectorAll(
      'aside, #actions, #idea, #settings, #place, #reset, #build, #quick, #sessions, #style',
    ))
      el.inert = busy || preview
    for (const id of ['actions', 'idea', 'quick', 'place']) $(id).inert = busy || preview || editing
  }
  function click(k, ground = false) {
    if (editing) return buildAt(k)
    if (mode) {
      if (mode.punch || mode.inspect || mode.pick || mode.aim) {
        const choice = mode,
          a = actor(),
          tile = s.tiles[k],
          p = onFloor(s, k).find((o) => o.count && portable.includes(o.kind)) ?? onFloor(s, k)[0]
        const figures = Object.values(s.cast).filter((c) => c !== a && c.at === k && !c.hidden && c.hp)
        const t = ground ? null : (figures.find((f) => f.id === target) ?? figures[0])
        check(visible(s, k), 'That square is concealed.')
        if (choice.punch || choice.pick) check(gap(a.at, k, s.width) <= 1, 'Move within one square first.')
        if (choice.pick)
          check(p?.count && portable.includes(p.kind), 'Click a loose prop or a shelf within reach.')
        mode = null
        focus = k
        update()
        if (choice.inspect) return
        if (choice.pick) return aimThrow(p)
        if (choice.punch) {
          if (t)
            return review(
              s,
              {
                name: 'Punch · ' + t.name,
                tokens: s.combat ? 'S' : '',
                cmd: { type: 'strike', unarmed: true, actor: a.id, target: t.id },
              },
              commit,
            )
          if (tile.kind === 'wall' && tile.solid && !tile.border) return wall(k)
          return present(
            scenePlan(s, 'Punch ' + (p?.kind ?? tile.kind), k, {
              tokens: 'S',
              travel: 'dash',
              impact: 'impact',
            }),
          )
        }
        if (t && !choice.ai && choice.cmd?.objectId != null) {
          const o = s.objects[choice.cmd.objectId]
          return present(ruling(s, 'Throw ' + noun(o), t.id, o.id))
        }
        if (t && !choice.ai && choice.attack) return present(ruling(s, choice.text, t.id))
        if (choice.attack && /punch|kick|strike/i.test(choice.text))
          check(gap(a.at, k, s.width) <= 1, 'Move within one square first.')
        if (choice.attack)
          return present(
            scenePlan(s, choice.text, k, {
              travel: /punch|kick|strike/i.test(choice.text) ? 'dash' : 'orb',
              impact: 'impact',
              tokens: 'S',
            }),
          )
        if (!choice.ai)
          choice.reason =
            (choice.cmd.objectId != null
              ? 'Landing'
              : choice.cmd.aimKind === 'area'
                ? 'Area · radius ' + choice.cmd.radius * 5 + ' ft'
                : 'Selected square') +
            ' · ' +
            gap(a.at, k, s.width) * 5 +
            ' ft away.'
        if (choice.cmd.aimKind === 'square')
          choice.cmd.aimKind = tile.kind === 'wall' ? 'wall' : p ? 'object' : 'square'
        choice.cmd.at = k
        choice.aim = false
        return present(choice)
      }
      if (mode.wall) {
        wall(k, mode.reinforced, mode.reason)
      } else {
        mode.cmd.at = k
        review(s, mode, commit)
      }
      mode = null
      update()
      return
    }
    focus = k
    const occupants = order.filter((id) => s.cast[id].at === k)
    if (occupants.length && !ground) {
      selectFigure(occupants.find((id) => id !== s.active) ?? occupants[0])
      return
    }
    if (ground || s.tiles[k].kind !== 'floor' || onFloor(s, k).length || k === actor().at) {
      update()
      return
    }
    if (!placing) guidedMove(s.active, k)
    else update()
  }
  board.oncontextmenu = (e) => {
    if (viewMode !== 'flat') e.preventDefault()
  }
  board.onpointerdown = (e) => {
    if (motion || preview) return
    if (viewMode !== 'flat' && (e.button === 2 || e.button === 1 || e.altKey)) {
      board.setPointerCapture(e.pointerId)
      orbiting = { x: e.clientX, y: e.clientY, az: targetAz ?? presetCam(viewMode).az, el: targetEl ?? presetCam(viewMode).el }
      e.preventDefault()
      return
    }
    const pt = dm.hit(e)
    const id = order.find((id) => s.cast[id].at === pt.at)
    board.setPointerCapture(e.pointerId)
    drag = { ...pt, id, origin: pt.at }
  }
  board.onpointermove = (e) => {
    if (orbiting) {
      targetAz = orbiting.az + (e.clientX - orbiting.x) * 0.42
      targetEl = Math.max(28, Math.min(72, orbiting.el + (e.clientY - orbiting.y) * 0.28))
      camAz = targetAz
      camEl = targetEl
      return
    }
    const pt = dm.hit(e)
    hover = pt.at
    if (!preview && !motion && !mode) {
      const route = paths.get(hover)
      const a = actor()
      $('metric').textContent =
        gap(a.at, hover, s.width) * 5 + ' ft' + (route?.length ? ' · walk ' + route.length * 5 + ' ft' : '')
    }
    if (drag) Object.assign(drag, pt)
  }
  board.onpointerleave = () => {
    hover = null
    $('metric').textContent = '5 ft / square'
  }
  board.onpointercancel = () => {
    drag = null
    orbiting = null
  }
  board.onpointerup = (e) => {
    if (orbiting) {
      orbiting = null
      return
    }
    if (!drag) return
    const d = drag,
      k = dm.hit(e).at
    drag = null
    if (motion || preview) return
    attempt(() => {
      if (!editing && !mode && d.id && k !== d.origin) {
        check(placing || !s.cast[d.id].curse || s.active === d.id, 'Use DM place for a concealed figure.')
        if (!placing && d.id !== s.active) {
          check(!s.combat, 'Use DM place to reposition others.')
          check(!s.cast[d.id].hidden, 'Use DM place to reposition concealed figures.')
          selectFigure(d.id)
        }
        if (placing) commit(move(s,d.id,k,true))
        else guidedMove(d.id,k)
      } else click(k, e.shiftKey)
    })
  }
  board.addEventListener(
    'wheel',
    (e) => {
      if (viewMode === 'flat') return
      e.preventDefault()
      camZoom = Math.max(0.85, Math.min(2.4, camZoom * (e.deltaY < 0 ? 1.1 : 0.91)))
    },
    { passive: false },
  )
  document.addEventListener('keydown', (e) => {
    const tag = e.target?.tagName
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
    if (!typing && viewMode !== 'flat') {
      if (e.key === 'q' || e.key === 'Q') return spinBy(-45)
      if (e.key === 'e' || e.key === 'E') return spinBy(45)
      if (e.key === 'r' || e.key === 'R') {
        resetCamera(viewMode)
        return update()
      }
    }
    if (e.key === 'Escape') {
      if (preview) $('preview').click()
      if (editing) $('brush').value = 'inspect'
      mode = null
      placing = false
      update()
    }
  })
  channel.onmessage = ({ data }) => {
    if (data === 'ready') {
      const now = performance.now()
      stageUntil = now + 4500
      if (now - then >= 32) frame(now)
    }
  }
  let then = -100,
    lastSent = -200
  function frame(time) {
    const lerping =
      viewMode !== 'flat' && (Math.abs((targetAz ?? 0) - (camAz ?? 0)) > 0.1 || Math.abs((targetEl ?? 0) - (camEl ?? 0)) > 0.1)
    if (lerping) {
      camAz += (targetAz - camAz) * 0.25
      camEl += (targetEl - camEl) * 0.25
    }
    if (time - then < (motion || drag || lerping || orbiting ? 24 : 75)) return
    then = time
    if (motion && time - motion.start >= duration(motion.action)) {
      motion = null
      update()
    }
    soundtrack.setDucked(!!heldStage)
    const camOpts = viewMode === 'flat' ? null : { az: camAz, el: camEl, zoomScale: camZoom }
    const common = { state: s, motion, grid, viewMode, camOpts, quality, target, zoom }
    const send = stageUntil > time && time - lastSent >= (motion ? 28 : 120)
    if (preview || send) {
      if (curtain || editing) {
        screen.width = 1012
        screen.height = 660
        const c = screen.getContext('2d')
        c.fillStyle = '#11131e'
        c.fillRect(0, 0, screen.width, screen.height)
        c.fillStyle = '#ecbb79'
        c.font = 'bold 24px Consolas'
        c.textAlign = 'center'
        c.fillText('CNS  /  INTERMISSION', screen.width / 2, screen.height / 2)
      } else player.draw(time, publicFrame(common))
      if (send) {
        lastSent = time
        if (curtain || editing || (approved === sent && !heldStage)) {
          lastPixels = screen.getContext('2d').getImageData(0, 0, screen.width, screen.height)
        }
        if (lastPixels) channel.postMessage(lastPixels)
      }
    }
    if (preview) {
      dm.resize(s)
      board.getContext('2d').drawImage(screen, 0, 0)
    } else if (!document.hidden)
      dm.draw(time, {
        ...common,
        hover,
        focus,
        paths: editing || mode ? undefined : paths,
        outline: mode?.from,
        drag: drag?.id && drag.origin !== drag.at ? drag : null,
        range: mode?.cmd ? moveDef(mode.cmd)?.range : undefined,
        routes: pendingRoutes(),
      })
  }
  function tick(t) {
    frame(t)
    requestAnimationFrame(tick)
  }
  forecast()
  update()
  loadKnowledge()
  listen()
  requestAnimationFrame(tick)
  setInterval(() => {
    if (document.hidden) frame(performance.now())
  }, 120)
}
