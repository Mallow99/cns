// The edit forks when Avery clears the glass. Only the tower branch draws
// the room after that point. Both branches can be scrubbed in either direction.
const reverseCut = land + 2.3, shoulderCut = reverseCut + 1.8
const walkIn = exit+0.38, arrival = walkIn+2.53
const riseStart = arrival+1.89, overheadAt = riseStart+2.4
const edgeX = 7.02
function walkProgress(t) {
  const q=clamp((t-walkIn)/(arrival-walkIn))
  // Short ease-in and ease-out, with a nearly constant walk in between.
  return q-sin(q*2*PI)*0.49/(2*PI)
}
function stepPhase(t) { return 6*PI*walkProgress(t) }
function edgePose(t) {
  const q = walkProgress(t)
  return { bx:mix(1.23,edgeX,q), ax:8.25, fly:1,
    pose:t<exit+0.18?'punch': t>walkIn && t<arrival?'walk':'stand' }
}
function edgeCamera(t) {
  const follow=ease(exit,arrival+0.52,t)
  const lift=ease(riseStart,overheadAt,t)
  const tilt=1-lift
  const cx=mix(2.34,8.05,follow)*tilt
  const scale=mix(mix(116,88,follow),34,lift)
  const lensLength=1024+930*follow*tilt
  const project=camera(cx,0.2*follow*tilt,(1.14+0.13*follow)*tilt,
    lensLength/scale,mix(0.015+0.042*follow,PI/2,lift),
    -tilt*(0.045+0.79*follow),lensLength)
  // As the lens rises, leave space for the horns above the anchored feet.
  const P=(...args)=>{
    const [x,y,s]=project(...args)
    return [x,y+50*sin(PI*lift)**2,s]
  }
  return {P,tilt}
}
function brokenWindow(P,tilt,t) {
  const h=0.15+3.45*tilt
  const wall=(z,v)=>P(8,z,h*v)
  const streak=(z,v,Z,V,k,w)=>path([wall(z,v),wall(Z,V)],k,w)
  const pane=(z,v,Z,V,k)=>face([wall(z,v),wall(Z,v),wall(Z,V),wall(z,V)],k)
  const q=P(8,0)[2]
  c.save()
  c.globalAlpha=ease(0.01,0.4,tilt)
  const center=wall(0.5,0.57)
  glow(center[0],center[1],q*2.1,'#ffb76673')
  for(const d of [-1,1]){
    pane(d*1.94,0,4.5*d,1,'#a7bbee35')
    for (let j=0;j<3;j++) {
      const z=d*(1.94+j*1.22)
      pane(z,0,z+0.11*d,1,ink)
      streak(z,0,z,1,'#ffbd7c',max(1,q*0.025))
    }
    for (const y of [0.03,0.39,0.91])
      pane(d*1.94,y,4.48*d,y+0.035,ink)
    for (let j=0;j<19;j++) {
      const a=j/19, z=d*1.94
      const x=z-d*(0.07+rand(j+d*34)*0.58)*(abs(a-0.45)+0.46)
      const tip=wall(x,a+rand(j+73)*0.095)
      face([wall(z,a),tip,wall(z,a+0.082)],j%2?'#9bd4ec87':'#d7e4e6a5')
      path([wall(z,a),tip],j%2?'#ffdab6':white,1)
    }
    for(let j=0;j<6;j++) {
      const y=0.13+rand(j+21)*0.72
      path([wall(1.94*d,y),wall(2.19*d,y+0.08),wall(2.37*d,y+0.065),
        wall(d*(2.55+rand(j)),y+0.18)],'#ebffdaba',1)
    }
  }
  pane(-4.5,0.958,4.5,1,ink)
  for(let j=0;j<27;j++){
    const z=-1.94+j*0.143
    const base=wall(z,0.966), endPt=wall(z+0.15,0.966)
    const tip=wall(z+0.18*rand(j),0.93-0.17*rand(j+17))
    face([base,tip,endPt],j%2?'#e2dcff94':'#6a829bc2')
    path([tip,endPt],white,1)
  }
  // The sheared centre rail stays attached to the far jamb.
  path([wall(-2,0.41),wall(-1.67,0.4),wall(-1.45,0.24),wall(-1.5,0.12)],ink,q*0.057)
  c.restore()
  for (let i=0;i<30;i++){
    const x=7.2+rand(600+i)*0.83,z=(rand(611+i)-0.5)*3.53
    const r=0.032+rand(i)*0.15
    face([P(x,z,0.018),P(x+r,z,0.014),P(x-0.6*r,z+r,0.015)],i%2?'#bde7ed':'#8a9abd')
  }
  for(let j=0;j<9;j++){
    const z=(rand(60+j)-0.5)*3.3
    path([P(8.1,z),P(7.69,z+0.17),P(7.55,z-0.02),P(6.68+rand(j),z+0.16)],'#130c28',1.6)
  }
}
function witnessFrame(t) {
  stage(actionTime(t))
  const {P,tilt}=edgeCamera(t)
  if (tilt>0) {
    c.save()
    c.globalAlpha=tilt
    for (let j=0;j<72;j++){
      const f=((t-exit)*0.51+rand(j+61))%1
      const [x,y,k]=P(7.2+2.4*f,rand(j)*3-1.4,rand(j+27)*3+0.36*sin(f*5+j)-0.3*f)
      rect(x,y,max(1,k*0.027),1.6,j%3?'#ffd792b2':'#bce8ff')
    }
    if(t>arrival-0.15) {
      const [x,y,s]=P(edgeX,0)
      const pulse = ease(arrival-0.15,arrival+0.35,t)*(1-ease(riseStart,riseStart+0.75,t))
      c.globalAlpha=pulse
      glow(x+s*0.32,y-1.76*s,s*0.44,'#ff184ab3')
      rect(x+s*0.29,y-1.76*s,s*0.33,2,'#ff8790')
    }
    c.restore()
    atmosphere(t,tilt)
  }
}

