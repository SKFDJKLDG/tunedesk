<template>
  <div :class="$style.page">
    <div :class="$style.headerBlock">
      <h1 :class="$style.pageTitle">{{ pageTitle }}</h1>

      <div :class="$style.subTabs">
        <span :class="[$style.subTab, $style.subTabActive]">
          歌曲<em :class="$style.subTabNum">{{ list.length }}</em>
        </span>
      </div>

      <div :class="$style.actionBar">
        <div :class="$style.actionLeft">
          <button type="button" class="qq-pill-btn" :disabled="!filteredList.length" data-testid="qq-list-play-btn" @click="handlePlayAll">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor">
              <path d="M8 5.2v13.6a.7.7 0 0 0 1.08.58l10.2-6.8a.7.7 0 0 0 0-1.16l-10.2-6.8A.7.7 0 0 0 8 5.2z" />
            </svg>
            <span>播放</span>
          </button>

          <button
            v-if="appSetting['download.enable']"
            type="button"
            class="qq-pill-btn"
            :disabled="!filteredList.length"
            data-testid="qq-list-download-btn"
            @click="handleDownloadToolbar"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v7" />
              <path d="M8.8 12.2L12 15.4l3.2-3.2" />
            </svg>
            <span>下载</span>
          </button>

          <button
            type="button"
            class="qq-pill-btn"
            :class="{ active: isBatchMode }"
            :disabled="!isBatchMode && !filteredList.length"
            :title="isBatchMode ? '点击退出批量' : '批量操作'"
            data-testid="qq-list-batch-btn"
            @click="toggleBatchMode"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
              <line x1="8" y1="6" x2="20" y2="6" />
              <line x1="8" y1="12" x2="20" y2="12" />
              <line x1="8" y1="18" x2="20" y2="18" />
              <circle cx="4.5" cy="6" r="1.2" fill="currentColor" stroke="none" />
              <circle cx="4.5" cy="12" r="1.2" fill="currentColor" stroke="none" />
              <circle cx="4.5" cy="18" r="1.2" fill="currentColor" stroke="none" />
            </svg>
            <span>{{ isBatchMode ? `已选 ${selectedList.length}` : '批量' }}</span>
          </button>

          <button
            v-if="isBatchMode"
            type="button"
            class="qq-pill-btn"
            :class="{ active: isAllSelected }"
            :disabled="!filteredList.length"
            data-testid="qq-list-select-all-btn"
            @click="handleToggleSelectAll"
          >
            <span>{{ isAllSelected ? '取消全选' : '全选' }}</span>
          </button>

          <template v-if="isBatchMode && selectedList.length">
            <button
              v-if="appSetting['download.enable']"
              type="button"
              class="qq-pill-btn"
              data-testid="qq-list-batch-download-btn"
              @click="handleBatchDownload"
            >
              下载
            </button>
            <button type="button" class="qq-pill-btn" data-testid="qq-list-batch-add-btn" @click="handleBatchAddToList">加入歌单</button>
            <button type="button" class="qq-pill-btn" :disabled="isFolderView" data-testid="qq-list-batch-remove-btn" @click="handleBatchRemove">移除</button>
          </template>
        </div>

        <div :class="$style.actionRight">
          <div v-if="showInlineFilter || filterKeyword" :class="$style.inlineFilterBox">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <input
              ref="inlineFilterInputRef"
              v-model.trim="filterKeyword"
              type="text"
              placeholder="筛选歌名 / 歌手 / 专辑"
              data-testid="qq-list-filter-input"
              @keyup.esc="clearInlineFilter"
            >
            <button v-if="filterKeyword" type="button" :class="$style.filterClear" data-testid="qq-list-filter-clear" @click="clearInlineFilter">×</button>
          </div>
          <button v-else type="button" :class="$style.filterTrigger" data-testid="qq-list-filter-trigger" @click="openInlineFilter">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <span>搜索</span>
          </button>
        </div>
      </div>
    </div>

    <div :class="$style.tableHead">
      <div :class="$style.colTitle">
        <label v-if="isBatchMode" class="qq-checkbox" title="全选 / 取消全选" @click.stop>
          <input
            type="checkbox"
            :checked="isAllSelected"
            :indeterminate.prop="isIndeterminate"
            :disabled="!filteredList.length"
            data-testid="qq-list-select-all-check"
            @change="handleToggleSelectAll"
          >
        </label>
        <span>歌名/歌手</span>
      </div>
      <div :class="$style.colAlbum">专辑</div>
      <div :class="$style.colTime">时长</div>
    </div>

    <div v-show="filteredList.length" ref="dom_listContent" :class="$style.content">
      <base-virtualized-list
        ref="listRef"
        v-slot="{ item, index }"
        :list="filteredList"
        key-name="id"
        :item-height="listItemHeight"
        container-class="scroll"
        content-class="list"
        @scroll="saveListPosition"
        @contextmenu.capture="handleListRightClick"
      >
        <div
          data-testid="qq-track-row"
          :class="[
            $style.trackRow,
            {
              [$style.altRow]: index % 2 === 1,
              [$style.playingRow]: isPlayingItem(item),
              [$style.selectedRow]: selectedIdSet.has(item.id) || selectedIndex === getOrigIndex(item) || rightClickSelectedIndex === getOrigIndex(item),
              [$style.disabledRow]: !canTryPlayback(item.source),
            },
          ]"
          @click="handleRowClick($event, item)"
          @dblclick="handleRowDblClick(item)"
          @contextmenu="handleListItemRightClick($event, getOrigIndex(item))"
        >
          <div :class="$style.colTitle">
            <label v-if="isBatchMode" class="qq-checkbox" @click.stop>
              <input
                type="checkbox"
                :checked="selectedIdSet.has(item.id)"
                data-testid="qq-list-row-check"
                @change="toggleBatchSelect(item)"
              >
            </label>

            <div :class="$style.coverThumb" @click.stop="handleCoverClick(item)">
              <img v-if="item.meta?.picUrl" :src="item.meta.picUrl" loading="lazy" decoding="async">
              <div v-else :class="$style.coverFallback">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8">
                  <path d="M9 18V5l12-2v13" />
                  <circle cx="6" cy="18" r="3" />
                  <circle cx="18" cy="16" r="3" />
                </svg>
              </div>
              <div :class="$style.coverPlayMask">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor">
                  <path d="M8 5.2v13.6a.7.7 0 0 0 1.08.58l10.2-6.8a.7.7 0 0 0 0-1.16l-10.2-6.8A.7.7 0 0 0 8 5.2z" />
                </svg>
              </div>
            </div>

            <div :class="$style.titleMeta">
              <div :class="$style.titleLine">
                <span class="select" :class="$style.songTitle" :title="item.name">{{ item.name }}</span>
                <span v-if="item.meta?._qualitys?.flac24bit" class="qq-badge qq-badge-sq">Hi-Res</span>
                <span v-else-if="item.meta?._qualitys?.flac || item.meta?._qualitys?.ape || item.meta?._qualitys?.wav" class="qq-badge qq-badge-sq">SQ</span>
                <span v-else-if="item.meta?._qualitys?.['320k']" class="qq-badge qq-badge-hq">HQ</span>
                <span v-if="isShowSource" class="qq-badge qq-badge-source">{{ item.source }}</span>
              </div>
              <div class="select" :class="$style.singerLine" :title="item.singer">{{ item.singer }}</div>
            </div>

            <div :class="$style.hoverActions" @click.stop>
              <button type="button" :class="$style.rowActionBtn" title="播放" @click="handlePlayByItem(item)">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                  <path d="M8 5.2v13.6a.7.7 0 0 0 1.08.58l10.2-6.8a.7.7 0 0 0 0-1.16l-10.2-6.8A.7.7 0 0 0 8 5.2z" />
                </svg>
              </button>
              <button
                type="button"
                :class="[$style.rowActionBtn, { [$style.heartOn]: isLovedMusic(item) }]"
                :title="isLovedMusic(item) ? '取消喜欢' : '喜欢'"
                @click="toggleLoveMusic(item)"
              >
                <svg v-if="isLovedMusic(item)" viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
                <svg v-else viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
              </button>
              <button
                v-if="appSetting['download.enable'] && canTryPlayback(item.source) && item.source !== 'local'"
                type="button"
                :class="$style.rowActionBtn"
                title="下载"
                @click="handleShowDownloadModal(getOrigIndex(item), true)"
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 4v11" />
                  <path d="M8 11l4 4 4-4" />
                  <path d="M5 19h14" />
                </svg>
              </button>
              <button type="button" :class="$style.rowActionBtn" title="添加到歌单" data-testid="qq-row-add-btn" @click="handleShowMusicAddModal(getOrigIndex(item), true)">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </button>
              <button type="button" :class="$style.rowActionBtn" title="更多操作" data-testid="qq-row-more-btn" @click="handleListItemRightClick($event, getOrigIndex(item))">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                  <circle cx="5" cy="12" r="1.5" />
                  <circle cx="12" cy="12" r="1.5" />
                  <circle cx="19" cy="12" r="1.5" />
                </svg>
              </button>
            </div>
          </div>

          <div :class="$style.colAlbum">
            <span class="select" :title="item.meta?.albumName">{{ item.meta?.albumName || '' }}</span>
          </div>

          <div :class="$style.colTime">
            <span class="no-select">{{ item.interval || '--:--' }}</span>
          </div>
        </div>
      </base-virtualized-list>
    </div>

    <div v-show="!filteredList.length" :class="$style.noItem">
      <p>{{ filterKeyword ? '未找到匹配的歌曲' : '这里还没有歌曲，去搜索音乐添加到喜欢吧' }}</p>
    </div>

    <common-list-add-modal
      v-model:show="isShowListAdd"
      :is-move="isMove"
      :from-list-id="listId"
      :music-info="selectedAddMusicInfo"
      :exclude-list-id="excludeListIds"
      teleport="#view"
    />
    <common-list-add-multiple-modal
      v-model:show="isShowListAddMultiple"
      :from-list-id="listId"
      :is-move="isMoveMultiple"
      :music-list="selectedList"
      :exclude-list-id="excludeListIds"
      teleport="#view"
      @confirm="removeAllSelect"
    />
    <common-download-modal v-model:show="isShowDownload" :music-info="selectedDownloadMusicInfo" teleport="#view" :list-id="listId" />
    <common-download-multiple-modal v-model:show="isShowDownloadMultiple" :list="selectedList" teleport="#view" :list-id="listId" @update:show="handleDownloadMultipleVisibleChange" @confirm="removeAllSelect" />
    <search-list :list="list" :visible="isShowSearchBar" @action="handleMusicSearchAction" />
    <music-sort-modal v-model:show="isShowMusicSortModal" :music-info="selectedSortMusicInfo" :selected-num="selectedNum" @confirm="sortMusic" />
    <music-toggle-modal v-model:show="isShowMusicToggleModal" :music-info="selectedToggleMusicInfo" @toggle="toggleSource" />
    <base-menu v-model="isShowItemMenu" :menus="menus" :xy="menuLocation" item-name="name" @menu-click="handleMenuClick" />
  </div>
