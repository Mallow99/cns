import {execFile,execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync as read,writeFileSync as write} from 'node:fs'
import {promisify} from 'node:util'
import {score} from '../beam-04/score.mjs'
import {availableParallelism} from 'node:os'
import assert from 'node:assert/strict'
const dir='local/beam-animatic/',base='CNS-Beam-Animatic-01',source='arena/beam-animatic/'
mkdirSync(dir,{recursive:true})
if(!process.argv.includes('--encode-only')){
 let next=0
 async function worker(){
  while(next<924){
   const first=next,nextFrame=next=Math.min(924,next+42)
   await promisify(execFile)(process.execPath,[source+'film.mjs',first+'-'+(nextFrame-1)],{windowsHide:true})
  }
 }
 await Promise.all(Array.from({length:Math.min(5,availableParallelism())},worker))
}
score(dir)
const ff=(...args)=>execFileSync('ffmpeg',['-v','error','-y',...args],{windowsHide:true})
ff('-framerate','24','-i',dir+'%04d.png','-f','s16le','-ar','44100','-ac','1','-i',dir+'score.pcm','-vf','scale=1600:900:flags=neighbor','-pix_fmt','yuv420p','-c:v','libx264','-crf','15','-g','24','-movflags','+faststart','-c:a','aac','-b:a','160k',base+'.mp4')
const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,duration,nb_frames,avg_frame_rate,width,height','-of','json',base+'.mp4'],{windowsHide:true}))
console.log(info)
assert.equal(+info.streams[0].nb_frames,924)
for(let track of info.streams)assert(Math.abs(+track.duration-38.5)<.002)
const html=read(source+'review.html','utf8').replace('INLINE_MOVIE',read(base+'.mp4').toString('base64'))
write(base+'.html',html)

