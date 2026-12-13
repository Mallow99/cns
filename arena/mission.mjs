import {cell,gap,visible,passable,reveal} from './court.mjs'
import {check,integer} from '../core/rules.mjs'
import {blocked,cost} from '../core/encounter.mjs'

export const sites={
 records:{at:cell(12,3),name:'Dispatch ledger',hint:'Records · brass desk',reward:'Service roads marked. Industrial routes get +2.'},
 keys:{at:cell(20,3),name:'Car keys',hint:'Store room · red crate',reward:'The engine starts cleanly. Start one length farther ahead.'},
 stairs:{at:cell(19,11),name:'Garage stairs',hint:'East stairwell',reward:'The car is downstairs.'}
}
export const routes=[
 [{name:'Arcade',dc:8,crowd:2,lane:-1},{name:'Freight ramp',dc:13,crowd:0,lane:1}],
 [{name:'Canal road',dc:14,crowd:0,lane:-1},{name:'Tram stop',dc:9,crowd:2,lane:1}],
 [{name:'Night market',dc:10,crowd:3,lane:-1},{name:'Tank farm',dc:15,crowd:0,lane:1}],
 [{name:'Pier 04',dc:13,crowd:0,lane:-1},{name:'Ferry loop',dc:8,crowd:2,lane:1}]
]
export const tactics={
 drive:{name:'Accelerate',note:'+1 lead, lose 1 attention',lead:1,lock:-1,ce:0},
 lure:{name:'Flare CE',note:'Spend 2 CE, gain 2 attention',lead:0,lock:2,ce:2},
 warn:{name:'Clear the road',note:'Reduce exposure by 2, lose 1 lead',lead:-1,lock:0,ce:0},
 improv:{name:'Improvise',note:'Describe the play and set its effects.',lead:0,lock:0,ce:0}
}
export function take(s,key){
 const n=structuredClone(s),a=n.cast[n.active],site=sites[key]
 check(site&&key!=='stairs'&&!n.mission[key]&&a.hp&&!a.curse,'Choose a student who can search.')
 check(visible(n,site.at)&&gap(a.at,site.at)<=1&&!blocked(n,a.at,site.at,true),'Stand next to the marker first.')
 if(n.combat)cost(n,a,{tokens:'C'})
 n.mission[key]=true
 return n
}
export function ambush(s){
 const n=structuredClone(s),enemy=Object.values(n.cast).find(c=>c.curse&&c.hp)
 check(enemy&&!n.mission.ambush,'Ambush already resolved.')
 reveal(n,3)
 enemy.hidden=false
 n.mission.ambush=true
 const path=[cell(18,4),cell(18,5),cell(18,6)]
 const steps=[]
 for(const k of path){
 if(!passable(n,k)||gap(enemy.at,k)>1)break
 steps.push(k);enemy.at=k
 }
 if(n.combat&&!n.queue.includes(enemy.id))n.queue.push(enemy.id)
 return {state:n,action:{actor:enemy.id,at:enemy.at,point:true,path:steps.length?steps:undefined,cue:steps.length?'move':'rise',title:'Ambush',events:[],impact:'smoke'}}
}
export function boardCar(s){
 const n=structuredClone(s)
 const party=Object.values(n.cast).filter(a=>!a.curse&&a.hp)
 check(party.length,'No conscious driver.')
 n.active=party[0].id;n.combat=false;n.queue=[]
 n.chase={leg:0,lead:n.mission.keys?4:3,lock:3,risk:0,history:[],ending:''}
 return n
}
export function difficulty(s,r){return r.dc-(!r.crowd&&s.mission.records?2:0)}
const clamp=v=>Math.min(6,Math.max(0,v))
export function drive(s,{branch,tactic,driver,roll,override='',custom,dc}){
 const n=structuredClone(s),c=n.chase,a=n.cast[driver]
 check(c&&!c.ending&&a?.hp&&!a.curse,'Choose a conscious student.')
 const road=routes[c.leg][integer(branch,0,1)],ability=tactics[tactic]
 check(ability,'Pick an approach.')
 const edit=tactic==='improv'
 if(edit)check(custom?.name?.trim(),'Describe the maneuver.')
 const action=edit?{name:custom.name.trim().slice(0,140),lead:integer(custom.lead,-2,2),lock:integer(custom.lock,-2,2),ce:integer(custom.ce,0,99)}:ability
 check(a.ce>=action.ce,'Not enough CE.')
 const target=integer(dc??difficulty(s,road),1,30)
 const total=integer(roll,1,20)+a.initiative
 const grade=override||(total>=target?'clean':total>=target-4?'scrape':'spin')
 check(['clean','scrape','spin'].includes(grade),'Invalid result.')
 a.ce-=action.ce
 const loss={clean:0,scrape:1,spin:2}[grade]
 c.lead=clamp(c.lead+action.lead-loss)
 c.lock=clamp(c.lock+action.lock-(grade==='spin'?1:0)-(c.lead>=5?1:0))
 const exposed=Math.max(0,road.crowd-(tactic==='warn'?2:0))
 c.risk+=exposed+(exposed&&loss?1:0)
 c.history.push({road:road.name,lane:road.lane,crowd:road.crowd,grade,total,target,driver:a.name,tactic,action:action.name})
 c.leg++
 c.ending=c.lead===0?'Overtaken':c.lock===0?'Lost its attention':c.leg===routes.length?(c.risk?'Civilians exposed':'Diverted to the docks'):''
 n.active=driver
 return n
}