// Run from the CNS root. All coordinates are authored at 400 x 225.
import {readFileSync as read, writeFileSync as write,mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
import {pixels,fieldCast} from '../actors.mjs'
import {execFileSync} from 'node:child_process'
const {createCanvas}=await import('@napi-rs/canvas').catch(()=>createRequire(process.execPath)('@napi-rs/canvas'))
const dir='local/beam-04/',out='CNS-Beam-04'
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
 const knee=mode===2,run=mode===1||mode===3
 c.save();c.translate(R(x),R(y));c.scale(dir*k,k)
 const h=knee?-6:-10
 const tail=run?-3:0
 poly([tail,h,7,h-1,10,h,18,h-3,13,h+1,9,h+2,6,h+1,tail,h+3],dark)
 poly([tail,h,7,h,10,h+1,18,h-3,13,h,10,h+2,6,h+1,tail,h+2],paper)
 // Atlas, scarf, legs and tool share the local origin.
 c.restore()
 c.save();c.translate(R(x),R(y));c.scale(dir,1)
 person(escort,0,0,k,PI,run?1:0,run?1:0,mode===3?-.065:run?-.24:0,0,knee)
 c.scale(k,k)
 if(knee){
   box(-2,-5,5,3,'#d3912f');box(1,-3,4,1,'#f9c350')
   box(-5,-4,4,2,'#41445b');box(3,-2,4,1,'#626577')
   box(2,-6,1,3,'#825235');box(-2,-3,5,1,'#614033');box(0,-3,1,1,sun);box(2,-2,2,2,dark);box(4,-2,2,1,'#404461')
 }
 // Single long prop drawing for both the low carry and the braced poses.
 c.save()
 if(!knee){c.translate(mode===3?1:run?-1:1,mode===3?-3.95:run?-5:-6);c.rotate(mode===3?-.07:-.30);c.translate(4,6)}
 box(-20,-7,21,3,dark);box(-20,-8,6,5,dark);box(-12,-9,5,2,dark)
 box(-19,-7,5,3,'#336485');box(-13,-7,12,1,'#74889c')
 box(-12,-9,4,1,'#cadccb');box(-12,-8,2,1,ice)
 box(-19,-6,13,1,spent?'#45728a':ice);box(-17,-8,1,5,sun);box(-15,-8,1,5,sun)
 box(-6,-7,3,1,paper);box(-4,-6,2,3,dark)
 box(-5,-5,2,2,escort.skin);box(-5,-4,2,1,'#ffcd89')
 if(knee){box(-10,-5,2,2,escort.skin);box(-2,-6,4,2,'#e59929');box(-1,-6,4,1,sun)}
 c.restore()
 if(!knee){
  line(-2,-8,0,-5,dark,3);line(-2,-8,0,-5,'#e5932b',2);box(-1,-6,2,2,escort.skin)
  box(-1,-5,2,1,'#ffcd89')
  if(mode===3){box(0,-6,3,3,dark);box(1,-6,2,2,'#bf751c');box(0,-4,2,2,escort.skin)}
 }
 c.restore()
}
function bolt(x,y,X,Y,col,w=1){
 let u=x,v=y
 for(let j=1;j<=9;j++){let d=j===9?0:1,a=x+(X-x)*j/9+(r(15)-7)*d,b=y+(Y-y)*j/9+(r(15)-7)*d;line(u,v,a,b,col,w);u=a;v=b}
}
function flare(x,y,s,col,amt=40){
 light(x,y,s*1.9,col+'82')
 for(let j=0;j<amt;j++){
  let a=r(T),l=s*(.3+r(1.4)),u=cos(a),v=sin(a),q=s*(.01+r(.08))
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
 if(!spent)beast(182,167,stage?2.79:3.45,stage)
 for(let j=0;j<51;j++)rock(15+r(369),169+r(64),2+r(13))
 for(let j=0;j<58;j++){let x=r(400),y=r(210);if(!spent&&abs(x-188)>67)rock(x,y,1+r(stage?8:3),'#463048',hot)}
 grit(105,'#ffa08f')
}
function beast(x,y,s,stage=1,side=1,rear=false){
 c.save();c.translate(x,y);c.scale(s*side,s)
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
     let a=-.16+j*.335,u=cos(a),v=sin(a),l=37+(j%2)*5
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
 let sz=stage?8:2
 light(0,-14,sz*3,'#ff005f99');oval(0,-14,sz,sz,hot);oval(0,-14,sz*.72,sz*.72,'#ff95b1')
 star(0,-14,sz*1.5,paper);oval(0,-14,sz*.45,sz*.45,paper)
 c.restore()
 if(stage&&s>2){for(let j=0;j<11;j++){let a=r(T);bolt(x,y-s*14,x+cos(a)*r(150),y-s*14+sin(a)*r(92),j%2?hot:'#ffb5c8')}light(x,y-s*14,68,'#ff216389')}
}
function rush(col,n,sign=1){
 for(let j=0;j<n;j++){let x=r(540)-70,y=r(H),a=r(100);poly([x,y,x+a*sign,y-a*.09,x+a*sign*.86,y-a*.09+r(3)],col)}
}
function streetCast(i){
 street();signal(91,144,1.16)
 if(i===3){
  person(medic,260,160,5.4,PI,0,1,0);person(avery,139,201,7,PI,0,0,.04)
  for(let j=0;j<19;j++)rock(r(110),r(210),r(6)+1,'#583a51',hot)
  light(0,100,285,'#ff154f7b');rush('#ff7b9877',32)
 }else if(i===4){
  person(medic,358,151,4.4,PI,0,1);person(avery,88,191,6,PI,0,1);lead(261,184,6,1);rush('#ffae9a88',68);light(0,100,251,'#ff307477')
 }else if(i===5){
  person(avery,120,181,6,0,-1,0,-.48);lead(222,186,7,3)
  line(202,137,112,130,dark,21);line(202,137,112,130,'#b9752b',15);line(157,138,122,128,'#ffbd58',5);box(100,120,18,15,escort.skin)
  rush('#ffeece77',46);star(116,130,24);light(0,128,211,'#ff2072aa')
 }else{
  let firing=i===9||i===16
  let x=i===16?295:238,y=189,k=8
  if(i===16){for(let j=0;j<6;j++)line(60+r(120),186+j*3,309,189+j*2,dark,3)}
  lead(x,y,k,2)
  let u=x-19*k,v=y-6*k
  for(let j=0;j<14;j++){let a=r(T);bolt(u,v,u+cos(a)*r(99),v+sin(a)*r(92),j%3?ice:paper)}
  if(firing){stream([u,v],[-45,83],0,18,92);rush('#70fffeaa',70);flare(u,v,53,ice);light(u+76,v,152,'#15bbff69')}
  else {light(u,v,103,'#00baff88');star(u,v,47);light(0,96,182,'#fc256f88')}
  for(let j=0;j<38;j++)rock(r(389),y+r(32),1+r(7),'#28273f',ice)
  if(i===16)for(let j=0;j<45;j++){let x=302+r(105),y=145+r(60);line(x,y,285,191,j%2?sun:paper)}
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
  for(let s of [-1,1])for(let j=0;j<=22;j++){
    let t=s<0?j/22:1-j/22;p.push(t*L,s*(a+(b-a)*Math.pow(t,.64))*m*(.91+r(.19)))
  }poly(p,col)
 }
 for(let j=0;j<54;j++){
  let t=r(),d=(a+(b-a)*t)*(r(3)-1.5),l=(1-t)*L*r()
  poly([L*t,d,L*t+l,d*1.4,L*t+l*.4,d*1.15+r(3)],j%3?co:paper)
 }
 c.restore()
}
function crash(x,y,s){
 for(let i=0;i<64;i++){
  let a=r(T),d=s*(.52+r(1.4)),X=x+cos(a)*d,Y=y+sin(a)*d,L=i%2?hot:ice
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
 let [az,el,scale,roll]=overhead?[0,90,10.25,0]:[
   [-24,35,10.45,-.13],[-58,22,11.5,-.06],[-92,18,13.5,0],[-132,29,10.8,.1],[-188,14,10,.04]
 ][i-11]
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
   const windows=spent?5:i>=14?4:2
   for(let j=0;j<windows;j++){
     const u=j*.19+.025
     panel(u,3.99,.15,2.45,'#121328')
     face([[x+dx*u,z,6.4],[x+dx*(u+.08),z,6.4],[x+dx*(u+.035),z,5.76]],spent?'#595374':'#9fdce8')
     if(!spent){
      const savedSeed=seed,pt=P(x+dx*u,z*.91,4.9)
      for(let m=0;m<8;m++){
       let xx=pt[0]+r(19)-8,yy=pt[1]+r(52)-12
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
  if(!overhead&&d*cos(a)<.07)for(let j=-3;j<3;j++)block(j*9,d*9,9,0,17.5,4+j)
  if(overhead){floor(-39,d*8,78,d*7,dark);for(let j=-4;j<4;j++){
   floor(j*8,d*8.24,7.8,d*3,'#413854');floor(j*8,d*8.03,7.8,d*.18,j%2?hot:ice)
  }}
 }
 if(!overhead&&Math.abs(cos(a))>.72){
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
 }
 if(!overhead&&sin(a)>-.8){block(-17,-9,0,18,14,2);face([[-17,-4],[-17,-3,5],[-17,0,7],[-17,4,4],[-17,4]],dark)}
 if(overhead)floor(-24,-6,10,12,dark)
 for(let j=0;j<109;j++){
  let z=r(10)-5,x=-15+r(3.5),[X,Y,k]=P(x,z);rock(X,Y,k*r(.94)+1)
 }
 for(let [x,z] of [[-6,-4],[9,4],[2,5]]){
  floor(x-2,z-.95,4,1.9,dark);floor(x-2,z-.95,4,1.9,'#775675',.8);floor(x-1.3,z-.86,2.4,1.72,dark,.94);floor(x-.95,z-.79,1.65,1.58,'#986877',1.34);floor(x+1.8,z-.8,.16,.5,sun,.9)
  ln([x-2,z-.91,.74],[x+2,z-.91,.74],hot)
 }
 let [bx,by,bk]=P(-12,0)
 if(spent&&overhead)smallCurse(bx,by,bk*.082,true)
 else beast(bx,by,bk*.084,active?1:0,cos(a)>0?1:-1,i===13)
 let dx=active?(i===17||spent||lastPush?17:16):16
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
  let X=i===17||lastPush||spent?4.5:2.5,core=P(X,0,1.42),[xx,yy,S]=core,C=P(i===13?-9:-12,0,1.52),L=P(dx-1.48,0,.8)
  if(overhead){C[1]-=12;L[1]-=8;yy-=9;core[1]=yy}
  for(let j=0;j<39;j++){let t=r(T),d=1+r(5);ln([X+cos(t)*d,sin(t)*d],[X+cos(t+.18)*(d+.7),sin(t+.18)*(d+.7)],dark,2)}
  for(let j=0;j<110;j++){
    let t=r(T),d=1+r(6),[x,y,k]=P(X+d*cos(t),d*sin(t),r(4))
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
  for(let [p,col] of beams){stream(p,core,col,p[2]*(col?.59:.42),S*(col?2.66:2.25));flare(p[0],p[1],p[2]*.85,col?hot:ice,12)}
  crash(xx,yy,S*(i===13?3.7:4.1))
  if(!overhead){
   for(let j=0;j<6;j++){let u=r(T);bolt(xx,yy,xx+cos(u)*r(189),yy+sin(u)*r(150),j%2?ice:hot)}
   if(i===12)signal(460,271,1.89)
   if(i===14)signal(78,283,1.8)
  }
  }
 }
 if(active&&!overhead){
  // Near rooftop parapets give the camera a physical edge to pass.
  if(i!==13){
   let left=i===14,base=i===15?197:154
   c.save();if(left){c.translate(W,0);c.scale(-1,1)}
   for(let j=0;j<4;j++){
    let x=410-j*93,y=base+j*(i===15?1:48)
    poly([x-100,y+(i===15?1:49),x,y,420,y+10,420,239,x-100,239],dark)
    line(x-100,y+(i===15?1:49),x,y,'#99718c',2)
    for(let l=0;l<6;l++)line(x-l*16,y+6+(i===15?0:l*8),x-l*16,225,'#3a3451',2)
   }
   c.restore()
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
function rescue(n){
 street();signal(91,144,1.16)
 person(medic,356,151,4.4,PI,0,1)
 litter(n*.55)
 const x=[288,199,182,177,177][n]
 if(n<3)person(avery,[143,137,128][n],181+n*3,5.55,PI,n===2?.6:0,0,n===2?-.17:0)
 lead(x,182,5.5,n===0?1:3)
 if(n>0){
  // Six pixels from shoulder to palm in native Stride scale.
  // Rotate two segments of fixed length. Only the torso carries the hand forward.
  const sx=x-11,sy=135
  const upper=[0,2.00,2.63,2.83,1.98][n],lower=[0,3.88,3.63,3.46,3.47][n]
  const ex=sx+16*cos(upper),ey=sy+16*sin(upper)
  const hx=ex+15*cos(lower),hy=ey+15*sin(lower)
  const dab=(p,q,size,k)=>box(p-size/2,q-size/2,size,size,k)
  for(let [w,col] of [[17,dark],[11,'#b86a21']]){
   line(sx,sy,ex,ey,col,w);line(ex,ey,hx,hy,col,w)
   dab(ex,ey,w,col)
  }
  line(sx-1,sy-3,ex-1,ey-3,sun,5);line(ex-1,ey-3,hx,hy-3,sun,5)
  dab(hx,hy,13,dark);box(hx-5,hy-5,8,10,escort.skin);box(hx-5,hy-5,3,5,paper)
  const boot=215
  line(x+10,175,boot,181,dark,10);line(x+8,173,boot-1,178,'#433f59',4);box(boot-7,178,14,6,dark)
  for(let j=0;j<7;j++)line(boot+6+j*4,184-r(4),boot+17+j*4,177-r(4),'#f1b587')
  if(n===2){star(hx-4,hy,12);light(hx,hy,23,'#ff994f66')}
 }
 if(n===3||n===4){
  for(let j=0;j<13;j++){let y=85+r(115);line(121,y,51,y+20,'#ffe9c474')}
  if(n===3)person(avery,67,205,6.1,PI,1,1,-.32)
  else person(avery,50,238,6.8,PI,-1,1,-.43)
 }
 light(-24,100,237,'#ff155558')
 if(n===0){rush('#ffc18c55',32);warning()}
}
function vapour(x,y,size,phase,dust=false){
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
 c.translate(awake?2:0,awake?-4:0)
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
 local(-3,-7,1,()=>{c.drawImage(tile,11,12,22,13,-11,-12,22,13)},-.58)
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
  if(i===23){
   for(let j=0;j<44;j++){
    let a=r(T),l=r(133)+20,u=cos(a),v=sin(a)*.58
    line(180+u*l*.68,110+v*l*.68,180+u*l,110+v*l,j%2?ice:hot,2)
   }
   for(let j=0;j<2;j++)for(let k=0;k<99;k++){
    let a=k*T/99
    line(180+cos(a)*(99+j*25),110+sin(a)*(56+j*15),180+cos(a+.07)*(99+j*25),110+sin(a+.07)*(56+j*15),j?ice:paper,2)
   }
   flare(180,110,45,paper);light(180,110,143,'#fff4b6aa')
  }else{
   for(let j=0;j<4;j++)vapour(133+j*38,141,74+j*6,j,true)
   for(let j=0;j<80;j++)box(48+r(300),50+r(96),2,1,j%2?sun:ice)
  }
 }else if(i===25||i===26){
  ruin(0,1);box(0,0,400,225,'#17193261')
  for(let j=0;j<12;j++){
   let x=60+j*23,y=157+cos(j*4)*14
   poly([x,y,x+17,y-2,x+cos(j)*33,y-9],j%2?'#d98f76':'#9e5b63')
   line(x,y,x+13,y-3,'#ffbb8f')
  }
  if(i===25){
   beast(182,165,2,0)
   for(let j=0;j<11;j++){let a=j*.31,x=182-100*cos(a),y=130-73*sin(a);poly([x,y,x+16,y+6,x-17*cos(a),y-21*sin(a)],'#d87871')}
   vapour(141,160,75,1,true)
  }else{
   smallCurse(182,167,2.4,true)
   for(let j=0;j<9;j++)box(165+r(55),90+r(62),1,2,hot)
  }
  vapour(238,163,93,2,true)
 }else if(i===27||i===28){
   c.save();c.translate(W,0);c.scale(-1,1)
   street();signal(91,144,1.16)
   box(0,0,400,225,'#161c3366');litter(i)
   for(let j=0;j<7;j++)line(66+j*14,187+j*2,297,188+j*2,dark,2)
   if(i===27){
     lead(285,190,7,2,1,true);vapour(157,140,99,0);vapour(208,139,55,1)
   }else{
     fallenTool(149,200,7);down(280,191,7);vapour(93,178,101,1);vapour(139,171,66,2)
   }
   c.restore()
 }else world(17,true)
}
function strain(i){
 if(i===30){
  // The light is steady, then a fracture travels out from the mask.
  grad(0,H,'#260f37','#5a1743','#145b80')
  beast(234,445,13,1)
  const crack=[[231,143],[255,122],[248,110],[278,95],[271,87],[295,59],[303,64],[339,21]]
  for(let j=1;j<crack.length;j++){
   line(...crack[j-1],...crack[j],dark,3)
   line(...crack[j-1],...crack[j],ice,1)
  }
  poly([279,94,306,100,325,86,307,103,279,97],dark)
  line(301,99,312,114,dark,1);line(277,97,256,84,dark)
  poly([249,109,248,83,241,69,252,85,252,108],dark)
  for(let j=0;j<18;j++){let x=289+r(113),y=r(80);poly([x,y,x+9,y-4,x+5,y+9],j%2?paper:'#ff8581')}
  rush('#65fdff8a',26);light(108,180,210,'#05caff75');light(310,78,66,'#69eeff6b')
 }else if(i===31){
  // A matching close-up with the reflection of the opposing color crossing the iris.
  grad(0,H,'#101d36','#7a495a','#f3946c')
  seed=15;stare()
  const eye=createCanvas(W,H);eye.getContext('2d').drawImage(canvas,0,0)
  c.save();c.translate(548,-5);c.scale(-1,1);c.drawImage(eye,0,0,840,459);c.restore()
  rush('#c6ffff85',35,-1);light(386,81,210,'#ff386396')
  for(let k=0;k<3;k++)line(163+k*9,124,248-k*6,132+k*4,hot,2)
  star(220,132,22,paper)
 }else if(i===32){
  // Reverse angle from pavement height, holding on a single cracked stripe.
  grad(0,H,'#181734','#4f4061','#171529')
  for(let j=0;j<130;j++){let x=r(400),y=r(225);box(x,y,1+r(39),1,'#bb99ca38')}
  poly([0,81,400,52,400,71,0,122],'#cda9a0')
  for(let j=0;j<7;j++){let a=54+r(153),b=155+r(48);line(a,b,391,b-25,dark,5);line(a,b,391,b-25,'#b67562')}
  c.save();c.translate(124,170);c.scale(-1,1)
  lead(0,0,15,2);c.restore()
  for(let j=0;j<29;j++){let a=r(100),b=130+r(85);line(55+r(26),165+r(6),a,b,j%2?sun:'#ff7433',1);if(j%3===0)star(a,b,6)}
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
   c.save();c.translate(182,102);c.rotate(.56+j*.09)
   for(let k=0;k<80;k++){
    let a=k*T/80,b=a+.081,h=65+10*j,w=13+j*2
    line(w*cos(a),h*sin(a),w*cos(b),h*sin(b),j%2?ice:sun,2)
   }
   c.restore()
  }
  flare(182,102,50,paper);light(182,102,95,'#fff4bd99')
 }
}
function render(i){
 seed=i+8
 if(i===4||i===5||i>=20&&i<=22)rescue(i<6?i-4:i-18)
 else if(i>=30)strain(i)
 else if(i>=23)after(i)
 else if(i===17)world(15,false,true)
 else if(i===0||(i>=11&&i<=15))world(i)
 else if(i===1||i===2||i===8){ruin(i===1?0:1);if(i===8){stream([181,128],[423,179],1,20,99);flare(180,128,67,hot);rush('#ff8b9999',49)}}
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
     let angle=j*.59,d=78+r(90),color=[hot,sun,ice,paper][j%4]
     let p=[]
     for(let t=0;t<=22;t++){let f=t/22,a=angle+f*.84,s=d*(.66+.34*f)+r(5);p.push(215+cos(a)*s,103+sin(a)*s*.68)}
     for(let t=22;t>=0;t--){let f=t/22,a=angle+f*.84,s=d*(.66+.34*f)-sin(f*PI)*11;p.push(215+cos(a)*s,103+sin(a)*s*.68)}
     poly(p,color)
   }
   crash(215,103,81)
   for(let j=0;j<24;j++){let a=r(T);rock(215+cos(a)*180,103+sin(a)*119,2+r(14),'#251836',j%2?ice:hot)}
 }else streetCast(i)
}
const frames=[]
for(let i=0;i<34;i++){
 render(i)
 const pic=createCanvas(W,H);pic.getContext('2d').drawImage(canvas,0,0);frames.push(pic)
 write(dir+i+'.png',pic.toBuffer('image/png'))
}
function overview(w,file){
 const pic=createCanvas(3*w,12*(w*.5625+19)),p=pic.getContext('2d');p.imageSmoothingEnabled=false
 p.fillStyle='#0a0914';p.fillRect(0,0,pic.width,pic.height)
 frames.forEach((im,i)=>{let x=i%3*w,y=F(i/3)*(w*.5625+19);p.drawImage(im,x,y,w,w*.5625);p.fillStyle=paper;p.font='12px Arial';p.fillText(String(i+1),x+7,y+w*.5625+14)})
 write(file,pic.toBuffer('image/png'))
}
const order=[...frames.slice(0,6),...frames.slice(20,23),...frames.slice(6,16),frames[16],frames[18],frames[19],frames[30],frames[31],frames[32],frames[17],frames[33],...frames.slice(23,30)]
frames.splice(0,34,...order)
overview(320,dir+'test.png')
const sample=createCanvas(1212,693),sc=sample.getContext('2d')
sc.imageSmoothingEnabled=false;sc.fillStyle=dark;sc.fillRect(0,0,sample.width,sample.height)
;[6,22,23,26].forEach((i,j)=>sc.drawImage(frames[i],j%2*612,F(j/2)*350,600,338))
write(out+'-Preview.png',sample.toBuffer('image/png'))
import {score} from './score.mjs'
const notes=[
 [0,'After the hit','Overhead','Avery and the Medic face the wrecked arcade. An escort hangs back.'],
 [44,'Folded in the rubble','Push in','The curse lies folded under the concrete. A pulse slips between the plates.'],
 [90,'The shell unfolds','Hold','A fan of bone opens behind the mask. The ribs separate around the charge.'],
 [135,'No way out','Reverse','The glow reaches both players at once. Avery rocks back on his heels.'],
 [173,'Out of the way!','Dialogue cut-in','The escort shouts and charges into view. Keep the warning above the action.'],
 [197,'Plant','Locked camera','The escort plants a foot and reaches Avery before he can turn.'],
 [201,'Contact','Three-quarter profile','The palm meets the shoulder. Avery’s weight starts to shift.'],
 [205,'Release','Follow-through','The hand opens. Avery carries on toward the near curb under his own momentum.'],
 [212,'Clear the lane','Hold the street','Avery passes the lens. The escort takes the space he left.'],
 [222,'One knee','Low profile','The escort drops. A line of cyan gathers along the cursed tool.'],
 [258,'One breath','Eye insert','Both sides commit. Hold their eyelines as the pulse drops out.'],
 [300,'First discharge','Hard cut','The curse tears a pink channel through the dust.'],
 [310,'The answer','Reverse','The escort answers in cyan. Both releases fit inside a single beat each.'],
 [320,'Contact','Ink frame','A four-frame burst of ink marks the first contact.'],
 [324,'Two ends of the street','Orbit 1 / 5','Start high and tilted. The crossing stripes set the scale of the blast.'],
 [348,'Past the signal','Orbit 2 / 5','Descend toward the wreckage. A traffic light passes close to the lens.'],
 [367,'Behind the curse','Orbit 3 / 5','Look straight down the street. The collision hides the escort for a moment.'],
 [386,'Across the line','Orbit 4 / 5','Clear the opposite corner. The cyan beam emerges on the left.'],
 [405,'Hold the reverse','Orbit 5 / 5','Level out across the street. Both sides are still standing their ground.'],
 [428,'Giving ground','Escort close-up','The escort skids back. Sparks trace the distance across the asphalt.'],
 [454,'Pressure','Tight on the curse','Cyan fragments cross the mask. The curse forces more light through its ribs.'],
 [477,'The seam buckles','Inside the clash','The colors twist together. Hold on the collision until the mask starts to split.'],
 [519,'Hairline fracture','Mask insert','A cyan crack crosses the bone. It widens before either beam gives way.'],
 [564,'Hold on','Eye insert','Pink light runs through the reflection in the escort’s eye.'],
 [610,'No purchase','Pavement level','A single stripe slides past under the kneeling figure.'],
 [651,'Last push','Street wide','Both streams move past the crossing. The pressure is about to break.'],
 [687,'A single point','Compression','The light contracts for a fraction of a second.'] ,
 [704,'The break','Street wide','Both streams snap off. A pressure wave runs out across the intersection.'],
 [715,'Aftershock','Same lens','Dust hangs over the torn road. A few lights are still on.'],
 [742,'Shedding the crown','Back at the arcade','The bony fan breaks apart. The curse folds in on itself.'],
 [773,'Still alive','Locked camera','A smaller shape lifts its head. One red eye burns in the rubble.'],
 [813,'Overheated','Reverse profile','The cyan light fades. Steam curls over the escort’s face.'],
 [840,'Spent','Hold','The tool falls to the street. The escort slumps onto both knees.'],
 [887,'Back to the street','Overhead','Avery is clear. The escort is down. The little curse is still moving.']
]
const pad=n=>String(n).padStart(2,'0')
const timing=f=>pad(F(f/24))+'.'+pad(R(f%24/24*100))
const ff=(...args)=>execFileSync('ffmpeg',['-loglevel','error','-y',...args])
score(dir)
ff('-f','s16le','-ar','44100','-ac','1','-i',dir+'score.pcm','-b:a','144k',dir+'music.mp3')
const sheet=createCanvas(1680,9550),g=sheet.getContext('2d')
g.imageSmoothingEnabled=false
function text(t,x,y,color=paper,font='bold 24px Arial'){
 g.fillStyle=color;g.font=font;g.fillText(t,x,y,font==="20px Arial"?792:font==="18px Consolas"?334:1600)
}
g.fillStyle='#10101d';g.fillRect(0,0,1680,9550)
text('CNS    /    CINEMATIC   02                                       STORYBOARD    04',32,54,ice,'bold 22px Consolas')
text('BEAM CLASH',30,122,paper,'bold 62px Arial')
text('34 PANELS     /     38.50 s     /     24 FPS',1124,116,'#aba9c4','22px Consolas')
const images=[]
for(let i=0;i<34;i++){
 const q=frames[i],x=32+(i%2)*816
 // The reading sheet uses paired panels. The full-resolution boards are embedded separately.
 const info=notes[i],s=i>=14&&i<=18?ice:hot
 const Y=157+F(i/2)*550
 g.drawImage(q,x,Y,800,450)
 text(pad(i+1),x,Y+36+450,s,'bold 26px Consolas')
 text(info[1],x+52,Y+486,paper,'bold 27px Arial')
 text(info[2].toUpperCase()+'    '+timing(info[0])+'s',x+460,Y+486,'#b5b3ce','18px Consolas')
 text(info[3],x,Y+520,'#b5b3ce','20px Arial')
 images.push(q.toDataURL())
}
write(out+'.png',sheet.toBuffer('image/png'))
write(out+'.html',read('arena/beam-04/view.html','utf8').replace('NOTES_JSON',JSON.stringify(notes)).replace('BOARDS_JSON',JSON.stringify(images)).replace('MUSIC_DATA',read(dir+'music.mp3').toString('base64')))
if(!process.argv.includes('--quick')){
 // Encode only the still boards, with exact frame holds.
 let stream=[]
 for(let i=0;i<34;i++){
   let bytes=frames[i].toBuffer('image/png')
   for(let j=notes[i][0];j<(notes[i+1]?.[0]??924);j++)stream.push(bytes)
 }
 execFileSync('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','24','-i','-','-f','s16le','-ar','44100','-ac','1','-i',dir+'score.pcm','-vf','scale=1600:900:flags=neighbor','-pix_fmt','yuv420p','-c:v','libx264','-crf','14','-c:a','aac','-b:a','160k','-movflags','+faststart',out+'.mp4'],{input:Buffer.concat(stream)})
}


