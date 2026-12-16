import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync} from 'node:fs'
import {server} from '../serve.mjs'
import {renderTake} from '../host/cinema.mjs'
import {interior} from '../arena/locations.mjs'
import {floor} from '../arena/fight.mjs'
import {transferParty} from '../arena/world.mjs'
import {reveal} from '../arena/court.mjs'
import {perceive} from '../arena/seats.mjs'
import {arrival} from '../arena/session.mjs'

const {chromium}=await import('playwright').catch(()=>createRequire(process.execPath)('playwright'))
const rendered=[]
const app=server({
 render:async(plan,signal,progress)=>{
  const result=await renderTake(plan,signal,progress)
  if(plan.id==='a' && plan.pocket?.subject?.kind==='door')rendered.push({plan,board:result.board})
  return result
 }
})
const bind=async s=>{
 await new Promise(r=>s.listen(0,'127.0.0.1',r))
 return 'http://127.0.0.1:'+s.address().port
}
const url=await bind(app),origin=await bind(app.players.listener)
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(8500)
 await page.goto(url)
 await page.waitForSelector('#hold:not([disabled])')
 await page.click('#hold')
 await page.click('#cinema')
 const studio=page.locator('#screening')
 page.on('response',async r=>{
   if(r.url().endsWith('/api/table/cinema') && !r.ok())console.log('Cinema response',r.status(),await r.text().catch(()=>'')) 
 })
 await studio.getByLabel('Approved outcome').fill('The decision is made. Hold on the speaker.')
 await studio.getByLabel('Spoken line').fill('Tell them we made it.')
 await studio.getByRole('checkbox',{name:'Avery'}).check()
 await studio.getByLabel('Major event').check()
 await studio.getByText('Direct Pocket scene').click()
 await studio.getByText('Revise direction').waitFor({timeout:45000}).catch(async e=>{
   console.log(await studio.locator('[role=status]').textContent(),errors)
   throw e
 })
 await studio.getByText('Revise direction').click()
 assert.equal(await studio.getByLabel('Spoken line').inputValue(),'Tell them we made it.')
 assert.ok(await studio.getByRole('checkbox',{name:'Avery'}).isChecked())
 assert.ok(!await studio.getByLabel('Major event').isChecked())
 await studio.getByLabel('Pacing').selectOption('linger')
 await studio.getByLabel('Major event').check()
 await studio.getByText('Direct Pocket scene').click()
 await studio.getByText('Narrate and release views').waitFor()
 page.once('dialog',d=>d.accept())
 await studio.getByText('Narrate and release views').click()
 await studio.getByText(/Use Hold views/).waitFor()
 await studio.getByRole('button',{name:'Close'}).click()
 console.log('Chrome passed: direct private insert, revise pacing, reconfirmation and narration while rendering')

 rendered.length=0
 const map=interior({type:'clinic',id:'qa-moment-clinic',name:'Harbor Clinic'})
 const doorTile=map.tiles.find(t=>t.kind==='door' && t.leads===1 && t.solid)
 const doorAt=doorTile.at
 const hallAt=[-1,1,-map.width,map.width].map(d=>doorAt+d).find(k=>map.tiles[k]?.room===0 && !map.tiles[k].solid)
 reveal(map,6)
 const room6At=map.tiles.find(t=>t.room===6 && t.kind==='floor' && !map.objects.some(o=>o.at===t.at)).at
 const before=perceive(transferParty(floor(),map,{a:hallAt,b:room6At}).to)
 const room1Cell=doorAt+(doorAt-hallAt)
 assert.equal(before.tiles[room1Cell].room,1)

 const posts=[]
 const dm=await browser.newPage({viewport:{width:1440,height:900}})
 dm.setDefaultTimeout(8500)
 dm.on('pageerror',e=>errors.push(e.message))
 dm.on('request',r=>{if(r.url()===url+'/api/table')posts.push(r.postDataJSON().state)})
 await dm.goto(url)
 await dm.waitForSelector('#hold:not([disabled])')
 await dm.evaluate(async current=>{
  const {save}=await import('/arena/session.mjs')
  await save('current',{version:1,current,past:[],future:[],curtain:false})
 },arrival(before))
 await dm.reload()
 await dm.waitForSelector('#hold:not([disabled])')
 assert.deepEqual(posts.at(-1).sees.a,[0])
 assert.deepEqual(posts.at(-1).sees.b,[6])

 const openGuest=async id=>{
  const ctx=await browser.newContext({viewport:{width:390,height:820}})
  const p=await ctx.newPage()
  p.setDefaultTimeout(8500)
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(origin+app.players.issue(id,'view').path)
  return {ctx,p}
 }
 const [guestA,guestB,stage]=[await openGuest('a'),await openGuest('b'),await browser.newPage()]
 stage.setDefaultTimeout(8500)
 stage.on('pageerror',e=>errors.push(e.message))
 await stage.goto(url+'/#stage')
 const witness=guestA.p,concealed=guestB.p
 await witness.waitForFunction(()=>document.title.includes('Aki'))
 await concealed.waitForFunction(()=>document.title.includes('Avery'))

 await dm.click('#hold')
 await witness.waitForSelector('#holding')
 await concealed.waitForSelector('#holding')

 const board=await dm.locator('#board').boundingBox()
 await dm.mouse.click(board.x+((doorAt%before.width)+0.5)*board.width/before.width,board.y+(Math.floor(doorAt/before.width)+0.5)*board.height/before.height)
 await dm.getByRole('button',{name:'Open door',exact:true}).click()
 await dm.waitForSelector('#hold:not([disabled])')
 assert.equal(posts.at(-1).tiles[doorAt].solid,false)
 assert.ok(await witness.locator('#holding').isVisible())
 assert.ok(await concealed.locator('#holding').isVisible())

 await dm.click('#cinema')
 const dmStudio=dm.locator('#screening')
 await dmStudio.getByLabel('Approved outcome').fill('Aki opens the clinic door.')
 await dmStudio.getByLabel('Spoken line').fill('Stay behind me.')
 assert.equal(await dmStudio.getByLabel('Direction').inputValue(),'moment')
 await dmStudio.getByLabel('Use the held opening for a visible change').check()

 await dmStudio.getByRole('checkbox',{name:'Avery'}).check()
 await dmStudio.getByLabel('Major event').check()
 await dmStudio.getByText('Direct Pocket scene').click()
 await dmStudio.locator('[role=status]').filter({hasText:/Origin (outside permitted sight|moved or changed visibility)/}).waitFor()
 assert.equal(rendered.length,0)
 await dmStudio.getByRole('button',{name:'Current',exact:true}).click()
 assert.ok(!await dmStudio.getByLabel('Major event').isChecked())

 await dmStudio.getByRole('checkbox',{name:'Avery'}).uncheck()
 await dmStudio.getByRole('checkbox',{name:'Aki'}).check()
 await dmStudio.getByLabel('Major event').check()
 rendered.length=0
 await dmStudio.getByText('Direct Pocket scene').click()
 await dmStudio.getByText('Revise direction').waitFor({timeout:45000})
 assert.equal(rendered.length,1)
 const first=rendered.reduce((a,b)=>b.plan.frames>a.plan.frames?b:a)
 assert.equal(first.plan.id,'a')
 assert.equal(first.plan.pocket.subject.kind,'door')
 assert.equal(first.plan.opening.tiles[doorAt].solid,true)
 assert.equal(first.plan.board.tiles[doorAt].solid,false)
 assert.equal(first.plan.opening.tiles[room1Cell].kind,'fog')
 assert.equal(first.plan.board.tiles[room1Cell].kind,'floor')
 assert.ok(!JSON.stringify(first.plan).includes('Avery'))
 assert.ok(!JSON.stringify(first.plan).includes(before.rooms[6].name))
 mkdirSync('local/cinema',{recursive:true})
 writeFileSync('local/cinema/moment-door-initial.png',Buffer.from(first.board,'base64'))

 rendered.length=0
 await dmStudio.getByText('Revise direction').click()
 assert.equal(await dmStudio.getByLabel('Spoken line').inputValue(),'Stay behind me.')
 assert.ok(await dmStudio.getByRole('checkbox',{name:'Aki'}).isChecked())
 assert.ok(!await dmStudio.getByRole('checkbox',{name:'Avery'}).isChecked())
 assert.ok(await dmStudio.getByLabel('Use the held opening for a visible change').isChecked())
 assert.ok(!await dmStudio.getByLabel('Major event').isChecked())
 await dmStudio.getByLabel('Pacing').selectOption('brisk')
 await dmStudio.getByLabel('Major event').check()
 await dmStudio.getByText('Direct Pocket scene').click()
 await dmStudio.getByRole('button',{name:'Preview',exact:true}).waitFor({timeout:45000})
 assert.ok(rendered.length>=1)
 const second=rendered.reduce((a,b)=>b.plan.frames>a.plan.frames?b:a)
 assert.ok(second.plan.frames<first.plan.frames)
 assert.equal(second.plan.pocket.subject.kind,'door')
 assert.equal(second.plan.opening.tiles[doorAt].solid,true)
 assert.equal(second.plan.board.tiles[doorAt].solid,false)
 writeFileSync('local/cinema/moment-door-revised.png',Buffer.from(second.board,'base64'))

 await dmStudio.getByRole('button',{name:'Preview',exact:true}).click()
 await dm.bringToFront()
 await dmStudio.locator('video').evaluate(v=>{v.muted=true;v.playbackRate=3;v.play().catch(()=>{})})
 await dmStudio.getByText('Reviewed',{exact:true}).waitFor({timeout:20000})
 const play=dmStudio.getByRole('button',{name:'Play for witnesses',exact:true})
 assert.ok(await play.isEnabled())
 assert.equal(await dmStudio.getByLabel('Shared Discord stage').inputValue(),'')
 await play.click()

 await witness.waitForSelector('video')
 assert.equal(await concealed.locator('video').count(),0)
 assert.ok(await concealed.locator('#holding').isVisible())
 const leakStatus=await concealed.evaluate(async()=>((await fetch('/api/seat/cinema?as=a&token=test')).status))
 assert.equal(leakStatus,403)
 assert.equal(await stage.locator('video').count(),0)

 await dmStudio.getByRole('button',{name:'Skip and release',exact:true}).click()
 await witness.waitForSelector('#holding',{state:'hidden'})
 await concealed.waitForSelector('#holding',{state:'hidden'})
 await witness.waitForSelector('video',{state:'detached'})
 const latest=posts.at(-1)
 assert.equal(latest.tiles[doorAt].solid,false)
 assert.ok(latest.shown.includes(1))
 assert.ok(latest.sees.a.includes(1))
 assert.deepEqual(latest.sees.b,[6])

 await dm.reload()
 await dm.waitForFunction(()=>document.querySelector('#saved').textContent==='Restored')
 await dm.waitForSelector('#hold:not([disabled])')
 const reloaded=posts.at(-1)
 assert.equal(reloaded.placeId,'qa-moment-clinic')
 assert.equal(reloaded.tiles[doorAt].solid,false)
 assert.ok(reloaded.sees.a.includes(1))
 assert.deepEqual(reloaded.sees.b,[6])
 await guestA.ctx.close()
 await guestB.ctx.close()
 assert.deepEqual(errors,[])
 console.log('Chrome passed: two-audience door change, concealed side rejected and isolated, revise brisk, release and reload verified')
}finally{await browser.close();app.close()}
