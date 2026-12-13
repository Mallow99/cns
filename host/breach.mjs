import { readFileSync, writeFileSync } from 'node:fs'
import { fieldCast, pixels } from '../arena/actors.mjs'
const read = (name) => readFileSync(new URL('../arena/' + name, import.meta.url), 'utf8')
const atlas = read('actors.mjs')
const start = atlas.indexOf('const fieldInk')
if (start < 0 || !atlas.slice(start).includes('function fieldSprite('))
  throw Error('Missing field sprite renderer')
const players = ['Avery', 'Medic'].map((n) => fieldCast().find((v) => v.name === n))
const art = pixels.toString() + '\n' + atlas.slice(start) + '\nconst [avery,medic]=' + JSON.stringify(players)
const compare = process.argv.includes('--compare')
const split = process.argv.includes('--perspectives')
const cinema = process.argv.includes('--cinematic') || split
const steady = process.argv.includes('--steady') || cinema
if (compare && steady) throw Error('Select one rehearsal')
const edition = split ? '07' : cinema ? '06' : steady ? '05' : compare ? '04' : '03'
const scene = ['base', 'cast', 'cuts', 'stage', 'city', 'sfx', 'controls']
  .flatMap(name => cinema && name === 'stage' ? ['film',name] : [name])
  .flatMap(name => split && name === 'film' ? [name,'perspectives'] : [name])
  .map((name) => read('breach/' + name + '.js'))
  .join('\n')
writeFileSync(
  new URL('../CNS-Breach-' + edition + '.html', import.meta.url),
  read('breach/index.html')
    .replace('<!--CUTS-->', compare ? read('breach/compare.html') : '')
    .replace('breach III', split ? 'breach VII' : cinema ? 'breach VI' : steady ? 'breach V' : compare ? 'breach IV' : 'breach III')
    .replace('</nav>', split ? '<button id="ending">Aftermath</button></nav>' : '</nav>')
    .replace('CNS &nbsp;/&nbsp; 03', 'CNS &nbsp;/&nbsp; ' + edition)
    .replace('<main>', '<main data-edition="' + edition + '">')
    .replace('/*STRIDE*/', () => art)
    .replace('/*SCENE*/', () => scene),
)
