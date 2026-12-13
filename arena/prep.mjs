import { appearance } from './actors.mjs'
import { $, make, box, select } from './review.mjs'
import { rules } from '../content/rules.mjs'
import { prepareMove, adjustFigure } from './editor.mjs'
import { travels, impacts } from './render.mjs'
export function attachPrep(state, modal, change) {
  function figurePicker(form) {
    return select(
      form,
      'Figure',
      Object.values(state().cast).map((a) => [a.id, a.name]),
      state().active,
    )
  }
  $('sheet').onclick = () =>
    modal('Edit a figure', 'DM adjustments · undo available', (form) => {
      const who = figurePicker(form)
      const name = box(form, 'Name', 'text', '')
      const hp = box(form, 'HP', 'number', 0)
      const ce = box(form, 'CE', 'number', 0)
      const prone = box(form, 'Prone', 'checkbox', false)
      const conditions = box(form, 'Notes · one per line', 'text', '')
      const notes = document.createElement('textarea')
      conditions.replaceWith(notes)
      const color = box(form, 'Accent', 'color', '#ffeec5')
      const hair = box(form, 'Hair', 'color', '#ffeec5')
      const summary = make(form, 'p')
      who.onchange = () => {
        const a = state().cast[who.value]
        name.value = a.name
        hp.value = a.hp
        hp.max = a.hpMax
        ce.value = a.ce
        ce.max = a.ceMax
        prone.checked = a.prone
        notes.value = a.conditions.join('\n')
        color.value = a.color
        hair.value = appearance(a.look).hair
        hair.parentElement.hidden = a.curse
        summary.textContent =
          rules.grades[a.grade] +
          ' · AC ' +
          a.ac +
          ' · Agility ' +
          a.initiative +
          ' · Max HP ' +
          a.hpMax +
          ' · Max CE ' +
          a.ceMax
      }
      who.onchange()
      return () =>
        change(
          (n) =>
            adjustFigure(n, who.value, {
              name: name.value,
              hp: +hp.value,
              ce: +ce.value,
              conditions: notes.value.split('\n'),
              prone: prone.checked,
              color: color.value,
              hair: hair.parentElement.hidden ? null : hair.value,
            }),
          'Adjusted ' + name.value,
        )
    })
  $('technique').onclick = () =>
    modal('Prepare a move', 'Shortcut · no roll or cost during prep', (form) => {
      const who = figurePicker(form)
      const title = box(form, 'Name', 'text', '')
      title.maxLength = 60
      const aim = select(
        form,
        'Applies to',
        [
          ['figure', 'Figure'],
          ['self', 'Self'],
          ['area', 'Area'],
          ['square', 'Square or prop'],
        ],
        'figure',
      )
      const radius = box(form, 'Radius · squares', 'number', 1)
      const price = select(
        form,
        'Combat cost',
        [
          ['', 'Free'],
          ['C', 'Copper'],
          ['S', 'Silver'],
          ['G', 'Gold'],
        ],
        'S',
      )
      const ce = box(form, 'CE', 'number', 0)
      const die = box(form, 'Damage die · sides', 'number', 0)
      const dc = box(form, 'Check DC · optional', 'number', 0)
      const push = box(form, 'Push · squares', 'number', 0)
      const direct = box(form, 'Direct contact', 'checkbox', false)
      const condition = box(form, 'Note on success', 'text', '')
      const posture = select(
        form,
        'Posture',
        [
          ['', 'Unchanged'],
          ['down', 'Prone'],
          ['up', 'Standing'],
        ],
        '',
      )
      const visual = make(form, 'details')
      make(visual, 'summary', 'Animation')
      const travel = select(
        visual,
        'Motion',
        travels.map((k) => [k, k]),
        'orb',
      )
      const impact = select(
        visual,
        'Impact',
        impacts.map((k) => [k, k]),
        'ring',
      )
      const color = box(visual, 'Color', 'color', state().cast[state().active].color)
      aim.onchange = () => {
        radius.parentElement.hidden = aim.value !== 'area'
        for (const field of [die, push, direct]) field.parentElement.hidden = aim.value !== 'figure'
        posture.parentElement.hidden = aim.value === 'square'
      }
      aim.onchange()
      make(
        form,
        'p',
        'Use damage against AC or a d20 check. Matching names replace the previous shortcut on this figure.',
      )
      $('approve').textContent = 'Save move'
      return () =>
        change((n) => {
          const figure = aim.value === 'figure'
          prepareMove(n, {
            actor: who.value,
            title: title.value.trim(),
            aim: aim.value,
            radius: aim.value === 'area' ? +radius.value : undefined,
            condition: condition.value,
            tokens: price.value,
            ce: +ce.value,
            die: figure ? +die.value : 0,
            dc: +dc.value,
            direct: figure && direct.checked,
            push: figure ? +push.value : 0,
            posture: aim.value === 'square' ? '' : posture.value,
            travel: travel.value,
            impact: impact.value,
            color: color.value,
          })
        }, 'Prepared ' + title.value)
    })
}
