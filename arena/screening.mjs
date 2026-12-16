import { make, box, select } from './review.mjs'
import { party } from './seats.mjs'
import { check } from '../core/rules.mjs'

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
async function command(action, options = {}) {
  const response = await fetch('/api/table/cinema', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-cns-dm': '1' },
    body: JSON.stringify({ ...options, action }),
  })
  if (!response.ok) throw Error((await response.json()).error || 'Cinema unavailable.')
  return action === 'preview' || action === 'archived' ? response.blob() : response.json()
}

// The dialog can close while workers run. Status is recovered from the host.
export function screening(state, event, linked = []) {
  const floors = [state, ...linked]
  const nameFor = (id) => floors.find((s) => s.cast[id])?.cast[id].name ?? id
  const dialog = document.createElement('dialog')
  dialog.id = 'screening'
  document.body.append(dialog)
  const close = make(dialog, 'button', 'Close')
  close.className = 'dismiss'
  close.onclick = () => dialog.close()
  make(dialog, 'small', 'DM only · 24 fps')
  make(dialog, 'h2', 'Cinema')
  const message = make(dialog, 'p')
  message.setAttribute('role', 'status')
  const controls = make(dialog, 'div')
  const body = make(dialog, 'section')
  const monitor = make(dialog, 'div')
  // Review belongs to the rendered cut, even when another cut finishes.
  const reviewedCuts = new Map()
  const reviewedArchive = new Set()
  let clip,
    page = 0,
    watch = 0,
    previewId = 0
  function stop() {
    previewId++
    monitor.replaceChildren()
    if (clip) URL.revokeObjectURL(clip)
    clip = null
  }
  dialog.onclose = () => {
    watch++
    stop()
    dialog.remove()
  }
  function button(parent, label, action, cls = '') {
    const b = make(parent, 'button', label)
    b.className = cls
    b.onclick = async () => {
      b.disabled = true
      try {
        await action(b)
      } catch (e) {
        message.textContent = e.message
      } finally {
        b.disabled = false
      }
    }
    return b
  }
  function clear() {
    watch++
    stop()
    body.replaceChildren()
    message.textContent = ''
    return watch
  }
  async function view(action, input, reviewed) {
    stop()
    const id = previewId
    const bytes = await command(action, input)
    if (previewId !== id) return
    const video = make(monitor, 'video')
    video.controls = true
    video.playsInline = true
    video.src = clip = URL.createObjectURL(bytes)
    video.onended = () => {
      if (previewId !== id || !reviewed) return
      let through = 0
      for (let i = 0; i < video.played.length; i++) {
        if (video.played.start(i) > through + 1 / 24) break
        through = video.played.end(i)
      }
      if (through + 1 / 24 >= video.duration) reviewed()
      else message.textContent = 'Preview the complete cut before playing it for witnesses.'
    }
    video.scrollIntoView({ block: 'nearest' })
    await video.play().catch(() => {})
  }
  async function archive() {
    const key = clear()
    const [result, pub] = await Promise.all([command('archive', { offset: page }), command('publication')])
    if (key !== watch) return
    message.textContent =
      result.rendering +
      ' rendering · ' +
      result.entries.length +
      ' archived on this page' +
      (pub.held ? '' : ' · Hold views to show an archived clip.')
    for (const f of result.failures) make(body, 'p', f.cut + ' · ' + f.error)
    for (const entry of result.entries) {
      const row = make(body, 'div')
      row.className = 'clip'
      make(
        row,
        'span',
        new Date(entry.created).toLocaleString() +
          ' · ' +
          entry.cut +
          ' · ' +
          entry.audience +
          ' · ' +
          (entry.duration / 1000).toFixed(1) +
          ' s · ' +
          (entry.location === (state.placeId ?? state.key) ? 'same place' : 'earlier place'),
      )
      const aKey = entry.production + ':' + entry.cut + ':' + entry.audience
      let showBtn, confirmBox
      const sync = () => {
        if (showBtn) showBtn.disabled = !pub.held || !reviewedArchive.has(aKey) || !confirmBox?.checked
      }
      button(row, 'View privately', () =>
        view('archived', { ...entry, as: entry.audience }, () => {
          reviewedArchive.add(aKey)
          sync()
        }),
      )
      confirmBox = box(row, 'Confirm ' + nameFor(entry.audience) + ' may still see this clip', 'checkbox', false)
      confirmBox.onchange = sync
      showBtn = button(
        row,
        'Show to ' + nameFor(entry.audience),
        async () => {
          await command('replay', {
            revision: pub.revision,
            production: entry.production,
            cut: entry.cut,
            as: entry.audience,
            reviewed: true,
            audienceConfirmed: true,
          })
          if (watch === key) await current()
        },
        'gold',
      )
      sync()
    }
    if (page)
      button(body, 'Previous', () => {
        page -= 100
        return archive()
      })
    if (result.entries.length === 100)
      button(body, 'Next', () => {
        page += 100
        return archive()
      })
  }
  let fullToken, draft
  async function prepare(brief, revision, short = false) {
    const key = clear()
    message.textContent = 'Preparing private previews…'
    const pending = command(short ? 'short' : 'prepare', {
      revision,
      brief,
      quick: short,
      major: !brief?.views?.every(v=>v.effect==='moment'),
      autoShort: true,
      token: fullToken,
    })
    pending
      .then((result) => {
        if (key !== watch) return
        if (result.status === 'needs-assets')
          message.textContent = result.takes.flatMap((t) => t.missing).join(', ')
        else current().catch((e) => (message.textContent = e.message))
      })
      .catch((e) => {
        if (watch === key) message.textContent = e.message
      })
    await wait(600)
    if (watch === key && message.textContent.startsWith('Preparing')) await current()
  }
  function compose(revision) {
    const choices = Object.values(state.cast).filter((a) => !a.hidden)
    const origin = select(
      body,
      'Focus character',
      choices.map((a) => [a.id, a.name]),
      event?.source ?? state.active,
    )
    const captor = select(
      body,
      'Opening pose',
      [
        ['', 'Standing'],
        ...choices.filter((a) => !a.curse).map((a) => [a.id, 'Pinned at wall by ' + a.name]),
      ],
      '',
    )
    const outcome = box(body, 'Approved outcome', 'text', event?.title ?? '')
    outcome.maxLength = 240
    const line = box(body, 'Spoken line · optional', 'text', '')
    line.maxLength = 64
    const effect=select(body,'Direction',[
      ['moment','Follow the visible outcome'],
      ['burst','Volumetric burst'],
    ],/\b(explo\w+|burst|blast|detonat\w+|blow up)\b/i.test(outcome.value)?'burst':'moment')
    const pace=select(body,'Pacing',[['standard','Standard'],['linger','Let it breathe'],['brisk','Brisk']],'standard')
    make(
      body,
      'p',
      'Select only witnesses who can see the source. Their views render separately. Includes bright flashes.',
    )
    const seats = party(state)
      .filter((a) => !a.hidden)
      .map((a) => [a.id, box(body, a.name, 'checkbox', false)])
    const opening = box(body, 'Use the held opening for a visible change', 'checkbox', !!event)
    const site =
      state.site &&
      box(
        body,
        'Cut to the saved exterior · requires a witnessed outside breach and known surroundings',
        'checkbox',
        false,
      )
    const quay = box(
      body,
      'Use the ferry quay exterior · only if it matches this place and the witnessed breach',
      'checkbox',
      false,
    )
    const settled = box(body, 'Major event resolved · no remaining intervention', 'checkbox', false)
    const render=button(
      body,
      'Prepare Pocket burst',
      async () => {
        check(settled.checked && outcome.value.trim(), 'Confirm the resolved outcome first.')
        check(!site?.checked || !quay.checked, 'Choose one exterior.')
        check(effect.value==='burst' || (!site?.checked && !quay.checked && !pair.checked),'Choose a burst to include an exterior or highway view.')
        const views = seats
          .filter(([, el]) => el.checked)
          .map(([audience], i) => ({
            id: 'seat-' + i,
            audience,
            origin: origin.value,
            effect: effect.value, pace:pace.value,
            direction: 'pocket',
            line: line.value,
            pin: captor.value,
            exterior: site?.checked ? 'site' : quay.checked ? 'quay' : undefined,
            stopAt: 'Next player decision',
          }))
        check(views.length, 'Choose a witness.')
        const brief = {
          id: 'table-event',
          mode: 'surprise',
          prompt: outcome.value,
          outcome: outcome.value,
          important: true,
          canAct: false,
          approved: true,
          views,
        }
        if (opening.checked) {
          const inspect = await command('inspect', { as: views[0].audience })
          check(inspect.priorRevision && inspect.revision === revision, 'No valid opening on this floor.')
          brief.fromRevision = inspect.priorRevision
        }
        if (pair.checked) {
          const view = highway()
          check(
            !views.some((v) => v.audience === view.audience || v.audience === view.driver),
            'Choose different people for the car and the building.',
          )
          check(
            view.audience !== origin.value && view.driver !== origin.value,
            'The source cannot be in the car.',
          )
          views.push(view)
        }
        draft={revision,fields:[...body.querySelectorAll('input:not([type=file]),select')].map(el=>el.type==='checkbox'?el.checked:el.value)}
        await prepare(brief, revision)
      },
      'gold',
    )
    effect.onchange=()=>render.textContent=effect.value==='burst'?'Prepare Pocket burst':'Direct Pocket scene'
    const road = make(body, 'details')
    make(road, 'summary', 'Distant view · coastal highway')
    make(
      road,
      'p',
      'For an established escape by car. Only the passenger gets this cut. It contains no view inside the building.',
    )
    const pair = box(
      road,
      'Include this passenger when preparing the Pocket burst · starts at the blast',
      'checkbox',
      false,
    )
    const riders = floors.flatMap((s) => party(s)).filter((a) => a.hp && !a.hidden)
    const options = riders.map((a) => [a.id, a.name])
    const passenger = select(road, 'Passenger', options, riders[1]?.id)
    const driver = select(road, 'Driver', options, riders[0]?.id)
    const disclosed = box(
      road,
      'The coast, car, occupants and distant blast are established for this witness',
      'checkbox',
      false,
    )
    function highway() {
      check(disclosed.checked, 'Confirm what the passenger knows first.')
      check(
        driver.value &&
          passenger.value &&
          driver.value !== passenger.value &&
          floors.some((f) => f.cast[driver.value] && f.cast[passenger.value]),
        'Select two different occupants at the same location.',
      )
      return {
        id: 'coast',
        effect: 'witness',
        direction: 'coast',
        disclosed: true,
        audience: passenger.value,
        driver: driver.value,
        stopAt: 'Passenger can react',
      }
    }
    button(road, 'Prepare highway view', async () => {
      check(
        settled.checked && outcome.value.trim() && disclosed.checked,
        'Confirm the outcome and the passenger’s knowledge first.',
      )
      check(
        driver.value && passenger.value && driver.value !== passenger.value,
        'Select two different people.',
      )
      await prepare(
        {
          id: 'highway',
          mode: 'surprise',
          prompt: outcome.value,
          outcome: outcome.value,
          important: true,
          canAct: false,
          approved: true,
          views: [highway()],
        },
        revision,
      )
    })
    if(draft?.revision===revision) {
      for(const [index,el] of [...body.querySelectorAll('input:not([type=file]),select')].entries()){
        if(el.type==='checkbox')el.checked=draft.fields[index]
        else el.value=draft.fields[index]
      }
      settled.checked=false
    }
    effect.onchange()
    const details = make(body, 'details')
    make(details, 'summary', 'Use an authored brief')
    const file = box(details, 'Private JSON', 'file', '')
    file.accept = '.json'
    button(details, 'Prepare brief', async () => {
      check(settled.checked && file.files.length, 'Confirm resolution and select a local brief.')
      const brief = JSON.parse(await file.files[0].text())
      await prepare(brief, revision)
    })
  }
  async function current() {
    const key = clear()
    const { revision, held } = await command('publication')
    if (watch !== key) return
    if (!held) {
      message.textContent =
        'Use Hold views before staging a resolved event. Close this window to continue at the table.'
      return
    }
    let status = await command('status', { revision })
    if (watch !== key) return
    if (status.phase === 'idle') {
      message.textContent = 'Player views held. Nothing plays without your approval.'
      compose(revision)
      return
    }
    const control =
      (action, token = status.token, extra = {}) =>
      async () => {
        await command(action, { revision, token, ...extra })
        if (watch === key) await current()
      }
    const report = make(body, 'p')
    function timing(snapshot) {
      const full = snapshot.cuts?.find((c) => c.cut === 'full')
      if (!full || full.ready) return
      const eta =
        full.estimateMs === null
          ? 'Estimating time'
          : 'About ' + Math.ceil(full.estimateMs / 1000) + ' s left'
      report.textContent =
        'Full cut · ' +
        full.framesDone +
        ' / ' +
        full.framesTotal +
        ' frames · ' +
        eta +
        (snapshot.overdue
          ? ' · Target reached. Choose how to continue.'
          : ' · ' + Math.ceil(snapshot.waitMs / 1000) + ' s to target') +
        (snapshot.shortError ? ' · Short cut failed. ' + snapshot.shortError : '')
    }
    const playing = ['playing', 'paused'].includes(status.phase)
    if (playing) {
      message.textContent = status.phase === 'paused' ? 'Playback paused.' : 'Playing for selected witnesses.'
      if (status.phase === 'paused') {
        button(body, 'Replay from start', control('rewind', status.token, { frame: 0 }))
        button(body, 'Resume', control('resume'), 'gold')
      } else button(body, 'Pause', control('pause'))
      button(body, 'Skip and release', control('skip'))
    } else {
      message.textContent =
        status.phase === 'preparing'
          ? 'Rendering privately. You can close Cinema while it works.'
          : 'Watch each view through the end to enable playback. Bright flashes.'
      timing(status)
      for (const cut of status.cuts) {
        const seen = reviewedCuts.get(cut.token) ?? new Set()
        reviewedCuts.set(cut.token, seen)
        const group = make(body, 'fieldset')
        make(
          group,
          'legend',
          (cut.cut === 'short' ? 'Short cut' : 'Full cut') + (cut.ready ? ' · Ready' : ' · Rendering'),
        )
        for (const seat of cut.views) {
          const row = make(group, 'div')
          row.className = 'clip'
          make(
            row,
            'span',
            nameFor(seat.id) +
              ' · ' +
              (seat.duration / 1000).toFixed(1) +
              ' s' +
              (seat.delay ? ' · starts at ' + (seat.delay / 1000).toFixed(2) + ' s' : ''),
          )
          button(row, seen.has(seat.id) ? 'Reviewed' : 'Preview', (b) =>
            view('preview', { as: seat.id, token: cut.token }, () => {
              seen.add(seat.id)
              b.textContent = 'Reviewed'
              if (play) play.disabled = seen.size !== cut.views.length
            }),
          )
          if (seat.warnings?.length) make(group, 'p', seat.warnings.join(' · '))
        }
        const share = cut.ready
          ? select(
              group,
              'Shared Discord stage',
              [
                ['', 'Keep private'],
                ...cut.views.map((v) => [v.id, 'Approve for everyone · ' + nameFor(v.id)]),
              ],
              '',
            )
          : null
        const play = cut.ready
          ? button(
              group,
              'Play for witnesses',
              async () => {
                check(seen.size === cut.views.length, 'Review all witnesses first.')
                await control('play', cut.token, {
                  reviewed: true,
                  share: share.value,
                  publicApproved: !!share.value,
                })()
              },
              'gold',
            )
          : null
        if (play) play.disabled = seen.size !== cut.views.length
      }
      const full = status.cuts.find((c) => c.cut === 'full')
      if (full && status.cuts.length === 1 && status.quick) {
        fullToken = full.token
        button(body, 'Prepare shorter cut too', () => prepare(undefined, revision, true))
      }
      if (full && !full.ready) button(body, 'Extend wait by 1 minute', control('extend'))
      button(body, 'Narrate and release views', async () => {
        if (confirm('Release the resolved map and continue rendering privately?')) await control('narrate')()
      })
      if(draft?.revision===revision && status.cuts.every(c=>c.ready))button(body,'Revise direction',control('cancel'))
      else button(body, 'Cancel production', control('cancel'))
    }
    const signature = (s) => JSON.stringify([s.phase, s.cuts?.map((c) => [c.token, c.ready, c.views.length])])
    while (watch === key && (playing || status.cuts.some((c) => !c.ready))) {
      await wait(1500)
      if (watch !== key) return
      const next = await command('status', { revision })
      if (watch !== key) return
      if (signature(next) !== signature(status)) {
        if (clip) {
          message.textContent = 'Production changed. Open Current to refresh when you finish viewing.'
          return
        }
        return current()
      }
      if (!playing) timing(next)
    }
  }
  button(controls, 'Current', current)
  button(controls, 'DM archive', archive)
  dialog.showModal()
  current().catch((e) => (message.textContent = e.message))
}
