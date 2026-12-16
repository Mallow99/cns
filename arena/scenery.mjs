// Camera-independent scenery records. No player, renderer or storage dependencies.
export const themes = {
  amber: ['#16142c', '#30233d', '#684056', '#9c5d5b', '#f79763', '#ffdf99'],
  tide: ['#0b1125', '#16233c', '#284163', '#3c6284', '#60d7ce', '#e4ffd3'],
  orchid: ['#160e2b', '#292043', '#533865', '#875381', '#fc7484', '#ffd99d'],
  moss: ['#0d1b27', '#172e37', '#325154', '#507366', '#a7c880', '#ffeea8'],
}
export const assets = {
  door: ['Door', 52, 98, 151, '#ad6b4b'],
  window: ['Window', 72, 73, 115, '#ffa064'],
  shelf: ['Bookcase', 54, 87, 152, '#a35c47'],
  desk: ['Desk', 74, 33, 164, '#b77d54'],
  lockers: ['Lockers', 62, 85, 152, '#619098'],
  lamp: ['Light', 48, 10, 26, '#ffc975'],
  plant: ['Plant', 26, 40, 155, '#6cc990'],
  crate: ['Crate', 34, 32, 169, '#be7652'],
  bench: ['Bench', 70, 31, 157, '#af5661'],
  screen: ['Monitor', 32, 28, 131, '#66efd0'],
  sign: ['Sign', 38, 16, 46, '#ff615b'],
  pixel: ['Drawing', 16, 16, 160, '#ffbd77'],
}
export const swatches = [
  '#171329',
  '#39304b',
  '#735478',
  '#bf7983',
  '#ff6960',
  '#ffab61',
  '#ffdf98',
  '#fff3dc',
  '#a8d355',
  '#3a9066',
  '#66efca',
  '#438bae',
  '#455294',
  '#a774ff',
  '#fd93cf',
  '#896049',
]
export const dimensions = (p) => {
  const [, w, h] = assets[p.kind]
  const k = p.size ?? (p.kind === 'pixel' ? 2 : 1)
  return [w * k, h * k]
}
export function prop(kind, x, id, options = {}) {
  if (!Object.hasOwn(assets, kind)) throw Error('Unknown prop ' + kind)
  const [name, , , y, tint] = assets[kind]
  return {
    id,
    kind,
    name,
    x,
    y,
    tint,
    size: kind === 'pixel' ? 2 : 1,
    ...(kind === 'door' ? { open: false } : {}),
    ...(kind === 'shelf' ? { count: 3 } : {}),
    ...options,
  }
}
function assert(pass, msg) {
  if (!pass) throw Error('Scenery · ' + msg)
}
const record = (v) => v && typeof v === 'object' && !Array.isArray(v)
const validName = (s) => typeof s === 'string' && s.trim() && s.length <= 48
const color = (s) => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s)
const number = (v, min, max) => Number.isFinite(v) && v >= min && v <= max
export function validateEnvironment(env) {
  assert(record(env) && validName(env.name), 'give the set a name up to 48 characters')
  assert(Object.hasOwn(themes, env.theme) && typeof env.theme === 'string', 'choose a room palette')
  assert(Array.isArray(env.props) && env.props.length <= 96, 'use at most 96 props')
  for (const key of Object.keys(env))
    assert(['name', 'theme', 'props'].includes(key), 'unknown set field ' + key)
  const ids = new Set()
  for (const p of env.props) {
    assert(record(p) && typeof p.kind === 'string' && Object.hasOwn(assets, p.kind), 'unknown prop')
    for (const key of Object.keys(p))
      assert(
        [
          'id',
          'name',
          'kind',
          'x',
          'y',
          'size',
          'flip',
          'front',
          'tint',
          'count',
          'open',
          'pixels',
          'palette',
        ].includes(key),
        'unknown prop field ' + key,
      )
    assert(
      typeof p.id === 'string' && /^[a-z][a-z0-9_-]{0,39}$/.test(p.id) && !ids.has(p.id),
      'each prop needs a unique lowercase id',
    )
    ids.add(p.id)
    assert(p.name === undefined || validName(p.name), p.id + ' name')
    assert(number(p.x, -1800, 1800) && number(p.y, -300, 500), p.id + ' position')
    assert(p.size === undefined || number(p.size, 0.25, 6), p.id + ' size')
    for (const k of ['front', 'flip', 'open'])
      assert(p[k] === undefined || typeof p[k] === 'boolean', p.id + ' ' + k)
    assert(p.tint === undefined || color(p.tint), p.id + ' tint')
    if (p.count !== undefined)
      assert(Number.isInteger(p.count) && number(p.count, 0, 12) && p.kind === 'shelf', p.id + ' book count')
    if (p.kind === 'pixel') {
      assert(
        Array.isArray(p.pixels) &&
          p.pixels.length === 16 &&
          p.pixels.every((s) => typeof s === 'string' && /^[0-9a-f.]{16}$/.test(s)),
        p.id + ' requires 16 rows of 16 pixels',
      )
      if (p.palette !== undefined)
        assert(Array.isArray(p.palette) && p.palette.length === 16 && p.palette.every(color), p.id + ' palette')
    } else assert(p.pixels === undefined && p.palette === undefined, p.id + ' unexpected pixels')
  }
  return env
}
export function makeRoom(name, theme, layout) {
  return validateEnvironment({
    name,
    theme,
    props: layout.map(([kind, x, y, extra], i) =>
      prop(kind, x, kind + '-' + (i + 1), { ...(y === undefined ? {} : { y }), ...extra }),
    ),
  })
}
export const rooms = [
  makeRoom('West archive', 'amber', [
    ['window', 58],
    ['window', 134],
    ['door', 302],
    ['sign', 302],
    ['shelf', 210, 152, { count: 3 }],
    ['lamp', 208],
    ['lamp', 338],
    ['plant', 252],
    ['desk', 103, 160],
    ['screen', 90, 127],
    ['crate', 358, 158],
    ['crate', 390, 169],
    ['plant', 14, 234, { size: 1.9, front: true }],
  ]),
  makeRoom('East corridor', 'tide', [
    ['door', 55],
    ['door', 325],
    ['sign', 55],
    ['lamp', 63, 26, { tint: '#94ffde' }],
    ['lamp', 191, 26, { tint: '#94ffde' }],
    ['lamp', 320, 26, { tint: '#94ffde' }],
    ['lockers', 135],
    ['lockers', 196],
    ['bench', 257],
    ['plant', 373],
  ]),
  makeRoom('Night office', 'orchid', [
    ['window', 98],
    ['window', 174],
    ['window', 250],
    ['window', 326],
    ['desk', 200],
    ['screen', 205],
    ['shelf', 38, 152, { count: 11 }],
    ['lamp', 199],
    ['plant', 338, 157, { size: 1.4 }],
    ['bench', 99, 160],
    ['crate', 384, 157],
  ]),
]
