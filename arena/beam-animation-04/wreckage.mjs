// All impacts are sampled from the film clock. Coordinates are in the original street.
const {cos,sin,PI,max,min,abs,floor,round,sqrt}=Math
const clamp=t=>max(0,min(1,t)),smooth=t=>clamp(t)**2*(3-2*clamp(t))
const cars=[
 // center x,z, paint, pressure reaches it, time aloft, horizontal displacement, spin, roll
 [-6,-4,0x913c56,340,30,.64,-3.62,-.54,0],
 [9,4,0x537399,326,27,.04,3.89,-.48,-1],
 [2,5,0x9f5663,322,29,-1.32,3.08,.29,-2]
]
function hash(n){const f=sin(n*171.15+67.21)*29502;return f-floor(f)}
export function vehicles(f){
 return cars.map(([x,z,col,start,duration,sx,sz,yaw,roll],i)=>{
   const t=f-start,p=clamp(t/duration),k=clamp((t-duration)/13),w=clamp((t-duration-13)/7)
   const land=4*k*(1-k),bounce=4*w*(1-w)
   const motion=.79*p+.175*(1-(1-k)**2)+.035*w
   const angle=yaw*(p*.84+.16*k)
   const tilt=roll*PI*.5*smooth(p)+Math.sign(z)*((i===0?.98:.33)*sin(PI*p)+.22*land-.064*bounce)
   const pitch=(i===2?.24:-.24)*sin(PI*p*2)+.073*land
   const u=cos(angle),v=sin(angle),b=cos(tilt),a=sin(tilt),c=cos(pitch),d=sin(pitch)
   const axes=[[u*c,v*c,d],[-v*b-u*d*a,u*b-v*d*a,c*a],[v*a-u*d*b,-u*a-v*d*b,c*b]]
   const lift=(duration/24)**2*7.4*p*(1-p)+land*.34+bounce*.07
   const base=abs(axes[0][2])*2+abs(axes[1][2])*.97+abs(axes[2][2])*.68
   return {x:x+motion*sx,z:z+motion*sz,y:base+lift,ax:axes,age:t,land:t-duration,col,i,lift,spin:angle,initial:[x,z]}
 })
}
export function drawCars(cars,{P,o,rays,depth,out,W,H,S,quad,mix,haze,bulbs}){
 for(const car of cars){
   const {x,z,y,ax,age,col,lift}=car
   const p=[x,z,y],A=ax[0],B=ax[1],C=ax[2],tint=x<0?0xff6482:0x6fedff
   const up=age>=0?max(.15,1-lift*.33):1
   quad(2,.026,x-2.55,z-1.79,5.1,3.58,(u,v)=>{
     const X=u-2.55,Z=v-1.79,dist=((X*A[0]+Z*A[1])/2.25)**2+((-X*A[1]+Z*A[0])/1.15)**2
     return dist<1?mix(0x24253d,0x0a091a,up*(1-dist*.7)):-1
   })
   // Transform the eight corners and intersect camera rays with each visible face.
   const dot=(r,s)=>r[0]*s[0]+r[1]*s[1]+r[2]*s[2]
   const eye=ax.map(e=>dot(e,[o[0]-x,o[1]-z,o[2]-y]))
   function box(cx,cz,cy,w,d,h,side,roof,end=side,base=0x0e1020){
    const center=[cx,cz,cy],half=[w/2,d/2,h/2]
    for(let n=0;n<3;n++){
      const sign=Math.sign(eye[n]-center[n])
      if(abs(eye[n]-center[n])<half[n])continue
      const j=n===0?1:0,k=n===2?1:2
      const scale=center[n]+sign*half[n],N=ax[n],J=ax[j],K=ax[k]
      let l=W,r=0,t=H,b=0
      for(const du of [-half[j],half[j]])for(const dv of [-half[k],half[k]]){
        const pt=p.map((q,e)=>q+scale*N[e]+(center[j]+du)*J[e]+(center[k]+dv)*K[e])
        const [U,V]=P(...pt)
        l=min(l,U*S);r=max(r,U*S);t=min(t,V*S);b=max(b,V*S)
      }
      l=max(0,floor(l));r=min(W,Math.ceil(r));t=max(0,floor(t));b=min(H,Math.ceil(b))
      const color=n===2?(sign>0?roof:base):n===1?side:end
      const [R,T,Y]=rays
      for(let sy=t;sy<b;sy++)for(let i=sy*W+l,e=sy*W+r;i<e;i++){
        const dist=(scale-eye[n])/(R[i]*N[0]+T[i]*N[1]+Y[i]*N[2])
        if(dist<0||dist>depth[i]+.001)continue
        const U=eye[j]+dist*(R[i]*J[0]+T[i]*J[1]+Y[i]*J[2])-center[j]
        const V=eye[k]+dist*(R[i]*K[0]+T[i]*K[1]+Y[i]*K[2])-center[k]
        if(abs(U)>half[j]||abs(V)>half[k])continue
        depth[i]=dist;out[i]=haze(color,dist)
      }
    }
   }
   const edge=mix(col,tint,age<0?.32:.81)
   box(0,0,-.23,4,1.9,.58,mix(col,0x100f21,.44),col,col)
   box(-.04,0,.25,2.73,1.7,.48,0x141b31,0x19243b,0x19243b)
   box(-.16,0,.54,1.85,1.61,.20,col,col)
   box(-.16,-.72,.642,1.84,.11,.03,edge,edge)
   box(-.16,0,-.55,2.4,.4,.085,0x312e40,0x5a5365,0x171421,0x463c4a)
   for(let s of [-1,1]){
     box(-.13,s*.854,.27,.10,.06,.51,col,col)
     box(0,s*.947,.033,3.91,.053,.09,edge,edge)
     box(1.93,s*.64,-.13,.17,.39,.18,0xffb67a,0xffd78f,0xffefc3)
     box(-1.98,s*.64,-.14,.07,.42,.19,0xe64253,0xe64253,0xff414b)
     for(let a of [-1.27,1.27]){
       box(a,s*.84,-.433,.58,.35,.49,0x070917,0x121423)
       box(a,s*1.024,-.43,.3,.02,.23,0x75728a,0x484060)
       box(ax,0,-.565,.19,1.81,.11,0x292338,0x292338,0x292338,0x645674)
     }
   }
 }
}


