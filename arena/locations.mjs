import { place } from './objects.mjs'
import { building } from './court.mjs'
import { scene } from '../core/encounter.mjs'
import { check } from '../core/rules.mjs'

export const settings = {
  terminal: [
    'Ferry terminal',
    'Ticket office',
    'Waiting room',
    'Baggage',
    'Port control',
    'First aid',
    'Crew lockers',
  ],
  clinic: ['Clinic', 'Triage', 'Pharmacy', 'Ward', 'Records', 'Staff room', 'Treatment'],
  school: ['School', 'Classroom', 'Library', 'Art room', 'Faculty office', 'Music room', 'Infirmary'],
  warehouse: ['Warehouse', 'Dispatch', 'Tool room', 'Packing', 'Cold storage', 'Break room', 'Loading bay'],
  offices: ['Office building', 'Lobby', 'Archive', 'Boardroom', 'Accounts', 'Kitchen', 'Copy room'],
  inn: ['Inn', 'Front desk', 'Dining room', 'Linen store', 'Guest room', 'Reading room', 'Baths'],
  station: ['Subway station', 'Ticket hall', 'Signal room', 'Platform office', 'Maintenance', 'Lost property', 'Security'],
  shrine: ['Hillside shrine', 'Main hall', 'Offering room', 'Bellhouse', 'Storeroom', 'Study', 'Purification'],
}
const roll = (seed) => {
  let n = 0x811c9dc5
  for (const c of seed) n = Math.imul(n ^ c.charCodeAt(0), 16777619)
  return (size) => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0
    return Math.floor((n / 4294967296) * size)
  }
}
const fixtures = (name) => {
  if (/ibrary|rchive|ecords|eading|harmacy|tudy/.test(name)) return ['shelf', 'shelf', 'desk', 'lamp', 'chair']
  if (/aiting|lassroom|oardroom|ining|usic|reak|all|ffering/.test(name))
    return ['chair', 'chair', 'desk', 'plant', 'chair', 'desk']
  if (/uggage|torage|acking|ool|inen|oading|ockers|aggage|aintenance|roperty|toreroom/.test(name))
    return ['crate', 'shelf', 'crate', 'crate', 'lamp']
  if (/irst aid|nfirmary|riage|ard|reatment|aths|itchen|urification/.test(name))
    return ['sink', 'desk', 'chair', 'lamp', 'stall']
  return ['desk', 'chair', 'plant', 'shelf', 'lamp']
}

// Four-way access to every doorway and the center of each room is reserved
// before dressing. The seed and the finished map persist independently.
export function interior({ id, type, name }) {
  check(
    Object.hasOwn(settings, type) && typeof name === 'string' && name.trim(),
    'Choose a location type and name.',
  )
  const random = roll(id)
  const hallW = type === 'terminal' || type === 'warehouse' ? 3 : 2
  const width = 22 + random(5),
    north = 4 + random(3),
    south = 4 + random(3)
  const hall = north + 2,
    height = north + south + 4 + hallW
  const rooms = [[type === 'terminal' ? 'Concourse' : 'Hallway', 'stone', 1, hall, width - 2, hall + hallW - 1]]
  const doors = [],
    windows = [],
    props = []
  const labels = settings[type].slice(1)
  for (const top of [true, false]) {
    let left = 1
    const y = top ? 1 : hall + hallW + 1
    const end = top ? north : height - 2
    for (let i = 0; i < 3; i++) {
      const right = i === 2 ? width - 2 : left + 4 + random(3)
      const entry = left + 1 + random(right - left - 1)
      const mid = (y + end) >> 1
      const label = labels.splice(random(labels.length), 1)[0]
      const material = /aths|itchen|aid|riage|reatment/.test(label)
        ? 'tile'
        : ['stone', 'oak', 'slate', 'brick'][random(4)]
      doors.push([entry, top ? hall - 1 : hall + hallW, rooms.length])
      rooms.push([label, material, left, y, right, end, entry, mid])
      windows.push([entry, top ? 0 : height - 1])
      const slots = []
      for (let x = left; x <= right; x++)
        for (let row = y; row <= end; row++)
          if (x !== entry && row !== mid && (row === y || row === end || x === left || x === right))
            slots.push([x, row])
      for (const kind of fixtures(label)) {
        const [x, row] = slots.splice(random(slots.length), 1)[0]
        props.push([kind, x, row])
      }
      left = right + 2
    }
  }
  // Leave the original perimeter intact. The walkable apron and its outer
  // limit are separate, so a broken window can really open onto the street.
  const pad = 3
  const offset = ([x, y, ...rest]) => [x + pad, y + pad, ...rest]
  const outside = rooms.length
  const entranceY = hall + Math.floor((hallW - 1) / 2)
  const entrances = [
    [0, entranceY, 0],
    [width - 1, entranceY, 0],
  ]
  const plan = {
    name: name.trim(),
    width: width + 2 * pad,
    height: height + 2 * pad,
    rooms: rooms.map(([name, material, ...points]) => [name, material, ...points.map((n) => n + pad)]),
    doors: [...doors, ...entrances].map(offset),
    windows: windows.map(offset),
    furnish(add) {
      for (const [kind, x, y] of props) add(kind, [offset([x, y])])
    },
  }
  const s = { ...scene(), ...building('generated', plan), placeId: id, setting: type, active: null }
  const edge = { left: pad, top: pad, right: width + pad - 1, bottom: height + pad - 1 }
  const colors = {
    terminal: '#49cdce',
    clinic: '#7edfc3',
    school: '#e7b04e',
    warehouse: '#ff8859',
    offices: '#86b4ed',
    inn: '#ec898d',
    station: '#63b8ff',
    shrine: '#e86f68',
  }
  s.site = {
    style: type,
    edge,
    outside,
    trim: colors[type],
    cladding: ['#475476', '#56577a', '#41586a'][random(3)],
    height: 2.7 + random(4) * 0.12,
  }
  s.rooms.push({
    name: type === 'terminal' ? 'Quayside' : 'Street frontage',
    material: 'slate',
    label: s.width + Math.floor(s.width / 2),
  })
  for (const t of s.tiles) {
    if (t.border) continue
    const x = t.at % s.width,
      y = Math.floor(t.at / s.width)
    if (x < edge.left || x > edge.right || y < edge.top || y > edge.bottom) {
      Object.assign(t, { room: outside, kind: 'floor', solid: false })
    } else if (x === edge.left || x === edge.right || y === edge.top || y === edge.bottom) {
      t.facade = true
      if (t.kind === 'door') t.outside = outside
    }
  }
  for (const x of [1, s.width - 2]) for (const y of [2, s.height - 3]) place(s, 'lamp', y * s.width + x)
  for (const x of [6, s.width - 7])
    for (const y of [1, s.height - 2]) place(s, type === 'warehouse' ? 'crate' : 'plant', y * s.width + x)
  return s
}

