import { lstatSync, realpathSync } from 'node:fs'
import path from 'node:path'

type Song = LX.Music.MusicInfo
type Row = LX.Download.ListItem

function keys(song: Song) {
  if (song.source == 'local') return []
  const meta = song.meta as { songId?: string, songmid?: string }
  const mid = meta?.songmid ?? (song as Song & { songmid?: string }).songmid
  const ids = [song.id, mid, meta?.songId].filter(id => id != null && String(id).trim())
  if (!song.source || !ids.length) throw Error('Missing music identity')
  return ids.map(id => song.source + ':' + id)
}

export function candidates(removed: Song[], remaining: Song[], rows: Row[]) {
  const keep = new Set(remaining.flatMap(keys))
  const wanted = new Set(removed.map(keys).filter(ids => !ids.some(id => keep.has(id))).flat())
  return rows.filter(row => {
    const ids = keys(row.metadata.musicInfo)
    return ids.some(id => wanted.has(id)) && !ids.some(id => keep.has(id))
  })
}

const canonical = (file: string) => path.resolve(file).toLowerCase()
const stem = (file: string) => canonical(file).slice(0, -path.extname(file).length)

export function inspect(root: string, file: string) {
  if (!path.isAbsolute(root) || !path.isAbsolute(file) || root.startsWith('\\\\') || file.startsWith('\\\\')) {
    throw Error('Unsafe download path')
  }
  if ([root, file].some(p => p.split(/[\\/]/).some(s => s === '..' || s.endsWith('.') || s.endsWith(' ')))) {
    throw Error('Unsafe download path')
  }
  const normRoot = path.resolve(root)
  const relative = path.relative(normRoot, file)
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative) || relative.includes(':')) {
    throw Error('Unsafe download path')
  }
  const rootStat = lstatSync(normRoot, { throwIfNoEntry: false })
  if (!rootStat) return false
  if (!rootStat.isDirectory() || rootStat.isSymbolicLink()) throw Error('Unsafe download path')
  const realRoot = realpathSync.native(normRoot)
  if (canonical(realRoot) !== canonical(normRoot)) throw Error('Unsafe download path')
  for (let dir = path.dirname(normRoot); dir !== path.dirname(dir); dir = path.dirname(dir)) {
    if (lstatSync(dir).isSymbolicLink()) throw Error('Unsafe download path')
  }

  let current = normRoot
  const parts = relative.split(path.sep)
  for (let i = 0; i < parts.length; i++) {
    current = path.join(current, parts[i])
    const stat = lstatSync(current, { throwIfNoEntry: false })
    if (!stat) return false
    if (stat.isSymbolicLink()) throw Error('Linked file')
    const realCurrent = realpathSync.native(current)
    const expected = path.join(realRoot, ...parts.slice(0, i + 1))
    if (canonical(realCurrent) !== canonical(expected)) throw Error('Linked file')
    const realRel = path.relative(realRoot, realCurrent)
    if (!realRel || realRel.startsWith('..') || path.isAbsolute(realRel)) throw Error('Unsafe download path')
    if (i === parts.length - 1) {
      if (!stat.isFile() || stat.nlink !== 1) throw Error('Not a regular file')
      return true
    }
    if (!stat.isDirectory()) throw Error('Not a directory')
  }
  throw Error('Invalid path')
}

export function filesFor(root: string, row: Row, rows: Row[], tracks: Song[]) {
  const { filePath: file, fileName, musicInfo, ext } = row.metadata
  if (!file && !row.isComplate && !row.downloaded) return []
  if (!file || !keys(musicInfo).length || !row.id.startsWith(musicInfo.id + '_') ||
    !/^.+_(wav|flac|m4a|aac|ogg|mp3|ape)$/.test(row.id.slice(musicInfo.id.length + 1)) ||
    !/^(wav|flac|m4a|aac|ogg|mp3|ape)$/.test(ext) || path.extname(file) !== '.' + ext ||
    path.basename(file) !== fileName || path.normalize(file) !== file) throw Error('Invalid download record')
  const base = stem(file)
  if (rows.some(r => r.id != row.id && r.metadata.filePath && stem(r.metadata.filePath) == base) ||
    tracks.some(s => s.source == 'local' && stem(s.meta.filePath) == base)) throw Error('Shared download')
  const exists = inspect(root, file)
  if (!row.isComplate && !row.downloaded) {
    if (exists) throw Error('Unverified pre-existing file')
    return []
  }
  if (!exists) return []
  const prefix = file.slice(0, -ext.length)
  const extras = row.isComplate ? ['lrc', 'jpg', 'jpeg', 'png', 'webp'].map(e => prefix + e) : []
  return [...extras, file].filter(p => inspect(root, p))
}

export async function trashWithRetry(
  file: string,
  trash: (file: string) => Promise<void>,
  attempts = 6,
  baseDelayMs = 60,
) {
  for (let i = 0; ; i++) {
    try {
      await trash(file)
      return
    } catch (err: any) {
      const code = String(err?.code ?? '')
      const msg = String(err?.message ?? '')
      const transient = code === 'EBUSY' || code === 'EPERM' || code === 'EACCES' || /busy|locked|in use|being used/i.test(msg)
      if (!transient || i >= attempts - 1) throw err
      await new Promise(resolve => setTimeout(resolve, baseDelayMs * (i + 1)))
    }
  }
}

export async function recycle(root: string, row: Row, rows: Row[], tracks: Song[], trash: (file: string) => Promise<void>) {
  for (const file of filesFor(root, row, rows, tracks)) {
    if (inspect(root, file)) await trash(file)
  }
}
