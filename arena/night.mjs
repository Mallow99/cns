import {sites,routes} from './mission.mjs'
import {point,cell,visible,T} from './court.mjs'
import {pixels} from './actors.mjs'
const {sin,cos,PI}=Math
function glow(g,x,y,r,c){
 const grad=g.createRadialGradient(x,y,0,x,y,r)
 grad.addColorStop(0,c);grad.addColorStop(1,c.slice(0,7)+'00')
 g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r)
}
export function annex(g,b,s,now,publicView){
 const {R,seg,disc}=b
 const time=now/1000,alarm=s.mission.ambush
 g.save()
 if(publicView){
 g.beginPath()
 for(const tile of s.tiles)if(visible(s,tile.at)){const {x,y}=point(tile.at);g.rect(x-11,y-11,T,T)}
 g.clip()
 }
 // Recesses, spill from the corridor and damp floor reflections.
 for(const t of s.tiles){
 if(publicView&&!visible(s,t.at))continue
 const {x,y}=point(t.at)
 if(t.solid&&t.kind==='wall'){
 R(x-10,y-10,20,2,'#c2ccd629');R(x-10,y+8,20,2,'#11132466')
 if(!t.border&&t.at%5===0){R(x-9,y-3,18,6,'#20242f');for(let j=-7;j<9;j+=3)R(x+j,y-2,1,4,'#58606b')}
 continue
 }
 if(s.tiles[t.at-23]?.solid)for(let j=0;j<6;j++)R(x-11,y-11+j,22,1,'#070819'+['80','68','52','42','32','22'][j])
 if(t.room===0){
 if(t.at%23===2||t.at%23===15)for(let j=0;j<5;j++)R(x-8+j*3,y+3-j%2*4,5,1,'#91cbdd44')
 if([6,8].includes(Math.floor(t.at/23)))R(x-11,y+(y<160?-7:7),19,1,'#ceb26b55')
 }
 }
 R(0,0,506,330,alarm?'#170b25a1':'#070f2491')
 for(const p of s.objects){
 if(p.kind!=='lamp'||!p.count||publicView&&!visible(s,p.at))continue
 const {x,y}=point(p.at)
 const pulse=alarm?.68+.29*sin(time*5):1
 glow(g,x,y,73*pulse,alarm?'#fa344885':'#ffae485e')
 glow(g,x,y,26,'#ffcc6355')
 }
 for(const k of [cell(6,1),cell(10,2),cell(19,2),cell(4,13),cell(11,12),cell(20,12)]){
 if(publicView&&!visible(s,k))continue
 const {x,y}=point(k)
 glow(g,x,y,66,'#48c9ef40')
 for(let i=0;i<3;i++)R(x-15+i*9,y-16,7,32,'#99effb10')
 }
 for(const t of s.tiles)if(t.kind==='door'&&(!publicView||visible(s,t.at))){
 const {x,y}=point(t.at)
 R(x-8,y-7,16,2,t.solid?'#f2a450':'#75ffe6')
 glow(g,x,y,17,t.solid?'#ffb43d39':'#55ffdb55')
 }
 for(let i=0;i<66;i++){
 const x=(i*137+time*2)%506,y=(i*61+sin(time+i)*3)%330
 R(x,y,1,1,'#ffe9bd66')
 }
 if(!s.mission.ambush){
 const source=point(cell(18,6))
 glow(g,source.x,source.y,36+sin(time*3)*4,'#9945fd85')
 for(let j=0;j<9;j++){
 let x=source.x,y=source.y
 for(let i=1;i<16;i++){
 const dx=source.x+cos(j*2.5)*i*1.7+sin(i*.55+j+time*2)*2,dy=source.y+sin(j*2.5)*i
 seg(x,y,dx,dy,i<9?'#160929':'#321844',i<9?3:1);x=dx;y=dy
 }
 }
 }
 for(const [key,site] of Object.entries(sites)){
 if(s.mission[key]||publicView&&!visible(s,site.at))continue
 const {x,y}=point(site.at)
 const color=key==='stairs'?'#64ffce':'#ffd98b'
 if(key==='stairs'){
 for(let j=0;j<3;j++){const v=y-8+j*6+sin(time*4)*1.5;seg(x-4,v,x,v+3,color);seg(x,v+3,x+4,v,color)}
 }else{
 const v=y-10+sin(time*3)*1.8
 glow(g,x,v,16,'#ffbe5585')
 for(let j=-4;j<=4;j++)R(x-4+Math.abs(j),v+j,9-Math.abs(j)*2,1,'#151427')
 for(let j=-3;j<=3;j++)R(x-3+Math.abs(j),v+j,7-Math.abs(j)*2,1,color)
 disc(x,v,1.5,'#67432b')
 }
 }
 g.restore()
}