const adjacent = {
  terminal: ['warehouse', 'station', 'offices', 'inn', 'clinic', 'school', 'shrine'],
  clinic: ['offices', 'school', 'station', 'inn', 'terminal', 'warehouse', 'shrine'],
  school: ['clinic', 'shrine', 'offices', 'inn', 'station', 'warehouse', 'terminal'],
  warehouse: ['terminal', 'station', 'offices', 'clinic', 'inn', 'school', 'shrine'],
  offices: ['clinic', 'station', 'warehouse', 'inn', 'school', 'terminal', 'shrine'],
  inn: ['station', 'shrine', 'terminal', 'clinic', 'offices', 'warehouse', 'school'],
  station: ['offices', 'terminal', 'clinic', 'warehouse', 'inn', 'school', 'shrine'],
  shrine: ['school', 'inn', 'clinic', 'station', 'offices', 'warehouse', 'terminal'],
}
// These are DM suggestions, never facts about a campaign. Re-rank on each visit.
const cues = {
  terminal: /\b(ferry|boat|harbou?r|port|pier|quay|dock|terminal)s?\b/i,
  school: /\b(class(room)?|school|student|library|teacher|campus)s?\b/i,
  clinic: /\b(hospital|clinic|injured|medical|medic|pharmacy|doctor|first aid)s?\b/i,
  warehouse: /\b(cargo|warehouse|depot|shipment|storage|loading bay)s?\b/i,
  offices: /\b(office|records?|boardroom|accounts|archive)s?\b/i,
  inn: /\b(shelter|sleep|stay|inn|hotel|lodging)s?\b/i,
  station: /\b(subway|metro|station|train|platform|concourse|turnstile)s?\b/i,
  shrine: /\b(shrine|temple|torii|bell|altar|offering|sanctuary)s?\b/i,
}
export function candidates(s, visited = [], signals = [], previous = []) {
  const type = s.setting ?? { stacks: 'school', annex: 'offices', studio: 'inn' }[s.key] ?? 'offices'
  const known = new Set([s, ...visited].map((v) => v.name.toLowerCase()))
  const history = [...(s.log ?? []).slice(-6), ...signals.slice(-5)]
  const ranked = adjacent[type].map((t, i) => {
    const lead = s.leads?.[t]
    const name = lead?.name?.trim() || settings[t][0]
    const match = history.reduce(
      (score, text, j) => score + (cues[t].test(text) ? (j + 1) / history.length : 0),
      0,
    )
    const prior = previous.find((p) => p.type === t && p.name === name)
    return {
      id: lead?.id ?? prior?.id ?? crypto.randomUUID(),
      name,
      type: t,
      probability: Math.min(1, Math.max(0.05, (6 - i) / 9) + match * 0.55),
      likely: lead?.rank === 'likely' || (lead?.rank !== 'skip' && match >= 1),
      weak: lead?.rank === 'skip',
    }
  })
  return ranked
    .filter((c) => !known.has(c.name.toLowerCase()))
    .sort((a, b) => Number(b.likely) - Number(a.likely) || b.probability - a.probability)
}
export function generate({ candidate, existing, scope }, signal) {
  signal.throwIfAborted()
  const state = existing ?? interior(candidate)
  if (scope === 'visible') return { state }
  const shell = state.tiles
    .filter((t) => t.border || t.facade || t.kind === 'door' || t.damage)
    .map(({ at, kind, solid, window, damage }) => ({ at, kind, solid, window, damage }))
  return { ...(existing ? {} : { state }), shell }
}
