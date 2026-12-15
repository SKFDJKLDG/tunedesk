// 统计用户数据规模（只读打开 LxDatas 副本）。用法：ELECTRON_RUN_AS_NODE=1 electron checks/perf/dbstats.cjs <db路径>
const Database = require('better-sqlite3')
const db = new Database(process.argv[2], { readonly: true, fileMustExist: true })
const tables = db.prepare("select name from sqlite_master where type='table'").all().map(r => r.name)
const out = {}
for (const t of tables) out[t] = db.prepare(`select count(*) c from "${t}"`).get().c
console.log(JSON.stringify(out, null, 1))
try {
  console.log(JSON.stringify(db.prepare('select listId, count(*) c from my_list_music_info group by listId order by c desc limit 10').all()))
} catch (e) { console.log(e.message) }
