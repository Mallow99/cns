import { readFileSync, writeFileSync } from 'node:fs'
import { fieldCast } from '../arena/actors.mjs'
const read = (name) => readFileSync(new URL('../arena/' + name, import.meta.url), 'utf8')
const cast = fieldCast()
const actors = ['Avery', 'Medic'].map((name) => cast.find((p) => p.name === name))
if (actors.some((p) => !p)) throw Error('Missing Stride performer')
const source = ['tower-cast.js', 'tower-stage.js', 'tower.js'].map(read).join('\n')
writeFileSync(
  new URL('../CNS-Tower.html', import.meta.url),
  read('tower.html')
    .replace('/*STRIDE*/', () => 'const [avery,medic] = ' + JSON.stringify(actors))
    .replace('/*SCENE*/', () => source),
)
