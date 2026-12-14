const { DatabaseSync } = require('node:sqlite')
const fs = require('node:fs')
const path = require('node:path')

const SIZE = 12,
  LEVELS = 5
function validBallot(a, order) {
  return (
    Array.isArray(a) &&
    a.length === SIZE &&
    a.every((x) => Number.isInteger(x) && x >= 0 && x < LEVELS) &&
    Array.isArray(order) &&
    order.length === SIZE &&
    Array.from({ length: SIZE }, (_, i) => i).every((i) => order.includes(i))
  )
}

// 票数只在当前进程累加。重启时从 SQLite 重建，部署时使用单个写入进程。
function openVotes(filename) {
  if (filename !== ':memory:') fs.mkdirSync(path.dirname(filename), { recursive: true })
  const db = new DatabaseSync(filename)
  db.exec(`CREATE TABLE IF NOT EXISTS votes(id TEXT PRIMARY KEY, ratings TEXT NOT NULL, created TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS ballot_order(id TEXT PRIMARY KEY, sequence TEXT NOT NULL);`)
  const stats = { total: 0, counts: Array.from({ length: SIZE }, () => Array(LEVELS).fill(0)) }
  function add(a) {
    a.forEach((g, i) => stats.counts[i][g]++)
    stats.total++
  }
  for (const r of db.prepare('SELECT ratings FROM votes').iterate()) add(JSON.parse(r.ratings))
  const lookup = db.prepare(
    'SELECT ratings, sequence FROM votes LEFT JOIN ballot_order USING(id) WHERE id=?',
  )
  const insert = db.prepare('INSERT INTO votes(id,ratings) VALUES (?,?)')
  const sequence = db.prepare('INSERT INTO ballot_order(id,sequence) VALUES (?,?)')
  function read(id) {
    const row = lookup.get(id)
    return row ? { a: JSON.parse(row.ratings), order: JSON.parse(row.sequence || 'null') } : null
  }
  function submit(id, a, order) {
    const old = read(id)
    if (old) return old.a.every((g, i) => g === a[i]) ? 200 : 409
    db.exec('BEGIN IMMEDIATE')
    try {
      insert.run(id, JSON.stringify(a))
      sequence.run(id, JSON.stringify(order))
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
    add(a)
    return 200
  }
  return { stats, read, submit, close: () => db.close() }
}
module.exports = { openVotes, validBallot }
