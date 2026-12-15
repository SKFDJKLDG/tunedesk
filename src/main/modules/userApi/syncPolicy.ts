import { createHash, randomUUID } from 'node:crypto'
import { deflateSync, inflateSync } from 'node:zlib'

type Row = LX.UserApi.UserApiInfoFull
type Status = NonNullable<Row['syncStatus']>
const ranks = ['可用', '异常', '未标注']
export const repository = (input: string) => {
  const match = /^https:\/\/github\.com\/([a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?)\/([\w.-]{1,100})\/?$/i.exec(input.trim())
  if (!match || /^\.+$/.test(match[2])) throw new Error('请输入 https://github.com/所有者/仓库名')
  return (match[1] + '/' + match[2]).toLowerCase()
}

export const slugs = (text: string) => {
  if (/<(?:!doctype html|html[ >])/i.test(text)) throw new Error('README 返回 HTML')
  const found = new Set<string>()
  for (const [, slug] of text.matchAll(/(?:^|[\s('"‘\x60]|\/main\/)(?:\.\/)?([\w-][\w.-]{0,79})\/latest\.js\b/gm)) {
    if (slug.toLowerCase() !== 'archive') found.add(slug)
  }
  if (!found.size || found.size > 80) throw new Error('README 音源目录为空或超过 80 项')
  return [...found].sort()
}

export const health = (text: string, ids: string[]) => {
  let data
  try { data = JSON.parse(text) } catch { throw new Error('状态 JSON 无效') }
  const map = data?.sources as Record<string, string>
  const updated = data?.updated_at
  if (!map || typeof map !== 'object' || Array.isArray(map) ||
    !ids.some(id => Object.hasOwn(map, id)) || Object.values(map).some(v => ![...ranks, '失效'].includes(v)) ||
    typeof updated !== 'string' || !/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d/.test(updated) || !Number.isFinite(Date.parse(updated))) {
    throw new Error('上游状态缺失或异常，未修改本地源')
  }
  return { map, updated }
}

export const classify = (ids: string[], map: Record<string, string>, strict: boolean) => {
  const keep: Array<{ slug: string, status: Status }> = []
  const excluded: string[] = []
  for (const slug of ids) {
    const status = Object.hasOwn(map, slug) ? map[slug] : '未标注'
    if (strict ? status !== '可用' : status === '失效') excluded.push(slug)
    else keep.push({ slug, status: status as Status })
  }
  return { keep, excluded }
}

const hash = (s: string) => createHash('sha256').update(s).digest('hex')
export const parseSource = (script: string) => {
  const danger = /shutdown(?:\.exe)?\s+[-/]s|child_process|execSync|spawnSync|Stop-Computer|Restart-Computer|powershell(?:\.exe)?\s+-/i.exec(script)
  if (danger) throw new Error('拦截 ' + danger[0])
  if (/<(?:!doctype html|html[ >])/i.test(script)) throw new Error('HTML')
  const header = /^\s*\/\*[\s\S]*?\*\//.exec(script)?.[0]
  if (!header || !script.slice(header.length).trim() || /^\s*</.test(script.slice(header.length))) throw new Error('非 LX 脚本')
  const field = (key: string, size = 56) => (new RegExp('^\\s*\\*?\\s*@' + key + '[ \\t]+(.+)$', 'm').exec(header)?.[1] ?? '').trim().slice(0, size)
  const name = field('name', 24)
  if (!name) throw new Error('缺少 @name')
  return {
    name,
    description: field('description', 36),
    author: field('author'),
    version: field('version', 36),
    homepage: field('homepage', 1024),
    scriptHash: hash(script),
    script: 'gz_' + deflateSync(script).toString('base64'),
  }
}

const existingHash = (row: Row) => {
  try {
    return hash(row.script.startsWith('gz_') ? inflateSync(Buffer.from(row.script.slice(3), 'base64'), { maxOutputLength: 4194304 }).toString() : row.script)
  } catch { return '' }
}
type Entry = ReturnType<typeof parseSource> & { syncSlug: string, syncStatus: Status }
const known = new Map([['grass', '野草🌾'], ['flower', '野花🌷'], ['feichangdao', '非常刀']])
const reliable = (old: Row, entry: Entry, repo: string) => {
  if (old.author && entry.author && old.author !== entry.author) return false
  if (old.homepage && entry.homepage && old.homepage !== entry.homepage) return false
  return (repo === 'pdone/lx-music-source' && known.get(entry.syncSlug) === old.name) ||
    !!(old.author && old.author === entry.author) || !!(old.homepage && old.homepage === entry.homepage)
}

export const mergeSources = (rows: Row[], repo: string, entries: Entry[], excluded: string[]) => {
  const retained = rows.filter(row => row.syncRepo !== repo || !excluded.includes(row.syncSlug!))
  const removed = rows.length - retained.length
  const hashes = new Map(retained.map(row => [row.id, existingHash(row)]))
  const next: Row[] = []
  const failed: string[] = []
  let added = 0
  let changed = 0
  entries.sort((a, b) => ranks.indexOf(a.syncStatus) - ranks.indexOf(b.syncStatus) || a.syncSlug.localeCompare(b.syncSlug))
  for (const entry of entries) {
    if (next.some(row => row.scriptHash === entry.scriptHash)) continue
    let old = retained.find(row => row.syncRepo === repo && row.syncSlug === entry.syncSlug)
    if (!old) {
      const same = retained.filter(row => hashes.get(row.id) === entry.scriptHash)
      const named = retained.filter(row => row.name === entry.name)
      if (same.length) {
        if (same.length !== 1 || same[0].syncRepo) continue
        old = same[0]
      } else if (named.length || next.some(row => row.name === entry.name)) {
        if (named.length !== 1 || !!named[0].syncRepo || !reliable(named[0], entry, repo)) {
          failed.push(entry.syncSlug + '：同名冲突')
          continue
        }
        old = named[0]
      }
    }
    if (old) retained.splice(retained.indexOf(old), 1)
    const unchanged = old?.syncRepo === repo && old.syncStatus === entry.syncStatus && hashes.get(old.id) === entry.scriptHash
    if (!old) added++
    else if (!unchanged) changed++
    next.push(unchanged && old ? old : {
      id: old?.id ?? 'user_api_' + randomUUID(),
      allowShowUpdateAlert: old?.allowShowUpdateAlert ?? false,
      ...entry,
      syncRepo: repo,
      syncedAt: new Date().toISOString(),
    })
  }
  return { rows: [...next, ...retained], synced: next.map(row => row.id), added, changed, failed, removed }
}
