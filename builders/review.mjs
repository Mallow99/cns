// Compare the live source tree with the saved handoff, including uncommitted files.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const base = 'local/builders/turn-start'
const current = {}
function scan(dir) {
  for (const entry of readdirSync(dir || '.', {withFileTypes:true})) {
    const file = dir ? dir + '/' + entry.name : entry.name
    if (entry.isDirectory() && (dir || ['arena','host','test','qa','builders','docs'].includes(file)) &&
        !['node_modules','.git','draft','local'].includes(entry.name)) scan(file)
    if (!entry.isFile() || !/\.(m?js|cjs|ts|css|html|md|json|ps1|py|svg)$/i.test(file)) continue
    const data = readFileSync(file)
    current[file] = createHash('sha256').update(data).digest('hex')
    if (save) {
      mkdirSync(base + '/source/' + dir, {recursive:true})
      writeFileSync(base + '/source/' + file, data, {flag:'wx'})
    }
  }
}
const save = process.argv[2] === '--capture'
if (save && existsSync(base)) throw Error('Preserving existing handoff')
scan('')
if (save) {
  writeFileSync(base + '/hashes.json', JSON.stringify(current,null,2), {flag:'wx'})
  console.log('Saved',Object.keys(current).length,'source files')
} else {
  const start = JSON.parse(readFileSync(base + '/hashes.json','utf8'))
  let count = 0
  for (const path of new Set([...Object.keys(start), ...Object.keys(current)])) {
    if (start[path] === current[path]) continue
    console.log(!start[path] ? 'added' : !current[path] ? 'removed' : 'changed', path)
    count++
  }
  console.log(count,'differences since Codex handed off')
}
