// Original chip score • 144 BPM • 10 frames per beat at 24 fps.
import {writeFileSync} from 'node:fs'
export function score(dir){
 const rate=44100,beat=rate*5/12,n=84*beat,mix=new Float32Array(n)
 let seed=77
 function tone(start,len,key,gain,type='tri',slide=0,attack=.005){
  const dur=len*beat,at=Math.round(start*beat),hz=440*2**((key-69)/12)
  let p=0,last=0
  for(let j=0;j<dur&&at+j<n;j++){
   let t=j/rate,f=j/dur
   p=(p+hz*2**((slide*f+Math.sin(t*36)*Math.min(.065,t*.2))/12)/rate)%1
   if(type==='kick')p=(p+125*Math.exp(-t*33)/rate)%1
   let wave=type==='tri'?1-4*Math.abs(p-.5):type==='kick'?Math.sin(p*2*Math.PI):type==='noise'?(seed=seed*16807%2147483647)/1073741824-1:type==='hollow'?(p<.25?.75:-.25):p<.5?1:-1
   let env=Math.min(1,t/attack,(1-f)*17)*Math.exp(-f*(type==='noise'?5:type==='kick'?4:1.25))
   last+=.64*(wave-last)
   mix[at+j]+=gain*env*last
  }
 }
 const roots=[38,38,34,33,38,34,31,33,38,34,41,36,38,34,31,33]
 for(let bar=0;bar<16;bar++){
  let b=bar*4,key=roots[bar],major=[34,41,36,33].includes(key),ch=[0,7,12,major?16:15,19,22,19,7]
  if(bar===7)continue
  for(let k of [0,7,12])tone(b,3.95,key+k,.068,'tri',0,.22)
  for(let i=0;i<16;i++){
   let t=b+i/4
   if(t<8&&i%8||t<16&&i%4||t<24&&i%2)continue
   tone(t,.29,key+24+ch[i%8],i%4?.032:.052,'hollow')
   if(t>=32||i%4===0)tone(t+.375,.24,key+24+ch[i%8],.014,'hollow')
   if(t>=16&&i%2===0)tone(t,.21,92,(i%4?.048:.09),'noise')
  }
  for(let i of (bar>=8?[0,.75,1.5,2,2.75,3.5]:[0,2])){
   tone(b+i,.62,key+(i===2.75?12:0),.21,'tri')
   if(bar>=3)tone(b+i,.46,42,.25,'kick',-8)
  }
  if(bar>=4)for(let i of (bar>=8?[1,3]:[2])){
   tone(b+i,.52,67,.19,'noise');tone(b+i,.24,55,.115,'tri',-7)
  }
 }
 function phrase(start,notes,level){
  let b=start
  for(let [key,len] of notes){
   if(key)for(let [d,g] of [[0,level],[.375,level*.23],[.75,level*.13]])tone(b+d,len*.91,key,g,'pulse',0,.013)
   b+=len
  }
 }
 phrase(2,[[74,1],[69,.5],[70,2],[0,2.5],[76,1],[74,2],[69,1],[70,1],[73,2]],.048)
 phrase(16,[[62,1.5],[65,.5],[69,1],[74,1],[77,1.5],[76,.5],[74,2],[67,.5],[69,.5],[70,1],[73,1],[76,1]],.069)
 tone(28,1.2,74,.1,'tri',12);tone(29,.67,86,.06,'hollow',-12)
 tone(30,.9,32,.31,'kick');tone(31,.5,55,.11,'hollow',19)
 tone(32,3,38,.32,'kick',-12);tone(32,2.2,74,.24,'noise')
 phrase(32,[[81,1.5],[77,.5],[76,.5],[74,1],[69,.5],[70,1.5],[74,.5],[77,2],[81,1],[84,.5],[81,.5],[79,1],[77,1],[76,2.5],[72,.5],[74,1],[81,1.5],[77,.5],[76,.5],[74,1],[69,.5],[70,1.5],[74,.5],[77,1],[81,1],[79,1.5],[77,.5],[76,1],[74,1],[73,3]],.08)
 // Stronger downbeat and a half-time low voice. Leave space for the rest before contact.
 tone(19.95,.36,63,.12,'noise');tone(20.1,.65,44,.22,'kick',-9)
 for(let j=0;j<4;j++)tone(30+j*.25,.16,58+4*j,.035,'hollow')
 for(let b=32;b<62;b+=4){
  const root=roots[b/4]
  for(let off of [0,1.5,2.75]){
   tone(b+off,.93,root,.22,'tri')
   tone(b+off,.54,root+12,.106,'hollow')
   tone(b+off,.42,45,.32,'kick',-11)
  }
  for(let off of [1,3])tone(b+off,.37,57,.075,'pulse',-12)
  for(let off of [0,.75,1.5,2.75])tone(b+off,.28,root+31,.052,'hollow')
 }
 tone(32,2,50,.19,'tri',-12);tone(32,.45,83,.12,'noise')
 for(let t=32;t<62;t+=8)tone(t,2.4,98,.136,'noise')
 // Abruptly leave the rhythm section behind at the collapse.
 for(let i=61.84*beat|0;i<n;i++)mix[i]*=Math.max(0,Math.min(1,(62-i/beat)/.16))
 tone(62,4,40,.41,'kick',-14);tone(62,2.8,62,.19,'noise')
 for(let t of [63,67,71,75,79]){
  tone(t,4.35,t===79?38:43,.054,'tri',0,.2)
  tone(t,4.35,50,.045,'tri',0,.27)
 }
 for(let t of [68.9,69.33])tone(t,.38,39,.17,'kick',-6)
 phrase(69,[[74,.8],[69,1],[70,2]],.027)
 tone(72.9,3,75,.075,'noise');tone(75.6,2.9,76,.065,'noise')
 tone(75.6,.28,62,.085,'tri',-11);tone(75.67,.27,79,.048,'hollow')
 tone(75.88,.62,42,.15,'kick',-9)
 phrase(78,[[65,1.25],[64,1],[62,2.5]],.033)
 const buf=Buffer.alloc(n*2)
 for(let i=0;i<n;i++){
  let gain=Math.min(1,(n-i)/20000,i/400)
  if(i>29.72*beat&&i<30*beat)gain=0
  buf.writeInt16LE(Math.round(28500*Math.tanh(mix[i]*1.55)*gain),2*i)
 }
 writeFileSync(dir+'score.pcm',buf)
}
