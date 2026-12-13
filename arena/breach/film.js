// Rehearsal VI. Room poses use the original animation clock. Shot lengths,
// gesture holds, the camera path and the sound mix use the edit clock.
const reveal = 3.22, reaction = split ? 4.5 : 4.15, faceoff = split ? 5.15 : 4.65
const roadCut = land - (split ? 17 : 12)/60, aftermath = land + (split ? 36 : 31)/60
function actionTime(t) {
  if (t < reveal) return t
  if (t < reaction) return mix(3.36, 3.99, (t-reveal)/(reaction-reveal))
  if (t < faceoff) return 4
  if (t < impact-0.32) return mix(4,4.08,(t-faceoff)/(impact-0.32-faceoff))
  const local = t - (split ? 1.7 : 1.1)
  return t < exit ? min(4.78,local) : local
}
function shotCamera(t) {
  const side = (x,h,s,p,yaw=0) => ({P:camera(x,0,h,1024/s,p,yaw),tilt:1})
  if (t < 0.78) return {P:camera(0,0,0,1024/34,PI/2,0), tilt:0}
  if (t < 1.55) return side(0,1,63,0.135,-0.07)
  if (t < reveal) return side(-3.03,1.15,128,0.03,-0.32)
  if (t < reaction) return side(-3.29,1.23,111,-0.028,-0.37)
  if (t < faceoff) return side(2.3,1.34,169,0.012,0.19)
  if (t < impact-1/60) return side(0,1.15,66,0.045)
  return side(2.34,1.14,116,0.015,-0.045)
}
function filmCamera(t) {
  // Street insert and the final overhead are two fixed cameras in the same block.
  if (t >= aftermath) return lens(1.99,14.8,1.24,0,120,0.1,t,0)
  if (t >= roadCut) return lens(0.32,19,0.035,0,118.7,2.9,t,0)
  const f = (t-exit)*60*(split ? 90/126 : 1)
  const pan = ease(5,93,f)
  const yaw = -0.095 + 1.17*ease(5,99,f)
  const elevation = 0.068 + 0.38*ease(15,94,f)
  const distance = 69 + 6*ease(8,51,f) - 13*ease(53,103,f)
  return lens(yaw,distance,elevation,0,19+80*pan,52.5-34*ease(7,92,f),t,0)
}

