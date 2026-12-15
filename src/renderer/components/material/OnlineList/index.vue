<template>
  <div :class="$style.songList">
    <div :class="$style.list">
      <div :class="$style.tableHead">
        <div :class="$style.colTitle">歌名/歌手</div>
        <div :class="$style.colAlbum">专辑</div>
        <div :class="$style.colTime">时长</div>
      </div>

      <div :class="$style.content">
        <div v-show="!noItem" ref="dom_listContent" :class="$style.content">
          <base-virtualized-list
            ref="listRef"
            :list="list"
            key-name="id"
            :item-height="listItemHeight"
            container-class="scroll"
            content-class="list"
            @contextmenu.capture="handleListRightClick"
          >
            <template #default="{ item, index }">
              <div
                data-testid="qq-track-row"
                :class="[
                  $style.trackRow,
                  {
                    [$style.altRow]: index % 2 === 1,
                    [$style.playingRow]: isPlayingItem(item),
                    [$style.selectedRow]: rightClickSelectedIndex === index || selectedList.includes(item),
                  },
                ]"
                @click="handleListItemClick($event, index)"
                @contextmenu="handleListItemRightClick($event, index)"
              >
                <div :class="$style.colTitle">
                  <div :class="$style.coverThumb" @click.stop="handlePlayMusic(index, true)">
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
                      <span v-else-if="item.meta?._qualitys?.ape || item.meta?._qualitys?.flac || item.meta?._qualitys?.wav" class="qq-badge qq-badge-sq">SQ</span>
                      <span v-else-if="item.meta?._qualitys?.['320k']" class="qq-badge qq-badge-hq">HQ</span>
                      <span v-if="sourceTag" class="qq-badge qq-badge-source">{{ item.source }}</span>
                    </div>
                    <div class="select" :class="$style.singerLine" :title="item.singer">{{ item.singer }}</div>
                  </div>

                  <div :class="$style.hoverActions" @click.stop>
                    <button
                      v-if="checkApiSource ? canTryPlayback(item.source) : true"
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
                      v-if="appSetting['download.enable'] && canTryPlayback(item.source)"
                      type="button"
                      :class="$style.rowActionBtn"
                      title="下载"
                      @click="handleShowDownloadModal(index, true)"
                    >
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M12 4v11" />
                        <path d="M8 11l4 4 4-4" />
                        <path d="M5 19h14" />
                      </svg>
                    </button>
                    <button type="button" :class="$style.rowActionBtn" title="添加到歌单" @click="handleShowMusicAddModal(index, true)">
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                    </button>
                    <button type="button" :class="$style.rowActionBtn" title="更多操作" @click="handleListItemRightClick($event, index)">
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
            </template>
            <template #footer>
              <div :class="$style.pagination">
                <material-pagination :count="total" :limit="limit" :page="page" @btn-click="$emit('togglePage', $event)" />
              </div>
            </template>
          </base-virtualized-list>
        </div>

        <transition enter-active-class="animated fadeIn" leave-active-class="animated fadeOut">
          <div v-show="noItem" role="status" :aria-busy="noItem === $t('list__loading')" :class="$style.noitem">
            <p v-text="noItem" />
          </div>
        </transition>
      </div>
    </div>

    <common-list-add-modal v-model:show="isShowListAdd" :music-info="selectedAddMusicInfo" teleport="#view" />
    <common-list-add-multiple-modal v-model:show="isShowListAddMultiple" :music-list="selectedList" teleport="#view" @confirm="removeAllSelect" />
    <common-download-modal v-model:show="isShowDownload" :music-info="selectedDownloadMusicInfo" teleport="#view" />
    <common-download-multiple-modal v-model:show="isShowDownloadMultiple" :list="selectedList" teleport="#view" @confirm="removeAllSelect" />
    <base-menu v-model="isShowItemMenu" :menus="menus" :xy="menuLocation" item-name="name" @menu-click="handleMenuClick" />
  </div>
</template>

<script>
import { clipboardWriteText } from '@common/utils/electron'
import { canTryPlayback } from '@renderer/store/utils'
import { ref } from '@common/utils/vueTools'
import { appSetting } from '@renderer/store/setting'
import { playMusicInfo } from '@renderer/store/player/state'
import { isLovedMusic, toggleLoveMusic } from '@renderer/store/listMeta'
import useList from './useList'
import useMenu from './useMenu'
import usePlay from './usePlay'
import useMusicDownload from './useMusicDownload'
import useMusicAdd from './useMusicAdd'
import useMusicActions from './useMusicActions'

