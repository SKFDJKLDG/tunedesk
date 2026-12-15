<template>
  <div :class="$style.download">
    <div :class="$style.headerBlock">
      <h1 :class="$style.pageTitle">本地和下载</h1>
      <div :class="$style.tabBar">
        <base-tab v-model="activeTab" :list="tabs" />
      </div>
      <div :class="$style.actionBar">
        <template v-if="!isBatchMode">
          <button v-if="!appSetting['download.enable']" type="button" class="qq-pill-btn primary" @click="enableDownloadFeature">
            开启下载功能
          </button>
          <button type="button" class="qq-pill-btn" :disabled="!completedIndexList.length" @click="handlePlayFirstCompleted">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor">
              <path d="M8 5.2v13.6a.7.7 0 0 0 1.08.58l10.2-6.8a.7.7 0 0 0 0-1.16l-10.2-6.8A.7.7 0 0 0 8 5.2z" />
            </svg>
            <span>播放已下载</span>
          </button>
          <button type="button" class="qq-pill-btn" @click="openDownloadDir">打开下载目录</button>
          <button
            type="button"
            class="qq-pill-btn"
            :disabled="!list.length"
            data-testid="qq-download-batch-btn"
            @click="enterBatchMode"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
              <line x1="8" y1="6" x2="20" y2="6" />
              <line x1="8" y1="12" x2="20" y2="12" />
              <line x1="8" y1="18" x2="20" y2="18" />
              <circle cx="4.5" cy="6" r="1.2" fill="currentColor" stroke="none" />
              <circle cx="4.5" cy="12" r="1.2" fill="currentColor" stroke="none" />
              <circle cx="4.5" cy="18" r="1.2" fill="currentColor" stroke="none" />
            </svg>
            <span>批量</span>
          </button>
        </template>

        <template v-else>
          <button
            type="button"
            class="qq-pill-btn"
            :class="{ active: isAllSelected }"
            :disabled="!list.length"
            data-testid="qq-download-select-all-btn"
            @click="toggleSelectAll"
          >
            <span>{{ isAllSelected ? '取消全选' : '全选' }}</span>
          </button>
          <span :class="$style.batchCount" data-testid="qq-download-selected-count">已选 {{ selectedList.length }}</span>
          <button
            type="button"
            class="qq-pill-btn"
            :disabled="!startableSelectedTasks.length"
            data-testid="qq-download-batch-start-btn"
            @click="handleBatchStart"
          >
            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor">
              <path d="M8 5.2v13.6a.7.7 0 0 0 1.08.58l10.2-6.8a.7.7 0 0 0 0-1.16l-10.2-6.8A.7.7 0 0 0 8 5.2z" />
            </svg>
            <span>开始</span>
          </button>
          <button
            type="button"
            class="qq-pill-btn"
            :disabled="!pausableSelectedTasks.length"
            data-testid="qq-download-batch-pause-btn"
            @click="handleBatchPause"
          >
            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor">
              <rect x="6.5" y="5" width="3.8" height="14" rx="1" />
              <rect x="13.7" y="5" width="3.8" height="14" rx="1" />
            </svg>
            <span>暂停</span>
          </button>
          <button
            type="button"
            class="qq-pill-btn"
            :disabled="!selectedList.length"
            data-testid="qq-download-batch-remove-btn"
            @click="handleBatchRemove"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
              <path d="M10 11v6" />
              <path d="M14 11v6" />
              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
            </svg>
            <span>删除</span>
          </button>
          <button
            type="button"
            class="qq-pill-btn primary"
            title="退出批量"
            data-testid="qq-download-batch-exit-btn"
            @click="exitBatchMode"
          >
            <span>完成</span>
          </button>
        </template>
      </div>
    </div>

    <div :class="$style.tableHead">
      <div :class="$style.colTitle">
        <label v-if="isBatchMode" class="qq-checkbox" title="全选 / 取消全选" @click.stop>
          <input
            type="checkbox"
            :checked="isAllSelected"
            :indeterminate.prop="isIndeterminate"
            :disabled="!list.length"
            data-testid="qq-download-select-all-check"
            @change="toggleSelectAll"
          >
        </label>
        <span>歌名/歌手</span>
      </div>
      <div :class="$style.colProgress">下载进度</div>
      <div :class="$style.colStatus">状态</div>
      <div :class="$style.colQuality">音质</div>
    </div>

    <div v-if="list.length" ref="dom_listContent" :class="$style.content">
      <base-virtualized-list
        ref="listRef"
        v-slot="{ item, index }"
        :list="list"
        key-name="id"
        :item-height="listItemHeight"
        container-class="scroll"
        content-class="list"
      >
        <div
          data-testid="qq-download-row"
          :class="[
            $style.trackRow,
            {
              [$style.altRow]: index % 2 === 1,
              [$style.playingRow]: playTaskId === item.id,
              [$style.selectedRow]: rightClickSelectedIndex === index || selectedIdSet.has(item.id),
            },
          ]"
          @click="handleListItemClick($event, index)"
          @contextmenu="handleListItemRightClick($event, index)"
        >
          <div :class="$style.colTitle">
            <label v-if="isBatchMode" class="qq-checkbox" @click.stop>
              <input
                type="checkbox"
                :checked="selectedIdSet.has(item.id)"
                data-testid="qq-download-row-check"
                @change="toggleItemSelect(item)"
              >
            </label>
            <div :class="$style.coverThumb">
              <img v-if="item.metadata?.musicInfo?.meta?.picUrl" :src="item.metadata.musicInfo.meta.picUrl" loading="lazy" decoding="async">
              <div v-else :class="$style.coverFallback">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8">
                  <path d="M9 18V5l12-2v13" />
                  <circle cx="6" cy="18" r="3" />
                  <circle cx="18" cy="16" r="3" />
                </svg>
              </div>
            </div>
            <div :class="$style.titleMeta">
              <div class="select" :class="$style.songTitle" :title="item.metadata.musicInfo.name">{{ item.metadata.musicInfo.name }}</div>
              <div class="select" :class="$style.singerLine" :title="item.metadata.musicInfo.singer">{{ item.metadata.musicInfo.singer }}</div>
            </div>
            <div :class="$style.hoverActions" @click.stop>
              <button
                v-if="item.status === downloadStatus.COMPLETED"
                type="button"
                :class="$style.rowActionBtn"
                title="播放"
                @click="handlePlayMusic(index, true)"
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                  <path d="M8 5.2v13.6a.7.7 0 0 0 1.08.58l10.2-6.8a.7.7 0 0 0 0-1.16l-10.2-6.8A.7.7 0 0 0 8 5.2z" />
                </svg>
              </button>
              <button
                v-if="!item.isComplate && item.status !== downloadStatus.WAITING && item.status !== downloadStatus.RUN"
                type="button"
                :class="$style.rowActionBtn"
                title="开始"
                @click="handleStartTask(index, true)"
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                  <path d="M8 5.2v13.6a.7.7 0 0 0 1.08.58l10.2-6.8a.7.7 0 0 0 0-1.16l-10.2-6.8A.7.7 0 0 0 8 5.2z" />
                </svg>
              </button>
              <button
                v-if="!item.isComplate && (item.status === downloadStatus.RUN || item.status === downloadStatus.WAITING)"
                type="button"
                :class="$style.rowActionBtn"
                title="暂停"
                @click="handlePauseTask(index, true)"
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                  <rect x="6.5" y="5" width="3.8" height="14" rx="1" />
                  <rect x="13.7" y="5" width="3.8" height="14" rx="1" />
                </svg>
              </button>
              <button
                v-if="item.status !== downloadStatus.ERROR"
                type="button"
                :class="$style.rowActionBtn"
                title="定位文件"
                @click="handleOpenFile(index)"
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
                </svg>
              </button>
              <button type="button" :class="$style.rowActionBtn" title="删除任务" @click="handleRemoveTask(index, true)">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
                  <line x1="6" y1="6" x2="18" y2="18" />
                  <line x1="18" y1="6" x2="6" y2="18" />
                </svg>
              </button>
            </div>
          </div>

          <div :class="$style.colProgress">
            <div :class="$style.progBar">
              <div :class="$style.progFill" :style="{ width: `${Math.min(100, item.progress || 0)}%` }" />
            </div>
            <span :class="$style.progText">
              {{ item.progress }}%<template v-if="item.status === downloadStatus.RUN && item.speed"> · {{ item.speed }}/s</template>
            </span>
          </div>

          <div :class="$style.colStatus" :title="item.statusText">{{ item.statusText }}</div>

          <div :class="$style.colQuality">
            <span class="qq-badge" :class="isLossless(item.metadata.quality) ? 'qq-badge-sq' : 'qq-badge-hq'">
              {{ getTypeName(item.metadata.quality) }}
            </span>
          </div>
        </div>
      </base-virtualized-list>
    </div>

    <div v-else :class="$style.noItem">
      <p>暂无下载任务，可在歌曲列表点击下载按钮添加</p>
    </div>

    <base-menu v-model="isShowItemMenu" :menus="menus" :xy="menuLocation" item-name="name" @menu-click="handleMenuClick" />
    <common-list-add-modal v-model:show="isShowListAdd" :music-info="selectedAddMusicInfo" teleport="#view" />
    <common-list-add-multiple-modal v-model:show="isShowListAddMultiple" :music-list="selectedList" teleport="#view" @confirm="removeAllSelect" />
  </div>