// Reuse the actual crop and collar from Stride. Draw the jacket, boots and
// bandaged arms on their own pixel joints so he can fold and tumble.
const profile = document.createElement('canvas')
profile.width=32
profile.height=32
const head = profile.getContext('2d')
head.translate(16,16)
fieldSprite(head,avery,'Stride',PI,0,0,0,0)
const tones = fieldPalette(avery)
function notice(x,y,k,t) {
  // One blink, a recoil of a single native pixel, then an aborted guard.
  const catchBreath = t >= reaction+0.13
  const lift = t >= reaction+0.24
  setTile()
  ctx.translate(0,-10)
  fieldSprite(ctx,avery,'Stride',PI,now*1000,0,1,0)
  if (t>=reaction+0.07 && !catchBreath) {
    ctx.fillStyle=tones.f
    ctx.fillRect(-4,-2,1,1)
  }
  if(lift) {
    const h=t<reaction+0.31 ? 0 : -2
    bones.seg(-2,4,-7,h+2,tones.i,4)
    bones.seg(-2,4,-7,h+2,tones.j,2)
    bones.R(-9,h,4,4,tones.i)
    bones.R(-8,h+1,2,2,tones.m)
    bones.R(-8,h+3,2,1,tones.a)
  }
  placeTile(x+(catchBreath?k:0),y-(lift && t<faceoff?k:0),k)
}
function body(x,y,s,bend,pose,angle) {
  setTile()
  const k = s*1.76/21
  const limb = (x,y,u,v,w,col) => {
    bones.seg(x,y,u,v,tones.i,w+2)
    bones.seg(x,y,u,v,tones[col],w)
  }
  const down = pose === 'down', tuck = pose === 'tuck'
  const ax=R(2*bend), ay= -1
  const hipX = R(1+2.5*bend)
  const knee = down ? -1 : tuck ? -4 : -2
  const ankle = down ? 1 : tuck ? -1 : -3
  for (const d of [-1,1]) {
    const ex = d<0 ? ankle : down ? 3 : 4
    const ky = 4 + (tuck && d<0 ? -2 : 0)
    const ey = 8 - (d<0 && !down ? 2 : 0)
    limb(hipX,2,knee+(d+1)*2,ky,2,'p')
    limb(knee+(d+1)*2,ky,ex,ey,2,'p')
    bones.R(ex-2,ey,4,2,tones.i)
    bones.R(ex-2,ey+1,3,1,tones.b)
  }
  limb(ax,ay,hipX,2,5,'j')
  bones.seg(ax-2,ay,hipX-2,3,tones.u,1)
  bones.R(hipX-1,3,4,1,tones.a)
  limb(ax,-1,-4,down ? -2 : -3,2,'j')
  bones.R(-6,down ? -3 : -5,3,2,tones.m)
  ctx.drawImage(profile,9,4,15,13, -7 - R(2*bend),-12,15,13)
  const elbow = down ? 4 : tuck ? 5 : 2
  const handX = down ? 5 : tuck ? 3 : -3
  const handY = down ? 3 : tuck ? 0 : 2
  limb(ax,ay,elbow,1,2,'j')
  limb(elbow,1,handX,handY,2,'u')
  bones.R(handX-1,handY-1,3,3,tones.i)
  bones.R(handX-1,handY,3,2,tones.m)
  bones.R(handX-1,handY-1,3,1,tones.a)
  placeTile(x,y,k,angle,0)
}
function struck(x,y,s,r,fly) {
  body(x+0.04*s, y-s*(0.91+fly*0.41), s, r, 'tuck', -0.18*r-0.8*fly)
}
function flightPose(x,y,s,d) {
  const part = d<24 ? d/24 : d<68 ? (d-40)/28 : (d-85)/35
  const turn = d<24 ? -1.05-0.28*part : d<68 ? -1.36-1.6*part : -3.65-part*1.16
  body(x,y,s,0.45+0.5*sin(part*PI),d<24 || part<0.48 ? 'tuck' : 'fall',turn)
}
function grounded(x,y,s,age) {
  if (age < 0.74) return
  oval(x,y+0.14*s,1.1*s,0.42*s,'#110e1f')
  body(x,y,s,0,'down',PI/2-0.12)
  for (let j=0;j<19;j++) {
    const a = j*2.41, d=1.1+rand(j)*1.2
    const size = s*(0.025+rand(j+1)*0.09)
    rect(x+cos(a)*s*d,y+sin(a)*s*d*0.66,size,size*0.53,j%3?'#554256':'#b3786c')
  }
}
function pressure(P,age) {
  const [x,y] = P(shield?2.48:2.77,0,0.98)
  const q = clamp((age-5/60)/0.27)
  if (shield) {
    spray(x,y,490,age-5/60,cyan,55)
    return
  }
  c.save()
  c.globalAlpha=1-q
  for (let i=0;i<44;i++) {
    const a=i*2.4, d=(44+rand(i+7)*140)*(0.52+q*1.4)
    const u=x+cos(a)*d, v=y+sin(a)*d
    poly([u,v,u+cos(a)*d*0.64,v+sin(a)*d*0.64,u-3,v+2],i%2?white:gold)
  }
  oval(x,y,19+q*75,42+q*236,'#fff4bd',3)
  glow(x,y,48,'#ffbc69be')
  c.restore()
  if (time<release) return
  const dt=time-release
  c.save()
  c.globalAlpha=1-ease(0.045,0.17,dt)
  for(let j=0;j<50;j++){
    const w=rand(j+23)*340
    const v=y+(rand(j)-0.5)*173
    const u=x+rand(j+3)*215+dt*1500
    poly([u,v,u+w,v-0.18*w,u+0.22*w,v+rand(j+9)*4],j%4?'#ffe9be':'#9ffff6')
  }
  c.restore()
}
function atmosphere(t, amount) {
  if (!amount) return
  c.save()
  c.globalAlpha=amount
  const g=c.createRadialGradient(320,168,85,320,168,366)
  g.addColorStop(0,'#0e0c2100')
  g.addColorStop(1,'#08051d91')
  c.fillStyle=g
  c.fillRect(0,0,640,360)
  if (t < impact && t>0.78) {
    for(let j=0;j<63;j++){
      const x=(rand(j)*696+t*(7+rand(j+8)*12))%685
      const y=(rand(j+4)*520+520-t*(8+rand(j+7)*22))%450
      rect(x,y,j%3?1:3,j%3?1:2,j%4?'#ffd58a99':'#fff1cecc')
    }
  }
  rect(0,0,640,19,'#090818')
  rect(0,341,640,19,'#090818')
  c.restore()
}
function filmFrame(t) {
  if (split && !shield && tower && t>=exit) return witnessFrame(t)
  if (split && !shield && !tower && t>=reverseCut) return lookBack(t)
  if (t<exit || shield || tower) {
    stage(actionTime(t))
    if (t>=reveal && t<reaction) {
      const [x,y,s]=shotCamera(t).P(-3,0)
      for (let j=0;j<38;j++) {
        const f = (t-reveal+rand(j)*0.81)%1
        const u = x+(rand(104+j)-0.5)*s*3.8
        rect(u,y-f*s*2.6,2+rand(j)*3,2,j%3?'#e84253':'#ffae78')
      }
    }
    if(t>=reaction && t<faceoff) {
      const k = 1-ease(reaction,reaction+0.44,t)
      glow(202,186,240,'#fe36482b')
      c.save()
      c.globalAlpha=k
      poly([0,193,401,212,0,222],'#ff555561')
      c.restore()
    }
    atmosphere(t,ease(0.49,0.77,t)*(1-ease(exit+0.1,exit+0.88,t)))
    return
  }
  flight(t)
  setPieces(t)
  atmosphere(t,1)
  if (t>end-0.44) {
    c.globalAlpha=ease(end-0.44,end,t)
    rect(0,0,640,360,'#000')
  }
}

