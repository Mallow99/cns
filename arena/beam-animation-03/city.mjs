import {createRequire} from 'node:module'
const {createCanvas}=await import('@napi-rs/canvas').catch(()=>createRequire(process.execPath)('@napi-rs/canvas'))
// Project the district through Animation 01's camera. All distances use its street units.
// Two-by-two sampling keeps the distant lights steady at the 400 x 225 pixel grid.
const {abs,sin,cos,floor,min,max,hypot,round}=Math
const S=2,W=400*S,H=225*S,L=W*H
const sat=x=>max(0,min(1,x)),mod=(x,m)=>x-m*floor(x/m),frac=x=>x-floor(x)
function h(i,j,k=0){let n=Math.imul(i|0,923153)+Math.imul(j|0,19349663)+Math.imul(k|0,83492791);n=Math.imul(n^(n>>>13),0x5bd1e995);return ((n^(n>>>15))>>>0)/4294967296}
const mix=(x,y,t)=>((((x>>16)*(1-t)+(y>>16)*t)|0)<<16)+((((x>>8&255)*(1-t)+(y>>8&255)*t)|0)<<8)+(((x&255)*(1-t)+(y&255)*t)|0)
const ink=0x111228,peach=0xffbf71,sea=0x59dfed,indigo=0x2c2d51
const lit=[0xffbd73,0x78ccdf,0xff8760,0xef638b,0x84e6d9,0xd497e0]
const dx=new Float32Array(L),dz=new Float32Array(L),dy=new Float32Array(L),depth=new Float32Array(L),out=new Int32Array(L)
export function city(c,P,az,el,scale,roll,f,overhead=false){
 const a=az*Math.PI/180,b=el*Math.PI/180,A=sin(a),B=cos(a),D=sin(b),E=cos(b),F=cos(roll),G=sin(roll)
 const range=overhead?300:44,ox=2.5+range*A*E,oz=range*B*E,oy=(overhead?0:1.28)+range*D
 const o=[ox,oz,oy],rays=[dx,dz,dy],bulbs=[]
 const fog=t=>overhead?0:sat((t-47)/92)
 const haze=(col,t)=>mix(col,t<90?0x635384:mix(0x635384,0xe28088,sat((t-90)/96)),fog(t)*.91)
 function road(x,z){
   const X=abs(x-2.5),Z=abs(z),u=mod(x,1.6),v=mod(z,1.6),n=h(x*9,z*9)
   const lane=Z<=6||X<=5.5
   let col=lane?0x28273e:0x4e445f
   if(!lane){
     if(u<.05||v<.05)col=0x352f4a
     if(Z<6.23||X<5.72)col=0xaa97a0
     if(Z>8&&X>7.5)col=0x1c1d34
   }else{
     if(Z<6&&X>6&&Z>5.6&&Z<5.71||X<5.5&&Z>6.3&&X>5.08&&X<5.19)col=0xc08b61
     if((Z<.085&&u<1.1&&X>5.5)||(X<.085&&v<1.1&&Z>6))col=0xe2a561
     if(x>5&&x<7.6&&Z<5&&frac(z)<.54||X<4.8&&Z>7.1&&Z<9.35&&frac(x)<.52)col=0xbba698
     if(Z<5.7&&X>19&&Z>2.7&&Z<2.8&&mod(x,5)<2.3)col=0x998699
     if(Z<5&&x>26&&x<29&&frac(z)<.52)col=0xbba698
     if(Z>6&&X<5.3&&Z>20&&Z<21)col=0x716881
     if(X>8&&Z<6||Z>10&&X<6) {
       let glow=n*.19*(.5+.5*cos(x*1.4+z*.27))
       col=mix(col,x<0?0xff7560:0x549ebe,glow)
     }
   }
   if((u<.025||v<.025)&&lane)col=mix(col,0x867189,.20)
   if(n<.12)col=mix(col,ink,.20)
   if(x>-16&&x<19&&Z<6){
     const strip=(1-Z/6)**2*(.09+.08*h(z*11,0))
     col=mix(col,x<2?0xff3663:0x2499ea,strip)
   }
   return col
 }
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
   const U=((x+.5)/S-200)/(range*scale),V=((y+.5)/S-114)/(range*scale)
   const across=F*U+G*V,up=F*V-G*U,d=D*up-E
   dx[i]=B*across+A*d;dz[i]=-A*across+B*d;dy[i]=-D-E*up
   const t=-oy/dy[i]
   const X=ox+t*dx[i],Z=oz+t*dz[i]
   // The avenue runs out onto a terrace above the lower district.
   if((X>25&&X<1000&&abs(Z)<10.2)||(abs(Z)>29&&abs(X-2.5)<10)){
     depth[i]=500;out[i]=mix(0x3a2b50,0x8a5982,.27+.2*h(X,Z,6)+.48*sat((t-78)/91))
   }else{depth[i]=t;out[i]=haze(road(X,Z),t)}
 }
 // Depth-tested textured rectangles on any of the three orthogonal planes.
 function quad(k,q,l,m,w,n,tex){
   const u=k===0?1:0,v=k===2?1:2
   let x0=W,x1=0,y0=H,y1=0,clip=0
   const p=[]
   for(const U of [l,l+w])for(const V of [m,m+n]){
     p[k]=q;p[u]=U;p[v]=V
     const [x,y,s]=P(...p)
     if(s<0){clip++;continue}
     x0=min(x0,x*S);x1=max(x1,x*S);y0=min(y0,y*S);y1=max(y1,y*S)
   }
   if(clip===4)return
   if(clip){x0=y0=0;x1=W;y1=H}
   x0=max(0,floor(x0));y0=max(0,floor(y0));x1=min(W,Math.ceil(x1));y1=min(H,Math.ceil(y1))
   const K=rays[k],U=rays[u],V=rays[v],du=o[u]-l,dv=o[v]-m,dk=q-o[k],fn=typeof tex==='function'
   for(let y=y0;y<y1;y++)for(let i=y*W+x0,end=y*W+x1;i<end;i++){
      const t=dk/K[i];if(t<2||t>depth[i]+.002)continue
      const s=du+t*U[i];if(s<0||s>w)continue
      const r=dv+t*V[i];if(r<0||r>n)continue
      const color=fn?tex(s,r,t,k):tex
      if(color<0)continue
      depth[i]=t;out[i]=haze(color,t)
   }
 }
 function mass(x,z,y,w,d,H,side,top,front=side){
   if(ox<x||ox>x+w)quad(0,ox<x?x:x+w,z,y,d,H,side)
   if(oz<z||oz>z+d)quad(1,oz<z?z:z+d,x,y,w,H,front)
   if(oy>y+H)quad(2,y+H,x,z,w,d,top)
 }
 function lamp(x,z,y,size,col){bulbs.push([x,z,y,size,col])}
 function apartment(x,z,w,d,height,id,shop=false){
   const X=x+w/2,Z=z+d/2
   const front=(X-2.5)*A+Z*B
   if(!overhead&&front>34)return
   // Keep the near pavement open. Low service terraces border the camera side.
   if(!shop&&front>0)return
   const key=lit[id%6],warm=lit[(id+2)%6],floors=max(1,round(height/3.25))
   const wall=[0x222544,0x43334e,0x343056,0x202541,0x45344e][id%5],rc=0x504365
   const crown=mix(key,ink,.35),rim=mix(wall,0xf49298,.42)
   function facade(u,Y,t,axis){
     const len=axis?w:d,side=axis?wall:mix(wall,ink,.35)
     if(Y>height-.19)return rim
     if(u<.2||u>len-.2)return axis?rc:ink
     const fl=Y/3.25,v=frac(fl),j=floor(fl)
     const N=max(3,round(len/(id%2===0?1.75:2.25))),U=u*N/len,s=frac(U),n=floor(U)
     const light=h(n,j,id+axis*550)
     if(shop&&j===0){
       if(Y>2.22&&height<3)return mix(key,0x282139,.61)
       if(v>.92)return ink
       if(v>.69){
         if(v>.855||v<.73)return crown
         if(id%3===1)return frac(U*2.6)<.5?rim:0x752c45
         return s>.14&&s<.68&&v<.818?mix(key,0xffeed2,.45):ink
       }
       if(v<.08||s<.09||s>.95)return ink
       if(v>.58||s<.16)return rc
       if(n===1&&v<.48)return 0x171c37
       if(v<.21)return mix(warm,ink,.55)
       if(v>.53||s>.53&&s<.56)return ink
       return mix(n%3?warm:key,ink,.26+.43*frac(v*6))
     }
     if(shop&&height>3.6&&u>.65&&u<1.53&&Y>3.6&&Y<min(8.4,height-.3)){
       if(u<.73||u>1.46)return key
       const a=frac(Y*1.14)
       if(a<.14)return ink
       return u>.88&&u<1.31&&a<.64?0xffddaa:mix(key,ink,.32)
     }
     if(v<.07)return ink
     if(v<.11)return rc
     if(id%4===2&&v<.21)return rim
     if(v>.86||v<.28||s<.13||s>.91)return side
     if(s<.19||v<.34||s>.46&&s<.5&&id%2===1)return ink
     if(shop&&j===1&&f>=345&&n%4===1&&v<.62+abs(s-.42)*.6)return ink
     if(light<.6)return mix(ink,axis?0x7771ab:0x465584,.15+.55*light)
     if(v>.78)return mix(warm,ink,.49)
     const col=light>.9?warm:key
     return mix(col,ink,shop?.27:.12+.35*h(n,j,17))
   }
   if(!shop)mass(x,z,-28,w,d,28,0x241d38,ink)
   mass(x,z,0,w,d,height,facade,(u,v)=>{
      if(min(u,v,w-u,d-v)<.23)return rim
      if(mod(u,2.1)<.05||mod(v,3)<.05)return 0x483956
      return 0x29283f
   })
   if(height<oy&&(!shop||height>3)){
     const xx=x+w*.21,zz=z+d*.29
     mass(xx,zz,height,w*.31,d*.38,1.1,ink,(u,v)=>mod(v,.37)<.13?ink:rc)
     mass(x+w*.64,z+d*.62,height,1.8,1.4,.62,ink,0x564764)
     for(let j=0;j<3;j++)mass(x+w*.12,z+d*.82+.27*j,height,w*.63,.085,.11,ink,j===0?rim:rc)
     if(id%2===1&&height>3.4){
       mass(xx+.6,zz+.6,height+1.1,.12,.12,2.1,ink,peach)
       lamp(xx+.6,zz+.6,height+3.23,.47,'#ff4e53')
     }
   }
 }


 // Street extends in three directions. Different block lengths break up the sightlines.
 for(let d of [-1,1]){
   for(let [j,x] of [-27,-16,9,19].entries()){
     const z=d===1?10:-18
     const width=[10,10,9.5,8][j],key=j*7+17+d*5
     apartment(x,z+(d>0?0:4),width,4,2.52,key,true)
     apartment(x,z+(d>0?4:0),width,4,[4.32,3.59,3.83,4.3][j],key,true)
   }
   for(let j=0;j<8;j++){
     const x=31+j*13
     apartment(x,d>0?9:-19,11.5,10,10+h(j,134,d)*25,73+j*91+d)
   }
   for(let j=0;j<6;j++){
     const z=d===1?27+j*14:-40-j*14
     apartment(-19,z,12,12,10+h(j,84,d)*24,171+j*3+d)
     apartment(10,z+2,12,12,11+h(j,49,d)*29,23+j*11+d)
   }
   for(let j=-3;j<=6;j++){
     if(j===-1||j===0)continue
     for(let m=0;m<3;m++){
       const x=j*18+2,z=d*(32+21*m)-6
       apartment(x,z,13,14,13+h(j,m,d)*37,101+j*16+m+d)
     }
   }
 }
 // Hand-painted store identities on the four intersection corners.
 for(let d of [-1,1])for(let x of [-16,9]){
   let z=d>0?10:-10.58,w=x===9?9.45:9.94
   const sign=x===9?(d===1?0x61ceee:0xff7549):d===1?0xec6383:0xb895ef
   mass(x,z,2.02,w,.58,.42,ink,(u,v)=>mod(u,1)>.81?sign:0x41283c,
      (u,v)=>v<.08?ink:v<.15?sign:u>.62&&u<3&&mod(u,.34)<.21?0xffe4ad:0x231c38)
   const edge=x===9?x+1.3:x+w-2.6
   if(d>0||x<0){
   mass(edge,z,2.44,.08,.3,.65,ink,ink)
   mass(edge+.44,z,2.44,.08,.3,.65,ink,ink)
   mass(edge-.39,z,2.74,1.38,.39,1.87,0x38203b,sign,(u,v)=>{
     if(u<.09||u>1.29||v<.09||v>1.78)return sign
     let X=abs(u-.69),Y=v-.93
     if(x<0)return (X<.115&&abs(Y)<.59||X<.46&&abs(Y)<.14)?0xffce90:0x351c39
     return X+.65*abs(Y)<.51&&X+.65*abs(Y)>.28||abs(Y)<.1&&X<.1?0xffdf9f:0x2a1f38
   })
   }
   for(let q of [1,2,3]){
     let Z=d*(9.54-q*.035)
     mass(x+w-2.5+q*.61,Z-.2,0,.52,.49,1.41,ink,0x56415a,(u,v)=>v>.35&&v<1.15&&u<.43?mod(v,.16)<.04?sign:0x664969:0x191832)
   }
 }
 // The street ends at the same broken office behind the curse.
 if(A>-.48){
   const u=sat((A+.48)/.44),Ht=1+10*u*u*(3-2*u)
   if(Ht>6)mass(-23,-8,6,6,16,Ht-6,ink,indigo)
   quad(0,-17,-8,0,16,Ht,(z,y)=>{
      if((z-8)**2+(y-1)**2<21)return ink
      if(frac(y/3.2)>.75||frac(z/2.5)>.82)return 0x5e475f
      return frac(z/5)<.4?0x262341:0x423854
   })
 }
 // Elevated local train and trestle crossing the long avenue.
 function lineway(xAxis,at,y){
   const plane=(u,v,k,w,d,height,wall,top)=>xAxis?mass(u,v,k,w,d,height,wall,top):mass(v,u,k,d,w,height,wall,top)
   for(let side of [-1,1])plane(side*7.3,at,0,1.05,2.3,y,0x353046,0x957076)
   plane(-26,at,y-.8,52,2.5,.8,ink,0x806178)
   plane(-26,at-.04,y-.18,52,2.59,.1,0xdf7761,0xc88375)
   const travel=(f-350)*.36
   for(let j=-3;j<0;j++){
     let start=j*10.8+travel-7
     plane(start,at+.21,y+.04,10.53,2.1,2.36,(u,v)=>{
       if(v<.25)return ink
       if(v<.47)return 0xd46050
       if(v<.58)return 0xffb064
       if(v>1.94)return 0xb7a3a9
       if(v<.88||u<.23||u>10.32)return 0x695670
       if(abs(u-2.5)<.54||abs(u-8)<.54)return abs(u-round(u))<.24?0x483349:0xe89e56
       return mod(u,1.14)<.89&&v<1.74?0xffcf71:0x272343
     },0x8d7480)
   }
 }
 // Skyline of the low district visible beyond the terrace's parapet.
 function lowRise(x,z,top,w,d,id){
   const glow=lit[id%lit.length]
   function tower(u,v,t,axis){
     let col=axis?0x302645:0x1d1f3d
     if(v>top+27.72)return 0xe58786
     if(frac(u/1.42)<.6&&frac(v/2.21)<.53){
       const n=h(floor(u/1.42),floor(v/2.21),id)
       return n>.67?glow:n>.49?0xffc27c:0x534a70
     }
     return col
   }
   mass(x,z,-28,w,d,28+top,tower,0x4a3957)
   if(id%2===0){
     mass(x+1,z+.8,top,2.1,2.3,1.44,ink,0x906188)
     mass(x+2,z+2,top,.14,.14,3.58,ink,0xff846d)
     lamp(x+2,z+2,top+3.6,.51,'#ff322f')
   }
 }
 for(let j=0;j<3;j++){
   const tint=j*17
   for(let l=-5;l<=5;l++){
     const X=31+j*14+h(j,l)*3,z=l*5-1
     if(A<-.1)lowRise(X,z,-6+j*3+h(j,l,65)*5,6,4.97,67+l+tint)
     for(let d of [-1,1])if(B*d<0)lowRise(z+1,d*(34+j*15)-2,-4+j*3+h(j,l,9)*9,4.91,6,77+l+tint)
   }
 }
 for(const d of [-1,1]){
   mass(24.65,d*5.6-.21,0,.68,.65,1.24,ink,0xb57561)
   lamp(24.64,d*5.6,1.3,.7,'#ffac54')
   mass(24.83,-6,.32,.16,12,.12,ink,0x955771)
   mass(24.83,-6,.86,.16,12,.1,ink,0xeca270)
   for(let j=-5;j<=5;j++)mass(24.8,j,0,.14,.11,.92,ink,0xb6735a)
 }
 if(!overhead&&B<-.13)lineway(true,23,5.5)
 // Parallel rows of curb lights and traffic islands.
 for(const s of [-1,1]){
   for(let q of [-22,-9,12,23]){
     const X=q,Z=s*6.77
     const H=3.92
     mass(X,Z,0,.115,.13,H,ink,0xf9ba9e)
     {
       mass(X-.18,Z-.14,H-.36,.56,.38,.32,0xffc491,0x785977)
       lamp(X+.05,Z,H-.13,.91,'#ff9448')
     }
   }
   for(let z of [12,17,24]){
     if(z*s*B>5)continue
     let X=2.5+s*5.83
     for(let q of [1,-1]){
       if(z*q*B>5)continue
       mass(X,z*q,0,.13,.13,3.32,ink,0xf7aa75)
       lamp(X,z*q,3.25,.65,'#ffa55d')
     }
   }
 }
 // Keep the three parked cars in their existing footprints.
 for(let [x,z,col] of [[-6,-4,0x7c3c54],[9,4,0x546788],[2,5,0x8b5663]]){
   quad(2,.025,x-2.1,z-1,4.28,2.17,0x101221)
   mass(x-2,z-.95,.15,4,1.9,.6,0x301f38,col)
   mass(x-1.41,z-.85,.75,2.79,1.7,.46,0x151b33,(u,v)=>v<.15||v>1.55?col:u<.3||u>2.13?0x1e2139:0x44354f)
   mass(x-1.02,z-.76,1.21,1.71,1.52,.12,col,(u,v)=>v<.17?0xc68173:col)
   for(let j of [-1,1]){
     for(let ax of [-1.23,1.27])mass(x+ax-.32,z+.82*j-.18,0,.62,.36,.38,0x0d1224,0x171524)
     mass(x-.38,z+.83*j-.06,.69,.1,.12,.56,col,col)
   }
   for(let d of [-1,1]){
     mass(x-1.36,z+d*.89-.055,.66,2.71,.11,.09,0xd88470,0xcc8475)
     mass(x+1.84,z+d*.61-.13,.41,.18,.28,.2,peach,0xffbd84)
   }
 }
 const img=c.createImageData(400,225)
 for(let j=0,q=0;j<H;j+=2)for(let i=0;i<W;i+=2){
   const idx=j*W+i,l=out[idx],m=out[idx+1],n=out[idx+W],p=out[idx+W+1]
   for(const shift of [16,8,0])img.data[q++]=((l>>shift&255)+(m>>shift&255)+(n>>shift&255)+(p>>shift&255))*.25
   img.data[q++]=255
 }
 const bg=createCanvas(400,225);bg.getContext("2d").putImageData(img,0,0);c.drawImage(bg,0,0)
 for(let [x,z,y,size,tint] of bulbs){
   let [u,v,k]=P(x,z,y),w=size*k
   if(u<0||v<0||u>=400||v>=225||k<1||depth[floor(v*S)*W+floor(u*S)]<range*scale/k-1)continue
   const g=c.createRadialGradient(u,v,0,u,v,w)
   g.addColorStop(0,tint+'ab');g.addColorStop(1,tint+'00')
   c.save();c.globalCompositeOperation='lighter';c.fillStyle=g;c.fillRect(u-w,v-w,w*2,w*2)
   c.fillStyle='#ffe7bc';c.fillRect(round(u)-1,round(v)-1,2,2);c.restore()
 }
 return
}
