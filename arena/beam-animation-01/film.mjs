// Animation 01. Forked from the approved Beam 04 procedural drawings.
// Render selected 24 fps frame numbers or inclusive ranges from the CNS root.
import {readFileSync as read, writeFileSync as write,mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
import {pixels,fieldCast} from '../actors.mjs'
const {createCanvas}=await import('@napi-rs/canvas').catch(()=>createRequire(process.execPath)('@napi-rs/canvas'))
const dir='local/beam-animation-01/'
mkdirSync(dir,{recursive:true})
const source=read('arena/actors.mjs','utf8')
const sprite=Function('pixels',source.slice(source.indexOf('const fieldInk'))+';return fieldSprite')(pixels)
const [,avery]=fieldCast(), medic=fieldCast().find(x=>x.name==='Medic')
const W=400,H=225, canvas=createCanvas(W,H), c=canvas.getContext('2d')
c.imageSmoothingEnabled=false
const {sin,cos,PI,round:R,floor:F,abs,max,min,hypot}=Math,T=2*PI
const dark='#100e22',paper='#fff8dc',ice='#6bffff',hot='#ff448b',sun='#ffbb5b'
let seed=1
function r(n=1){seed=seed*16807%2147483647;return seed/2147483647*n}
function box(x,y,w,h,k){c.fillStyle=k;c.fillRect(R(x),R(y),R(w),R(h))}
function line(x,y,X,Y,k,w=1){let n=max(1,R(abs(X-x)),R(abs(Y-y)));for(let i=0;i<=n;i++)box(x+(X-x)*i/n-F(w/2),y+(Y-y)*i/n-F(w/2),w,w,k)}
function poly(a,k){c.beginPath();for(let j=0;j<a.length;j+=2)c.lineTo(R(a[j]),R(a[j+1]));c.closePath();c.fillStyle=k;c.fill()}
function oval(x,y,w,h,k){for(let j=-F(h);j<=h;j++){let d=R(w*Math.sqrt(1-j*j/h/h));box(x-d,y+j,2*d+1,1,k)}}
function light(x,y,s,k){let g=c.createRadialGradient(x,y,0,x,y,s);g.addColorStop(0,k);g.addColorStop(1,k.slice(0,7)+'00');c.save();c.globalCompositeOperation='lighter';box(x-s,y-s,s*2,s*2,g);c.restore()}
function grad(y,Y,...colors){let g=c.createLinearGradient(0,y,0,Y);colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));box(0,y,W,Y-y,g)}
function local(x,y,k,f,a=0){c.save();c.translate(R(x),R(y));c.rotate(a);c.scale(k,k);f();c.restore()}
function rock(x,y,d,k='#484160',u='#97859b'){
  poly([x-d,y,x-d*.6,y-d*.75,x+d*.3,y-d,x+d,y-d*.25,x+d*.5,y+d*.46,x-d*.7,y+d*.32],dark)
  poly([x-d,y,x-d*.6,y-d*.75,x+d*.3,y-d,x+d*.55,y-d*.5,x,y+d*.17],k)
  line(x-d*.6,y-d*.75,x+d*.3,y-d,u)
}
function star(x,y,s,col=paper){poly([x-s,y,x-2,y-1,x,y-s*.6,x+2,y-1,x+s,y,x+1,y+1,x,y+s*.6,x-1,y+1],col)}
function grit(n,col=paper){for(let i=0;i<n;i++)box(r(W),r(H),1+r(2),1,r(1)>.4?col:dark)}
function skyline(y=110){
 grad(0,H,'#111531','#403873','#f28a82','#ffc478','#634473')
 for(let i=0;i<70;i++)box(r(W),r(y),1+r(23),1,'#ffd39638')
 for(let i=0;i<2;i++)for(let x=-10;x<W;){
  let w=8+F(r(26)),top=y-15-r(64)+22*i
  box(x,top,w,180,i?'#282341':'#4a3a62');box(x,top,w,1,'#fd9b7a')
  box(x+w*.25,top-5,w*.45,5,'#332850');if(r()>.55){box(x+4,top-21,1,21,dark);box(x+4,top-21,1,2,hot)}
  for(let a=x+3;a<x+w-1;a+=4)for(let b=top+4;b<y+18;b+=6)if(r()>.42)box(a,b,2,3,r()>.77?'#ffc386':'#816393')
  x+=w+2
 }
}
function shop(x,y,w,q,id){
 local(x,y,q,()=>{
   const neon=[hot,ice,sun,'#af92ff'][id%4]
   box(0,-330,w,330,'#25223e');box(3,-330,w-6,330,'#403653')
   for(let j=-91;j>-315;j-=45){
     box(0,j,w,4,'#191733');box(2,j,w-5,1,'#8e6785')
     for(let i=8;i<w-14;i+=24){
       box(i-2,j+9,21,29,'#221e35');box(i,j+10,18,25,r()>.73?'#e38974':'#55507b')
       box(i,j+11,18,10,r()>.65?'#ffcd88':'#383353');box(i+8,j+8,2,29,dark)
       box(i-1,j+36,21,1,'#90768e')
     }
   }
   box(4,-62,w-8,62,dark)
   for(let a=8;a<w-13;a+=17){box(a,-56,15,49,'#41365d');box(a,-55,15,5,'#926680');box(a,-47,15,24,'#292642');box(a+2,-20,5,7,'#66537a')}
   box(0,-83,w,23,'#11152d');box(2,-80,w-5,16,'#554067');box(3,-80,w-6,2,neon);box(1,-62,w-2,2,neon)
   for(let i=10;i<w-16;i+=12){box(i,-75,7,2,neon);box(i+2,-75,2,8,neon);box(i+5,-72,4,2,neon);if(r()>.4)box(i,-69,8,2,neon)}
   box(w-4,-187,3,186,'#171329');box(w-21,-145,22,56,dark);box(w-18,-143,16,51,neon)
   for(let j=-138;j<-98;j+=12){box(w-15,j,10,9,dark);box(w-12,j+2,4,5,neon)}
   light(w-12,-116,40,neon+'33')
 })
}
function wire(x,y,X,Y,sag,col){
 for(let j=0;j<40;j++){let t=j/40,u=(j+1)/40;line(x+(X-x)*t,y+(Y-y)*t+4*sag*t*(1-t),x+(X-x)*u,y+(Y-y)*u+4*sag*u*(1-u),col)}
}
function street(){
 seed=77;skyline()
 for(let i=0;i<4;i++)shop(-39+i*125,132,123,1,i)
 box(0,132,W,93,'#453951');box(0,134,W,4,'#786181');box(0,138,W,4,dark)
 grad(142,225,'#54445e','#312a48','#1b1933')
 for(let i=0;i<650;i++)box(r(W),142+r(83),r(11)+1,1,r()>.5?'#cba0ae31':'#100d233e')
 for(let i=0;i<5;i++)box(-18+104*i,178,70,4,'#ad847d')
 for(let i=0;i<12;i++){let x=r(W),y=144+r(80);for(let a=0;a<6;a++){let X=x+r(32)-9,Y=y+r(11)-5;line(x,y,X,Y,dark);x=X;y=Y}}
 for(let i=0;i<64;i++)rock(r(W),142+r(80),1+r(4))
 // Street furniture stays fixed between poses.
 for(let i=0;i<2;i++)wire(-10,4+i*4,404,-29+i*4,37+i*4,dark)
 for(let x of [22,196,310]){
  box(x,95,19,38,dark);box(x+1,96,17,34,'#664463');box(x+2,97,15,18,'#343955')
  for(let j=0;j<4;j++)for(let u=0;u<3;u++)box(x+3+j*3,99+u*5,2,3,(u+j)%2?sun:'#a0d0dc')
  box(x+3,124,12,3,dark);box(x+11,118,5,1,ice)
 }
 for(let j=0;j<33;j++){let x=r(400),y=144+r(80);box(x,y,r(27),1,x<90?'#ff4e791c':'#58ebf21c')}
 for(let j=0;j<8;j++){box(45+j*5,151,3,9,'#14142c');box(45+j*5,160,4,1,'#85758c')}
}
function signal(x,y,s){local(x,y,s,()=>{
 box(-4,-120,7,120,dark);box(-3,-119,1,116,'#936a82');box(-7,-18,13,18,dark);box(-75,-114,75,4,dark)
 box(-73,-119,38,16,dark);box(-72,-119,36,1,'#c3828d')
 for(let i=0;i<3;i++)oval(-66+i*12,-111,4,4,i?'#34314a':'#ff3952')
 light(-66,-111,17,'#ff1a4977')
})}
function person(p,x,y,k,face=PI,stride=0,guard=0,tilt=0,reach=0,knee=false){
 const tile=createCanvas(64,48),t=tile.getContext('2d')
 t.translate(32,32);sprite(t,p,'Stride',face,0,stride,guard,reach)
 let raw=t.getImageData(0,0,64,48)
 for(let i=3;i<raw.data.length;i+=4)if(raw.data[i]<250)raw.data[i]=0
 // The native canvas backend clips the right half if the atlas offset survives the write.
 t.resetTransform();t.putImageData(raw,0,0)
 const after=t.getImageData(0,0,64,48).data
 for(let i=3;i<after.length;i+=4)if(raw.data[i]!==after[i])throw Error('Sprite mask lost pixels on '+p.name)
 oval(x,y,6*k,max(1,1.1*k),'#0a0b24aa')
 local(x,y,k,()=>{
 if(knee){
  c.drawImage(tile,0,0,64,36,-32,-38,64,36)
  box(-5,-5,6,3,dark);box(-4,-5,4,2,'#4d4b64');box(-5,-3,2,3,dark);box(-6,-1,4,1,dark);box(0,-3,7,3,dark);box(2,-3,5,1,'#5e5d79')
 }else c.drawImage(tile,-32,-42)
 },tilt)
}
// Unnamed escort, always in the same gold coat. Mirror the complete pose on axis crossings.
const escort={name:'Escort',npc:true,hair:['#256079','#142840'],cut:'bob',skin:'#e6a077',accent:'#fff4d1',coat:'#d1882d',long:true}
function lead(x,y,k,mode=0,dir=1,spent=false){
 const plant=f>=212&&f<229&&k>4,knee=mode===2,run=mode===1||mode===3
 c.save();c.translate(R(x),R(y));c.scale(dir*k,k)
 const h=plant?-10+4*ease(212,225):knee?-6:-10
 const tail=run?-3:0
 c.save();c.rotate((run?.12:.07)*sin(f*.4))
 poly([tail,h,7,h-1,10,h,18,h-3,13,h+1,9,h+2,6,h+1,tail,h+3],dark)
 poly([tail,h,7,h,10,h+1,18,h-3,13,h,10,h+2,6,h+1,tail,h+2],paper)
 c.restore()
 // Atlas, scarf, legs and tool share the local origin.
 c.restore()
 c.save();c.translate(R(x),R(y));c.scale(dir,1)
 const stride=mode===1?sin(F(f/2)*.86):mode===3?(f>=200&&f<=205?-1:0):0
 if(plant)plantKnee(k)
 else person(escort,0,0,k,PI,stride,run?1:0,mode===3?-.055:run?-.24:0,0,knee)
 c.scale(k,k)
 if(knee){
   box(-2,-5,5,3,'#d3912f');box(1,-3,4,1,'#f9c350')
   box(-5,-4,4,2,'#41445b');box(3,-2,4,1,'#626577')
   box(2,-6,1,3,'#825235');box(-2,-3,5,1,'#614033');box(0,-3,1,1,sun);box(2,-2,2,2,dark);box(4,-2,2,1,'#404461')
 }
 // Single long prop drawing for both the low carry and the braced poses.
 c.save()
 if(spent&&k>4&&f>=813){
    let q=ease(821,836)
    c.translate(-1,-6);c.rotate(-.20*q);c.translate(1,6)
 }
 if(plant){const q=ease(213,227);c.translate(5*(1-q),2.05*(1-q));c.rotate(-.07*(1-q))}
 else if(!knee){c.translate(mode===3?1:run?-1:1,mode===3?-3.95:run?-5:-6);c.rotate(mode===3?-.07:-.30);c.translate(4,6)}
 box(-20,-7,21,3,dark);box(-20,-8,6,5,dark);box(-12,-9,5,2,dark)
 box(-19,-7,5,3,'#336485');box(-13,-7,12,1,'#74889c')
 box(-12,-9,4,1,'#cadccb');box(-12,-8,2,1,ice)
 box(-19,-6,13,1,spent?'#45728a':ice);box(-17,-8,1,5,sun);box(-15,-8,1,5,sun)
 box(-6,-7,3,1,paper);box(-4,-6,2,3,dark)
 box(-5,-5,2,2,escort.skin);box(-5,-4,2,1,'#ffcd89')
 
 if(knee){box(-10,-5,2,2,escort.skin);box(-2,-6,4,2,'#e59929');box(-1,-6,4,1,sun)}
 c.restore()
 c.restore()
}
function bolt(x,y,X,Y,col,w=1){
 const old=seed;seed=1+F(f/2)*93+F(abs(X+Y))
 let u=x,v=y
 for(let j=1;j<=9;j++){let d=j===9?0:1,a=x+(X-x)*j/9+(r(15)-7)*d,b=y+(Y-y)*j/9+(r(15)-7)*d;line(u,v,a,b,col,w);u=a;v=b}
 seed=old
}
function flare(x,y,s,col,amt=40){
 light(x,y,s*1.9,col+'82')
 for(let j=0;j<amt;j++){
  let a=r(T)+f*.047,l=s*(.3+r(1.4))*(1+.14*sin(f*.7+j)),u=cos(a),v=sin(a),q=s*(.01+r(.08))
  poly([x+u*l,y+v*l,x-v*q,y+u*q,x+v*q,y-u*q],j%4?col:paper)
 }
 oval(x,y,s*.44,s*.44,paper);star(x,y,s*1.5,'#ffffff')
}
function ruin(stage,spent=0){
 street();seed=77
 for(let i=0;i<2;i++){
  let path=[]
  for(let j=0;j<36;j++){let a=T*j/36,d=(i?84:105)+r(16);path.push(180+cos(a)*d*1.24,100+sin(a)*d)}
  poly(path,i?'#110e20':'#5e4860')
 }
 for(let j=0;j<18;j++){let x=80+r(196);line(x,5,x+r(15),r(55),dark,2)}
 for(let j=0;j<60;j++)rock(15+r(356),120+r(35),3+r(23))
 for(let j=0;j<2;j++)for(let i=0;i<14;i++)rock(j?281+r(94):10+r(75),74+r(101),6+r(31))
 for(let i=0;i<2;i++){let x=32+i*288;line(x,190,x+65-i*135,62,dark,14);line(x,190,x+65-i*135,62,'#8f6977',3)}
 if(!spent){
  if(f<136){vapour(95,157,62,1,true);vapour(263,142,46,3,true)}
  const u=ease(85,110)
  if(f<90)beast(182,167,3.45-.32*ease(73,90)+.062*sin(f*.31),0)
  else beast(182,167,2.79,stage)
  light(182,126,30+39*u,'#ff294477')
 }
 seed=88
 for(let j=0;j<51;j++)rock(15+r(369),169+r(64),2+r(13))
 for(let j=0;j<58;j++){let x=r(400),y=r(210);if(!spent&&abs(x-188)>67)rock(x,y-(f<136?ease(54,130):1)*(14+j%27),1+r(3)*(1+ease(69,123)),'#463048',hot)}
 grit(105,'#ffa08f')
}
function beast(x,y,s,stage=1,side=1,rear=false){
 const opening=f<135?ease(88,111):1
 c.save();c.translate(x,y);c.scale(s*side,s*(stage?.6+.4*opening:1))
 // Folded form hides the ribs and crown. The halo unfolds from the same joints.
 if(!stage){
   for(let d of [-1,1]){
     line(d*9,-9,d*16,-11,dark,6);line(d*16,-11,d*23,-1,dark,5)
     line(d*16,-11,d*22,-2,'#68213f',3);line(d*14,-11,d*19,-6,'#cc5668')
     for(let j=0;j<3;j++)line(d*(19+j*2),-4,d*(21+j*2),-1,'#c7887c')
   }
   oval(0,-9,17,11,dark)
   for(let d of [-1,1]){
     for(let j=0;j<4;j++){
       let u=16-j*2,v=-7-j*3
       poly([d*u,v+6,d*(u+1),v,d*(u-3),v-4,d*2,v+1,d*6,v+6],'#5f2d46')
       line(d*(u+1),v,d*(u-3),v-4,'#aa5362')
       line(d*(u-3),v-4,d*3,v,'#e29983')
       line(d*(u-1),v+1,d*(u-4),v+3,'#32172d')
     }
     poly([0,-13,d*6,-16,d*12,-20,d*8,-11,0,-7],dark)
     poly([0,-12,d*6,-14,d*11,-19,d*7,-12,0,-9],'#ecab90')
     line(d*2,-11,d*5,-12,paper)
   }
   oval(0,-14,5,3,dark);box(-3,-15,7,1,'#fa2350');box(-1,-15,2,2,paper)
   light(0,-14,8,'#ff01488a')
   c.restore();return
 }
 // New silhouette. A segmented, bone-edged fan extends beyond the old shell.
 for(let d of [-1,1]){
   for(let j=0;j<6;j++){
     let spread=opening===1?1:ease(89+2*(5-j),105+2*(5-j))
     let a=lerp(.2,-.16+j*.335,spread)+.02*sin(f*.22+j),u=cos(a),v=sin(a),l=14+spread*(23+(j%2)*5)
     const fan=(points,k)=>poly(points.flatMap(([m,w])=>[d*(m*u+w*v),-16-m*v+w*u]),k)
     fan([[6,-4],[l-12,-5],[l+2,-2],[l-7,4],[14,5]],dark)
     fan([[10,-2],[l-13,-4],[l,-2],[l-10,2],[14,3]],'#922550')
     fan([[l-14,-3],[l-1,-2],[l-9,1],[l-18,2]],'#ffc4a0')
     fan([[l-10,-3],[l+1,-2],[l-10,-1]],paper)
     fan([[10,-1],[l-11,-1],[l-17,1]],hot)
   }
 }
 const limb=(a,b,d,e,w=3)=>{line(a,b,d,e,dark,w+2);line(a,b,d,e,'#632747',w);line(a,b-1,d,e-1,'#ed4363',1)}
 for(let i of [-1,1]){
  limb(i*6,-14,i*19,-21);limb(i*19,-21,i*25,-4);limb(i*25,-4,i*29,-1)
  limb(i*5,-9,i*14,-5,5);limb(i*14,-5,i*17,0,4)
  for(let j=0;j<4;j++){
    let X=i*(10+j*3+stage*3),Y=-9-j*4
    limb(i*3,-6-j*3,X,Y)
    poly([X-2,Y+1,X+2,Y,X+i*2,Y-7,X-i*5,Y-10,X-i,Y-6],paper)
  }
 }
 oval(0,-14,11,13,dark)
 for(let i of [-1,1]){
  poly([0,-31,i*6,-28,i*13,-40,i*10,-26,i*5,-21,0,-19],dark)
  poly([0,-30,i*6,-26,i*12,-37,i*9,-26,i*4,-22,0,-20],'#dd9186')
  poly([0,-30,i*5,-26,i*11,-35,i*7,-26,i*3,-23,0,-24],paper)
  line(i,-25,i*5,-26,dark,2);box(i*3,-26,1,2,'#ff173d')
  for(let j=0;j<3;j++){
    let X=i*(9+stage*4-j),Y=-21+j*5
    poly([X,Y-1,X-i*7,Y+3,X-i*3,Y+2,X-i*2,Y+4,X+i*2,Y+1],'#ffc391')
  }
 }
 if(rear){
   // Spine and dorsal plates replace the face and chest on the axial pass.
   oval(0,-16,10,13,dark)
   for(let d of [-1,1]){
    poly([0,-28,d*6,-25,d*12,-37,d*8,-24,d*4,-20,0,-19],'#773450')
    line(d*12,-37,d*8,-24,'#ffa79f')
    for(let j=0;j<5;j++){
     let v=-25+j*4
     poly([d,v+2,d*10,v-2,d*8,v+2,d,v+5],'#65334d')
     line(d*2,v+2,d*9,v-1,'#c15769')
    }
   }
   for(let j=0;j<6;j++)box(-1,-25+j*3,3,2,'#ffa591')
   c.restore();return
 }
 let sz=stage?(4+4*opening)*(1+.075*sin(f*.49)):2
 light(0,-14,sz*3,'#ff005f99');oval(0,-14,sz,sz,hot);oval(0,-14,sz*.72,sz*.72,'#ff95b1')
 star(0,-14,sz*1.5,paper);oval(0,-14,sz*.45,sz*.45,paper)
 c.restore()
 if(stage&&s>2){for(let j=0;j<11;j++){let a=r(T)+f*.014;bolt(x,y-s*14,x+cos(a)*r(150),y-s*14+sin(a)*r(92),j%2?hot:'#ffb5c8')}light(x,y-s*14,68,'#ff216389')}
}
function rush(col,n,sign=1){
 for(let j=0;j<n;j++){let x=(r(540)+f*15)%540-70,y=r(H),a=r(100);poly([x,y,x+a*sign,y-a*.09,x+a*sign*.86,y-a*.09+r(3)],col)}
}
function streetCast(i){
 street();signal(91,144,1.16)
 if(i===3){
  litter(f*.12)
  const recoil=ease(143,152),step=ease(150,166)
  person(medic,260+12*step,160,5.4,f>=156&&f<165?2.36:PI,arc(150,166),1,.05*recoil)
  person(avery,133+18*recoil,201,7,PI,-arc(143,152),f>155?1:0,.025+.12*arc(139,161))
  for(let j=0;j<19;j++)rock(r(110),r(210),r(6)+1,'#583a51',hot)
  light(0,100,285,'#ff154f7b');rush('#ff7b9877',32)
 }else{
  let firing=i===9||i===16
  let x=i===16?247+48*ease(428,454):238+9*ease(310,317),y=189,k=8
  if(i===16){for(let j=0;j<6;j++)line(60+r(120),186+j*3,309,189+j*2,dark,3)}
  lead(x,y,k,2)
  let u=x-19*k,v=y-6*k
  for(let j=0;j<14;j++){let a=r(T);bolt(u,v,u+cos(a)*r(99),v+sin(a)*r(92),j%3?ice:paper)}
  if(firing){stream([u,v],[lerp(u,-65,ease(309,313)),lerp(v,79,ease(309,313))],0,18,lerp(18,99,ease(309,313)));rush('#70fffeaa',70);flare(u,v,53,ice);light(u+76,v,152,'#15bbff69')}
  else {light(u,v,103,'#00baff88');star(u,v,47);light(0,96,182,'#fc256f88')}
  for(let j=0;j<38;j++)rock(r(389),y+r(32),1+r(7),'#28273f',ice)
  if(i===16)for(let j=0;j<45;j++){let X=x+((r(105)+f*8)%105),Y=145+r(60);line(X,Y,x-10,191,j%2?sun:paper)}
 }
}
function stare(){
 grad(0,H,'#510e3b','#130f21','#125078')
 // A dedicated pixel insert, lit by the two sources.
 for(let i=0;i<2;i++){
 c.save();if(i){c.translate(W,H);c.scale(-1,-1)}
 poly([4,0,400,0,400,85,150,117,40,105],i?'#8b3858':'#e6a077')
 poly([40,0,400,0,400,35,255,24,113,74,64,112],i?'#30172e':'#8b4946')
 poly([92,29,152,45,286,83,226,98,162,94,120,77],dark)
 poly([108,42,260,82,217,92,163,88,134,75],i?hot:'#ffe6c5')
 oval(159,66,19,18,dark);oval(157,68,12,13,i?'#ff1145':'#1ed6dd');oval(159,63,7,11,dark)
 box(149,60,7,6,paper);box(162,77,6,3,paper)
 poly([79,11,140,36,270,69,304,62,272,84,125,44],dark)
 for(let j=0;j<10;j++){let x=r(393),d=r(97);poly([x,-5,x+70,-5,x-26,d,x+3,d*.3],i?'#f6ce9c':'#1b425c');line(x+68,0,x-26,d,dark,2)}
 for(let j=0;j<14;j++){let x=210+r(100);line(x,95-r(8),x-10,98,dark)}
 light(99,64,130,i?'#ff006570':'#11bdff55')
 c.restore()
 }
 line(0,139,399,86,dark,8);line(0,136,399,83,paper,1);rush('#ffffdd57',18)
}
function stream(A,B,red,a,b){
 let [x,y]=A,[X,Y]=B,L=hypot(X-x,Y-y),co=red?hot:ice
 c.save();c.translate(x,y);c.rotate(Math.atan2(Y-y,X-x))
 for(let [m,col] of [[1.37,red?'#e2176266':'#097afd66'],[1,red?'#d91874':'#187df5'],[.78,co],[.51,red?'#ffb3d1':'#c5ffff'],[.27,'#fffdee']]){
  let p=[]
  const fighting=f>=324&&f<688
  for(let s of [-1,1])for(let j=0;j<=22;j++){
    let t=s<0?j/22:1-j/22
    const wave=sin(T*t*1.35-f*.38+red*PI)
    const pulse=fighting?1+.6*Math.pow(.5+.5*wave,5)-.13*sin(9*t+f*.34):1
    const center=fighting?b*.23*sin(PI*t)*sin(7*t-f*.27+red):0
    p.push(t*L,center+s*(a+(b-a)*Math.pow(t,.64))*pulse*m*(.945+r(.11)+.075*sin(T*t*2-f*.67+s)))
  }poly(p,col)
 }
 for(let j=0;j<54;j++){
  let t=(r()+f*.066)%1,d=(a+(b-a)*t)*(r(3)-1.5),l=(1-t)*L*r()
  poly([L*t,d,L*t+l,d*1.4,L*t+l*.4,d*1.15+r(3)],j%3?co:paper)
 }
 c.restore()
}
function crash(x,y,s){
 for(let i=0;i<64;i++){
  let a=r(T)-f*.038,d=s*(.52+r(1.4))*(.87+.23*sin(f*.62+i)),X=x+cos(a)*d,Y=y+sin(a)*d,L=i%2?hot:ice
  poly([x,y,X,Y,x+cos(a+.19)*s*.61,y+sin(a+.19)*s*.61],i%5?L:sun)
  if(i%4===0)bolt(x,y,X,Y,paper)
  if(i%3===0)rock(X,Y,1+r(5),'#503255',L)
 }
 flare(x,y,s*.65,'#ffc658',27);light(x,y,s*1.44,'#ffdacf88')
}
function impact(){
 box(0,0,W,H,'#0a0716')
 for(let j=0;j<114;j++){
 let a=r(T),w=r(.14),s=35+r(228)
 poly([194,101,194+s*cos(a),101+s*sin(a),194+.33*s*cos(a+w),101+.33*s*sin(a+w)],j%6?paper:hot)
 }
 for(let j=0;j<2;j++){
 let x=j?400:0,y=j?187:26
 poly([x,y-39,194,101,x,y+38],paper);poly([x,y-28,194,101,x,y+23],dark);line(x,y,194,101,j?ice:hot,5)
 }
 star(194,101,107,dark);star(194,101,62,paper)
}
// x runs from the ruined arcade (-12) to the escort (+16).
function world(i,spent=false,lastPush=false){
 let overhead=i===0||i===17,active=i>=11
 let [az,el,scale,roll]=overhead?[0,90,10.25,0]:camera()
 const a=az*PI/180,b=el*PI/180
 function P(x,z,h=0){
   x-=2.5;let across=x*cos(a)-z*sin(a),depth=z*cos(a)+x*sin(a),u=h-(overhead?0:1.28)
   let k=scale/(1-(cos(b)*depth+sin(b)*u)/(overhead?300:44)),v=depth*sin(b)-u*cos(b)
   return [200+(across*cos(roll)-v*sin(roll))*k,114+(across*sin(roll)+v*cos(roll))*k,k]
 }
 const face=(pts,color)=>poly(pts.flatMap(p=>P(...p).slice(0,2)),color)
 const floor=(x,z,w,d,col,h=0)=>face([[x,z,h],[x+w,z,h],[x+w,z+d,h],[x,z+d,h]],col)
 const ln=(A,B,col,w=1)=>{let u=P(...A),v=P(...B);line(u[0],u[1],v[0],v[1],col,w)}
 seed=519;skyline(86)
 floor(-30,-22,60,44,'#302e49')
 for(let z=-7;z<=7;z+=1.5)ln([-30,z],[30,z],'#46405b')
 for(let x=-33;x<34;x+=1.5)ln([x,-7],[x,7],'#49415c')
 for(let x=-30;x<30;x+=4)floor(x,-.075,2,.15,'#af8a78')
 for(let d of [-1,1]){
  floor(-30,d*6,60,d*3,'#5e526b');floor(-30,d*6,60,d*.13,'#aa8485');floor(-30,d*5.6,60,d*.07,sun)
  for(let j=-30;j<30;j++)ln([j,d*6],[j,d*9],'#383451')
 }
 for(let z=-5;z<5;z++)floor(5,z,2.6,.54,'#938399')
 for(let j=0;j<220;j++){
  let x=r(40)-20,z=r(10)-5
  floor(x,z,r(.45),.09,'#17152a')
  if(j%6===0)ln([x,z],[x+1,z+.6],dark)
 }
 // Facades on the far side of the lens. The near side is cut away.
 function block(x,z,dx,dz,h,id){
  let panel=(u,v,w,g,col)=>face([[x+dx*u,z+dz*u,v],[x+dx*(u+w),z+dz*(u+w),v],[x+dx*(u+w),z+dz*(u+w),v+g],[x+dx*u,z+dz*u,v+g]],col)
  const hue=[sun,'#d57383','#afa2fa',ice][id%4]
  panel(0,0,1,h,'#24223e')
  for(let y=0;y<h;y+=3.5){
   panel(0,y,.98,.22,'#655373')
   for(let j=0;j<5;j++){
    let u=j*.19+.025
    panel(u,y+.48,.155,2.48,'#12172c')
    panel(u,y+.68,.132,2.01,r()>.75?hue:'#4f486c')
    panel(u,y+2,.132,.07,dark)
    panel(u+.061,y+.62,.014,2.12,dark)
   }
  }
  if(active&&Math.abs(x)<10){
   const windows=spent?5:f>385?4:2
   for(let j=0;j<windows;j++){
     const u=j*.19+.025
     panel(u,3.99,.15,2.45,'#121328')
     face([[x+dx*u,z,6.4],[x+dx*(u+.08),z,6.4],[x+dx*(u+.035),z,5.76]],spent?'#595374':'#9fdce8')
     if(!spent){
      const savedSeed=seed,pt=P(x+dx*u,z*.91,4.9)
      for(let m=0;m<8;m++){
       let xx=pt[0]+r(19)-8,yy=pt[1]+(r(52)+f*3)%52-12
       poly([xx,yy,xx+2,yy-4,xx+3,yy-1],m%3?ice:paper)
      }
      seed=savedSeed
     }
   }
  }
  panel(0,2.48,.98,.86,dark);panel(0,3.31,.98,.2,hue)
  for(let j=0;j<11;j++)panel(.03+j*.073,2.78,.04,.29,hue)
  panel(.83,4.25,.14,3.5,hue);for(let j=0;j<4;j++)panel(.86,4.45+j*.85,.077,.53,dark)
 }
 for(let d of [-1,1]){
  if(!overhead){
   const view=d*cos(a)*cos(b)
   c.save()
   c.globalAlpha=1-ease(.06,.34,view)
   if(view<.34)for(let j=-3;j<3;j++){
    seed=815+j*333+d*1034+2000
    block(j*9,d*9,9,0,17.5,4+j)
   }
   c.restore()
  }
  if(overhead){floor(-39,d*8,78,d*7,dark);for(let j=-4;j<4;j++){
   floor(j*8,d*8.24,7.8,d*3,'#413854');floor(j*8,d*8.03,7.8,d*.18,j%2?hot:ice)
  }}
 }
 if(!overhead&&Math.abs(cos(a))>.72){
  c.save();c.globalAlpha=ease(.72,.88,abs(cos(a)))
  let z=-Math.sign(cos(a))*6.45
  for(let x of [-10,12]){
   ln([x,z,0],[x,z,7.7],dark,3)
   ln([x-.5,z,7],[x+.5,z,7],dark,2)
  }
  for(let height of [7,7.6]){
   let [u,v]=P(-10,z,height),[U,V]=P(12,z,height)
   if(spent){wire(u,v,190,108,21,dark);wire(235,104,U,V,18,dark)}
   else wire(u,v,U,V,17,dark)
  }
  c.restore()
 }
 if(!overhead&&sin(a)*cos(b)>-19.5/44){c.save();seed=1987;block(-17,-9,0,18,14,2);face([[-17,-4],[-17,-3,5],[-17,0,7],[-17,4,4],[-17,4]],dark);c.restore()}
 if(overhead)floor(-24,-6,10,12,dark)
 seed=23723;for(let j=0;j<109;j++){
  let z=r(10)-5,x=-15+r(3.5),[X,Y,k]=P(x,z);rock(X,Y,k*r(.94)+1)
 }
 for(let [x,z] of [[-6,-4],[9,4],[2,5]]){
  floor(x-2,z-.95,4,1.9,dark);floor(x-2,z-.95,4,1.9,'#775675',.8);floor(x-1.3,z-.86,2.4,1.72,dark,.94);floor(x-.95,z-.79,1.65,1.58,'#986877',1.34);floor(x+1.8,z-.8,.16,.5,sun,.9)
  ln([x-2,z-.91,.74],[x+2,z-.91,.74],hot)
 }
 if(active&&!overhead){
   if(cos(a)<=.43)verge(1,P,face,ln,cos(a))
   if(cos(a)>=-.43)verge(-1,P,face,ln,-cos(a))
 }
 let [bx,by,bk]=P(-12,0)
 if(spent&&overhead)smallCurse(bx,by,bk*.082,true)
 else beast(bx,by,bk*.084,active?1:0,cos(a)>0?1:-1,sin(a)<-.81)
 let dx=active?16+.28*ease(421,447)+.72*ease(609,641):16
 let [px,py,k]=P(dx,0)
 let dir=cos(a)>0?1:-1
 const ally=(p,x,z)=>{let [u,v,s]=P(x,z);person(p,u,v,s*.085,PI+a,0,active?1:0)}
 ally(medic,17.7,-3.1);ally(avery,active?17.6:15,active?3.1:0)
 if(active){
  if(spent&&overhead){down(px,py,k*.085);fallenTool(px-15,py+4,.75);vapour(px-18,py,14,0)}
  else if(abs(cos(a))>.42)lead(px,py,k*.085,2,dir,spent)
  else person(escort,px,py,k*.085,PI-a,0,1)
 }else {let [u,v,s]=P(19,1.7);lead(u,v,s*.085)}
 if(active){
  let X=spent?4.5:front(),core=P(X,0,1.42+(spent?0:.18*sin(.16*f))),[xx,yy,S]=core,C=P(-12+3*ease(.79,.98,-sin(a)),0,1.52),L=P(dx-1.48,0,.8)
  if(overhead){C[1]-=12;L[1]-=8;yy-=9;core[1]=yy}
  if(f<320){approach(C,L,core);return}
  for(let j=0;j<39;j++){let t=r(T),d=1+r(5);ln([X+cos(t)*d,sin(t)*d],[X+cos(t+.18)*(d+.7),sin(t+.18)*(d+.7)],dark,2)}
  for(let j=0;j<110;j++){
    let t=r(T),life=spent?1:(r()+f*.031)%1,d=1+r(6)*life,[x,y,k]=P(X+d*cos(t),d*sin(t),r(4)*sin(PI*life))
    rock(x,y,r(k*.3)+1,'#33223b',j%2?ice:hot)
  }
  if(spent){
   let [cx,cy]=P(4.5,0)
   oval(cx,cy,49,overhead?31:10,'#120f2299')
   for(let j=0;j<47;j++){let a=r(T);rock(cx+cos(a)*48,cy+sin(a)*(overhead?30:11),r(4)+1,'#49374c','#bc786b')}
   if(overhead){vapour(cx+18,cy,29,2,true);vapour(cx-24,cy,35,3,true)}
  }else{
  for(let [p,col] of [[C,hot],[L,ice]])light(p[0],p[1],p[2]*6,col+'80')
  let beams=[[C,1],[L,0]].sort((u,v)=>u[0][2]-v[0][2])
  const bias=pressure(),surge=arc(324,337)+arc(477,499)+arc(554,580)+arc(633,662)
  const grow=.32+.68*ease(323,332)+.22*surge
  groundWave(P,X,bias)
  for(let [p,col] of beams){
   let amp=1+(col?bias:-bias)*.48+.065*sin(f*.6+col*2)
   stream(p,core,col,p[2]*(col?.59:.42)*amp,S*(col?2.66:2.25)*amp*grow)
   flare(p[0],p[1],p[2]*.8*amp,col?hot:ice,12)
  }
  const radius=S*(3.65-.45*arc(355,397))*grow*(1+.075*sin(f*.55))
  crash(xx,yy,radius)
  frontSpray(xx,yy,radius,bias,cos(a))
  if(!overhead){
   for(let j=0;j<6;j++){let u=r(T)+f*.018;bolt(xx,yy,xx+cos(u)*r(189),yy+sin(u)*r(150),j%2?ice:hot)}
   
   
  }
  }
 }
 if(active&&!overhead){
   if(cos(a)>.43)verge(1,P,face,ln,cos(a))
   if(cos(a)<-.43)verge(-1,P,face,ln,-cos(a))
   if(!spent&&f>=686&&f<704){
     const power=ease(686,703),[xx,yy]=P(front(),0,1.42+.18*sin(.16*f))
     light(xx,yy,57+134*power,'#fff5dfaa')
     for(let j=0;j<7;j++){
       let a=f*.25+j*.93
       c.beginPath();c.ellipse(xx,yy,11+power*16,20+power*(55+j*6),a,0,T)
       c.strokeStyle=j%2?ice:paper;c.lineWidth=1+power;c.stroke()
     }
   }
 }
 grit(83,'#ffc484')
}
// A held warning over the run. Draw on a seven-pixel cap grid, independent of fonts.
function warning(){
 const font={O:[14,17,17,17,17,17,14],U:[17,17,17,17,17,17,14],T:[31,4,4,4,4,4,4],F:[31,16,16,30,16,16,16],H:[17,17,17,31,17,17,17],E:[31,16,16,30,16,16,31],W:[17,17,17,21,21,21,10],A:[14,17,17,31,17,17,17],Y:[17,17,10,4,4,4,4],'!':[4,4,4,4,4,0,4]}
 poly([0,7,325,0,285,24,307,27,252,42,266,56,214,42,0,50],dark)
 line(0,9,311,1,sun,2);line(0,48,206,41,ice,2)
 for(let d of [1,0]){
 let x=18
 for(let char of 'OUT OF THE WAY!'){
  if(char===' '){x+=10;continue}
  font[char].forEach((row,y)=>{for(let u=0;u<5;u++)if(row&(16>>u))box(x+u*3+F((6-y)/2)+d*2,18+y*3-F(x/39)+2*d,3,3,d?'#714454':x>166?sun:paper)})
  x+=19
 }}
}
function litter(t){
 for(let j=0;j<7;j++){
  let x=(76*j+25+t*(11+j))%450-20,y=144+sin(j+t*.72)*22
  poly([x,y,x+6,y-2,x+9,y+1,x+2,y+3],j%2?'#ffe4af':'#a9aece')
 }
}
function vapour(x,y,size,phase,dust=false){
 phase-=f*.15
 for(let j=0;j<3;j++)for(let k=0;k<23;k++){
   let t=k/22,d=size*(.04+t*.085),u=x+(j-1)*size*.085+sin(t*10+j+phase)*d+t*size*.22,v=y-t*size*(1-j*.15)
   oval(u,v,d,d*.64,dust?'#b6969719':k>15?'#bad6e418':'#dcffff33')
   if(!dust&&j===1&&k<14)box(u-d,v,2,3,'#ffffefad')
 }
}
function smallCurse(x,y,k,awake){
 c.save();c.translate(x,y);c.scale(k,k)
 oval(0,0,15,2,'#0b0b1caa')
 for(let d of [-1,1]){
   line(d*3,-4,d*9,-6,dark,4);line(d*9,-6,d*12,-1,dark,3)
   line(d*6,-5,d*9,-7,'#9e4956');line(d*10,-5,d*12,-1,'#ff9481')
 }
 oval(0,-5,7,5,dark);oval(0,-6,6,3,'#683044')
 for(let j=0;j<3;j++)line(-4,-6+j*2,4,-6+j*2,'#351c35')
 const stir=ease(774,788)
 c.translate(stir*2,-stir*4+.36*sin(f*.31))
 oval(0,-8,7,5,dark)
 for(let d of [-1,1]){
   poly([0,-7,d*7,-11,d*9,-15,d*8,-8,0,-5],paper)
   line(d*2,-9,d*6,-11,'#dc796d')
 }
 if(awake){box(-3,-11,7,2,hot);box(0,-12,1,4,paper);light(0,-10,8,'#fa005d8c')}
 else box(-2,-10,5,1,'#812741')
 c.restore()
}
function down(x,y,k,sign=1){
 // Keep the head from the Stride atlas and bend only the upper body over the lap.
 const tile=createCanvas(48,48),t=tile.getContext('2d')
 t.translate(22,24);sprite(t,escort,'Stride',PI,0,0,0,0)
 c.save();c.translate(R(x),R(y));c.scale(sign*k,k)
 oval(0,0,9,1.5,'#0a0b24bb')
 for(let b of [-5,1]){box(b,-3,6,3,dark);box(b+1,-3,4,1,'#474866');box(b+3,-2,2,1,'#8285a2');box(b,-2,2,1,'#575c7b')}
 poly([-5,-3,-3,-8,2,-8,5,-2,-1,-1],dark)
 poly([-4,-3,-2,-8,1,-7,4,-3,0,-2],'#c5812a')
 line(1,-7,4,-4,sun)
 line(0,-7,5,-5,paper,2);line(5,-5,6,-3,paper)
 const buckle=ease(833,845),nod=arc(842,852)
 local(-.7-2.3*buckle,-6.5+1.25*nod,1,()=>{c.drawImage(tile,11,12,22,13,-11,-12,22,13)},-.09-.48*buckle-.13*nod+.024*sin(f*.3))
 line(-2,-6,-5,-1,dark,3);line(-2,-6,-5,-2,'#eca643',2);box(-6,-1,2,1,escort.skin)
 c.restore()
}
function fallenTool(x,y,k){
 c.save();c.translate(x,y);c.scale(k,k)
 oval(0,0,12,1,'#0c091c99');box(-10,-2,20,2,dark);box(-10,-3,6,3,dark);box(-9,-2,12,1,'#46738a')
 box(-8,-3,1,3,sun);box(-6,-3,1,3,sun);box(-3,-4,4,2,dark);box(-3,-4,3,1,'#ababab')
 box(4,-2,1,2,'#b8aeaf');box(7,-3,3,1,'#37344a')
 c.restore()
}
function after(i){
 seed=245
 if(i===23||i===24){
  // Anchor the break and its aftermath on the exact same crosswalk.
  world(15,true)
  shock()
 }else if(i===25||i===26){
  ruin(0,1);box(0,0,400,225,'#17193261')
  for(let j=0;j<12;j++){
   let x=60+j*23,y=157+cos(j*4)*14
   poly([x,y,x+17,y-2,x+cos(j)*33,y-9],j%2?'#d98f76':'#9e5b63')
   line(x,y,x+13,y-3,'#ffbb8f')
  }
  if(i===25){
   beast(182,165,3.22-1.48*ease(742,773),0)
   for(let j=0;j<11;j++){let a=j*.31,x=182-(73+42*ease(742,770))*cos(a),y=154-(71-26*ease(742,770))*sin(a)-45*arc(742,765)+42*ease(752,768);poly([x,y,x+16,y+6,x-17*cos(a),y-21*sin(a)],'#d87871')}
   vapour(141,160,75,1,true)
  }else{
   smallCurse(182,167,2.35+.05*sin(f*.36),f>776)
   for(let j=0;j<9;j++)box(165+r(55),90+r(62),1,2,hot)
  }
  vapour(238,163,93,2,true)
 }else if(i===27||i===28){
   c.save();c.translate(W,0);c.scale(-1,1)
   street();signal(91,144,1.16)
   box(0,0,400,225,'#161c3366');litter(f*.19)
   for(let j=0;j<7;j++)line(66+j*14,187+j*2,297,188+j*2,dark,2)
   collapse()
   c.restore()
 }else world(17,true)
}
function strain(i){
 if(i===30){
  // The light is steady, then a fracture travels out from the mask.
  grad(0,H,'#260f37','#5a1743','#145b80')
  beast(234,445,13,1)
  const crack=[[231,143],[255,122],[248,110],[278,95],[271,87],[295,59],[303,64],[339,21]]
  for(let j=1;j<crack.length && j<=1+F(ease(520,544)*7);j++){
   line(...crack[j-1],...crack[j],dark,3)
   line(...crack[j-1],...crack[j],ice,1)
  }
  if(f>535)poly([279,94,306,100,325,86,307,103,279,97],dark)
  if(f>538){line(301,99,312,114,dark,1);line(277,97,256,84,dark)}
  if(f>531)poly([249,109,248,83,241,69,252,85,252,108],dark)
  for(let j=0;j<18&&f>537;j++){let x=285+r(113)*ease(537,563),y=35+r(80)-arc(537,565)*40;poly([x,y,x+9,y-4,x+5,y+9],j%2?paper:'#ff8581')}
  rush('#65fdff8a',26);light(108,180,210,'#05caff75');light(310,78,66,'#69eeff6b')
 }else if(i===31){
  reaction()
 }else if(i===32){
  // Reverse angle from pavement height, holding on a single cracked stripe.
  grad(0,H,'#181734','#4f4061','#171529')
  for(let j=0;j<130;j++){let x=r(400),y=r(225);box(x,y,1+r(39),1,'#bb99ca38')}
  poly([0,81,400,52,400,71,0,122],'#cda9a0')
  for(let j=0;j<7;j++){let a=54+r(153),b=155+r(48);line(a,b,391,b-25,dark,5);line(a,b,391,b-25,'#b67562')}
  c.save();c.translate(151-45*ease(610,650),170);c.scale(-1,1)
  lead(0,0,15,2);c.restore()
  for(let j=0;j<29;j++){let a=(r(100)+f*11)%100,b=130+r(85);line(85-45*ease(610,650)+r(26),165+r(6),a,b,j%2?sun:'#ff7433',1);if(j%3===0)star(a,b,6)}
  for(let j=0;j<23;j++)rock(r(415),176+r(52),r(10)+1,'#412840',ice)
  light(400,41,223,'#10d5ff8c')
 }else{
  grad(0,H,'#191330','#20102c','#392944')
  for(let j=0;j<130;j++){
   let a=r(T),l=50+r(195),x=182+l*cos(a),y=102+l*sin(a)
   poly([182+cos(a)*r(45),102+sin(a)*r(45),x,y,x+sin(a)*6,y-cos(a)*6],j%2?'#233e61':'#762451')
  }
  stream([-24,158],[182,102],0,66,10);stream([386,43],[182,102],1,80,10)
  for(let j=0;j<5;j++){
   c.save();c.translate(182,102);c.rotate(.56+j*.09+.075*(f-692))
   for(let k=0;k<80;k++){
    let a=k*T/80,b=a+.081,h=65+10*j,w=13+j*2
    line(w*cos(a),h*sin(a),w*cos(b),h*sin(b),j%2?ice:sun,2)
   }
   c.restore()
  }
  flare(182,102,50,paper);light(182,102,95,'#fff4bd99')
 }
}
function paint(i){
 if(f>=314&&f<320)return world(11)
 if((f>=428&&f<519)||(f>=551&&f<577)||(f>=635&&f<704))return world(15,false,true)
 seed=i+8
 if(i>=30)strain(i)
 else if(i===4||i===5||i>=20&&i<=22)rescue()
 else if(i>=23)after(i)
 else if(i===17)world(15,false,true)
 else if(i===0||(i>=11&&i<=15))world(i)
 else if(i===1||i===2||i===8){ruin(i===1?0:1);if(i===8){stream([181,128],[lerp(181,464,ease(299,303)),lerp(128,187,ease(299,303))],1,20,lerp(20,108,ease(299,303)));flare(180,128,67,hot);rush('#ff8b9999',49)}}
 else if(i===7)stare()
 else if(i===10)impact()
 else if(i===16){c.save();c.translate(W,0);c.scale(-1,1);streetCast(i);rush('#ff448bbc',17);c.restore()}
 else if(i===18){
   grad(0,H,'#18102c','#561d45','#180c25')
   beast(276,323,9,1)
   stream([276,196],[-46,89],1,18,73);flare(277,196,46,hot);rush('#6effffca',33,-1);light(103,100,172,'#00a1ff56')
   for(let j=0;j<20;j++)rock(r(165),r(225),r(10)+1,'#171229',ice)
 }else if(i===19){
   grad(0,H,'#141836','#226483','#250a2b')
   for(let j=0;j<57;j++){let a=r(T),x=215+cos(a)*220,y=110+sin(a)*220;poly([x,y,x+22,y+9,214,105],j%2?'#763454':'#123051')}
   stream([-20,196],[215,103],0,42,62);stream([421,30],[215,103],1,45,71)
   for(let j=0;j<11;j++){
     let angle=j*.59+f*.081,d=78+r(90),color=[hot,sun,ice,paper][j%4]
     let p=[]
     for(let t=0;t<=22;t++){let f=t/22,a=angle+f*.84,s=d*(.66+.34*f)+r(5);p.push(215+cos(a)*s,103+sin(a)*s*.68)}
     for(let t=22;t>=0;t--){let f=t/22,a=angle+f*.84,s=d*(.66+.34*f)-sin(f*PI)*11;p.push(215+cos(a)*s,103+sin(a)*s*.68)}
     poly(p,color)
   }
   crash(215,103,81)
   for(let j=0;j<24;j++){let a=r(T)+f*.015;rock(215+cos(a)*180,103+sin(a)*119,2+r(14),'#251836',j%2?ice:hot)}
 }else streetCast(i)
}