function streetObjects(cam) {
  // Pavement lamps, railings and a parked compact car share the impact camera's
  // projection, giving the empty road human-scale landmarks.
  const p=cam.project
  function post(x,z,h) {
    const a=p(x,z,0), b=p(x,z,h)
    if(a[2]<1 || !visible(b,0.3)) return
    const s=a[3]
    line(a[0],a[1],b[0],b[1],ink,s*0.12)
    line(a[0]-1,a[1],b[0]-1,b[1],'#ad7686',s*0.028)
    if (h<2) return
    const v=p(x,z+0.8,h+0.24)
    line(b[0],b[1],v[0],v[1],ink,s*0.12)
    rect(v[0]-s*0.26,v[1],s*0.52,s*0.13,white)
    glow(v[0],v[1],s*1.2,'#ffab4677')
  }
  for(const x of [108,114,125,132]) post(x,-3.6,5.4)
  for(let x=108;x<132;x+=1.6) {
    if(x>115 && x<125) continue
    post(x,-3.2,0.9)
    for(const h of [0.45,0.87]) {
      const a=p(x,-3.2,h), b=p(x+1.6,-3.2,h)
      if(visible(a)) line(...a.slice(0,2),...b.slice(0,2),'#cb9484',a[3]*0.055)
    }
  }
  const car=(x,z,tone)=>{
    if(!visible(p(x,z,1),0.25)) return
    const v=(a,b,h)=>p(x+a,z+b,h)
    function slab(a,b,h,k,r,base,top,side) {
      const tl=v(-r,-b,k),tr=v(r,-b,k),bl=v(-r,b,k),br=v(r,b,k)
      face([v(-a,b,h),v(a,b,h),br,bl],base)
      face([v(a,-b,h),tr,br,v(a,b,h)],side)
      face([tl,tr,br,bl],top)
    }
    face([v(-2.2,-1,0),v(2.1,-1,0),v(2.6,1.36,0),v(-2,1.36,0)],'#120e26ab')
    slab(2,0.83,0.15,0.84,1.93,tone,'#ce9c8a',ink)
    slab(1.36,0.73,0.84,1.43,0.91,'#252139','#b07f80','#544766')
    const a=v(0,0.74,0.82),b=v(0,0.74,1.42)
    line(a[0],a[1],b[0],b[1],ink,a[3]*0.14)
    path([v(-1.8,0.84,0.74),v(1.87,0.84,0.74)],'#cc8881',1)
    for(const d of [-0.1,1.18]) {
      path([v(d,0.84,0.73),v(d,0.84,0.25)],'#342136',1)
      path([v(d-0.3,0.84,0.62),v(d-0.1,0.84,0.62)],white,1)
    }
    for(const d of [-1,1]) {
      const [u,w,s,q]=v(1.34*d,0.85,0.31)
      oval(u,w,q*0.32,q*0.32,ink)
      oval(u,w,q*0.18,q*0.18,'#8f7980')
      const headlight=v(2,d*0.61,0.68)
      rect(headlight[0]-1,headlight[1],q*0.16,q*0.12,gold)
    }
  }
  car(111,-2.05,'#76515c')
  car(128,-2.05,'#546382')
}
function setPieces(t) {
  const cam=filmCamera(t)
  if (t<roadCut) {
    // Chips and glass have their own ballistic arcs. Do not draw over the
    // foreground tower or on the far side of a solid wall.
    for (const [x,entry] of strikes) {
      const age=t-atWall(x)
      if(age<0 || age>0.94) continue
      for (let j=0;j<68;j++) {
        const a=j*2.4
        const spread=(0.3+rand(j+7))*15*age
        const pos=cam.project(x+(entry?-1:1)*(0.4+age*(3+rand(j+20)*17)),
          1.82+spread*cos(a), heightAt(x)+spread*sin(a)-17*age*age)
        if(!visible(pos)||mapID[F(pos[1])*W+F(pos[0])]===5) continue
        const [u,v,,s]=pos
        c.save()
        c.translate(u,v)
        c.rotate(a+age*8)
        const d=(0.09+rand(j+12)**4*0.6)*s
        c.globalAlpha=1-ease(0.55,0.94,age)
        poly([-d,-d*0.4,d,0,-0.6*d,0.58*d],j%3?'#211e36':'#ffc679')
        line(-d,-d*0.4,d,0,j%3?'#db9383':white,0.7)
        c.restore()
      }
    }
    return
  }
  const age=t-land
  if(t<aftermath) {
    const [x,y,,s] = cam.project(120,0,0)
    if(age<0) return
    // A raking front of asphalt. The tall dust column collapses across the
    // street while a second line of debris rolls along the ground.
    for(let i=0;i<59;i++){
      const a=rand(i+3)*2-1, progress=1-(1-clamp(age/0.64))**3
      const height=1+rand(i+21)*8*(1-abs(a))
      const u=x+a*progress*s*14
      const v=y-s*height*progress*(1-0.86*age)
      const r=s*(0.34+rand(i+77)*1.87)*progress
      plume(u,v,r,i,age<0.056,age)
    }
    for (let i=0;i<62;i++) {
      const f=rand(i+6)*2-1
      const u=x+age*s*f*39
      const v=y-(age*(7+rand(i+81)*31)-age*age*49)*s
      if(v>y+30)continue
      const d=(0.1+rand(i)*0.42)*s
      poly([u-d,v,u+d,v-d*0.42,u+d*0.4,v+d*0.6],i%4?ink:'#d59879')
    }
  } else {
    // The first overhead frame is dust. Find the white hair as it clears.
    for(let j=0;j<58;j++) {
      const a=j*2.4, progress=clamp((age-0.5)/0.97)
      const d=(0.14+rand(j+97))*118+progress*236
      c.save()
      c.globalAlpha=1-ease(0.6,1.5+0.4*rand(j+15),age)
      plume(320+d*cos(a),173+d*sin(a)*0.74,32+rand(j+5)*52,j,false,age*0.42)
      c.restore()
    }
    for(let j=0;j<86;j++) {
      const dt=age-0.6-rand(j)*0.7
      if(dt<0 || dt>0.87)continue
      const u=rand(j+42)*640+dt*28, v=rand(j+72)*284+dt*dt*125
      c.save()
      c.globalAlpha=sin(PI*dt/0.87)
      rect(u,v,rand(j+11)*3+1,2,j%3?'#dba683':'#fff0ab')
      c.restore()
    }
  }
}