export function highway(canvas){
 const layer=document.createElement('canvas')
 layer.width=506;layer.height=330
 const g=layer.getContext('2d'),ctx=canvas.getContext('2d'),{R,disc,seg,ringPx}=pixels(g)
 const text=(x,y,str,c='#f9f0dd',size=9)=>{
 g.font='bold '+size+'px Consolas,monospace';g.fillStyle=c;g.fillText(str,x,y)
 }
 function car(x,y,color,main=false){
 const a=(dx,dy,w,h,c)=>R(x+dx,y+dy,w,h,c)
 a(-12,-20,26,48,'#05091799')
 for(const side of [-1,1]){
 for(const v of [-14,9])a(side*11-2,v,4,8,'#070d19')
 if(main)for(let j=0;j<68;j+=2)a(side*7-5-j*.19,-22-j,10+j*.38,2,'#d6faff'+Math.round(80-j).toString(16).padStart(2,'0'))
 }
 a(-11,-22,22,44,'#0a1120');a(-10,-22,20,43,color);a(-9,-23,18,2,'#aec1c6')
 a(-9,-13,18,27,'#172333');a(-8,-12,16,6,'#38627c');a(-7,-7,14,2,'#62859a')
 a(-7,-4,14,14,color);a(-7,-4,14,2,'#ffffff60');a(-9,13,18,5,color)
 a(-9,19,18,3,'#25222c');a(-3,19,6,2,'#ffdc98')
 for(const side of [-1,1]){
 a(side*7-2,-22,5,2,'#fffedd');a(side*7-2,18,5,3,'#ff3749');a(side*12-1,-6,3,3,color)
 glow(g,x+side*7,y+21,10,'#ff203a99')
 if(main){a(side*7-1,22,2,16,'#ff434247');glow(g,x+side*7,y-23,15,'#c3faff77')}
 }
 }
 function beast(x,y,t,lock){
 glow(g,x,y,86,'#c03dff67')
 for(let j=0;j<16;j++){
 const side=j%2?1:-1
 let u=x,v=y
 for(let k=1;k<=20;k++){
 const a=x+side*(k*(2+j%5*.65)+sin(k*.46+j+t*6)*k*.5)
 const h=y+k*(j%4-1.2)*2+cos(k*.27+t*5+j)*k*.82
 seg(u,v,a,h,k<15?'#0b0819':'#241135',Math.max(1,12-k*.62))
 if(k===19)seg(u,v,a,h,'#e2c1fc',2)
 u=a;v=h
 }
 }
 disc(x,y,34,'#090918');disc(x,y-3,24,'#382145');disc(x,y-5,21,'#11091c')
 for(let j=0;j<21;j++){
 const a=j*2*PI/21+t*.4
 seg(x+cos(a)*21,y-4+sin(a)*21,x+cos(a)*(14+j%3),y-4+sin(a)*(14+j%3),'#c7aebc',2)
 }
 disc(x,y-5,10,'#bb205d');disc(x,y-5,7,lock<2?'#fabd49':'#ff5972');R(x-2,y-12,4,14,'#160c22');disc(x+3,y-8,2,'#fff')
 for(let i=-2;i<=2;i++){disc(x+i*9,y-29+Math.abs(i)*2,3,'#ef3766');disc(x+i*9,y-30+Math.abs(i)*2,1,'#fff')}
 }
 return (now,c,elapsed)=>{
 const t=now/1000,step=c.history.at(-1),progress=Math.min(1,elapsed/1700),turn=step?.lane??0
 const curve=turn*sin(PI*progress),offset=y=>Math.round(253+curve*(y-165)*.32)
 const scroll=t*103+progress*96
 const industrial=step&&!step.crowd
 R(0,0,506,330,'#0e1322')
 for(let y=0;y<330;y+=2){
 const x=offset(y)
 R(x-136,y,272,2,'#374359');R(x-115,y,230,2,'#151e32');R(x-109,y,218,2,'#242f44')
 for(const d of [-1,1]){
 R(x+d*110,y,2,2,'#9cabb6')
 R(x+d*3,y,1,2,'#f8bd5d')
 if((y-scroll)%42<-20||(y-scroll)%42>21)R(x+d*56,y,2,2,'#999fb0')
 }
 if((y-scroll+999999)%300<23)for(let i=-100;i<110;i+=12)R(x+i,y,7,2,'#778499')
 }
 for(let i=0;i<150;i++){
 const y=(i*93+scroll)%330,x=offset(y)+(i*37%210)-105
 R(x,y,1,3+i%9,'#060b172f')
 }
 for(const side of [-1,1]){
 for(let j=0;j<5;j++){
 const y=(j*100+scroll)%500-110,x=offset(y+50)+side*147-(side<0?155:0)
 const light=industrial?'#7ce9de':j%2?'#ff618e':'#63d9fe'
 R(x,y,155,94,'#070e1d');R(x+3,y+3,149,85,industrial?'#243740':'#30304a')
 for(let i=0;i<7;i++)R(x+7,y+7+i*11,140,2,'#0c162466')
 const unit=x+(side<0?91:25)
 R(unit-3,y+19,42,38,'#0c1328');R(unit,y+16,38,36,'#445067')
 disc(unit+18,y+34,14,'#141c2c');ringPx(unit+18,y+34,13,'#69778d')
 for(let i=0;i<4;i++){const a=t*2+i*1.57;seg(unit+18,y+34,unit+18+cos(a)*10,y+34+sin(a)*10,'#39465b',4)}
 const edge=x+(side<0?149:3)
 R(edge,y+12,3,51,light)
 for(let k=0;k<4;k++)R(edge-side*7,y+16+k*11,5,7,light)
 glow(g,edge,y+37,50,light+'55')
 const lamp=offset(y)+side*121
 disc(lamp,y,5,'#151221');disc(lamp,y,3,'#fff3d3');glow(g,lamp,y,46,'#ffb85e80')
 for(let i=0;i<6;i++)R(lamp-side*(15+i*3),y+i*4,2,18-i*2,light+'44')
 }
 }
 if(!industrial)for(let i=0;i<10;i++){
 const y=(i*38+scroll)%380-20,x=offset(y)+(i%2?-126:126)
 disc(x,y,5,'#141625');disc(x,y,4,['#e1a164','#4094a3','#c96285'][i%3]);disc(x,y,2,'#392a32')
 }
 for(let i=0;i<3;i++){
 const y=(i*210+t*132)%630-60
 car(offset(y)+(i%2?-81:82),y,['#4a7986','#78617f','#858485'][i])
 }
 const x=253+turn*27*(1-cos(progress*PI))*.5+sin(t*2)*2
 const y=142+(step?.grade==='spin'?sin(progress*PI)*27:0)
 const caught=c.ending==='Overtaken'
 beast(x*.44+140+sin(t*3)*7,caught?y+32:205+c.lead*12+cos(t*4)*5,t,c.lock)
 if(step?.tactic==='lure'&&progress<1){ringPx(x,y,progress*96,'#78fded');glow(g,x,y,60,'#4efddd99')}
 if(step?.grade!=='clean'&&step&&progress<.75)for(let j=0;j<20;j++)R(x+turn*(10+(j*7%30)*progress),y+j*5*progress,2,4,'#ffb148')
 car(x,y,'#e3e5d3',true)
 for(let i=0;i<185;i++){const rx=(i*73+t*29)%506,ry=(i*137+t*234)%330;seg(rx,ry,rx+1,ry+4,'#c1e5ff45')}
 R(0,0,506,31,'#090e1def')
 text(10,13,'KOBE   /   00:47   /   '+(step?.road??'Annex exit').toUpperCase(),'#9af2e4')
 text(10,25,'SECTOR  '+c.leg+' / 4','#e6b66e')
 for(const [i,key] of ['lead','lock','risk'].entries()){
 const u=272+i*78
 text(u,13,['LEAD','ATTENTION','EXPOSED'][i],i===2?'#ff9192':'#d5e6eb',8)
 for(let j=0;j<6;j++)R(u+j*10,19,8,4,j<c[key]?['#74dded','#ffce79','#fb6571'][i]:'#364157')
 }
 if(c.ending){
 R(0,126,506,62,'#080c18e6');g.textAlign='center';text(253,151,c.ending.toUpperCase(),'#ffd188',17)
 text(253,172,'LEAD '+c.lead+'    /    ATTENTION '+c.lock+'    /    EXPOSURE '+c.risk);g.textAlign='left'
 }else for(const r of routes[c.leg]){
 const u=r.lane<0?9:362
 R(u,295,135,26,'#0a0d19ed')
 text(u+6,306,(r.lane<0?'< ':'> ')+r.name.toUpperCase(),'#fbe4bc')
 text(u+6,316,r.crowd?'CIVILIANS  +'+r.crowd:'CLEAR ROAD',r.crowd?'#ff8b80':'#8ee6d6',8)
 }
 ctx.imageSmoothingEnabled=false;ctx.drawImage(layer,0,0,canvas.width,canvas.height)
 }
}