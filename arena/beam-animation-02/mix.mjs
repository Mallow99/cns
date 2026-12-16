// Original effects. Keep the music stem unchanged for review.
import {readFileSync,writeFileSync} from 'node:fs'
const rate=44100
export function mix(dir){
 let seed=77327
 const pcm=readFileSync(dir+'score.pcm'),track=new Float32Array(pcm.length/2)
 function swoop(frame,duration,gain,hz,end,noise=0,attack=.006,decay=3){
  let phase=0,hiss=0,lo=0
  const start=Math.round(rate*frame/24),length=Math.round(duration*rate)
  for(let j=0;j<length&&j+start<track.length;j++){
   let t=j/length,env=Math.min(1,j/(rate*attack),(1-t)*14)*Math.exp(-t*decay)
   const freq=hz*(end/hz)**t
   phase+=Math.PI*2*freq/rate
   const rnd=2*(seed=seed*16807%2147483647)/2147483647-1
   hiss+=Math.min(.96,7*freq/rate)*(rnd-hiss);lo+=Math.min(.5,.48*freq/rate)*(rnd-lo)
   track[start+j]+=gain*env*((1-noise)*Math.sin(phase)+noise*(hiss-lo)*Math.min(4,Math.sqrt(rate/freq)*.58))
  }
 }
 function thud(frame,gain){
  swoop(frame,.33,gain,145,32,.16,.002,4)
  swoop(frame,.19,gain*.73,2100,166,.98,.001,5)
 }
 function chime(frame,gain,hz){
   for(let [ratio,vol] of [[1,1],[2.31,.42],[3.14,.3]])swoop(frame,.38,vol*gain,hz*ratio,hz*ratio*.97,.05,.001,4)
 }
 function wave(frame,gain,duration){
  swoop(frame,duration,gain,310,1420,1,duration*.28,1.5)
  swoop(frame+duration*8,duration*.78,gain*.84,1350,105,1,duration*.06,2.5)
 }
 swoop(0,5.3,.029,112,235,1,.38,1.7)
 for(let j=0;j<7;j++)thud(3+j*5.96,.024*(1-j*.1))
 swoop(46,2.18,.055,51,109,.24,.41,.8)
 for(let j=0;j<6;j++){thud(90+j*2,.087);chime(90+j*2,.016,420+j*51)}
 wave(94,.09,1.2);wave(168,.07,.78)
 for(let n of [177,186,194])thud(n,.081)
 wave(196,.11,.29);thud(202,.16);wave(203,.116,.44);thud(224,.144)
 swoop(225,1.45,.033,213,732,.1,.51,.14)
 for(let n of [300,310]){thud(n,.21);wave(n-1,.25,.43)}
 thud(320,.29);swoop(320,1.28,.25,100,39,.16,.001,3.3)
 swoop(320,1.82,.27,2800,229,.97,.002,4.6)
 for(let n of [329,389,431,481,552,635,685]){
  wave(n,.12,1.1)
  swoop(n,1.55,.071,109,43,.36,.07,2.1)
 }
 for(let n=322;n<697;n+=15)swoop(n,.86,.082,180,710,.98,.22,1.6)
 for(let n of [344,347,354,411,415,528,531,537,541]){
  const g=n>519?.046:.019
  chime(n,g,1050+235*Math.sin(n*3));swoop(n,.086,g*3,4900,1300,1,.0005,5)
 }
 for(let i=0;i<11;i++){
   chime(431+1.33*i,.018,1600+109*i)
   swoop(431+1.32*i,.14,.056,5260,1280,1,.002,3)
 }
 thud(627,.14)
 swoop(684,.76,.071,207,850,.39,.36,.32)
 thud(530,.135)
 swoop(610,.97,.126,1400,2500,.99,.09,1.6)
 for(let n of [611,615,623])chime(n,.02,670+n%10*82)
 thud(704,.23);swoop(704,1.2,.142,1470,80,.98,.002,6)
 for(let j=0;j<7;j++)thud(743+3.2*j,.049)
 swoop(814,2.28,.048,3600,1500,1,.055,1.5)
 thud(841,.107);chime(841,.067,711);chime(847,.032,691);thud(845,.081)
 const mixed=Buffer.alloc(pcm.length)
 for(let j=0;j<track.length;j++){
  const s=pcm.readInt16LE(j*2)/32768+track[j]
  const a=Math.abs(s)
  const v=a<=.78?a:.78+.14*Math.tanh((a-.78)/.14)
  mixed.writeInt16LE(Math.round(Math.sign(s)*32767*v),j*2)
 }
 writeFileSync(dir+'mixed.pcm',mixed)
}
