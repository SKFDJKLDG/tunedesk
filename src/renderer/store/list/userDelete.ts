import { rendererInvoke } from '@common/rendererIpc'
import { PLAYER_EVENT_NAME } from '@common/ipcNames'
import { removeLocalDownloadRecords, stopDownloadTasksForDelete } from '@renderer/store/download/action'
import { playMusicInfo } from '@renderer/store/player/state'
import { setPlayMusicInfo } from '@renderer/store/player/action'
import { stop } from '@renderer/core/player'
import { getCurrentAudioSrc } from '@renderer/plugins/player'
import { showToast } from '@renderer/plugins/Toast'

const normalizePath = (input: string): string => {
  if (!input) return ''
  let value = input
  try {
    if (/^file:/i.test(value)) {
      let pathname = decodeURIComponent(new URL(value).pathname)
      if (/^\/[a-zA-Z]:/.test(pathname)) pathname = pathname.slice(1)
      value = pathname
    }
  } catch {}
  return value.replace(/\//g, '\\').toLowerCase()
}

const isPlayingPlannedDownload = (plan: LX.Download.DeletePlan): boolean => {
  const currentSrc = normalizePath(getCurrentAudioSrc())
  if (!currentSrc || !plan.filePaths?.length) return false
  return plan.filePaths.some(filePath => normalizePath(filePath) === currentSrc)
}

const formatResultToast = (result: LX.Download.DeleteResult, planFailed: boolean): string => {
  const failed = result.failed || planFailed
  if (failed) {
    if (result.count > 0) {
      return `已移除歌曲，移入回收站 ${result.count} 个文件，部分已下载文件未能清理`
    }
    return '已移除歌曲，但同步清理已下载文件失败，请检查文件是否被占用'
  }
  if (result.count > 0) {
    return `已移除歌曲，并同步移入回收站 ${result.count} 个已下载文件`
  }
  if (result.removed.length > 0) {
    return `已移除歌曲，并同步清理 ${result.removed.length} 条下载记录`
  }
  return ''
}

const deleteAndClean = async(request: LX.Download.DeleteRequest): Promise<LX.Download.DeleteResult | null> => {
  const plan = await rendererInvoke<LX.Download.DeleteRequest, LX.Download.DeletePlan>(
    PLAYER_EVENT_NAME.list_user_delete,
    request,
  )
  if (!plan.token || !plan.ids.length) {
    if (plan.failed) showToast('已移除歌曲，但同步清理已下载文件失败')
    return null
  }

  await stopDownloadTasksForDelete(plan.ids)

  if (isPlayingPlannedDownload(plan)) {
    const cur = playMusicInfo.musicInfo
    const isDownloadPlayItem = Boolean(cur && 'progress' in cur && plan.ids.includes(cur.id))
    stop()
    if (isDownloadPlayItem) setPlayMusicInfo(null, null)
    await new Promise(resolve => setTimeout(resolve, 40))
  }

  const result = await rendererInvoke<string, LX.Download.DeleteResult>(
    PLAYER_EVENT_NAME.list_finish_delete,
    plan.token,
  )

  if (result.removed.length) {
    removeLocalDownloadRecords(result.removed)
  }

  const message = formatResultToast(result, plan.failed)
  if (message) showToast(message)
  return result
}

const performUserDelete = async(request: LX.Download.DeleteRequest) => {
  try {
    return await deleteAndClean(request)
  } catch {
    showToast('歌单删除或下载清理未完成，请检查歌单与下载记录')
    return null
  }
}

export const userRemoveListMusics = async(data: LX.List.ListActionMusicRemove) => {
  return performUserDelete({ kind: 'songs', listId: data.listId, ids: data.ids })
}

export const userClearListMusics = async(ids: LX.List.ListActionMusicClear) => {
  return performUserDelete({ kind: 'clear', ids })
}

export const userRemoveUserList = async(ids: LX.List.ListActionRemove) => {
  return performUserDelete({ kind: 'lists', ids })
}
