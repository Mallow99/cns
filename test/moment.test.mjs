import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {planEvent} from '../arena/cinema/event.mjs'
import {continuity} from '../qa/continuity-fixture.mjs'
import {eventAudio,eventPainter,rate} from '../arena/cinema/release.mjs'
import {reserve} from '../qa/reserve-fixture.mjs'
import {interior} from '../arena/locations.mjs'
import {floor} from '../arena/fight.mjs'
import {transferParty} from '../arena/world.mjs'
import {door,gap,reveal,breakWall} from '../arena/court.mjs'
import {perceive} from '../arena/seats.mjs'
import {resolveOutcome} from '../arena/outcome.mjs'
import {lens} from '../arena/cinema/camera.mjs'
import {releaseCamera,spatial} from '../arena/cinema/spatial.mjs'
import {directMoment} from '../arena/cinema/moment.mjs'

function clinicSplit(){
 const map=interior({type:'clinic',id:'moment-door-clinic',name:'East Clinic'})
 const doorTile=map.tiles.find(t=>t.kind==='door' && t.leads===1 && t.solid)
 const hallAt=[-1,1,-map.width,map.width].map(d=>doorTile.at+d).find(k=>map.tiles[k]?.room===0 && !map.tiles[k].solid)
 reveal(map,6)
 const room6At=map.tiles.find(t=>t.room===6 && t.kind==='floor' && !map.objects.some(o=>o.at===t.at)).at
 const {to}=transferParty(floor(),map,{a:hallAt,b:room6At})
 return {before:perceive(to),doorAt:doorTile.at,hallAt,room6At,map}
}

test('Local direction chooses approved visible changes, independent of narration and pace',()=>{
 const {brief,before,restored}=continuity()
 const view=brief.views[0]
 Object.assign(view,{effect:'moment',exterior:undefined,line:'Go. I can hold them.'})
 const prepare=(state)=>planEvent(state,brief,{state:before,revision:1}).takes[0]
 const hit=prepare(restored)
 assert.equal(hit.pocket.subject.kind,'wall')
 assert.ok(!hit.blast)
 assert.equal(eventAudio(hit).length,rate*hit.frames/24)
 assert.equal(prepare(before).pocket.subject.kind,'portrait')
 view.pace='linger'
 const extended=prepare(restored)
 assert.ok(extended.frames>hit.frames)
 view.quick=true
 assert.ok(prepare(restored).frames<hit.frames)
 assert.equal(restored.cast.a.ce,0)
 const unseen=structuredClone(before)
 const tile=unseen.tiles.find(t=>t.room===5)
 tile.damage='breach'
 unseen.cast.x={...unseen.cast.a,id:'x',name:'Hidden witness',at:tile.at,hidden:true}
 const take=prepare(unseen)
 assert.equal(take.pocket.subject.kind,'portrait')
 assert.ok(!JSON.stringify(take).includes('Hidden witness'))
})

test('Changed health can drive a reaction shot without adding a burst',()=>{
 const {before,after,brief}=reserve('clinic',true)
 brief.views[0].effect='moment'
 const take=planEvent(after,brief,{state:before,revision:1}).takes[0]
 assert.equal(take.pocket.subject.kind,'impact')
 assert.equal(take.pocket.subject.actor,'a')
 assert.equal(take.blast,false)
})

test('Generated building door change shows the witness opening and keeps the concealed side isolated',()=>{
 const {before,doorAt}=clinicSplit()
 const after=perceive(door(before,doorAt))
 const room1Cell=after.tiles.find(t=>t.room===1 && t.kind==='floor').at
 const makeBrief=(audience,origin='a')=>({
  id:'door-split',mode:'surprise',prompt:'Open door',outcome:'Aki opens the clinic door.',
  important:true,canAct:false,approved:true,fromRevision:1,
  views:[{id:'v-'+audience,audience,origin,effect:'moment',direction:'pocket',line:'Stay behind me.',stopAt:'Next player decision'}]
 })
 const witness=planEvent(after,makeBrief('a','a'),{state:before,revision:1}).takes[0]
 assert.equal(witness.pocket.subject.kind,'door')
 assert.equal(witness.opening.tiles[doorAt].solid,true)
 assert.equal(witness.board.tiles[doorAt].solid,false)
 assert.equal(witness.opening.tiles[room1Cell].kind,'fog')
 assert.equal(witness.board.tiles[room1Cell].kind,'floor')
 assert.equal(witness.board.cast.b,undefined)
 assert.equal(witness.board.rooms[6],null)
 assert.equal(eventAudio(witness).length,Math.round(rate*witness.frames/24))
 assert.throws(()=>planEvent(after,makeBrief('b','a'),{state:before,revision:1}),/Origin (outside permitted sight|moved or changed visibility)/)
 const noOpening=makeBrief('b','a')
 delete noOpening.fromRevision
 assert.throws(()=>planEvent(after,noOpening),/Origin outside permitted sight/)
 const concealed=planEvent(after,makeBrief('b','b'),{state:before,revision:1}).takes[0]
 assert.equal(concealed.pocket.subject.kind,'portrait')
 assert.equal(concealed.board.cast.a,undefined)
 assert.equal(concealed.opening.tiles[doorAt].kind,'fog')
 assert.equal(concealed.board.tiles[doorAt].kind,'fog')
 assert.equal(concealed.board.tiles[room1Cell].kind,'fog')
 assert.ok(!JSON.stringify(concealed).includes(after.rooms[1].name))
 assert.ok(!JSON.stringify(concealed).includes(after.cast.a.name))
})

