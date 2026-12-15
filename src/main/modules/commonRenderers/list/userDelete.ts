import { randomUUID } from 'node:crypto'
import { shell } from 'electron'
import { mainHandle } from '@common/mainIpc'
import { PLAYER_EVENT_NAME } from '@common/ipcNames'
import { LIST_IDS } from '@common/constants'
import { candidates, inspect, recycle, trashWithRetry } from './downloadCleanup'

type Row = LX.Download.ListItem
type Song = LX.Music.MusicInfo
const songmidOf = (song: Song): string => {
  const meta = song.meta as { songmid?: unknown, songId?: unknown } | undefined
  if (typeof meta?.songmid === 'string' || typeof meta?.songmid === 'number') return String(meta.songmid)
  if (typeof meta?.songId === 'string' || typeof meta?.songId === 'number') return String(meta.songId)
  return ''
}
const matchTrack = (target: Song, candidate: Song): boolean => {
  if (target.id === candidate.id) return true
  const mid = songmidOf(target)
  return Boolean(mid && target.source === candidate.source && mid === songmidOf(candidate))
}
const enabled = (): boolean => {
  const value = global.lx.appSetting['download.syncDelete']
  return typeof value == 'boolean' && value
}
const db = () => global.lx.worker.dbService

async function lists() {
  return [LIST_IDS.DEFAULT, LIST_IDS.LOVE, ...(await db().getAllUserList()).map(list => list.id)]
}

async function snapshot(request: LX.Download.DeleteRequest) {
  const ids = request.kind == 'songs' ? [request.listId] : request.ids
  const current = await lists()
  const tracks = await Promise.all(ids.filter(id => current.includes(id)).map(async id => db().getListMusics(id)))
  return tracks.flat().filter(track => request.kind != 'songs' || request.ids.includes(track.id))
}

let revision = 0
async function remaining() {
  const start = revision
  const ids = await lists()
  const tracks = await Promise.all(ids.map(async id => db().getListMusics(id)))
  if (start != revision || tracks.some(list => !Array.isArray(list))) throw Error('List changed')
  return tracks.flat()
}

async function finish(removed: Song[], planned: Row[]) {
  const result: LX.Download.DeleteResult = { count: 0, removed: [], failed: false }
  if (!enabled()) return result
  const root = global.lx.appSetting['download.savePath']
  const start = revision
  const tracks = await remaining()
  const current = await db().getDownloadList()
  const eligible = candidates(removed, tracks, current).filter(row => planned.some(p =>
    p.id == row.id && p.metadata.filePath === row.metadata.filePath && row.status != 'run' && row.status != 'waiting'))
  if (eligible.length != planned.length) result.failed = true
  const other = current.filter(row => !eligible.includes(row))
  for (const row of eligible) {
    try {
      const check = () => {
        if (start != revision || !enabled() || root !== global.lx.appSetting['download.savePath']) throw Error('State changed')
      }
      check()
      await recycle(root, row, other, [...tracks, ...removed], async file => {
        check()
        await trashWithRetry(file, async target => {
          check()
          if (!inspect(root, target)) throw Error('File changed')
          await shell.trashItem(target)
        })
        result.count++
      })
      check()
      await db().downloadInfoRemove([row.id])
      result.removed.push(row.id)
    } catch {
      result.failed = true
    }
  }
  return result
}

export default () => {
  global.lx.event_list.on('list_changed', () => { revision++ })
  const pending = new Map<string, { sender: number, root: string, removed: Song[], planned: Row[] }>()
  mainHandle<LX.Download.DeleteRequest, LX.Download.DeletePlan>(PLAYER_EVENT_NAME.list_user_delete, async({ event, params }) => {
    const plan: LX.Download.DeletePlan = { token: '', ids: [], filePaths: [], failed: false }
    const start = revision
    const root = global.lx.appSetting['download.savePath']
    let removed: Song[] = []
    const needCascade = params.kind == 'songs' && params.listId == LIST_IDS.LOVE
    try {
      if (enabled() || needCascade) removed = await snapshot(params)
    } catch {
      plan.failed = true
    }
    const service = global.lx.event_list
    let expectedMutations = 0
    switch (params.kind) {
      case 'songs': {
        await service.list_music_remove(params.listId, params.ids)
        expectedMutations++
        if (params.listId == LIST_IDS.LOVE) {
          const cascadeListIds = [LIST_IDS.DEFAULT, ...(await db().getAllUserList()).map(ul => ul.id)]
          for (const targetListId of cascadeListIds) {
            const items = await db().getListMusics(targetListId)
            const matchedIds = items
              .filter(item => params.ids.includes(item.id) || removed.some(r => matchTrack(r, item)))
              .map(item => item.id)
            if (matchedIds.length) {
              await service.list_music_remove(targetListId, matchedIds)
              expectedMutations++
            }
          }
        }
        break
      }
      case 'clear':
        await service.list_music_clear(params.ids)
        expectedMutations++
        break
      case 'lists':
        await service.list_remove(params.ids)
        expectedMutations++
        break
      default:
        throw Error('Unknown action')
    }
    if (!removed.length || !enabled()) return plan
    if (revision != start + expectedMutations || root !== global.lx.appSetting['download.savePath']) {
      plan.failed = true
      return plan
    }
    try {
      const planned = candidates(removed, await remaining(), await db().getDownloadList())
      if (planned.length) {
        const token = randomUUID()
        pending.set(token, { sender: event.sender.id, root, removed, planned })
        setTimeout(() => pending.delete(token), 60000).unref()
        plan.token = token
        plan.ids = planned.map(row => row.id)
        plan.filePaths = planned.map(row => row.metadata.filePath).filter(Boolean)
      }
    } catch {
      plan.failed = true
    }
    return plan
  })
  mainHandle<string, LX.Download.DeleteResult>(PLAYER_EVENT_NAME.list_finish_delete, async({ event, params }) => {
    const batch = pending.get(params)
    if (!batch || batch.sender !== event.sender.id) throw Error('Invalid delete request')
    pending.delete(params)
    try {
      if (batch.root !== global.lx.appSetting['download.savePath']) throw Error('Download root changed')
      return await finish(batch.removed, batch.planned)
    } catch {
      return { count: 0, removed: [], failed: true }
    }
  })
}
