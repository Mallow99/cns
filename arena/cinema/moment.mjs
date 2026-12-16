import {smooth,clamp} from './camera.mjs'

const {abs,sin,cos,PI,hypot,floor}=Math
// Work in witness space. No search over the DM-only map or prompt text.
export function moment(board,opening,source,line,quick,pace){
 const w=board.width,here=board.cast[source].at
 const relative=at=>[at%w-here%w,floor(at/w)-floor(here/w)]
 const choices=[]
 if(opening){
   for(const t of board.tiles){
     const prior=opening.tiles[t.at]
     if(prior.kind==='fog'||t.kind==='fog')continue
     if((t.damage && t.damage!==prior.damage) || (t.kind==='door' && prior.solid!==t.solid))
       choices.push({kind:t.kind==='door'?'door':'wall',at:t.at,weight:t.damage==='breach'?6:3})
   }
   for(const a of Object.values(board.cast)){
     const old=opening.cast[a.id]
     if(old && (a.hp<old.hp || (!old.prone&&a.prone)))
       choices.push({kind:'impact',at:a.at,actor:a.id,weight:!a.hp?7:4})
   }
   for(const item of opening.objects){
     const other=board.objects.find(o=>o.id===item.id)
     if(!item.carrier && (other?.count!==item.count || other?.off!==item.off))
       choices.push({kind:'detail',at:item.at,weight:2})
   }
   for(const item of board.objects){
     if(!item.carrier && item.count && !opening.objects.some(p=>p.id===item.id && !p.carrier))
       choices.push({kind:'detail',at:item.at,weight:2})
   }
 }
 const hit=choices.sort((a,b)=>b.weight-a.weight || hypot(...relative(a.at))-hypot(...relative(b.at)))[0] ?? {kind:'portrait',at:here}
 const [x,z]=relative(hit.at)
 const people=Object.values(board.cast).filter(a=>a.id!==source && a.id!==hit.actor)
 const obstacles=[...people,...(opening??board).tiles.filter(t=>t.solid),...board.objects.filter(o=>!o.carrier && ['shelf','lamp','plant','stall','desk'].includes(o.kind))]
 let az=0,best=Infinity
 for(let angle=-165;angle<=180;angle+=15){
   const a=angle*PI/180
   let score=abs(x*sin(a)+z*cos(a))*.5+abs(angle)*.001
   if(sin((board.cast[source].face??0)+a)<-.20)score+=28
   if((hit.kind==='wall'||hit.kind==='door') && x*sin(a)+z*cos(a)>.05)score+=40
   for(const [tx,tz] of [[0,0],[x,z]]) for(const o of [...(tx||tz ? [board.cast[source]] : []), ...obstacles]){
     if((tx||tz) && hit.actor===source && o===board.cast[source]) continue
     const [u,v]=relative(o.at)
     const depth=(u-tx)*sin(a)+(v-tz)*cos(a)
     const side=abs((u-tx)*cos(a)-(v-tz)*sin(a))
     const importance=(tx||tz)?.45:1
     if(o.solid && depth>1.35) continue
     if(o.solid && depth>-.25 && depth<.35 && side<1.5)score+=importance*8
     if(o.id && !o.kind && depth>0 && side<1.45)score+=importance*12*(1.45-side)
     if(depth>.15 && depth<5 && side<.59 && o.kind!=='desk') score+=importance*30
     if(depth>.15 && depth<5 && side<1)score+=importance*(1-side)*(o.kind==='desk'?1.4:5)/depth
   }
   if(score<best){best=score;az=angle}
 }
 const factor=quick?.62:({brisk:.8,linger:1.4}[pace]??1)
 const lead=Math.ceil(Math.max((line?96:48)*factor,line?line.length*2.7:0))
 const release=Math.ceil((hit.kind==='portrait'?36:64)*factor)
 return {kind:hit.kind,actor:hit.actor,x,z,az,lead,release}
}
export function directMoment(shot,subject,f){
 const {x,z,az,lead,release,kind}=subject
 const u=f/lead,v=clamp((f-lead)/release)
 const pan=smooth((u-.76)/.25)
 const closing=smooth(u/.75)
 const distance=hypot(x,z)
 const shock=kind==='wall'||kind==='impact'
 const kick=shock&&f>=lead ? 3*(1-clamp((f-lead)/9))**2:0
 shot.az=az-10+12*closing-8*smooth(v)
 shot.el=32-11*closing+(kind==='portrait'?4:13)*pan+4*v
 shot.center=[x*pan,z*pan,.78+.12*closing-(kind==='impact'?.3:.14)*pan]
 shot.scale=(46+28*closing)*(1-pan)+pan*(kind==='portrait'?70-10*smooth(v):Math.max(40,64-3.5*distance)-10*smooth(v))
 shot.origin=[200+kick*sin(f*2),112+kick*cos(f*3)]
 return shot
}