function dusk(cam) {
  const g=c.createLinearGradient(0,0,0,320)
  ;['#373264','#905275','#e7776c','#ffbc75','#ffddab'].forEach((col,i)=>g.addColorStop(i/4,col))
  c.fillStyle=g
  c.fillRect(0,0,W,H)
  const X=cam.focal<400?141:91
  const Y=cam.focal<400?151+cam.pitch*180:125
  glow(X,Y,163,'#ffbb7aba')
  glow(X,Y,81,'#ffa466c2')
  oval(X,Y,cam.focal<400?36:25,cam.focal<400?36:25,'#fff4c6')
  for(let i=0;i<116;i++){
    const y=rand(i+106)*245
    rect(rand(i)*840-150+time*0.44,y,rand(19+i)*111+4,i%5?1:3,i%3?'#ffb68f4b':'#57365e33')
  }
}
function backwardLens(t) {
  if (t<shoulderCut) {
    const f=ease(reverseCut,shoulderCut+0.24,t)
    return lens(0.85+0.072*f,78,-0.39-0.027*f,0,64,37,t,0)
  }
  // Anchor the lens behind the crater. Tilt upward without changing the
  // position of the observer or that of the three damaged façades.
  const tilt=-0.195-0.142*ease(shoulderCut+0.19,shoulderCut+1.9,t)
  const yaw=1.23, z=3.1, x=123.8, y=0.62
  const r=z/cos(yaw)
  return lens(yaw,r/cos(tilt),tilt,0,x-r*sin(yaw),y-r*Math.tan(tilt),t,0,246)
}
function skylineScars(cam,t) {
  for (const x of [0,40,85]) {
    const h=heightAt(x)
    const [a,b,d,s]=cam.project(x+0.2,0,h)
    if(d<0 || a<0 || a>640 || !visible([a,b,d],0.6)) continue
    const pulse=sin(4*t+x)*0.11+0.89
    glow(a,b,s*4.4,'#ff714282')
    for(let i=0;i<31;i++){
      const r=rand(i+2*x+81), f=(r+0.14*t)%1
      const u=x+0.4+f*3.2+rand(i+20)*1.9, z=1.4+f*2.9+rand(i+61)*2.4
      const [X,Y,D,S]=cam.project(u,z,h+f*(9+rand(i)*5))
      if (!visible([X,Y,D],0.7)) continue
      c.save()
      c.globalAlpha=(1-f)*0.77
      plume(X,Y,S*(0.57+f*2.9+rand(i)*0.78),i,false,t*0.13)
      c.restore()
    }
    for (let j=0;j<35;j++) {
      const u=a+(rand(j+7)-0.5)*s*3.4,v=b+rand(82+j)*s*1.5
      const k=rand(j+70)*s*pulse
      rect(u,v,max(1,k*0.43),max(1,k*0.39),j%3?'#fc884b':'#ffe39b')
      const fall=(rand(j+31)+t*(0.16+0.07*rand(j)))%1
      if(j%2)rect(u+sin(j+fall*5)*3,v+s*fall*fall*12,1,1+2*fall,gold)
    }
  }
}