test('Generated building wall chip blocks and breach reveals across two audiences without leaking',()=>{
 const {before,room6At,map}=clinicSplit()
 const wallAt=map.tiles.find(t=>{
  if(t.kind!=='wall' || !t.solid || t.border) return false
  const adj=[-1,1,-map.width,map.width].map(d=>map.tiles[t.at+d])
  return adj.some(x=>x?.room===0 && x.kind==='floor') && adj.some(x=>x?.room===1 && x.kind==='floor')
 })?.at
 const hallWallAt=[-1,1,-map.width,map.width].map(d=>wallAt+d).find(k=>map.tiles[k]?.room===0 && map.tiles[k].kind==='floor')
 const start=perceive(transferParty(floor(),map,{a:hallWallAt,b:room6At}).to)
 assert.ok(wallAt!==undefined && gap(hallWallAt,wallAt,start.width)===1)
 const room1Cell=start.tiles.find(t=>t.room===1 && t.kind==='floor').at
 const chipped=resolveOutcome(start,{source:'a',title:'Chip concrete',ce:0,walls:[{at:wallAt,damage:'chip'}]})
 assert.equal(chipped.tiles[wallAt].solid,true)
 const breached=resolveOutcome(start,{source:'a',title:'Breach wall',ce:0,walls:[{at:wallAt,damage:'breach',revealRoom:true}]})
 assert.equal(breached.tiles[wallAt].solid,false)
 const brief=(audience,origin='a')=>({
  id:'wall-split',mode:'surprise',prompt:'Wall change',outcome:'Wall damaged',
  important:true,canAct:false,approved:true,fromRevision:1,
  views:[{id:'w-'+audience,audience,origin,effect:'moment',direction:'pocket',line:'Stand back.',stopAt:'Next player decision'}]
 })
 const chipTake=planEvent(chipped,brief('a','a'),{state:start,revision:1}).takes[0]
 assert.equal(chipTake.pocket.subject.kind,'wall')
 assert.equal(chipTake.board.tiles[wallAt].solid,true)
 assert.equal(chipTake.board.tiles[room1Cell].kind,'fog')
 const breachTake=planEvent(breached,brief('a','a'),{state:start,revision:1}).takes[0]
 assert.equal(breachTake.pocket.subject.kind,'wall')
 assert.equal(breachTake.board.tiles[wallAt].solid,false)
 assert.equal(breachTake.board.tiles[room1Cell].kind,'floor')
 assert.ok(!breached.sees.b.includes(1))
 assert.throws(()=>planEvent(breached,brief('b','a'),{state:start,revision:1}),/Origin (outside permitted sight|moved or changed visibility)/)
 const concealed=planEvent(breached,brief('b','b'),{state:start,revision:1}).takes[0]
 assert.equal(concealed.pocket.subject.kind,'portrait')
 assert.equal(concealed.board.tiles[wallAt].kind,'fog')
 assert.equal(concealed.board.tiles[room1Cell].kind,'fog')
 assert.ok(!JSON.stringify(concealed).includes(breached.cast.a.name))
})

