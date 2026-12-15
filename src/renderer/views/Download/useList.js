import { computed, watch, ref, onBeforeUnmount } from '@common/utils/vueTools'
import { isFullscreen } from '@renderer/store'
import { getFontSizeWithScreen } from '@renderer/utils'
import { appSetting } from '@renderer/store/setting'
import { pruneSelection, toggleItemSelection, toggleSelectAllVisible } from '@renderer/utils/batchSelect'

const useKeyEvent = ({ listRef, handleSelectAllData }) => {
  const keyEvent = {
    isShiftDown: false,
    isModDown: false,
  }

  const handle_key_shift_down = () => {
    keyEvent.isShiftDown ||= true
  }
  const handle_key_shift_up = () => {
    keyEvent.isShiftDown &&= false
  }
  const handle_key_mod_down = () => {
    keyEvent.isModDown ||= true
  }
  const handle_key_mod_up = () => {
    keyEvent.isModDown &&= false
  }
  const handle_key_mod_a_down = ({ event }) => {
    if (event.target.tagName == 'INPUT' || document.activeElement != listRef.value?.$el) return
    event.preventDefault()
    if (event.repeat) return
    keyEvent.isModDown = false
    handleSelectAllData()
  }

  onBeforeUnmount(() => {
    window.key_event.off('key_shift_down', handle_key_shift_down)
    window.key_event.off('key_shift_up', handle_key_shift_up)
    window.key_event.off('key_mod_down', handle_key_mod_down)
    window.key_event.off('key_mod_up', handle_key_mod_up)
    window.key_event.off('key_mod+a_down', handle_key_mod_a_down)
  })
  window.key_event.on('key_shift_down', handle_key_shift_down)
  window.key_event.on('key_shift_up', handle_key_shift_up)
  window.key_event.on('key_mod_down', handle_key_mod_down)
  window.key_event.on('key_mod_up', handle_key_mod_up)
  window.key_event.on('key_mod+a_down', handle_key_mod_a_down)

  return keyEvent
}

export default ({ listRef, list, listAll, activeTab }) => {
  const selectedList = ref([])

  let lastSelectIndex = -1
  const listItemHeight = computed(() => {
    return Math.ceil((isFullscreen.value ? getFontSizeWithScreen() : appSetting['common.fontSize']) * 3.625)
  })

  const removeAllSelect = () => {
    selectedList.value = []
    lastSelectIndex = -1
  }
  const handleSelectAllData = () => {
    removeAllSelect()
    selectedList.value = [...list.value]
  }
  const toggleSelectAll = () => {
    selectedList.value = toggleSelectAllVisible(list.value, selectedList.value)
    lastSelectIndex = -1
  }
  const toggleItemSelect = (item) => {
    if (!item) return
    selectedList.value = toggleItemSelection(selectedList.value, item)
  }
  const keyEvent = useKeyEvent({ handleSelectAllData, listRef })

  const handleSelectData = clickIndex => {
    if (keyEvent.isShiftDown) {
      if (selectedList.value.length) {
        removeAllSelect()
        if (lastSelectIndex != clickIndex) {
          let isNeedReverse = false
          let _lastSelectIndex = lastSelectIndex
          if (clickIndex < _lastSelectIndex) {
            let temp = _lastSelectIndex
            _lastSelectIndex = clickIndex
            clickIndex = temp
            isNeedReverse = true
          }
          selectedList.value = list.value.slice(_lastSelectIndex, clickIndex + 1)
          if (isNeedReverse) selectedList.value.reverse()
        }
      } else {
        selectedList.value.push(list.value[clickIndex])
        lastSelectIndex = clickIndex
      }
    } else if (keyEvent.isModDown) {
      lastSelectIndex = clickIndex
      let item = list.value[clickIndex]
      let index = selectedList.value.indexOf(item)
      if (index < 0) {
        selectedList.value.push(item)
      } else {
        selectedList.value.splice(index, 1)
      }
    } else if (selectedList.value.length) {
      removeAllSelect()
    }
  }

  const handleBatchRowSelect = clickIndex => {
    if (keyEvent.isShiftDown) {
      handleSelectData(clickIndex)
      return
    }
    lastSelectIndex = clickIndex
    toggleItemSelect(list.value[clickIndex])
  }

  watch(list, (newList) => {
    if (!selectedList.value.length) return
    const next = pruneSelection(newList, selectedList.value)
    if (next.length !== selectedList.value.length || next.some((item, idx) => item !== selectedList.value[idx])) {
      selectedList.value = next
    }
  })

  if (activeTab) {
    watch(activeTab, () => {
      lastSelectIndex = -1
    })
  }

  watch(listAll, () => {
    if (!selectedList.value.length) return
    selectedList.value = pruneSelection(list.value, selectedList.value)
  })

  return {
    selectedList,
    listItemHeight,
    removeAllSelect,
    handleSelectData,
    handleBatchRowSelect,
    toggleSelectAll,
    toggleItemSelect,
  }
}