export default {
  name: 'MaterialOnlineList',
  props: {
    list: {
      type: Array,
      default() {
        return []
      },
    },
    page: {
      type: Number,
      required: true,
    },
    limit: {
      type: Number,
      required: true,
    },
    total: {
      type: Number,
      required: true,
    },
    sourceTag: {
      type: Boolean,
      default: false,
    },
    noItem: {
      type: String,
      default: '',
    },
    checkApiSource: {
      type: Boolean,
      default: false,
    },
  },
  emits: ['show-menu', 'play-list', 'togglePage'],
  setup(props, { emit }) {
    const rightClickSelectedIndex = ref(-1)
    const dom_listContent = ref(null)
    const listRef = ref(null)

    const {
      selectedList,
      listItemHeight,
      handleSelectData,
      removeAllSelect,
    } = useList({ props, listRef })

    const {
      handlePlayMusic,
      handlePlayMusicLater,
      doubleClickPlay,
    } = usePlay({ selectedList, props, removeAllSelect, emit })

    const {
      isShowListAdd,
      isShowListAddMultiple,
      selectedAddMusicInfo,
      handleShowMusicAddModal,
    } = useMusicAdd({ selectedList, props })

    const {
      isShowDownload,
      isShowDownloadMultiple,
      selectedDownloadMusicInfo,
      handleShowDownloadModal,
    } = useMusicDownload({ selectedList, props })

    const {
      handleSearch,
      handleOpenMusicDetail,
      handleDislikeMusic,
    } = useMusicActions({ props })

    const {
      menus,
      menuLocation,
      isShowItemMenu,
      showMenu,
      menuClick,
    } = useMenu({
      props,
      assertApiSupport: canTryPlayback,
      emit,
      handleShowDownloadModal,
      handlePlayMusic,
      handlePlayMusicLater,
      handleSearch,
      handleShowMusicAddModal,
      handleOpenMusicDetail,
      handleDislikeMusic,
    })

    const isPlayingItem = (item) => {
      const cur = playMusicInfo.musicInfo
      if (!cur) return false
      const curId = 'progress' in cur ? cur.metadata.musicInfo.id : cur.id
      return curId === item.id
    }

    const handleListItemClick = (event, index) => {
      if (rightClickSelectedIndex.value > -1) return
      handleSelectData(index)
      doubleClickPlay(index)
    }

    const handleListItemRightClick = (event, index) => {
      rightClickSelectedIndex.value = index
      showMenu(event, props.list[index], index)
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
      listItemHeight,
      handleListItemClick,
      selectedList,
      handleListItemRightClick,
      removeAllSelect,
      rightClickSelectedIndex,
      dom_listContent,
      listRef,
      menus,
      isShowItemMenu,
      menuLocation,
      handleMenuClick,
      handleListRightClick,
      canTryPlayback,
      isLovedMusic,
      toggleLoveMusic,
      isPlayingItem,
      handlePlayMusic,
      handleShowDownloadModal,
      handleShowMusicAddModal,
      isShowListAdd,
      isShowListAddMultiple,
      selectedAddMusicInfo,
      isShowDownload,
      isShowDownloadMultiple,
      selectedDownloadMusicInfo,
      scrollToTop,
    }
  },
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.songList {
  overflow: hidden;
  height: 100%;
  display: flex;
  flex-flow: column nowrap;
  position: relative;
}

.list {
  position: absolute;
  inset: 0;
  display: flex;
  flex-flow: column nowrap;
  padding: 0 28px;
  box-sizing: border-box;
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
  flex: auto;
  min-height: 0;
  position: relative;
  height: 100%;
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

.pagination {
  text-align: center;
  padding: 16px 0 22px;
}

.noitem {
  &[aria-busy=true]:before {
    content: "";
    width: 12px;
    height: 12px;
    margin-right: 9px;
    border: 2px solid var(--qq-border);
    border-top-color: var(--qq-accent);
    border-radius: 50%;
    animation: spin .8s linear infinite;
  }
  position: absolute;
  inset: 0;
  display: flex;
  justify-content: center;
  align-items: center;

  p {
    font-size: 16px;
    color: var(--qq-text-muted);
  }
}
@keyframes spin { to { transform: rotate(360deg); } }
</style>
