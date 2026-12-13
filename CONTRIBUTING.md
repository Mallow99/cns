# Working on CNS

Read ARCHITECTURE.md and the current PLAN.md gate first. Update those documents before a change in direction. Prefer small pure functions and validated data. Keep browser code and host imports separate. Use plain, short player text. Keep internal rationales, technique parallels, source links and unlearned material off the stage.

For ordinary prep, start in **Build**. The table can draw rooms, place scenery, add figures, assign one of the two kits and prepare reusable moves without source edits. See README.md for the library rehearsal. Source changes are for new templates, mechanics and procedural parts.

## File ownership

| File | Responsibilities |
| --- | --- |
| content/rules.mjs | Ordered numeric tables and core prices |
| content/techniques.mjs | Public definition records, explicit move prices and cues |
| core/rules.mjs | Derived sheets, dice and attack arithmetic. No randomness or IO |
| core/encounter.mjs | Internal working-copy operations, budgets, turn boundaries, healing, basic actions and consequences |
| core/format.mjs | Content checks, compact table and JSON adapter. Internal authoring, no untrusted network input |
| core/resolve.mjs | Public pure transition, grant lookup, target selection, reserve lots and material steps |
| host/prelude.mjs | Private rollout status, allocations, scenario overrides and relationships |
| host/desk.mjs | Trusted drafts, approval, undo, private opportunities and seat projections |
| arena/fight.mjs | Local training encounter, action menu, scripted rolls, turn transitions and the limited display projection |
| arena/app.mjs, panel.mjs, prep.mjs and review.mjs | Desk, playback clock, local stage mirror, roll prompts, manual ruling and approval |
| arena/court.mjs, actors.mjs and render.mjs | Floor geometry, routes, articulated poses, overhead placement and action effects. The local axes, alternating feet and hand swing build on the supplied prototype. |
| arena/plans.mjs, editor.mjs and objects.mjs | Floor plans, prep operations and item identity |
| arena/session.mjs and projection.mjs | Local saves, history and visible render inputs |
| serve.mjs | Explicit loopback asset allowlist |
| demo.mjs and test | Private deterministic walkthrough and regression cases |

## Add a character

A private sheet uses the same input as fighter() in core/rules.mjs. See host/prelude.mjs for the actual campaign roster. Keep pending rolls unallocated. For a synthetic rehearsal actor, add a unique short ID to stage.cast in arena/fight.mjs. Append an open [x, y] spawn to each floor in arena/plans.mjs and add a unique look seed.

```js
{
  id:'d', name:'Guest', grade:0, agility:1, mind:0, pool:'Lean',
  team:'class', grants:[], spawn:cell(6,7), color:'#84caff',
  look:{seed:5923,body:'human',tail:true,scarf:true,cloth:'#313d62'}
}
```

The look seed fills missing values. Override hair, hair2, skin, band, acc, width, scale or tufts individually. Use body 'beast' for a creature. Do not put a private NPC here. Only approved names and appearances should be visible to players.

## Add a technique

1. Read the shareable page. Record its link, grade order, scope and any unsettled interpretation in SOURCES.md. Never paste a student folder into content. Keep private grants in host-only definitions and pass that library on the host.
2. Add a unique book and move IDs in the library. Every numeric ladder follows Grade 4, Grade 3, Semi-2, Grade 2, Semi-1, Grade 1, Special, Top. Keep unavailable grades gated. Do not extrapolate. A new move on an existing book looks like this synthetic example.

```js
{
  id:'touch', name:'Cold touch', tokens:'S', ce:2, range:0,
  target:'one', test:'attack', dice:[1,[7,8,9,10,12,15,25,30]],
  steps:[{op:'drain',amount:1}], cue:'frost',
  visual:{travel:'swarm',impact:'shards',color:'#a5f2ff',size:1}
}
```

3. Tokens are G, S, C or a combination. A reaction adds window before or melee-hit. Heavy and once (a stable string key) are optional. Range is in steps. Target one uses a target ID, spot uses all occupants at a coordinate, point and empty place props, source uses the triggering actor, self is the caster, held checks a liquid grip. Set requiresCE for capacity checks. Origin defaults to caster, patch requires a selected liquid prop, either allows both. Test attack needs a hit roll per target. Auto skips to damage. Damage is [count, grade ladder]. A visual never grants a rule. Set direct for eligible melee, physical for a hit capable of launch, bonus for multiplying damage and fixed for a rider outside the multiplier.
4. On-hit steps drain actual CE or hold the target. Place and clear are location steps once per cast. Scale schedules a one-attack modifier. A reserve names the key, personal minimum and lifetime. Material supplies cap, reach, break threshold, escape prices, exitCost, attractedToCE, holdPenalty and releaseOnEmpty. See both real definitions. Free utility is fiction for the DM. The compact format inherits non-tabular fields by row from a template, so preserve row order and edit complex effects in JSON.
5. For an unsupported interaction, describe the shared concept in ARCHITECTURE.md. Add validation, trigger timing, execution and tests together. Use a generic operation such as a linked condition by body location. Never branch on a roster ID, title or move ID. Until supported, leave a documented DM call. The checkpoint validator checks the supported vocabulary. It is not a network or AI decoder.
6. Test the exact printed example, wrong actor, missing roll, resource boundary, misses, illegal targets, cleanup, and a renamed copy. Confirm an exception preserves the old scene. Add a projection test for anything observable.

## Add or revise a rule

Start with a failing example linked to its Notion heading. Change the number in content if possible. Put new arithmetic in rules, state timing in encounter, and multi-step selection in resolve. Check both sides of every threshold, including zero, exact AC, negative Line positions and tied contests. For a campaign variant introduce a scoped profile rather than rewriting public rules. Never send draft source data to a browser.

Use `resolve(previous, command, books)` for a pure preview. It clones first. Basic commands carry type and actor. A cast also names book, move and target or at, optional prop, and rolls indexed by target. Dice inputs are natural values or complete pool totals before bonuses. Advantage takes two totals. Reactions require DM-supplied source and timing. Grant the technique ID on the actor before casting. Example from the repository root in a Node ES module

```js
import {student} from './host/prelude.mjs'
import {scene} from './core/encounter.mjs'
import {desk} from './host/desk.mjs'

const dm = desk(scene(student('aki'), student('avery')))
dm.approve(dm.propose({type:'start', actor:'aki'}).id)
const draft = dm.propose({type:'cast', actor:'aki', book:'fire', move:'shot',
  target:'avery', rolls:{avery:{hit:13, damage:6}}})
console.log(draft.preview.events) // DM only
// In an application wait for explicit approval before calling dm.approve(draft.id).
```

To edit, reject the old draft and propose a changed command. Approval invalidates every sibling draft. For a correction supply an override with numeric fields or a plain condition and a reason. These are trusted local operations. The desk stores snapshots in memory only. Never serve a desk object, a raw exception, or a preview to a player. Publish only deliberately labeled handles and an approved observation. Run `node --test`, `node demo.mjs` and the README checks before reporting. Keep new files out of the serving allowlist unless reviewed.
