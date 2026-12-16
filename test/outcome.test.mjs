import test from 'node:test'
import assert from 'node:assert/strict'
import { floor } from '../arena/fight.mjs'
import { resolveOutcome } from '../arena/outcome.mjs'
import { cell, passable } from '../arena/court.mjs'
import { planEvent } from '../arena/cinema/event.mjs'
import { vow } from '../arena/cinema/session-study.mjs'
import { perceive } from '../arena/seats.mjs'

test('One approved sacrifice changes only agreed figures, spending and scenery', () => {
  const s = perceive(floor())
  const before = structuredClone(s)
  const event = { title:'Last reserve',source:'a',ce:s.cast.a.ce,effects:[{id:'a',loss:s.cast.a.hp,dead:true}],
    walls:[{at:cell(5,5),damage:'breach',revealRoom:false},{at:cell(3,5),damage:'chip'}] }
  const after = resolveOutcome(s,event)
  assert.equal(after.cast.a.ce,0)
  assert.equal(after.cast.a.dead,true)
  assert.deepEqual(after.cast.b,s.cast.b)
  assert.equal(passable(after,cell(5,5)),true)
  assert.equal(passable(after,cell(3,5)),false)
  assert.deepEqual(after.shown,s.shown)
  const plan = planEvent(after,{...vow,fromRevision:1,views:[{...vow.views[0],direction:'pocket'}]},
    {revision:1,state:s}).takes[0]
  assert.equal(plan.opening.cast.a.hp,s.cast.a.hp)
  assert.equal(plan.board.cast.a.hp,0)
  assert.equal(plan.opening.tiles[cell(5,5)].solid,true)
  assert.equal(plan.board.tiles[cell(5,5)].damage,'breach')
  assert.equal(plan.board.tiles[cell(5,4)].kind,'fog')
  assert.throws(()=>resolveOutcome(s,{...event,ce:10000}))
  assert.throws(()=>resolveOutcome(s,{...event,effects:[{id:'a',dead:true}]}))
  assert.throws(()=>resolveOutcome(s,{...event,walls:[...event.walls,{at:0,damage:'breach'}]}))
  assert.deepEqual(s,before)
})
