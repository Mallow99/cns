import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import '../host/breach.mjs'
const { chromium } = await import('playwright').catch(() => createRequire(process.execPath)('playwright'))
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage({ viewport: { width: 1320, height: 920 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('request', (r) => {
  if (!r.url().startsWith('file:')) errors.push(r.url())
})
try {
  const comparison = process.argv.includes('--compare')
  const fifth = process.argv.includes('--steady')
  const sixth = process.argv.includes('--cinematic')
  const seventh = process.argv.includes('--perspectives')
  await page.goto(pathToFileURL(seventh ? 'CNS-Breach-07.html' : sixth ? 'CNS-Breach-06.html' : fifth ? 'CNS-Breach-05.html' : comparison ? 'CNS-Breach-04.html' : 'CNS-Breach-03.html').href)
  const report = await page.evaluate(() => {
    const check = (ok, msg) => {
      if (!ok) throw Error(msg)
    }
    function frameAt(t, w = false, block = false) {
      shield = block
      tower = w
      jump(t)
      return canvas.toDataURL()
    }
    frameAt(1.5)
    const { P } = roomCamera(1.5)
    const student = P(3, 0),
      healer = P(-0.86, 2)
    check(healer[2] > student[2] && healer[1] > student[1], 'Incorrect scale')
    check(blocking(4.31).bx === -3 && blocking(4.37).bx > 1, 'Dash')
    check(frameAt(impact) !== frameAt(impact+0.05), 'Impact drawing')
    for (const f of [0, 60, 136, 174, 197, 254, 263, 264, 271, 284, 287, 288, 365, 537,
      ...(cinema ? [330,336,341,343,350,351,380,405,429,439,441,471,472,575] : []),
      ...(split ? [366,376,382,386,387,390,461,497,513,580,672,719,759,760,843,900,960] : [])]) {
      const t = f / 60
      const main = frameAt(t)
      check((main === frameAt(t, true)) === t < exit, 'Perspective ' + f)
      check(frameAt(t) === main, 'Rewind ' + f)
      check(frameAt(t, true, true) === frameAt(t, false, true), 'Shield split ' + f)
    }
    const hidden = []
    frameAt(0)
    if (cinema) {
      check(frameAt(reaction+0.04) !== frameAt(reaction+0.4),'Guard')
      check(frameAt(impact) !== frameAt(release),'Release')
      const peaks=[]
      for (let f=Math.round(exit*60);f<Math.round(roadCut*60);f++) {
        const t=f/60
        const x=distanceAt(t)
        const cam=filmCamera(t)
        check(cam.bank===0 && cam.ox===320 && cam.oy===180,'City camera shake')
        if ((x>=24&&x<40)||(x>=68&&x<85)) continue
        const [u,v,,s]=cam.project(x,0,heightAt(x))
        c.save()
        c.clearRect(0,0,640,360)
        c.imageSmoothingEnabled=false
        flightPose(320,180,s,x)
        const data=c.getImageData(280,140,80,80).data
        c.restore()
        const xs=[],ys=[]
        for(let i=3;i<data.length;i+=4) if(data[i]>128) {
          xs.push((i>>2)%80)
          ys.push(Math.floor(i/320))
        }
        const span=Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))+1
        check(span>=6 && span<=17,'Skyline silhouette '+span+' at '+f)
        peaks.push(span)
        check(u>60 && u<580 && v>60 && v<300,'Framing at '+f)
      }
      console.log('Projected silhouette',Math.min(...peaks),Math.max(...peaks))
      for (const [d] of strikes) check(Math.abs(distanceAt(atWall(d))-d)<1e-5, 'Wall timing '+d)
      for (const d of [0,40,85]) {
        const t=atWall(d)+1/60,x=distanceAt(t)
        frameAt(t)
        check(visible(filmCamera(t).project(x,0,heightAt(x)),0.08),'Missing emergence '+d)
      }
      const fixed = (a,b) => ['x','y','z','angle','pitch','bank'].every(k=>filmCamera(a)[k]===filmCamera(b)[k])
      check(fixed(roadCut,aftermath-0.01) && fixed(aftermath,end),'Moving insert')
      const samples=score(false,false)
      check(samples.slice(Math.ceil((aftermath+0.05)*44100),Math.floor((land+0.93)*44100)).every(x=>x===0),'Quiet cut')
      if (split) {
        const other = score(false,true)
        check(samples.slice(0,Math.round(exit*44100)).every((v,i)=>v===other[i]),'Audio split early')
        check(samples.length>=end*44100 && other.some((v,i)=>i>arrival*44100 && v!==0),'Ending audio')
        for (const t of [reverseCut+0.05,shoulderCut-0.05,shoulderCut+0.1,end-0.85]) {
          frameAt(t)
          const cam=backwardLens(t)
          for (const x of t<shoulderCut ? [0,40,85] : [85]) {
            const pt=cam.project(x+0.2,0,heightAt(x))
            check(visible(pt,0.6) && pt[1]>20,'Obscured damage '+t+' '+x)
          }
        }
        for(let i=0;i<=144;i++) {
          const t=riseStart+i/60
          const [x,y,s]=edgeCamera(t).P(edgeX,0)
          check(y-s*29*1.76/21>22 && y<339 && x>50 && x<590, 'Clipped curse '+t)
          check(edgePose(t).bx===edgeX,'Drifting position')
        }
        frameAt(end,true)
        const P=edgeCamera(end).P
        check(board() && !waiting() && !unlocked && edgePose(end).ax>8, 'Wrong tower ending')
        check(Math.abs(P(edgeX,0)[0]-(320+34*edgeX))<0.01 && Math.abs(P(-0.86,2)[1]-248)<0.01,'Board placement')
        frameAt(0)
      }
    } else if (steady) {
      const shot = (t) => {
        const x = distanceAt(t)
        const cam = orbit(x/120,t)
        check(cam.ox === 320 && cam.oy === 180 && cam.bank === 0, 'Unexpected camera shake')
        check(cam.x === orbit(0,t).x && cam.y === orbit(1,t).y, 'Camera follows actor speed')
        return cam.project(x,0,heightAt(x))
      }
      const launchStart = shot(exit)
      check(launchStart[0] > 50 && launchStart[0]<200, 'Window framing')
      check(shot(exit+7/60)[0] > 640, 'Avery never outruns the frame')
      check(shot(land)[1] < 240 && shot(land)[1] > 155, 'Street impact near edge')
      for (const [d] of strikes) check(Math.abs(distanceAt(atWall(d))-d)<1e-5, 'Wall timing '+d)
      for (const x of [0,40,85]) {
        const t = atWall(x)
        const p = shot(t)
        const cam = dolly(t)
        const floor = cam.project(x,0,heightAt(x)-1.8)[1]-cam.project(x,0,heightAt(x)+1.8)[1]
        const fraction = 1.76*p[3]/floor
        check(fraction > 0.43 && fraction < 0.61, 'Oversized next to windows at '+x)
        frameAt(t+1/60)
        check(visible(shot(t+1/60),0.08),'Missing exit at '+x)
      }
      for(let f=343;f<=363;f++) check(shot(f/60)[1] > shot((f-1)/60)[1]+2, 'Hanging over street')
      const settled = dolly(land+1.35), hold = dolly(land+1.91)
      check(['x','y','z','angle','pitch','bank'].every(k => settled[k]===hold[k]), 'Camera drift after landing')
    }
    const setup = [3.82, impact, 4.58, exit].map(t => frameAt(t))
    for (const blitz of comparing ? [false,true] : [false]) {
      if (comparing) {
        selectCut(blitz)
        const h = roomCamera(exit - 1/60).P(blocking(exit - 1/60).ax,0)[2]
        const p = orbit(0,exit).project(0,0,heightAt(0))
        check(Math.abs(p[3]/h - 1) < 0.1,'Scale jump at window')
        check([3.82,impact,4.58,exit].every((t,i) => setup[i] === frameAt(t)), 'Mismatched setup')
        check(visible(p,0.08),'First exterior frame obstructed')
        check(Math.round((land-exit)*60) === (blitz ? 54 : 120),'Duration')
        for (const [d] of strikes) check(Math.abs(distanceAt(atWall(d))-d)<1e-5,'Crossing '+d)
      }
      let covered = 0
      const center = steady ? Math.round(exit*60) + sweepFrame : Math.round(atWall(54.24)*60)
      for (let f = center-8; f <= center+8; f++) {
        frameAt(f / 60)
        if (mapID.every((id) => id === 5)) covered++
      }
      check(covered >= 1, 'Foreground did not fill the frame')
      hidden.push(covered)
      for (const at of [24, 68]) {
        const t = (atWall(at)+atWall(at===24 ? 40 : 85))/2
        const d = distanceAt(t)
        frameAt(t)
        check(!visible(orbit(d/120, t).project(d, 0, heightAt(d))), 'Exposed interior')
      }
      frameAt(end)
      check(waiting(),'No hold')
    }
    if(comparing) selectCut(false)
    frameAt(0)
    return { hidden, healerScale: healer[2] / student[2] }
  })
  console.log(report)
  if (seventh) {
    await page.click('#ending')
    assert(await page.evaluate(()=> time>land && time<reverseCut))
    await page.selectOption('#view',{label:'Tower'})
    await page.click('#ending')
    assert(await page.evaluate(()=>time===exit && tower && !shield))
    await page.selectOption('#view',{label:'Avery'})
  }
  if (comparison) {
    await page.click('#snap')
    await page.check('#sound')
    await page.click('#again')
    await page.waitForFunction(() => waiting() && fast, null, {timeout: 12000})
    await page.click('#chase')
    assert(await page.evaluate(() => !fast && time < impact && !playing && +seek.max === end))
  }
  await page.click('#inspect')
  assert(await page.isDisabled('#ward'))
  await page.click('#cue')
  await page.click('#ward')
  assert(await page.evaluate(() => shield && time < impact && !playing))
  await page.click('#reset')
  await page.check('#sound')
  await page.click('#go')
  await page.waitForFunction(() => waiting(), null, { timeout: 22000 })
  await page.locator('canvas').click()
  await page.selectOption('#view', { label: 'Tower' })
  assert(await page.evaluate(() => board() && !waiting() && !walk))
  await page.selectOption('#view', { label: 'Avery' })
  await page.click('#unlock')
  assert(await page.evaluate(() => unlocked && !walk))
  await page.locator('canvas').click({ position: { x: 470, y: 230 } })
  assert(await page.evaluate(() => !!walk))
  await page.click('#orbit')
  assert(await page.evaluate(() => time === exit && !tower && !shield && !unlocked && !walk))
  assert.deepEqual(errors, [])
  console.log('PASS shots, visibility, replay, sound playback, shield, hold and unlock')
} finally {
  await browser.close()
}
