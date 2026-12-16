import { DatabaseSync } from 'node:sqlite'

// Only the DM endpoint reads these. A production ID is never a playback credential.
export function archive(file = ':memory:') {
  const db = new DatabaseSync(file)
  db.exec(`CREATE TABLE IF NOT EXISTS takes (
    production TEXT, cut TEXT, audience TEXT, location TEXT, revision INTEGER,
    duration INTEGER, created INTEGER, media BLOB, PRIMARY KEY(production,cut,audience));
    CREATE TABLE IF NOT EXISTS publication (singleton INTEGER PRIMARY KEY, locked INTEGER)`)
  const insert = db.prepare('INSERT INTO takes VALUES (?,?,?,?,?,?,?,?)')
  const list = db.prepare(
    'SELECT production,cut,audience,location,revision,duration,created FROM takes ORDER BY created DESC, rowid DESC LIMIT 100 OFFSET ?',
  )
  const read = db.prepare('SELECT media FROM takes WHERE production=? AND cut=? AND audience=?')
  const get = db.prepare(
    'SELECT production,cut,audience,location,revision,duration,created,media FROM takes WHERE production=? AND cut=? AND audience=?',
  )
  return {
    put(production, cut, audience, location, revision, take) {
      insert.run(production, cut, audience, location, revision, take.duration, Date.now(), take.video)
    },
    list: (offset = 0) => list.all(offset),
    read: (p, cut, id) => read.get(p, cut, id)?.media,
    get: (p, cut, id) => get.get(p, cut, id),
    locked: () => !!db.prepare('SELECT locked FROM publication WHERE singleton=1').get()?.locked,
    lock: (on) => db.prepare('INSERT OR REPLACE INTO publication VALUES (1,?)').run(Number(on)),
    close: () => db.close(),
  }
}