</template>

<script>
import { computed, ref } from '@common/utils/vueTools'
import { openDirInExplorer } from '@renderer/utils/ipc'
import useListInfo from './useListInfo'
import useList from './useList'
import useTab from './useTab'
import useMenu from './useMenu'
import usePlay from './usePlay'
import useTaskActions from './useTaskActions'
import useMusicAdd from './useMusicAdd'
import { downloadStatus } from '@renderer/store/download/state'
import { appSetting, updateSetting } from '@renderer/store/setting'
import { formatMusicName } from '@renderer/utils'
import {
  getPausableDownloadTasks,
  getStartableDownloadTasks,
  isAllVisibleSelected,
  isPartiallySelected,
} from '@renderer/utils/batchSelect'

export default {
  name: 'Download',
  setup() {
    const listRef = ref()
    const isBatchMode = ref(false)
    const { tabs, activeTab } = useTab()

    const {
      rightClickSelectedIndex,
      dom_listContent,
      listAll,
      list,
      playTaskId,
    } = useListInfo(activeTab)

    const {
      selectedList,
      listItemHeight,
      removeAllSelect,
      handleSelectData,
      handleBatchRowSelect,
      toggleSelectAll,
      toggleItemSelect,
    } = useList({ listRef, list, listAll, activeTab })

    const {
      handlePlayMusic,
      handlePlayMusicLater,
    } = usePlay({ selectedList, list, listAll, removeAllSelect })

    const {
      handleSearch,
      handleOpenMusicDetail,
      handleStartTask,
      handlePauseTask,
      handleRemoveTask,
      handleBatchStartTasks,
      handleBatchPauseTasks,
      handleBatchRemoveTasks,
      handleOpenFile,
    } = useTaskActions({ list, removeAllSelect, selectedList })

    const {
      isShowListAdd,
      isShowListAddMultiple,
      selectedAddMusicInfo,
      handleShowMusicAddModal,
    } = useMusicAdd({ selectedList, list })

    const {
      menus,
      menuLocation,
      isShowItemMenu,
      showMenu,
      menuClick,
    } = useMenu({
      handleStartTask,
      handlePauseTask,
      handleRemoveTask,
      handleOpenFile,
      handlePlayMusic,
      handlePlayMusicLater,
      handleShowMusicAddModal,
      handleSearch,
      handleOpenMusicDetail,
    })

    const completedIndexList = computed(() => {
      const res = []
      list.value.forEach((item, idx) => {
        if (item.status === downloadStatus.COMPLETED) res.push(idx)
      })
      return res
    })

    const handlePlayFirstCompleted = () => {
      if (!completedIndexList.value.length) return
      handlePlayMusic(completedIndexList.value[0], true)
    }

    const enableDownloadFeature = () => {
      updateSetting({ 'download.enable': true })
    }

    const openDownloadDir = () => {
      if (appSetting['download.savePath']) {
        void openDirInExplorer(appSetting['download.savePath'])
      }
    }

    let clickTime = 0
    let clickIndex = -1
    const doubleClickPlay = index => {
      if (window.performance.now() - clickTime > 400 || clickIndex !== index) {
        clickTime = window.performance.now()
        clickIndex = index
        return
      }
      const task = list.value[index]
      if (task.isComplate) {
        handlePlayMusic(list.value.indexOf(task), true)
      } else if (task.status === downloadStatus.RUN || task.status === downloadStatus.WAITING) {
        void handlePauseTask(index, true)
      } else {
        void handleStartTask(index, true)
      }
      clickTime = 0
      clickIndex = -1
    }

    const selectedIdSet = computed(() => new Set(selectedList.value.map(item => item.id)))
    const isAllSelected = computed(() => isAllVisibleSelected(list.value, selectedList.value))
    const isIndeterminate = computed(() => isPartiallySelected(list.value, selectedList.value))
    const startableSelectedTasks = computed(() => getStartableDownloadTasks(selectedList.value))
    const pausableSelectedTasks = computed(() => getPausableDownloadTasks(selectedList.value))

    const enterBatchMode = () => {
      isBatchMode.value = true
    }

    const exitBatchMode = () => {
      isBatchMode.value = false
      removeAllSelect()
    }

    const handleBatchStart = () => {
      if (!startableSelectedTasks.value.length) return
      void handleBatchStartTasks(startableSelectedTasks.value)
    }

    const handleBatchPause = () => {
      if (!pausableSelectedTasks.value.length) return
      void handleBatchPauseTasks(pausableSelectedTasks.value)
    }

    const handleBatchRemove = () => {
      if (!selectedList.value.length) return
      void handleBatchRemoveTasks(selectedList.value)
    }

    const handleListItemClick = (event, index) => {
      if (rightClickSelectedIndex.value > -1) return
      if (isBatchMode.value) {
        handleBatchRowSelect(index)
        return
      }
      handleSelectData(index)
      doubleClickPlay(index)
    }
    const handleListItemRightClick = (event, index) => {
      rightClickSelectedIndex.value = index
      showMenu(event, list.value[index], index)
    }
    const handleMenuClick = (action) => {
      const index = rightClickSelectedIndex.value
      rightClickSelectedIndex.value = -1
      menuClick(action, index)
    }

    const getName = (downloadInfo) => {
      return formatMusicName(appSetting['download.fileName'], downloadInfo.metadata.musicInfo.name, downloadInfo.metadata.musicInfo.singer)
    }
    const getTypeName = (quality) => {
      if (quality === 'flac24bit') return 'Hi-Res'
      if (quality === 'flac' || quality === 'ape' || quality === 'wav') return 'SQ'
      if (quality === '320k') return 'HQ'
      return quality?.toUpperCase() || 'STD'
    }
    const isLossless = (quality) => ['flac', 'flac24bit', 'ape', 'wav'].includes(quality)

    return {
      listRef,
      list,
      downloadStatus,
      rightClickSelectedIndex,
      dom_listContent,
      tabs,
      activeTab,
      isBatchMode,
      selectedList,
      selectedIdSet,
      isAllSelected,
      isIndeterminate,
      startableSelectedTasks,
      pausableSelectedTasks,
      listItemHeight,
      playTaskId,
      completedIndexList,
      isShowListAdd,
      isShowListAddMultiple,
      selectedAddMusicInfo,
      removeAllSelect,
      toggleSelectAll,
      toggleItemSelect,
      enterBatchMode,
      exitBatchMode,
      handleBatchStart,
      handleBatchPause,
      handleBatchRemove,
      menus,
      menuLocation,
      isShowItemMenu,
      handleListItemClick,
      handleListItemRightClick,
      handleMenuClick,
      handlePlayMusic,
      handleStartTask,
      handlePauseTask,
      handleRemoveTask,
      handleOpenFile,
      handlePlayFirstCompleted,
      appSetting,
      enableDownloadFeature,
      openDownloadDir,
      getName,
      getTypeName,
      isLossless,
    }
  },
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.download {
  position: relative;
  overflow: hidden;
  height: 100%;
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
  margin: 0 0 12px;
}

.tabBar {
  margin-bottom: 14px;
  border-bottom: 1px solid var(--qq-border);
}

.actionBar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 12px;
}

