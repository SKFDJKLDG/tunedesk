// 统计“我喜欢”里有多少首已经下载到本地（只读副本）。用法：ELECTRON_RUN_AS_NODE=1 electron checks/perf/localcopies.cjs <db路径>
const Database = require('better-sqlite3')
const fs = require('node:fs')
const db = new Database(process.argv[2], { readonly: true, fileMustExist: true })
const cols = t => db.prepare(`pragma table_info("${t}")`).all().map(c => c.name)
console.log('download_list cols', cols('download_list').join(','))
console.log('my_list_music_info cols', cols('my_list_music_info').join(','))
const love = db.prepare("select id from my_list_music_info where listId='love'").all().map(r => r.id)
const rows = db.prepare('select * from download_list').all()
const byId = new Map()
let exists = 0
for (const r of rows) {
  const info = JSON.parse(r.musicInfo ?? '{}')
  const id = info.id
  const file = r.filePath
  const ok = !!file && fs.existsSync(file)
  if (ok) exists++
  if (id) byId.set(id, { ok, done: !!r.isComplate, quality: r.quality, ext: r.ext })
}
const hit = love.filter(id => byId.get(id)?.ok)
const q = {}
for (const id of hit) { const k = byId.get(id).quality + '/' + byId.get(id).ext; q[k] = (q[k] || 0) + 1 }
console.log(JSON.stringify({ love: love.length, downloads: rows.length, downloadFilesExist: exists, loveWithLocalFile: hit.length, qualities: q }))
