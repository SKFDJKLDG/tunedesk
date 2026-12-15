import { LIST_IDS } from '@common/constants'
import { addTempPlayList } from '@renderer/store/player/action'
import { playList } from '@renderer/core/player'
import { setTempList } from '@renderer/store/list/action'
import { isFolderId } from '@renderer/utils/playlistFolders'

export default ({ props, selectedList, list, removeAllSelect }) => {
  let clickTime = 0
  let clickIndex = -1

  const handlePlayMusic = (index) => {
    if (isFolderId(props.listId)) {
      setTempList(props.listId, [...list.value]).then(() => {
        playList(LIST_IDS.TEMP, index)
      })
      return
    }
    playList(props.listId, index)
  }

  const handlePlayMusicLater = (index, single) => {
    const targetListId = isFolderId(props.listId) ? LIST_IDS.TEMP : props.listId
    if (selectedList.value.length && !single) {
      addTempPlayList(selectedList.value.map(s => ({ listId: targetListId, musicInfo: s })))
      removeAllSelect()
    } else {
      addTempPlayList([{ listId: targetListId, musicInfo: list.value[index] }])
    }
  }

  const doubleClickPlay = index => {
    if (
      window.performance.now() - clickTime > 400 ||
      clickIndex !== index
    ) {
      clickTime = window.performance.now()
      clickIndex = index
      return
    }
    handlePlayMusic(index, true)
    clickTime = 0
    clickIndex = -1
  }

  return {
    handlePlayMusic,
    handlePlayMusicLater,
    doubleClickPlay,
  }
}
