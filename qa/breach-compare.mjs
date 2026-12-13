// Run after exporting both full cuts. Play back from the same beat before the lean.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
const files = ['Chase', 'Blitz'].map(name => 'CNS-Breach-04-' + name + '.mp4')
const font = existsSync('C:/Windows/Fonts/consolab.ttf')
  ? "fontfile='C\\:/Windows/Fonts/consolab.ttf'" : "font='monospace'"
const filters = ['01  CHASE    /    2.00 s', '02  BLITZ    /    0.90 s'].flatMap((text, i) => {
  const end = i ? 7.45 : 8.55
  const label = "drawtext=" + font + ":text='" + text +
    "':x=34:y=32:fontsize=22:fontcolor=0xFFF2D7:box=1:boxborderw=11:boxcolor=0x0C1023@0.87"
  return [
    '['+i+':v]trim=start=3.5:end='+end+',setpts=PTS-STARTPTS,'+label+
    ',fade=out:st='+(end-3.7)+':d=0.2[v'+i+']',
    '['+i+':a]atrim=start=3.5:end='+end+',asetpts=PTS-STARTPTS,afade=in:d=0.04[a'+i+']',
  ]
})
filters.push('[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]')
execFileSync('ffmpeg', ['-loglevel','error','-y','-i',files[0],'-i',files[1],
  '-filter_complex', filters.join(';'), '-map','[v]','-map','[a]','-c:v','libx264',
  '-crf','15','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart',
  'CNS-Breach-04-Compare.mp4'],{stdio:'inherit'})
