// Original chip score • 144 BPM • 10 frames per beat at 24 fps.
import {writeFileSync} from 'node:fs'
export function score(dir){
 const rate=44100,beat=rate*5/12,n=38.5*rate,mix=new Float32Array(n)
 let seed=77
 // 44 accelerating beats fit exactly between frames 320 and 704. Map onset and duration
 // separately so pitch never follows playback speed. One second of air, then 15 beats at 110.2.
 const hit=320/24,breakAt=704/24,returnAt=breakAt+1
 function clock(b){
   if(b<=32)return b*5/12
   if(b<=76)return hit+2*(b-32)/(2.4+Math.sqrt(2.4**2+2*.04375*(b-32)))
   if(b<=78)return breakAt+(b-76)/2
   return returnAt+(b-78)*(38.5-returnAt)/15
 }
 function tone(start,len,key,gain,type='tri',slide=0,attack=.005){
  const dur=Math.round((clock(start+len)-clock(start))*rate),at=Math.round(clock(start)*rate),hz=440*2**((key-69)/12)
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
 const roots=[38,38,34,33,38,34,31,33,38,34,41,36,38,34,31,33,34,36,33]
 for(let bar=0;bar<19;bar++){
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
 for(let b=32;b<76;b+=4){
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
 for(let t=32;t<76;t+=8)tone(t,2.4,98,.136,'noise')
 // The final twelve beats climb above the original lead. Drums press into the break.
 phrase(64,[[77,1],[81,.5],[82,.5],[86,1.5],[81,.5],[79,1],[84,.5],[86,.5],[88,1],[84,1],[85,1],[88,.5],[85,.5],[81,1.5]],.081)
 for(let j=0;j<8;j++){
   tone(72+j*.5,.36,60+j,.068+.006*j,'noise')
   tone(72+j*.5,.27,[57,64,69,73,76,81,85,88][j],.058,'hollow')
 }
 const pivot=Math.round(breakAt*rate)
 for(let i=pivot-2205;i<n;i++)mix[i]*=Math.max(0,(pivot-i)/2205)
 tone(76,1.6,38,.32,'kick',-15);tone(76,1.25,63,.157,'noise')
 tone(76,2.6,57,.039,'tri',0,.034);tone(76,2.7,69,.02,'hollow',0,.1)
 // Restate the opening in longer note values, growing from one voice into a complete cadence.
 const atFrame=f=>78+(f/24-returnAt)*15/(38.5-returnAt)
 function chord(t,len,keys,gain){
   keys.forEach((key,j)=>{
    tone(t+j*.033,len-j*.033,key,gain*(j===0?1.4:.74),'tri',0,.09)
    if(j>0)tone(t+j*.06,len-.1,key+12,gain*.32,'hollow',0,.12)
   })
 }
 chord(78,3,[34,41,50,53],.055)
 chord(81,3,[36,43,52,55],.076)
 chord(84,2,[41,48,53,57],.089)
 chord(86,2,[33,45,52,61],.105)
 chord(88,5,[38,45,50,53,57],.14)
 phrase(78,[[74,1],[69,.5],[70,1.5]],.037)
 phrase(81,[[72,1],[76,.5],[79,1.5],[81,1.5],[77,.5]],.056)
 phrase(86,[[76,.5],[73,.5],[69,1],[74,3.9]],.069)
 // Rising bell line answers the pulse melody, then rings over the return to the board.
 for(let j=0;j<20;j++){
   let k=[53,57,62,65,60,64,67,72,65,69,72,77,64,69,73,76,74,77,81,86][j]
   tone(80+j*.5,.9,k,.042+.002*j,'hollow')
 }
 for(let j of [81,84,86,88]){
  tone(j,.94,41,j===88?.18:.102,'kick',-8)
  tone(j,1.45,86,j===88?.12:.044,'noise')
 }
 for(let j of [0,.22])tone(atFrame(773)+j,.38,39,.13,'kick',-6)
 tone(atFrame(813),2.2,75,.063,'noise');tone(atFrame(840),2.5,76,.064,'noise')
 tone(atFrame(840),.24,62,.085,'tri',-11);tone(atFrame(841),.26,79,.053,'hollow')
 tone(atFrame(844),.61,42,.14,'kick',-9)
 tone(atFrame(887),2.1,86,.063,'tri',0,.035)
 tone(atFrame(887),2.1,74,.065,'tri',0,.035)
 const buf=Buffer.alloc(n*2)
 for(let i=0;i<n;i++){
  let gain=Math.min(1,(n-i)/20000,i/400)
  if(i>29.72*beat&&i<30*beat)gain=0
  buf.writeInt16LE(Math.round(28500*Math.tanh(mix[i]*1.55)*gain),2*i)
 }
 writeFileSync(dir+'score.pcm',buf)
}
