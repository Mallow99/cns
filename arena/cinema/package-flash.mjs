import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const pair = process.argv.includes('--aftershock')
const movies = (pair ? ['flash-c', 'flash-b'] : ['flash-a', 'flash-b', 'last-train-curse-mire'])
  .map((name, i) => {
    const file = 'local/cinema/scenes/' + name + '/preview.mp4'
    const info = JSON.parse(
      execFileSync(
        'ffprobe',
        [
          '-v',
          'error',
          '-show_entries',
          'stream=codec_type,nb_frames,r_frame_rate,duration',
          '-of',
          'json',
          file,
        ],
        { windowsHide: true },
      ),
    )
    const v = info.streams.find((s) => s.codec_type === 'video')
    if (
      +v?.nb_frames !== 252 ||
      v.r_frame_rate !== '24/1' ||
      !info.streams.some((s) => s.codec_type === 'audio' && Math.abs(+s.duration - 10.5) < 0.005)
    )
      throw Error('Check timing of ' + file)
    return (
      '<video playsinline preload="auto" ' +
      (i ? 'hidden ' : '') +
      'src="data:video/mp4;base64,' +
      readFileSync(file).toString('base64') +
      '"></video>'
    )
  })
  .join('')
writeFileSync(
  pair ? 'CNS-Aftershock.html' : 'CNS-Black-Flash.html',
  readFileSync('arena/cinema/compare-flash.html', 'utf8').replace('MOVIES', movies),
)