// Jagged fissures seeded in pavement coordinates. One texture is used for
// the two separate burn fronts, growing trough, crater rim and cooling embers.
const R=24,N=32*R,tex=new Uint8Array(N*16*R)
function slash(x,z,X,Z,w,paint){
 const m=Math.ceil(Math.hypot(x-X,z-Z)*R*2)
 for(let q=0;q<=m;q++){
   const u=round((14+x+(X-x)*q/m)*R),v=round((8+z+(Z-z)*q/m)*R)
   for(let i=-w;i<=w;i++)for(let j=-w;j<=w;j++)if(u+i>=0&&u+i<N)tex[(v+j)*N+u+i]=paint
 }
}
for(let n=0;n<37;n++){
 let x=-10+24.1*hash(12*n),z=0,s=n%2?1:-1
 for(let j=0;j<7;j++){
   const k=n*56+j,X=x+1.28*(hash(k)-.5),Z=z+s*(.23+.67*hash(k+25))
   slash(x,z,X,Z,j<3?2:1,1)
   if(j===3||j===5)slash(x,z,x+(X-x)*-1.45,z+s*.66,0,1)
   x=X;z=Z
 }
}
const profiles=Array.from({length:N},(_,i)=>{
 const x=i/R-14
 return {x,mid:.18*sin(x*2.6)+.1*sin(x*.91)+.12*cos(x*4.1),edge:.30*sin(x*3.2)+.21*cos(x*1.3)+.11*sin(x*11)+.2*hash(i),tip:clamp((x+11.8)/3)*clamp((14.92-x)/3)}
})
export function scar(f,front,cars,mix){
 const q=clamp((f-313)/6.22),left=-12+14.5*(.3+.7*q),right=14.52-12.02*(q*q*.48+q*.52)
 const expand=smooth((f-317)/20),wide=smooth((f-346)/270),end=smooth((f-697)/15)
 const heat=1-.7*smooth((f-704)/41)-.21*smooth((f-742)/140)
 const flame=clamp((f-313)/6)
 const cut=profiles.map(({x,edge,mid,tip})=>{
    const formed=f>=320||x<=left||x>=right
    const scale=(.40+expand*1.01+wide*.22)*(.44+.56*tip)
    const crater=Math.max(0,14.3-(x-4.5)**2)
    const width=formed&&tip?max(.05,(scale+edge)*(.55+.45*tip),sqrt(crater)*end+edge*.91):0
    const pulse=.5+.5*sin(x*3+f*.38)
    const col=mix(x<front?0xf8526c:0x55eaff,0xe67944,1-heat)
    return {mid,width,pulse,col,formed,tip}
 })
 return (x,z,c)=>{
  if(f<314||x< -13.95||x>=17.94||abs(z)>7.9)return c
  const i=floor((x+14)*R),j=floor((z+8)*R),cell=cut[i]
  const {mid,width,pulse,col,formed,tip}=cell
  if(!formed)return c
  const n=hash((i>>1)+1973*(j>>1)),D=abs(z-mid),edge=D-width+.18*(n-.5)
  if(edge<0){
   if(edge>-.19)return mix(0x402c3e,col,(.35+heat*.6)*(.5+n*.5))
   if(edge>-.46)return mix(0x251a2f,0xb6746a,.13+n*.49)
   if(edge<-.51&&abs(z-mid)<.12+.06*sin(x*7))return mix(0x150e21,col,.08+.31*heat*pulse)
   if(n>.974)return mix(0x371c2e,0xff924c,.28+heat*.5)
   return mix(0x0a0917,0x392130,n*.58)
  }
  if(tex[j*N+i]&&edge<.38+3.34*expand){
    if(edge<1.06&&n>.42)return mix(0x401e2a,col,.25+heat*.57)
    return 0x0b0919
  }
  if(width>0&&edge<.82){
   const amt=clamp(1-edge/.82)*tip
   return mix(c,edge<.15?0x130f22:col,amt*(edge<.15?.91:.18*(1+pulse)*heat))
  }
  return c
 }
}
// The rim throws up road fragments. They fall onto the banks, leaving
// stationary rubble that is still visible on the last overhead frame.
export function wreck(P,f,front,cars,{rock,line,poly,light,box}){
 if(f<314)return
 for(let i=0;i<175;i++){
   const X=-10.68+24.35*hash(i*7+2),sg=i%2?1:-1,t=hash(i+182)
   const birth=315+floor((i<145?17:357)*t+5*hash(i+47))
   if(f<birth)continue
   const q=clamp((f-birth)/(10+14*hash(i+12))),height=4*q*(1-q)*(.53+1.65*hash(i+931))
   const z=sg*(.36+q*(1.24+hash(i+77)*1.5))
   const x=X+.65*q*(hash(i)-.5)
   if(f>704&&(x-4.5)**2+z*z<13.8)continue
   const [u,v,k]=P(x,z,height+.08),sz=k*(.064+.265*hash(i+828))
   const edge=f>=704?'#d88351':x<front?'#ff7285':'#6ab6e1'
   rock(u,v,sz,'#241c30',edge)
   if(q<.6)line(u,v,u-sg*sz,v+2*sz,i%3?edge:'#ffe6a6')
 }
 for(const {x,z,y,i,age:t,lift,land} of cars){
    if(t<0||land>23)continue
    const u=land<0?t/13:land/22
    if(u>1)continue
    const [X,Y,S]=P(x,z,.1)
    if(land>=0)light(X,Y,S*(1.8-u),'#ff842b65')
    for(let j=0;j<27;j++){
      const k=j+i*93,w=clamp(u*1.45-hash(k)*.45),a=6.283*hash(k+227)
      const [U,V,s]=P(x+cos(a)*(1.54+2.15*w),z+sin(a)*(.7+1.88*w),.05+sin(PI*w)*hash(k+449)*1.35)
      if(w===0||w===1)continue
      if(j%3)line(U,V,U+cos(a)*s*.55*(1-w),V-2*(1-w),j%2?'#ffad59':'#ffedac')
      else rock(U,V,s*.18*(1-w),'#553d4e','#ca987d')
    }
 }
 // Ledges of heaved tarmac slope back into the undamaged lane.
 for(let j=0;j<65;j++){
   const x=-10.35+hash(53*j+780)*23.9,sg=j%2?1:-1
   const t=clamp((f-318-hash(j*19)*23)/11),s=.24+.65*hash(j*43)
   if(!t||f>704&&(x-4.5)**2<8)continue
   const z=sg*t*(1.75+.65*hash(j*3)),h=t*(.12+.38*hash(j+37))
   const A=P(x-s,z,.04),B=P(x+s,z+sg*.09,.04),C=P(x+s*.41,z+.43*sg,h),D=P(x-s*.58,z+sg*.65,.16)
   const tint=f>=704?'#b26244':x<front?'#f26875':'#69afc4'
   poly([A[0],A[1],B[0],B[1],C[0],C[1],D[0],D[1]],'#161322')
   poly([A[0],A[1],C[0],C[1],D[0],D[1]],j%3?'#423340':'#564554')
   line(A[0],A[1],C[0],C[1],tint)
 }
 if(f>=704){
   for(let j=0;j<30;j++){
     const t=(f*.012+j*.073)%1
     let [x,y,k]=P(-10+hash(j+99)*23,(j%2?1:-1)*(1.2+t*.63),t*(1.53+hash(j))+.32)
     const d=k*(.18+.53*t)
     light(x,y,d,'#b7724930')
     if(j%2===0&&t<.8)box(x,y,1,1,'#ffb172')
   }
 }
}
