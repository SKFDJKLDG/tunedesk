import { reactive, ref, watch } from '@common/utils/vueTools'
import { LIST_IDS } from '@common/constants'
import { defaultList, loveList, userLists } from '@renderer/store/list/state'
import { addListMusics, getListMusics } from '@renderer/store/list/action'
import { userRemoveListMusics } from '@renderer/store/list/userDelete'

export const loveMusicIds = ref<Set<string>>(new Set())
export const listCounts = reactive<Record<string, number>>({})
export const listCovers = reactive<Record<string, string>>({})

let isInited = false

const extractMusicInfo = (musicInfo: LX.Music.MusicInfo | LX.Download.ListItem): LX.Music.MusicInfo => {
  return 'progress' in musicInfo ? musicInfo.metadata.musicInfo : musicInfo
}

export const refreshListMetaById = async(listId: string) => {
  try {
    const list = await getListMusics(listId)
    listCounts[listId] = list.length
    const coverItem = list.find(item => Boolean(item.meta?.picUrl))
    listCovers[listId] = coverItem?.meta?.picUrl ?? ''
    if (listId === LIST_IDS.LOVE) {
      loveMusicIds.value = new Set(list.map(item => item.id))
    }
  } catch {}
}

export const refreshAllListMeta = async() => {
  const ids = [defaultList.id, loveList.id, ...userLists.map(item => item.id)]
  await Promise.all(ids.map(refreshListMetaById))
}

export const isLovedMusic = (musicInfo: LX.Music.MusicInfo | LX.Download.ListItem | null | undefined): boolean => {
  if (!musicInfo) return false
  const info = extractMusicInfo(musicInfo)
  return loveMusicIds.value.has(info.id)
}

export const toggleLoveMusic = async(musicInfo: LX.Music.MusicInfo | LX.Download.ListItem | null | undefined) => {
  if (!musicInfo) return
  const info = extractMusicInfo(musicInfo)
  if (loveMusicIds.value.has(info.id)) {
    await userRemoveListMusics({ listId: LIST_IDS.LOVE, ids: [info.id] })
  } else {
    await addListMusics(LIST_IDS.LOVE, [info])
  }
}

export const initListMeta = () => {
  if (isInited) return
  isInited = true

  window.app_event.on('myListUpdate', (ids: string[]) => {
    for (const id of ids) {
      void refreshListMetaById(id)
    }
  })

  watch(() => userLists.length, () => {
    void refreshAllListMeta()
  })

  setTimeout(() => {
    void refreshAllListMeta()
  }, 150)
}