test('Viewing hole moment reveals one peeked square to the witness and isolates concealed seats',()=>{
 const {room6At,map}=clinicSplit()
 const wallAt=map.tiles.find(t=>{
  if(t.kind!=='wall' || !t.solid || t.border) return false
  const adj=[-1,1,-map.width,map.width].map(d=>map.tiles[t.at+d])
  return adj.some(x=>x?.room===0 && x.kind==='floor') && adj.some(x=>x?.room===1 && x.kind==='floor')
 }).at
 const hallWallAt=[-1,1,-map.width,map.width].map(d=>wallAt+d).find(k=>map.tiles[k]?.room===0 && map.tiles[k].kind==='floor')
 const across=wallAt+(wallAt-hallWallAt)
 const otherRoom1=map.tiles.find(t=>t.room===1 && t.kind==='floor' && t.at!==across).at
 const start=perceive(transferParty(floor(),map,{a:hallWallAt,b:room6At}).to)
 const peeked=perceive(breakWall(start,'a',wallAt,'peek').state)
 const brief=(audience,origin='a')=>({
  id:'peek-split',mode:'surprise',prompt:'Viewing hole',outcome:'Aki punches a viewing hole.',
  important:true,canAct:false,approved:true,fromRevision:1,
  views:[{id:'p-'+audience,audience,origin,effect:'moment',direction:'pocket',line:'Someone is inside.',stopAt:'Next player decision'}]
 })
 const take=planEvent(peeked,brief('a','a'),{state:start,revision:1}).takes[0]
 assert.equal(take.pocket.subject.kind,'wall')
 assert.equal(take.opening.tiles[across].kind,'fog')
 assert.equal(take.board.tiles[across].kind,'floor')
 assert.equal(take.board.tiles[otherRoom1].kind,'fog')
 assert.equal(take.board.tiles[wallAt].solid,true)
 assert.equal(take.board.tiles[wallAt].damage,'peek')
 assert.throws(()=>planEvent(peeked,brief('b','a'),{state:start,revision:1}),/Origin (outside permitted sight|moved or changed visibility)/)
 const concealed=planEvent(peeked,brief('b','b'),{state:start,revision:1}).takes[0]
 assert.equal(concealed.pocket.subject.kind,'portrait')
 assert.equal(concealed.board.tiles[wallAt].kind,'fog')
 assert.equal(concealed.board.tiles[across].kind,'fog')
})

test('Detail moments and 2.5D furnishings match lamp state, removed books, shelf covers and sinks',async()=>{
 const {createCanvas}=await import('@napi-rs/canvas').catch(()=>createRequire(process.execPath)('@napi-rs/canvas'))
 const base=perceive(floor())
 const lamp=base.objects.find(o=>o.kind==='lamp' && base.tiles[o.at]?.room===0)
 const offState=structuredClone(base)
 offState.objects[lamp.id].off=true
 const lampTake=planEvent(offState,{
  id:'lamp-off',mode:'surprise',prompt:'Switch lamp',outcome:'The hallway lamp goes dark.',
  important:true,canAct:false,approved:true,fromRevision:1,
  views:[{id:'a',audience:'a',origin:'a',effect:'moment',direction:'pocket',line:'Stay sharp.',stopAt:'Next'}]
 },{state:base,revision:1}).takes[0]
 assert.equal(lampTake.pocket.subject.kind,'detail')
 const drawLamp=eventPainter(lampTake,createCanvas)
 const litPng=drawLamp(0).toBuffer('image/png')
 const darkPng=drawLamp(lampTake.frames-1).toBuffer('image/png')
 assert.ok(!litPng.equals(darkPng))

 const shelf=base.objects.find(o=>o.kind==='shelf' && o.count===3)
 assert.ok(shelf)
 const shelfRoom=base.tiles[shelf.at].room
 let shelfBefore=structuredClone(base)
 reveal(shelfBefore,shelfRoom)
 const adjFloor=[-1,1,-shelfBefore.width,shelfBefore.width].map(d=>shelf.at+d).find(k=>shelfBefore.tiles[k]?.room===shelfRoom && shelfBefore.tiles[k].kind==='floor' && !shelfBefore.tiles[k].solid)
 shelfBefore.cast.a.at=adjFloor
 shelfBefore=perceive(shelfBefore)
 const hallFloor=[-1,1,-shelfBefore.width,shelfBefore.width].map(d=>adjFloor+d).find(k=>shelfBefore.tiles[k]?.room===shelfRoom && shelfBefore.tiles[k].kind==='floor' && !shelfBefore.tiles[k].solid && k!==adjFloor)
 const afterBook=structuredClone(shelfBefore)
 const removed=afterBook.objects[shelf.id].contents.pop()
 afterBook.objects[shelf.id].count=2
 afterBook.objects.push({id:afterBook.objects.length,uid:++afterBook.sequence,kind:'book',cover:removed.cover,at:hallFloor,count:1})
 const bookTake=planEvent(afterBook,{
  id:'book-drop',mode:'surprise',prompt:'Drop book',outcome:'One book drops from the shelf.',
  important:true,canAct:false,approved:true,fromRevision:1,
  views:[{id:'a',audience:'a',origin:'a',effect:'moment',direction:'pocket',stopAt:'Next'}]
 },{state:shelfBefore,revision:1}).takes[0]
 assert.equal(bookTake.pocket.subject.kind,'detail')
 const boardShelf=bookTake.board.objects.find(o=>o.id===shelf.id)
 assert.equal(boardShelf.count,2)
 assert.equal(boardShelf.covers.length,2)
 assert.ok(bookTake.board.objects.some(o=>o.kind==='book' && o.at===hallFloor))

 const crateTake=structuredClone(bookTake)
 crateTake.board=structuredClone(bookTake.board)
 crateTake.board.objects=crateTake.board.objects.map(o=>o.kind==='book'?{...o,kind:'crate'}:o)
 const bookPng=spatial(bookTake,createCanvas)(5).toBuffer('image/png')
 const cratePng=spatial(crateTake,createCanvas)(5).toBuffer('image/png')
 assert.ok(!bookPng.equals(cratePng))

 const sinkTake=structuredClone(bookTake)
 sinkTake.board=structuredClone(bookTake.board)
 sinkTake.board.objects=sinkTake.board.objects.map(o=>o.kind==='book'?{...o,kind:'sink'}:o)
 const sinkPng=spatial(sinkTake,createCanvas)(5).toBuffer('image/png')
 assert.ok(!sinkPng.equals(cratePng))
})