.batchCount {
  display: inline-flex;
  align-items: center;
  height: 32px;
  padding: 0 10px;
  border-radius: 16px;
  background-color: var(--qq-accent-soft);
  color: var(--qq-accent-text);
  font-size: 12.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  user-select: none;
}

.tableHead {
  flex: none;
  display: flex;
  align-items: center;
  height: 34px;
  padding: 0 12px;
  font-size: 12px;
  color: var(--qq-text-muted);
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

  &.altRow {
    background-color: var(--qq-row-alt-bg);
  }

  &:hover {
    background-color: var(--qq-row-hover-bg);

    .hoverActions {
      opacity: 1;
      pointer-events: auto;
    }
  }

  &.selectedRow {
    background-color: var(--qq-row-selected-bg);
  }

  &.playingRow .songTitle {
    color: var(--qq-accent-text);
    font-weight: 600;
  }
}

.colTitle {
  flex: 1 1 50%;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  padding-right: 12px;
}

.colProgress {
  flex: 0 0 22%;
  padding-right: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.colStatus {
  flex: 0 0 18%;
  font-size: 12.5px;
  color: var(--qq-text-secondary);
  .mixin-ellipsis-1();
}

.colQuality {
  flex: 0 0 10%;
  text-align: right;
}

.coverThumb {
  width: 40px;
  height: 40px;
  border-radius: 6px;
  overflow: hidden;
  flex: none;
  background-color: var(--qq-cover-fallback-bg);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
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

.titleMeta {
  flex: 1;
  min-width: 0;
}

.songTitle {
  font-size: 14px;
  color: var(--qq-text-primary);
  .mixin-ellipsis-1();
}

.singerLine {
  font-size: 12px;
  color: var(--qq-text-muted);
  margin-top: 2px;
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

  &:hover {
    background-color: var(--qq-btn-bg);
    color: var(--qq-accent-text);
  }
}

.progBar {
  flex: 1;
  height: 4px;
  border-radius: 2px;
  background-color: var(--qq-progress-track);
  overflow: hidden;
}

.progFill {
  height: 100%;
  background-color: var(--qq-accent);
  border-radius: 2px;
  transition: width 0.2s ease;
}

.progText {
  font-size: 12px;
  color: var(--qq-text-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.noItem {
  flex: auto;
  display: flex;
  justify-content: center;
  align-items: center;

  p {
    font-size: 15px;
    color: var(--qq-text-muted);
  }
}
</style>