</template>

<script>
import { computed, nextTick, ref, watch } from '@common/utils/vueTools'
import { clipboardWriteText } from '@common/utils/electron'
import { LIST_IDS } from '@common/constants'
import { canTryPlayback } from '@renderer/store/utils'
import { appSetting } from '@renderer/store/setting'
import { userLists, tempListMeta } from '@renderer/store/list/state'
import { playMusicInfo } from '@renderer/store/player/state'
import { isLovedMusic, toggleLoveMusic } from '@renderer/store/listMeta'
import { getFolderName, isFolderId } from '@renderer/utils/playlistFolders'
import {
  isAllVisibleSelected,
  isPartiallySelected,
  pruneSelection,
  toggleItemSelection,
  toggleSelectAllVisible,
} from '@renderer/utils/batchSelect'
import SearchList from './components/SearchList.vue'
import MusicSortModal from './components/MusicSortModal.vue'
import MusicToggleModal from './components/MusicToggleModal.vue'
import useListInfo from './useListInfo'
import useList from './useList'
import useMenu from './useMenu'
import usePlay from './usePlay'
import useMusicDownload from './useMusicDownload'
import useMusicAdd from './useMusicAdd'
import useSort from './useSort'
import useMusicActions from './useMusicActions'
import useSearch from './useSearch'
import useListScroll from './useListScroll'
import useMusicToggle from './useMusicToggle'