// Retain the Stride haircut and collar in the reverse angle. The wrapped
// supporting hand and the hip remain planted while his shoulders come up.
const backHead=document.createElement('canvas')
backHead.width=backHead.height=32
const rear=backHead.getContext('2d')
rear.translate(16,16)
fieldSprite(rear,avery,'Stride',-PI/2,0,0,0,0)
function brace(t,x,y,s) {
  const f=ease(shoulderCut+0.14,shoulderCut+1.14,t)
  const raise=ease(shoulderCut+0.65,shoulderCut+1.51,t)
  const shoulder=R(4-5*f), level=R(-3-3*f)
  setTile()
  const seg=(a,b,u,v,w,k)=>{
    bones.seg(a,b,u,v,tones.i,w+2)
    bones.seg(a,b,u,v,tones[k],w)
  }
  seg(-1,-1,-6,-4,3,'p')
  seg(-6,-4,-9,-2,2,'p')
  seg(-1,-1,-7,0,3,'p')
  seg(-7,0,-12,-1,2,'p')
  bones.R(-14,-3,4,3,tones.i)
  bones.R(-14,-3,3,1,tones.b)
  seg(0,-1,shoulder,level,5,'j')
  seg(shoulder-2,level,-5,-3,2,'j')
  bones.R(-7,-5,3,2,tones.m)
  seg(shoulder+2,level,6,level+2,2,'u')
  seg(6,level+2,7,0,2,'j')
  bones.R(6,-1,4,3,tones.i)
  bones.R(7,-1,3,2,tones.m)
  bones.R(6,-1,2,1,tones.a)
  bones.R(shoulder-4,level,9,2,tones.a)
  bones.R(shoulder-3,level+2,3,1,tones.a)
  bones.R(shoulder-1,level+2,3,1,tones.u)
  ctx.save()
  ctx.imageSmoothingEnabled=false
  ctx.translate(shoulder,level)
  ctx.rotate(0.5*(1-raise)-0.09)
  ctx.drawImage(backHead,9,4,15,13,-7,-12,15,13)
  for(const [u,v] of [[-4,-10],[-3,-11],[0,-11],[3,-10],[4,-9]]){
    bones.R(u-1,v-1,3,2,tones.i)
    bones.R(u,v,1,2,tones.h)
  }
  bones.R(-5,-6,1,3,tones.f)
  bones.R(-5,-4,1,1,tones.r)
  bones.R(1,-4,2,1,tones.s)
  bones.R(3,-5,1,1,tones.s)
  ctx.restore()
  placeTile(x,y,s*1.76/21,0,0)
}
function craterForeground(cam,t) {
  const p=cam.project
  const [x,y,,s]=p(120,0,0.04)
  const ridge=[]
  for(let j=0;j<=52;j++)ridge.push([j*12.4,y-15-rand(j+270)*21])
  face([...ridge,[640,360],[0,360]],'#31253b')
  path(ridge,'#b17a70',1.6)
  const rim=(i,k,h)=>p(120+cos(2*PI*i/72)*k,sin(2*PI*i/72)*k,h)
  for (let j=0;j<72;j++) {
    const a=rim(j,4.2,0.22+rand(j)*0.51)
    const b=rim(j+1,4.2,0.22+rand((j+1)%72)*0.51)
    if (min(a[2],b[2])<2.1 || max(a[1],b[1])>y+24) continue
    const u=rim(j,2.1,-0.3),v=rim(j+1,2.1,-0.3)
    face([a,b,v,u],'#30243b')
    face([a,b,u],j%3?'#68475c':'#936571')
    path([a,b],'#f0b47d',1.5)
  }
  const points=[]
  for(let j=0;j<=40;j++) points.push([16*j,y-9+rand(j)*6+4*sin(j*0.3)])
  face([...points,[640,360],[0,360]],'#211b30')
  for(let j=0;j<165;j++){
    const u=rand(j)*660,v=y-3+rand(j+168)*95
    const w=1+rand(j+63)**4*52
    poly([u,v,u+w*0.85,v-w*0.29,u+w*1.2,v+2],j%3?'#36283d':'#51384b')
    if(j%4===0) line(u,v,u+w*0.85,v-w*0.29,'#93606e',1)
  }
  oval(x,y+2,s*1.25,6,'#110e20')
  brace(t,x,y,s)
  for(let j=0;j<19;j++) {
    const rise=((t-shoulderCut)*0.31+rand(j))%1
    const u=j%2 ? 86+rand(j+5)*166 : 541+rand(j+12)*100
    c.save()
    c.globalAlpha=0.33*sin(PI*rise)
    plume(u+rise*18,y-rise*98,18+rise*34,j,false,rise)
    c.restore()
  }
  for(let i=0;i<19;i++){
    const u=rand(i+20)*660,v=y+17+rand(i+38)*37
    const d=rand(i+15)*43
    face([[u,v],[u+d*0.6,v-d*0.47],[u+d*1.4,v-3],[u+d,v+3]],ink)
    line(u,v,u+d*0.6,v-d*0.47,'#6b5261',2)
  }
}
function lookBack(t) {
  const cam=backwardLens(t)
  cityFrame(cam,120)
  skylineScars(cam,t)
  if(t>=shoulderCut) craterForeground(cam,t)
  for(let j=0;j<67;j++){
    const f=(rand(j)+t*0.13)%1
    rect(rand(j+642)*640+sin(j+f*4)*23,360-f*350,1+j%2,1,j%2?'#ffcd84a1':'#ffd59673')
  }
  atmosphere(t,1)
  if (t>end-0.62) {
    c.globalAlpha=ease(end-0.62,end,t)
    rect(0,0,640,360,'#000')
  }
}
