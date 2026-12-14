// 在线生成一致快照。拒绝隐式创建空库，避免路径错误时备份到错误的文件。
const fs = require('node:fs')
const path = require('node:path')
const { DatabaseSync } = require('node:sqlite')
const source = process.env.DB || path.resolve(__dirname, '../data/votes.sqlite')
const folder = path.resolve(process.argv[2] || path.join(__dirname, '../../04_数据备份'))
fs.mkdirSync(folder, { recursive: true })
const target = path.join(folder, 'votes-' + new Date().toISOString().replace(/[:.]/g, '-') + '.sqlite')
const db = new DatabaseSync(source, { readOnly: true })
try {
  db.prepare('VACUUM INTO ?').run(target)
} finally {
  db.close()
}
const copy = new DatabaseSync(target, { readOnly: true })
try {
  const result = copy.prepare('PRAGMA integrity_check').get().integrity_check
  if (result !== 'ok') throw new Error(result)
  console.log(target, copy.prepare('SELECT count(*) AS ballots FROM votes').get().ballots, 'ballots')
} finally {
  copy.close()
}