// Film clock. All continuous motion is sampled on the approved 24 fps timeline.
let f=0
const clamp=u=>max(0,min(1,u)),lerp=(a,b,u)=>a+(b-a)*u
function ease(a,b,t=f){let u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
function arc(a,b,t=f){return sin(PI*clamp((t-a)/(b-a)))}
function track(keys,t=f){
 let j=0;while(j<keys.length-2&&t>keys[j+1][0])j++
 let a=keys[j],b=keys[j+1],u=clamp((t-a[0])/(b[0]-a[0]))
 return a.slice(1).map((n,k)=>lerp(n,b[k+1],u))
}
function camera(){
 if(f>=428){
   const drift=ease(428,519),counter=ease(519,651),build=ease(651,701)*(1-ease(703,720))
   return [-188+7*drift-7*counter,14+5*drift-5*counter,10+1.22*drift-1.22*counter+1.2*build,.04-.035*drift+.035*counter]
 }
 const t=clamp((f-324)/103),u=t*t*(3-2*t)*.48+t*.52
 const az=-24-164*u
 const profile=track([[0,35,10.45,-.13],[.25,22,11.5,-.06],[.41,18,13.5,0],[.66,29,10.8,.1],[1,14,10,.04]],u)
 return [az,...profile]
}
// Curb, drains, rail and signal are in the street's world coordinates.
// Draw the far side before the cast and the near side after it.
function verge(d,P,face,ln,near){
 const z=d*7.85
 for(let x=-26;x<26;x+=2){
   face([[x,z,0],[x+2,z,0],[x+2,z,.27],[x,z,.27]],'#292238')
   face([[x,z,.27],[x+2,z,.27],[x+2,z+d*1.1,.27],[x,z+d*1.1,.27]],'#51455e')
   ln([x,z,.27],[x+1.92,z,.27],'#cc9291')
   if(x%6===0){
     for(let k=0;k<6;k++)ln([x+.16*k,z-d*.23],[x+.16*k,z-d*.56],'#2b2337')
     ln([x+.3,z,.3],[x+.3,z,1.04],dark,3)
     ln([x+.3,z,.83],[x+.3,z,.97],sun,2)
   }
   if((x>=-10&&x<0)||(x>=10&&x<18)){
     for(let h of [.61,.91])ln([x,z,h],[x+2,z,h],dark,2)
     ln([x,z,.98],[x+2,z,.98],'#846176')
     ln([x,z,.27],[x,z,1],dark,2)
   }
 }
 // Recessed roofs and stair enclosures beyond the footpath. All
 // surfaces use the same vanishing point as the street lamps.
 if(near>.05){
 c.save();c.globalAlpha=ease(.05,.39,near)
 for(let j=-4;j<=3;j++){
   const x=j*7.5,y=d*9.25,accent=(j+4)%3===1?'#bf706e':'#487b97'
   function slab(u,v,w,l,h,col){
     const z=y+d*v,Z=z+d*l
     face([[u,z,h],[u+w,z,h],[u+w,Z,h],[u,Z,h]],col)
   }
   slab(x,0,7.5,11,.08,'#1a1a30')
   slab(x,.35,7.32,9,.14,'#28253c')
   slab(x,.5,7.2,.14,.14,accent)
   for(let q=0;q<4;q++)slab(x+q*1.83,1.1,.06,8,.15,dark)
   slab(x+.3,1.23,6.55,.17,.16,'#453f5a')
   for(let n=0;n<4;n++)slab(x+.65+n*1.55,1.31,.11,.75,.16,'#453f5a')
   const X=x+(j%2===0?1.1:3.8),Z=y+d*3.85
   slab(X-.45,3.1,3.3,3.45,.16,dark)
   face([[X,Z,.16],[X+2.45,Z,.16],[X+2.45,Z,1.36],[X,Z,1.36]],'#131426')
   for(let i of [0,2.45])face([[X+i,Z,.16],[X+i,Z+d*1.95,.16],[X+i,Z+d*1.95,1.36],[X+i,Z,1.36]],'#16152a')
   slab(X,3.85,2.45,1.95,1.36,'#4b435d')
   for(let n=0;n<7;n++)slab(X+.18,4.05+.21*n,2.07,.12,1.37,dark)
   slab(X,3.85,2.45,.11,1.4,accent)
   for(let k=0;k<3;k++){
     const U=x+.66+k*1.9
     slab(U,7.1,1.52,2.1,.29,dark)
     slab(U+.1,7.23,1.3,1.8,.31,'#423556')
     slab(U+.15,7.28,1.2,.12,.32,accent)
     slab(U+.58,7.25,.08,1.8,.34,dark)
   }
 }
 c.restore()
 }
 if(d<0)return
 // Signal arm points over the road, with the curb as a stable base.
 const x=-13.8
 const [sx,sy,scale]=P(x,z,0)
 if(sx < -130 || sx>530)return
 const stroke=(a,b,color,w)=>ln([x,...a],[x,...b],color,Math.max(1,R(scale*w)))
 stroke([z,.22],[z,3.88],dark,.23)
 stroke([z-.06,.3],[z-.06,3.85],'#85617a',.043)
 stroke([z,3.73],[4.82,3.73],dark,.14)
 stroke([z,3.84],[4.82,3.84],'#835775',.04)
 stroke([z,.28],[z,.78],dark,.43)
 face([[x,4.85,3.16],[x,6.42,3.16],[x,6.42,3.96],[x,4.85,3.96]],dark)
 stroke([4.85,3.96],[6.42,3.96],'#c78683',.047)
 for(let n=0;n<3;n++){
   const [u,v,s]=P(x,5.12+n*.49,3.55)
   oval(u,v,s*.153,s*.16,n?'#413449':'#ff3848')
   if(!n){light(u,v,s*.6,'#ff274a88');box(u-1,v-1,2,2,paper)}
 }
}
function rescue(){
 street();signal(91,144,1.16)
 person(medic,356,151,4.4,PI,0,1)
 litter((f-173)*.14)
 let t=F(f/2)*2
 const x=track([[173,385],[185,286],[197,210],[201,192],[205,186],[211,180],[221,179]])[0]
 const y=182+R(2*abs(sin(t*.41)))*(1-ease(193,199))
 const [ax,ay,as,tilt]=track([[173,137,183,5.55,0],[201,137,191,5.8,0],[204,125,194,5.95,-.105],[209,66,207,6.22,-.24],[215,12,224,6.65,-.49],[221,-68,261,7,-.48]])
 // Both arms are painted by fieldSprite. No drawn sleeve, elbow, palm or extension overlay.
 const averyPose=()=>person(avery,ax,ay,as,PI,f<203?0:sin(t*.55),f<204?0:1,tilt)
 if(f<=202)averyPose()
 lead(x,y,5.25,f<194?1:3)
 if(f>202)averyPose()
 const dust=arc(195,218)
 if(dust>0)for(let j=0;j<14;j++){
   let u=clamp((f-195-r(6))/17),dx=222+r(70)*u,dy=182-r(19)*sin(u*PI)
   line(dx,dy,dx+9*dust,dy-2,'#feb88a')
 }
 if(f>202&&f<216)for(let j=0;j<12;j++){
   let v=r(120)+67;line(ax+19,v,ax+25+r(48),v-14,'#ffe9c462')
 }
 light(-24,100,237,'#ff155558')
 if(f<197){
   rush('#ffc18c55',32)
   c.save();c.translate(-260*(1-ease(173,176)),0);warning();c.restore()
 }
}
function shock(){
 const t=f-704,u=clamp(t/11)
 if(t<11){
  c.save();c.globalAlpha=1-u*u
  for(let j=0;j<63;j++){
   let a=r(T),l=(.22+u*1.9)*(r(133)+25),x=cos(a)*l,y=sin(a)*l*.58
   line(180+x*.68,110+y*.68,180+x,110+y,j%2?ice:hot,2)
  }
  for(let j=0;j<2;j++){
   c.beginPath();c.ellipse(180,110,(25+j*7+t*23),(18+j*5+t*12),-.04,0,T)
   c.lineWidth=3-u*2;c.strokeStyle=j?ice:paper;c.stroke()
  }
  flare(180,110,55*(1-u)+6,paper);light(180,110,159,'#fff4b6bf');c.restore()
 }
 for(let j=0;j<5;j++)vapour(167+(j-2)*(7+35*ease(704,737)),141,8+(76+j*4)*ease(704,731),j,true)
 for(let j=0;j<74;j++){
  let x=r(260)-130,y=r(114)
  box(180+x*ease(704,727),140-y*arc(704,743+j%19),2,1,j%2?sun:ice)
 }
}


const shots=[0,44,90,135,173,197,201,205,212,222,258,300,310,320,324,348,367,386,405,428,454,477,519,564,610,651,687,704,715,742,773,813,840,887,924]
const ids=[0,1,2,3,4,5,20,21,22,6,7,8,9,10,11,12,13,14,15,16,18,19,30,31,32,17,33,23,24,25,26,27,28,29]
function draw(frame){
 f=frame
 const j=shots.findLastIndex(t=>t<=frame),id=ids[j],u=ease(shots[j],shots[j+1])
 c.save();box(0,0,W,H,dark)
 let zoom=1,X=200,Y=113
 if(id===0){zoom=1+.12*u;X=70}
 if(id===1||id===2){zoom=1+.085*ease(44,89)-.085*ease(90,111);X=182;Y=151}
 if(id===3){zoom=1+.09*u;X=135}
 if(id===6){zoom=1+.08*u;X=150}
 if(id===7){zoom=1.02+.13*u;X=175}
 if(f<314&&(id===9||id===8))zoom=1+.09*(1-u)
 if(id===30&&f<551){zoom=1+.10*ease(519,550);X=231}
 if(f>=687&&f<720){zoom=1+.56*ease(687,703)*(1-ease(703,720));X=180;Y=111}
 if(id===25||id===26){zoom=1+.19*ease(742,813);X=182;Y=155}
 if(id===29){zoom=1+.13*(1-ease(887,914));X=242}
 c.translate(X,Y);c.scale(zoom,zoom);c.translate(-X,-Y)
 paint(id)
 if(f<173)ambientMotion()
 if(id===7){
  light(160,67,43+22*u,'#39dfff55');star(152+18*u,67,12*arc(258,300),paper)
 }
 if(id===1||id===2||id===3||id===6||(id===30&&f<551)||(f>=577&&f<610)||id===27||id===28){
  seed=153
  for(let p=0;p<32;p++){
    let x=(r(470)+f*(id===3?2:1))%470-28,y=(r(270)+540-f*.49)%270
    box(x,y,1+r(1.4),1,p%2?'#ffbc8877':'#afffff77')
  }
 }
 c.restore()
}
for(const arg of process.argv.slice(2)){
 const [a,b]=arg.split('-').map(Number)
 for(let n=a;n<=(b??a);n++){
  draw(n);write(dir+String(n).padStart(4,'0')+'.png',canvas.toBuffer('image/png'))
 }
}



// Measured on the same street axis as the crosswalk. Positive pressure favors the curse.
function pressure(){
 return .38*arc(332,365)-.38*arc(366,391)+.64*arc(390,446)-.94*arc(455,539)
       +.96*arc(541,628)+.57*arc(630,666)-.32*arc(662,692)
}
function front(){
 const keys=[[314,2.5],[334,2.5],[359,4.4],[384,1.4],[426,6],[454,5.4],[477,3.9],[514,-4.2],[545,-4.8],[551,-4.5],[576,3.3],[614,7.9],[635,8.6],[651,9.7],[679,4.5],[704,4.5]]
 let j=0;while(j<keys.length-2&&f>keys[j+1][0])j++
 const [a,x]=keys[j],[b,y]=keys[j+1]
 return lerp(x,y,ease(a,b))+.23*sin(f*.38)*ease(325,338)
}
function approach(C,L,core){
 const q=(f-313)/6.22
 for(let [p,col,ratio] of [[C,1,.3+.7*q],[L,0,q*q*.48+q*.52]]){
   let x=lerp(p[0],core[0],ratio),y=lerp(p[1],core[1],ratio)
   let hue=col?hot:ice
   light(p[0],p[1],56,hue+'70')
   stream(p,[x,y],col,4,9+5*ratio)
   light(x,y,35,hue+'a0')
   oval(x,y,8,9,hue);oval(x,y,5,5,paper);star(x,y,16)
 }
}
function groundWave(P,X,bias){
 const hue=bias>0?hot:ice
 let [cx,cy,k]=P(X,0,0)
 light(cx,cy,k*6,hue+'59')
 // Throw fragments out in parabolic arcs from the moving compression zone.
 for(let j=0;j<43;j++){
  const t=(j*.618+f*.022)%1,a=j*2.39,d=.6+t*(3+j%6)
  const [x,y,s]=P(X+cos(a)*d-bias*t*3,sin(a)*d,(1+j%5)*4*t*(1-t))
  if(t<.88)rock(x,y,s*(.05+(j%4)*.06),'#463450',hue)
 }
 for(let j=0;j<3;j++){
  let t=(f/30+j/3)%1
  c.save();c.globalAlpha=.7*(1-t)
  for(let i=0;i<40;i++){
   let a=i*T/40,b=a+.16,d=1+t*5.6
   let u=P(X+cos(a)*d,sin(a)*d,.08),v=P(X+cos(b)*d,sin(b)*d,.08)
   line(u[0],u[1],v[0],v[1],j===1?hue:paper)
  }
  c.restore()
 }
}
function frontSpray(x,y,s,bias,dir){
 let sign=Math.sign(dir*bias)
 c.save();c.globalAlpha=.84
 for(let j=0;j<30;j++){
   let t=(j*.619+f*.047)%1,dx=sign*t*s*(1.4+abs(bias)),dy=(j%2?1:-1)*s*(.32+t)*(1+(j%5)*.19)
   line(x+dx*.68,y+dy*.76,x+dx,y+dy,j%4?(bias>0?hot:ice):paper,j%3?1:2)
 }
 c.restore()
}

function plantKnee(k){
 // Use the native upper body unmodified. The back knee travels down and the front boot stays planted.
 let q=ease(212,224),sink=arc(222,228)
 const tile=createCanvas(48,48),t=tile.getContext('2d')
 t.translate(24,24);sprite(t,escort,'Stride',PI,0,0,0,0)
 let raw=t.getImageData(0,0,48,48)
 for(let i=3;i<raw.data.length;i+=4)if(raw.data[i]<250)raw.data[i]=0
 t.resetTransform();t.putImageData(raw,0,0)
 oval(0,0,6*k,1.1*k,'#09081c99')
 c.save();c.scale(k,k)
 let hip=-6+3*q,back=-4+3.2*q
 for(let [w,col] of [[3,dark],[2,'#393a57']]){
   line(0,hip,1,back,col,w);line(1,back,5,-1,col,w)
   line(0,hip,-3-q,-4.5+.5*q,col,w);line(-3-q,-4.5+.5*q,-4,-1,col,w)
 }
 box(-6,-1,4,1,dark);box(4,-1,3,1,dark)
 c.translate(-.6*arc(212,225),-10+4*q+.6*sink)
 c.rotate(-.12*arc(212,225))
 c.drawImage(tile,0,0,48,29,-24,-24,48,29)
 c.restore()
}
function collapse(){
 // The muzzle sags before the grip opens. The prop and body then fall on separate clocks.
 let sag=ease(821,836)
 if(f<=835)lead(285,190,7,2,1,true)
 else down(285-6*ease(836,843),190+2*ease(836,844),7)
 let fall=clamp((f-835)/6),settle=arc(841,847)
 let tx=222-57*fall-18*ease(841,850),ty=168+34*fall*fall-8*settle
 if(f>835){
   const tilt=-.18+.18*fall+.06*settle
   local(tx,ty,1,()=>fallenTool(0,0,7),tilt)
 }
 const X=f<=835?157:tx-56,Y=f<=835?140+23*sag:ty-18
 vapour(X,Y,98-27*ease(863,887),0)
 vapour(X+48,Y-8,58,1)
 if(f>=841&&f<859){
   let u=(f-841)/18
   for(let j=0;j<14;j++){
    let x=246+(j%2?1:-1)*u*(18+r(59)),y=192-r(24)*sin(PI*u)
    box(x,y,3,1,j%2?'#878099':'#c1a08b')
   }
 }
}
function ambientMotion(){
 seed=681
 if(f<44){
   for(let i=0;i<3;i++)vapour(48+i*18,99+i*14,26+i*7,i,true)
   const pulse=.5+.5*sin(f*.42)
   light(53,100,24+32*pulse,'#fb1c5644')
   for(let i=0;i<13;i++){
    let x=(r(470)+f*(1.6+i*.05))%455-30,y=62+r(116)+sin(i+.26*f)*5
    line(x,y,x+4,y+sin(f*.35+i)*2,'#dbc7b5')
   }
   if(f%22<10){box(125,70,3,2,sun);light(126,70,12,'#ff76357a')}
 }else if(f<135){
   const life=ease(46,111)
   for(let j=0;j<45;j++){
    let dx=(j%2?1:-1)*(74+r(145)),dy=r(158)-50
    const u=(j*.347+life*.75)%1
    const x=182+dx*(1-u),y=126+dy*(1-u)-25*sin(u*PI)
    line(x,y,x+dx*.024,y+dy*.024,j%3?hot:'#f3be93')
   }
 }else{
   let u=arc(135,173)
   for(let j=0;j<13;j++){
     let x=(r(400)+f*(j%4+2))%430-15,y=178-r(126)*u
     if(x<95||x>320)rock(x,y,1+r(3),'#452e49',hot)
   }
 }
}

// New, right-facing eye drawing. Follow the pressure from the opposite end
// of the street with the gaze before the lower lid tightens.
function reaction(){
 const pull=ease(577,594),strain=ease(590,603),flinch=arc(586,595)
 const dx=R(10*pull+2*flinch),dy=R(3*flinch+2*strain)
 const pinch=R(10*strain+8*flinch),x=214+dx,y=125+dy
 c.save()
 c.translate(208,130);c.scale(1+.083*pull,1+.083*pull);c.translate(-208,-130)
 box(-8,-8,422,245,'#e59874')
 poly([0,0,400,0,400,118,350,129,307,186,280,143,140,173,0,175],'#b4615a')
 poly([0,197,207,184,292,153,330,124,315,188,225,225,0,225],'#ffc18b')
 poly([322,102,381,225,326,225,299,171],'#ffe4ac')
 for(let j=0;j<9;j++)line(122+j*8,198-j,110+j*7,210-j,'#af5a54',2)
 // Upper socket, eye white and the hard shadow beneath the lid.
 const top=81+dy,bot=173-pinch
 const outline=[34,154,124,114,223,top,278,top+4,309,116,302,142,264,bot-5,180,bot+14,78,bot+7]
 poly(outline,dark)
 c.save()
 c.beginPath();c.moveTo(58,154);c.lineTo(164,120);c.lineTo(238,top+6)
 c.lineTo(281,top+16);c.lineTo(299,122);c.lineTo(293,139)
 c.lineTo(256,bot-9);c.lineTo(158,bot+6);c.lineTo(87,bot-1);c.closePath();c.clip()
 box(0,49,352,155,'#fff0cf')
 poly([24,130,272,58,310,122,208,122,64,170],'#ca9fa4')
 oval(x,y,45,48,dark);oval(x,y,38,41,'#11516e')
 oval(x,y+10,35,30,'#0eb8bf');oval(x,y+16,30,22,'#63f2e7')
 for(let j=0;j<15;j++){
  let a=j*.20
  line(x+cos(a)*25,y+sin(a)*26,x+cos(a)*34,y+sin(a)*35,j%3?ice:'#1798a7',2)
 }
 oval(x+5,y-4,19-5*strain,30-5*strain,dark)
 oval(x+6,y-3,9-3*strain,21,'#051326')
 box(x-25,y-11,11,11,paper);box(x-13,y-7,4,4,paper);box(x+16,y+21,7,4,paper)
 c.save();c.beginPath();c.arc(x,y,39,0,T);c.clip()
 let h=y+10-R(15*pull)
 poly([x+46,h-9,x-18,h+6,x-42,h+15,x-8,h+11,x+46,h+3],hot)
 line(x+43,h-4,x-28,h+10,paper,3)
 star(x+27-39*pull,h+2,4+17*arc(579,605))
 c.restore();c.restore()
 poly([0,157,138,101,258,71+dy,289,89+dy,219,98+dy,108,146,63,161,0,156],dark)
 poly([20,141,80,102,9,113,195,68+pinch,272,65+pinch,190,91+pinch,133,101],dark)
 line(107,184-pinch,148,193-pinch,'#923e44',3)
 line(177,bot+21,223,bot+12,'#923e44',2)
 // Teal fringe kicked left by the blast, a rim of pink on the exposed side.
 let wind=R(4*sin(f*.52))
 const hair=[-30,-20,387,-18,355,33,400,25,342,93,313,74,359+wind,163,272,96,232,36,110+wind,79,140,46,21+wind,87,70,42,-20,56]
 poly(hair,dark)
 poly([-8,-6,373,-6,324,36,392,30,341,82,290,40,341+wind,143,269,76,240,23,129+wind,68,172,30,47,72,104,25,-9,47],'#163b54')
 poly([80,0,269,0,231,20,168,42,193,23,93,48,146,14],'#21637a')
 poly([232,0,304,0,269,14,309+wind,94,265,53],'#205b70')
 poly([371,0,320,40,338,40,305,60,337,48,377,32,327,36,380,0],'#f48c98')
 line(302,53,344+wind,142,'#f68296',3)
 line(283,42,306,86,'#468594',2)
 for(let i=0;i<4;i++)line(71+i*12,161,61+i*12,154,dark)
 const bead=9*pull+4*strain
 poly([65,180+bead,60,191+bead,63,197+bead,69,197+bead,71,191+bead],'#af5d59')
 box(65,187+bead,3,7,paper)
 light(394,99,214,'#ff29536e');light(x,y+10,73,'#23ffff37')
 c.restore()
}
