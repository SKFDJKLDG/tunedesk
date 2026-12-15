import { ref, watch, computed, onBeforeUnmount } from '@common/utils/vueTools'
import { LIST_IDS } from '@common/constants'
import { playMusicInfo, playInfo } from '@renderer/store/player/state'
import { userLists, tempListMeta } from '@renderer/store/list/state'
import { getListMusics } from '@renderer/store/list/action'
import { appSetting } from '@renderer/store/setting'
import { getFolderChildLists, getFolderName, isFolderId } from '@renderer/utils/playlistFolders'


export default ({ props, onLoadedList }) => {
  const rightClickSelectedIndex = ref(-1)
  const selectedIndex = ref(-1)
  const dom_listContent = ref(null)
  const listRef = ref(null)

  const excludeListIds = computed(() => ([props.listId]))


  const loadListMusics = async(id) => {
    if (!isFolderId(id)) return getListMusics(id)
    const children = getFolderChildLists(getFolderName(id), userLists)
    const groups = await Promise.all(children.map(child => getListMusics(child.id)))
    const seen = new Set()
    const merged = []
    for (const group of groups) {
      for (const song of group) {
        if (seen.has(song.id)) continue
        seen.add(song.id)
        merged.push(song)
      }
    }
    return merged
  }

  const list = ref([])
  watch(() => props.listId, id => {
    loadListMusics(id).then(l => {
      list.value = [...l]
      if (id != props.listId) return
      onLoadedList()
    })
  }, {
    immediate: true,
  })

  const playerInfo = computed(() => ({
    isPlayList: isFolderId(props.listId)
      ? (playMusicInfo.listId == LIST_IDS.TEMP && tempListMeta.id == props.listId)
      : playMusicInfo.listId == props.listId,
    playIndex: playInfo.playIndex,
  }))

  const setSelectedIndex = index => {
    selectedIndex.value = index
  }

  const isShowSource = computed(() => appSetting['list.isShowSource'])

  const handleMyListUpdate = (ids) => {
    if (isFolderId(props.listId)) {
      const childIds = getFolderChildLists(getFolderName(props.listId), userLists).map(c => c.id)
      if (!childIds.some(id => ids.includes(id))) return
    } else if (!ids.includes(props.listId)) {
      return
    }
    loadListMusics(props.listId).then(l => {
      list.value = [...l]
    })
  }

  window.app_event.on('myListUpdate', handleMyListUpdate)

  onBeforeUnmount(() => {
    window.app_event.off('myListUpdate', handleMyListUpdate)
  })

  return {
    rightClickSelectedIndex,
    selectedIndex,
    dom_listContent,
    listRef,
    list,
    playerInfo,
    setSelectedIndex,
    isShowSource,
    excludeListIds,
  }
}