test('Timing monotonicity, preview marks and camera framing bounds stay valid',()=>{
 const {before,doorAt}=clinicSplit()
 const after=perceive(door(before,doorAt))
 const {before:cBefore,restored:cAfter,brief:cBrief}=continuity()
 const run=(state,opening,opts)=>planEvent(state,{
  id:'bounds',mode:'surprise',prompt:'Check',outcome:'Check',important:true,canAct:false,approved:true,fromRevision:1,
  views:[{id:'v',audience:'a',origin:'a',effect:'moment',direction:'pocket',stopAt:'Next',...opts}]
 },{state:opening,revision:1}).takes[0]
 for(const line of ['','Stay behind me.','A'.repeat(64)]){
  const q=run(after,before,{line,quick:true})
  const b=run(after,before,{line,pace:'brisk'})
  const s=run(after,before,{line,pace:'standard'})
  const l=run(after,before,{line,pace:'linger'})
  assert.ok(q.frames<b.frames && b.frames<s.frames && s.frames<l.frames)
  for(const take of [q,b,s,l]){
   assert.ok(take.pocket.release>10)
   const raw=[0,Math.floor(take.pocket.lead/2),...[-4,1,10,22,42,65].map(n=>take.pocket.lead+n)]
   const marks=raw.filter(f=>f>=0 && f<take.frames)
   if(!marks.includes(take.frames-1))marks.push(take.frames-1)
   assert.ok(marks.length>=3 && marks.at(-1)===take.frames-1)
   assert.equal(new Set(marks).size,marks.length)
   assert.ok(marks.every(f=>f>=0 && f<take.frames))
  }
 }
 const cTake=planEvent(cAfter,{...cBrief,views:[{...cBrief.views[0],effect:'moment',exterior:undefined,line:'Go. I can hold them.'}]},{state:cBefore,revision:1}).takes[0]
 const dTake=run(after,before,{line:'Stay behind me.',pace:'standard'})
 for(const take of [cTake,dTake]){
  const {lead,release,subject}=take.pocket
  const projectAt=(f)=>{
   const pre=f<lead,progress=f/lead,age=f-lead
   const t=pre?-12+12*progress:age<10?age:10+(29*(age-10))/(release-10)
   const shot=releaseCamera(t)
   shot.az+=46-(((take.opening??take.board).cast[take.pocket.source]?.face??0)*180)/Math.PI
   if(pre){shot.scale*=1+0.22*Math.sin(progress*Math.PI);shot.center[2]=0.85}
   return lens(directMoment(shot,subject,f))
  }
  const mid=projectAt(Math.floor(lead/2))
  for(const z of [0,0.8]){
   const [u,v]=mid(0,0,z)
   assert.ok(u>=20 && u<=380 && v>=20 && v<=198,`speaker clipped at f=${Math.floor(lead/2)}: (${u},${v})`)
  }
  for(const f of [lead,take.frames-1]){
   const p=projectAt(f)
   for(const z of [0,2.48]){
    const [u,v]=p(subject.x,subject.z,z)
    assert.ok(u>=10 && u<=390 && v>=0 && v<=225,`target clipped at f=${f}: (${u},${v})`)
   }
  }
  const a=(subject.az*Math.PI)/180
  const depth=-subject.x*Math.sin(a)-subject.z*Math.cos(a)
  const side=Math.abs(-subject.x*Math.cos(a)+subject.z*Math.sin(a))
  if(depth>0.15) assert.ok(side>=0.45,`speaker occludes target: depth=${depth}, side=${side}`)
 }
})