// Show the building absorbing the hit. Narrow groups of glazing catch light,
// break away from the corner and fall on the street side of the wall.
function glass(cam, x, age) {
  const h=heightAt(x)
  for(let i=0;i<42;i++){
    const col=i%7, row=F(i/7)
    const delay=0.016*col+0.023*abs(row-2)+rand(i+50)*0.035
    const dt=age-delay
    if(dt<0 || dt>0.82)continue
    const cx=x+0.83+col*1.78
    const cy=3.6*(F(h/3.6)+0.5)+3.6*(row-2)
    const p=cam.project(cx,1.56,cy)
    if(dt<0.09 && visible(p,0.2)){
      const at=(a,b)=>cam.project(cx+a,1.58,cy+b)
      face([at(-0.65,1.12),at(0.65,1.12),at(0.65,-1.12),at(-0.65,-1.12)],
        (i+col)%3?'#fff7d29e':'#b2fff9c9')
    }
    if(rand(i+741)>0.72 || row===5)continue
    const travel=dt*(3+12*rand(i+127))
    const shard=cam.project(cx+travel*0.66,1.62+travel,cy+dt*(6*rand(i)-2)-dt*dt*19)
    if(!visible(shard,0.18)) continue
    const [u,v,,s]=shard
    c.save()
    c.globalAlpha=1-ease(0.32,0.82,dt)
    c.translate(u,v)
    c.rotate(dt*(4+i%8))
    const r=s*(0.28+rand(13+i)*0.54)
    poly([-r,-r*0.75,r*0.4,-r,r*0.75,r*0.98,-r*0.1,r],sin(dt*24+i)>0.35?'#ffebac':'#1c1b36')
    line(-r,-r*0.75,r*0.4,-r,white,0.85)
    c.restore()
  }
}