export default {
  name: 'MusicList',
  components: {
    SearchList,
    MusicSortModal,
    MusicToggleModal,
  },
  props: {
    listId: {
      type: String,
      required: true,
    },
  },
  emits: ['show-menu'],
  setup(props, { emit }) {
    const isBatchMode = ref(false)
    const showInlineFilter = ref(false)
    const filterKeyword = ref('')
    const inlineFilterInputRef = ref(null)

    let scrollIndex = null
    let isAnimation = false
    const handleRestoreScroll = (_scrollIndex, _isAnimation) => {
      scrollIndex = _scrollIndex
      isAnimation = _isAnimation
      if (isAnimation) void restoreScroll(scrollIndex, isAnimation)
    }
    const onLoadedList = () => {
      void restoreScroll(scrollIndex, isAnimation)
    }

    const {
      rightClickSelectedIndex,
      selectedIndex,
      dom_listContent,
      listRef,
      list,
      playerInfo,
      setSelectedIndex,
      isShowSource,
      excludeListIds,
    } = useListInfo({ props, onLoadedList })

    const {
      selectedList,
      listItemHeight,
      handleSelectData,
      removeAllSelect,
    } = useList({ listRef, list })

    const {
      handlePlayMusic,
      handlePlayMusicLater,
    } = usePlay({ props, selectedList, list, removeAllSelect })

    const {
      isShowListAdd,
      isMove,
      isShowListAddMultiple,
      isMoveMultiple,
      selectedAddMusicInfo,
      handleShowMusicAddModal,
      handleShowMusicMoveModal,
    } = useMusicAdd({ selectedList, list })

    const {
      isShowDownload,
      isShowDownloadMultiple,
      selectedDownloadMusicInfo,
      handleShowDownloadModal,
    } = useMusicDownload({ selectedList, list })

    const {
      isShowMusicSortModal,
      selectedNum,
      selectedSortMusicInfo,
      handleShowSortModal,
      sortMusic,
    } = useSort({ props, list, selectedList, removeAllSelect })

    const {
      handleShowMusicToggleModal,
      isShowMusicToggleModal,
      selectedToggleMusicInfo,
      toggleSource,
    } = useMusicToggle(props, list)

    const {
      handleSearch,
      handleOpenMusicDetail,
      handleCopyName,
      handleDislikeMusic,
      handleRemoveMusic,
    } = useMusicActions({ props, list, removeAllSelect, selectedList })

    const {
      menus,
      menuLocation,
      isShowItemMenu,
      showMenu,
      menuClick,
    } = useMenu({
      assertApiSupport: canTryPlayback,
      emit,
      handleShowDownloadModal,
      handlePlayMusic,
      handlePlayMusicLater,
      handleShowMusicToggleModal,
      handleSearch,
      handleShowMusicAddModal,
      handleShowMusicMoveModal,
      handleShowSortModal,
      handleOpenMusicDetail,
      handleCopyName,
      handleDislikeMusic,
      handleRemoveMusic,
    })

    const {
      isShowSearchBar,
      searchList,
      handleMusicSearchAction,
    } = useSearch({
      setSelectedIndex,
      handlePlayMusic,
      listRef,
    })

    const { saveListPosition, restoreScroll } = useListScroll({ props, listRef, list, handleRestoreScroll })

    watch(() => props.listId, () => {
      isBatchMode.value = false
      filterKeyword.value = ''
      showInlineFilter.value = false
      removeAllSelect()
    })

    const isFolderView = computed(() => isFolderId(props.listId))
    const pageTitle = computed(() => {
      if (props.listId === LIST_IDS.LOVE) return '喜欢'
      if (props.listId === LIST_IDS.DEFAULT) return '试听列表'
      if (isFolderId(props.listId)) return getFolderName(props.listId)
      const found = userLists.find(item => item.id === props.listId)
      return found?.name ?? '歌单'
    })

    const filteredList = computed(() => {
      const kw = filterKeyword.value.toLowerCase()
      if (!kw) return list.value
      return list.value.filter(item => {
        return (
          item.name?.toLowerCase().includes(kw) ||
          item.singer?.toLowerCase().includes(kw) ||
          item.meta?.albumName?.toLowerCase().includes(kw)
        )
      })
    })

    const origIndexMap = computed(() => {
      const map = new Map()
      list.value.forEach((item, idx) => map.set(item.id, idx))
      return map
    })

    const getOrigIndex = (item) => origIndexMap.value.get(item.id) ?? -1

    const isPlayingItem = (item) => {
      const cur = playMusicInfo.musicInfo
      if (!cur) return false
      const curId = 'progress' in cur ? cur.metadata.musicInfo.id : cur.id
      const isThisList = isFolderId(props.listId)
        ? (playMusicInfo.listId === LIST_IDS.TEMP && tempListMeta.id === props.listId)
        : playMusicInfo.listId === props.listId
      return curId === item.id && isThisList
    }

    const handlePlayByItem = (item) => {
      const idx = getOrigIndex(item)
      if (idx >= 0) handlePlayMusic(idx, true)
    }

    const handlePlayAll = () => {
      if (!filteredList.value.length) return
      handlePlayByItem(filteredList.value[0])
    }

    const selectedIdSet = computed(() => new Set(selectedList.value.map(item => item.id)))
    const isAllSelected = computed(() => isAllVisibleSelected(filteredList.value, selectedList.value))
    const isIndeterminate = computed(() => isPartiallySelected(filteredList.value, selectedList.value))

    watch(filteredList, (newList) => {
      if (!selectedList.value.length) return
      const next = pruneSelection(newList, selectedList.value)
      if (next.length !== selectedList.value.length || next.some((item, idx) => item !== selectedList.value[idx])) {
        selectedList.value = next
      }
    })

    const toggleBatchMode = () => {
      isBatchMode.value = !isBatchMode.value
      if (!isBatchMode.value) removeAllSelect()
    }

    const toggleBatchSelect = (item) => {
      if (!item) return
      selectedList.value = toggleItemSelection(selectedList.value, item)
    }

    const handleToggleSelectAll = () => {
      selectedList.value = toggleSelectAllVisible(filteredList.value, selectedList.value)
    }

    const handleBatchDownload = () => {
      if (!selectedList.value.length) return
      isShowDownloadMultiple.value = true
    }

    const handleDownloadToolbar = () => {
      if (!filteredList.value.length) return
      if (!selectedList.value.length) {
        selectedList.value = [...filteredList.value]
      }
      isShowDownloadMultiple.value = true
    }

    const handleDownloadMultipleVisibleChange = (visible) => {
      if (!visible && !isBatchMode.value) removeAllSelect()
    }

    const handleBatchAddToList = () => {
      if (!selectedList.value.length) return
      isMoveMultiple.value = false
      isShowListAddMultiple.value = true
    }

    const handleBatchRemove = () => {
      if (!selectedList.value.length) return
      void handleRemoveMusic(0, false)
    }

    const openInlineFilter = () => {
      showInlineFilter.value = true
      void nextTick(() => {
        inlineFilterInputRef.value?.focus()
      })
    }

    const clearInlineFilter = () => {
      filterKeyword.value = ''
      showInlineFilter.value = false
    }

    const handleRowClick = (event, item) => {
      if (rightClickSelectedIndex.value > -1) return
      if (isBatchMode.value) {
        toggleBatchSelect(item)
        return
      }
      const origIdx = getOrigIndex(item)
      if (origIdx >= 0) handleSelectData(origIdx)
    }

    const handleRowDblClick = (item) => {
      if (isBatchMode.value) return
      handlePlayByItem(item)
    }

    const handleCoverClick = (item) => {
      if (isBatchMode.value) {
        toggleBatchSelect(item)
        return
      }
      handlePlayByItem(item)
    }

    const handleListItemRightClick = (event, index) => {
      if (index < 0) return
      rightClickSelectedIndex.value = index
      showMenu(event, list.value[index], index)
    }

    const handleMenuClick = (action) => {
      const index = rightClickSelectedIndex.value
      rightClickSelectedIndex.value = -1
      menuClick(action, index)
    }

    const handleListRightClick = (event) => {
      if (!event.target.classList.contains('select')) return
      event.stopImmediatePropagation()
      const classList = dom_listContent.value.classList
      classList.add('copying')
      window.requestAnimationFrame(() => {
        let str = window.getSelection().toString()
        classList.remove('copying')
        str = str.split(/\n\n/).map(s => s.replace(/\n/g, '  ')).join('\n').trim()
        if (!str.length) return
        clipboardWriteText(str)
      })
    }

    const scrollToTop = () => {
      listRef.value?.scrollTo(0, true)
    }

    return {
      appSetting,
      isFolderView,
      pageTitle,
      list,
      filteredList,
      listItemHeight,
      selectedList,
      selectedIdSet,
      isAllSelected,
      isIndeterminate,
      rightClickSelectedIndex,
      selectedIndex,
      dom_listContent,
      listRef,
      excludeListIds,
      isShowSource,
      playerInfo,
      isBatchMode,
      showInlineFilter,
      filterKeyword,
      inlineFilterInputRef,
      menus,
      isShowItemMenu,
      menuLocation,
      isShowListAdd,
      isMove,
      isShowListAddMultiple,
      isMoveMultiple,
      selectedAddMusicInfo,
      isShowMusicSortModal,
      selectedNum,
      selectedSortMusicInfo,
      sortMusic,
      isShowDownload,
      isShowDownloadMultiple,
      selectedDownloadMusicInfo,
      isShowSearchBar,
      searchList,
      isShowMusicToggleModal,
      selectedToggleMusicInfo,
      toggleSource,
      canTryPlayback,
      isLovedMusic,
      toggleLoveMusic,
      getOrigIndex,
      isPlayingItem,
      handlePlayByItem,
      handlePlayAll,
      toggleBatchMode,
      toggleBatchSelect,
      handleToggleSelectAll,
      handleBatchDownload,
      handleDownloadToolbar,
      handleDownloadMultipleVisibleChange,
      handleBatchAddToList,
      handleBatchRemove,
      openInlineFilter,
      clearInlineFilter,
      handleRowClick,
      handleRowDblClick,
      handleCoverClick,
      handleListItemRightClick,
      handleMenuClick,
      handleListRightClick,
      handleShowDownloadModal,
      handleShowMusicAddModal,
      handleMusicSearchAction,
      removeAllSelect,
      saveListPosition,
      handleRestoreScroll,
      scrollToTop,
    }
  },
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.page {
  overflow: hidden;
  height: 100%;
  flex: auto;
  display: flex;
  flex-flow: column nowrap;
  padding: 0 28px;
  box-sizing: border-box;
  background-color: var(--qq-main-bg);
}

.headerBlock {
  flex: none;
  padding-top: 6px;
}

.pageTitle {
  font-size: 28px;
  font-weight: 700;
  line-height: 1.25;
  color: var(--qq-text-primary);
  margin: 0 0 14px;
}

.subTabs {
  display: flex;
  align-items: center;
  gap: 28px;
  margin-bottom: 16px;
}

.subTab {
  position: relative;
  font-size: 14px;
  font-weight: 500;
  color: var(--qq-text-secondary);
  padding-bottom: 8px;
  cursor: pointer;
}

.subTabActive {
  color: var(--qq-accent-text);
  font-weight: 600;

  &::after {
    content: '';
    position: absolute;
    left: 50%;
    bottom: 0;
    transform: translateX(-50%);
    width: 24px;
    height: 3px;
    border-radius: 2px;
    background-color: var(--qq-accent);
  }
}

.subTabNum {
  font-style: normal;
  margin-left: 3px;
  font-size: 13px;
}

.actionBar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.actionLeft {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.actionRight {
  display: flex;
  align-items: center;
  gap: 8px;
}

.filterTrigger {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  padding: 0 10px;
  border: none;
  border-radius: 15px;
  background: transparent;
  color: var(--qq-text-secondary);
  font-size: 12.5px;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;

  &:hover {
    background-color: var(--qq-btn-bg);
    color: var(--qq-text-primary);
  }
}

.inlineFilterBox {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  width: 200px;
  padding: 0 10px;
  border-radius: 15px;
  background-color: var(--qq-search-bg);
  color: var(--qq-text-muted);

  input {
    flex: auto;
    min-width: 0;
    border: none;
    outline: none;
    background: transparent;
    color: var(--qq-text-primary);
    font-size: 12.5px;
  }
}

.filterClear {
  border: none;
  background: transparent;
  color: var(--qq-text-muted);
  font-size: 15px;
  cursor: pointer;
  padding: 0 2px;
  &:hover {
    color: var(--qq-text-primary);
  }
}

.tableHead {
  flex: none;
  display: flex;
  align-items: center;
  height: 34px;
  padding: 0 12px;
  font-size: 12px;
  color: var(--qq-text-muted);
  user-select: none;
}

.content {
  min-height: 0;
  flex: auto;
  display: flex;
  flex-flow: column nowrap;
}

.trackRow {
  height: 100%;
  display: flex;
  align-items: center;
  padding: 0 12px;
  border-radius: 8px;
  box-sizing: border-box;
  transition: background-color 0.14s ease;
  cursor: default;

  &.altRow {
    background-color: var(--qq-row-alt-bg);
  }

  &:hover {
    background-color: var(--qq-row-hover-bg);

    .hoverActions {
      opacity: 1;
      pointer-events: auto;
    }

    .coverPlayMask {
      opacity: 1;
    }
  }

  &.selectedRow {
    background-color: var(--qq-row-selected-bg);
  }

  &.playingRow {
    .songTitle {
      color: var(--qq-accent-text);
      font-weight: 600;
    }
  }

  &.disabledRow {
    opacity: 0.72;
    &:hover { opacity: 1; }
  }
}

.colTitle {
  flex: 1 1 56%;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  padding-right: 14px;
  box-sizing: border-box;
}

.colAlbum {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 0 0 32%;
  min-width: 0;
  padding-right: 14px;
  box-sizing: border-box;
  font-size: 13px;
  color: var(--qq-text-secondary);
  .mixin-ellipsis-1();
}

.colTime {
  flex: 0 0 12%;
  min-width: 54px;
  text-align: right;
  font-size: 13px;
  color: var(--qq-text-muted);
  font-variant-numeric: tabular-nums;
}

.coverThumb {
  position: relative;
  width: 40px;
  height: 40px;
  border-radius: 6px;
  overflow: hidden;
  flex: none;
  background-color: var(--qq-cover-fallback-bg);
  cursor: pointer;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
}

.coverFallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--qq-cover-fallback-icon);
}

.coverPlayMask {
  position: absolute;
  inset: 0;
  background-color: rgba(0, 0, 0, 0.42);
  color: #FFFFFF;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.14s ease;
}

.titleMeta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.titleLine {
  display: flex;
  align-items: center;
  min-width: 0;
}

.songTitle {
  font-size: 14px;
  color: var(--qq-text-primary);
  line-height: 1.3;
  .mixin-ellipsis-1();
}

.singerLine {
  font-size: 12px;
  color: var(--qq-text-muted);
  line-height: 1.25;
  .mixin-ellipsis-1();
}

.hoverActions {
  flex: none;
  display: flex;
  align-items: center;
  gap: 4px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.14s ease;
}

.rowActionBtn {
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--qq-text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.14s ease, color 0.14s ease;

  &:hover {
    background-color: var(--qq-btn-bg);
    color: var(--qq-accent-text);
  }
}

.heartOn {
  color: var(--qq-heart-active) !important;
}

.noItem {
  flex: auto;
  display: flex;
  align-items: center;
  justify-content: center;

  p {
    font-size: 15px;
    color: var(--qq-text-muted);
  }
}
</style>
