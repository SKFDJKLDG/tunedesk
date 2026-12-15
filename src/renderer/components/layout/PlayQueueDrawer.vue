<template>
  <transition name="queue-slide">
    <div v-if="isPlayQueueOpen" :class="$style.backdrop" data-testid="qq-queue-backdrop" @click="closePlayQueue">
      <aside :class="$style.drawer" data-testid="qq-queue-drawer" @click.stop>
        <header :class="$style.header">
          <div>
            <h3>播放队列</h3>
            <span :class="$style.sub" data-testid="qq-queue-count">{{ queueItems.length }} 首歌曲</span>
          </div>
          <div :class="$style.headerActions">
            <button
              v-if="queueItems.length"
              type="button"
              :class="$style.clearBtn"
              title="清空当前播放队列"
              data-testid="qq-queue-clear"
              @click="handleClearQueue"
            >
              清空
            </button>
            <button
              type="button"
              :class="$style.closeBtn"
              title="关闭"
              data-testid="qq-queue-close"
              @click="closePlayQueue"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
                <line x1="6" y1="6" x2="18" y2="18" />
                <line x1="18" y1="6" x2="6" y2="18" />
              </svg>
            </button>
          </div>
        </header>

        <div v-if="queueItems.length" class="scroll" :class="$style.listWrap">
          <div
            v-for="(item, idx) in queueItems"
            :key="`${item.id}_${idx}`"
            :class="[$style.item, { [$style.active]: isCurrentItem(item) }]"
            data-testid="qq-queue-item"
            @click="handlePlayItem(idx)"
          >
            <div :class="$style.itemMain">
              <div :class="$style.itemName">{{ getMusicName(item) }}</div>
              <div :class="$style.itemSinger">{{ getMusicSinger(item) }}</div>
            </div>
            <div :class="$style.itemRight">
              <span :class="$style.itemTime">{{ getMusicInterval(item) }}</span>
              <button
                v-if="canRemoveFromList"
                type="button"
                :class="$style.removeBtn"
                title="从队列移除"
                data-testid="qq-queue-remove"
                @click.stop="handleRemoveItem(item, idx)"
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
                  <line x1="6" y1="6" x2="18" y2="18" />
                  <line x1="18" y1="6" x2="6" y2="18" />
                </svg>
              </button>
            </div>
          </div>
        </div>
        <div v-else :class="$style.empty">当前播放队列为空</div>
      </aside>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { computed, ref, watch } from '@common/utils/vueTools'
import { LIST_IDS } from '@common/constants'
import { isPlayQueueOpen, closePlayQueue } from '@renderer/store/qqTheme'
import { playInfo, playMusicInfo } from '@renderer/store/player/state'
import {
  clearPlayedList,
  clearTempPlayeList,
  getList,
  setPlayListId,
  setPlayMusicInfo,
} from '@renderer/store/player/action'
import { clearListMusics, removeListMusics } from '@renderer/store/list/action'
import { userRemoveListMusics } from '@renderer/store/list/userDelete'
import { playList, stop } from '@renderer/core/player'

const queueItems = ref<Array<LX.Music.MusicInfo | LX.Download.ListItem>>([])

const activeListId = computed(() => playInfo.playerListId ?? playMusicInfo.listId)

const canRemoveFromList = computed(() => {
  const id = activeListId.value
  return Boolean(id && id !== LIST_IDS.DOWNLOAD)
})

const loadQueue = () => {
  const listId = activeListId.value
  if (!listId) {
    queueItems.value = []
    return
  }
  queueItems.value = [...getList(listId)]
}

watch([isPlayQueueOpen, () => playInfo.playerListId, () => playMusicInfo.musicInfo], () => {
  if (isPlayQueueOpen.value) loadQueue()
}, { immediate: true })

const currentId = computed(() => {
  const m = playMusicInfo.musicInfo
  if (!m) return ''
  return 'progress' in m ? m.metadata.musicInfo.id : m.id
})

const isCurrentItem = (item: LX.Music.MusicInfo | LX.Download.ListItem) => {
  const id = 'progress' in item ? item.metadata.musicInfo.id : item.id
  return id === currentId.value
}

const getMusicName = (item: LX.Music.MusicInfo | LX.Download.ListItem) => {
  return 'progress' in item ? item.metadata.musicInfo.name : item.name
}

const getMusicSinger = (item: LX.Music.MusicInfo | LX.Download.ListItem) => {
  return 'progress' in item ? item.metadata.musicInfo.singer : item.singer
}

const getMusicInterval = (item: LX.Music.MusicInfo | LX.Download.ListItem) => {
  const info = 'progress' in item ? item.metadata.musicInfo : item
  return info.interval ?? '--:--'
}

const handlePlayItem = (index: number) => {
  const listId = activeListId.value
  if (!listId) return
  playList(listId, index)
}

const handleRemoveItem = async(item: LX.Music.MusicInfo | LX.Download.ListItem, idx: number) => {
  const listId = activeListId.value
  if (!listId || listId === LIST_IDS.DOWNLOAD) return
  const wasCurrent = isCurrentItem(item)
  if (listId === LIST_IDS.TEMP) {
    queueItems.value.splice(idx, 1)
    await removeListMusics({ listId, ids: [item.id] }).catch(() => {})
  } else {
    await userRemoveListMusics({ listId, ids: [item.id] })
    loadQueue()
  }
  if (wasCurrent) {
    if (queueItems.value.length > 0) {
      playList(listId, Math.min(idx, queueItems.value.length - 1))
    } else {
      stop()
      setPlayMusicInfo(null, null)
    }
  }
}

const handleClearQueue = async() => {
  const listId = activeListId.value
  if (!listId) return
  if (listId === LIST_IDS.TEMP) {
    await clearListMusics([listId]).catch(() => {})
  }
  stop()
  clearPlayedList()
  clearTempPlayeList()
  setPlayListId(null)
  setPlayMusicInfo(null, null)
  queueItems.value = []
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.backdrop {
  position: absolute;
  inset: 0;
  bottom: @height-player;
  z-index: 35;
  background-color: rgba(0, 0, 0, 0.14);
  display: flex;
  justify-content: flex-end;
}

.drawer {
  width: clamp(310px, 30vw, 460px);
  height: 100%;
  background-color: var(--qq-surface-elevated);
  border-left: 1px solid var(--qq-border);
  box-shadow: var(--qq-shadow-lg);
  display: flex;
  flex-direction: column;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 20px 14px;
  border-bottom: 1px solid var(--qq-border);
  flex: none;

  h3 {
    font-size: 16px;
    font-weight: 700;
    color: var(--qq-text-primary);
  }
}

.headerActions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.clearBtn {
  height: 26px;
  padding: 0 10px;
  border: none;
  border-radius: 13px;
  background-color: var(--qq-btn-bg);
  color: var(--qq-text-secondary);
  font-size: 12px;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;

  &:hover {
    background-color: var(--qq-btn-hover-bg);
    color: var(--qq-text-primary);
  }
}

.sub {
  font-size: 12px;
  color: var(--qq-text-muted);
}

.closeBtn {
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
    color: var(--qq-text-primary);
  }
}

.listWrap {
  flex: auto;
  min-height: 0;
  padding: 8px 10px;
}

.item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: background-color 0.14s ease;

  &:hover {
    background-color: var(--qq-row-hover-bg);

    .removeBtn {
      opacity: 1;
    }
  }

  &.active {
    background-color: var(--qq-row-selected-bg);

    .itemName {
      color: var(--qq-accent-text);
      font-weight: 600;
    }
  }
}

.itemMain {
  min-width: 0;
  flex: auto;
}

.itemName {
  font-size: 13px;
  color: var(--qq-text-primary);
  .mixin-ellipsis-1();
}

.itemSinger {
  font-size: 11.5px;
  color: var(--qq-text-muted);
  margin-top: 2px;
  .mixin-ellipsis-1();
}

.itemRight {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: none;
}

.itemTime {
  font-size: 11.5px;
  color: var(--qq-text-muted);
  font-variant-numeric: tabular-nums;
}

.removeBtn {
  width: 22px;
  height: 22px;
  border: none;
  border-radius: 5px;
  background: transparent;
  color: var(--qq-text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0.45;
  transition: opacity 0.14s ease, background-color 0.14s ease, color 0.14s ease;

  &:hover {
    opacity: 1;
    background-color: var(--qq-btn-bg);
    color: var(--qq-heart-active);
  }
}

.empty {
  flex: auto;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  color: var(--qq-text-muted);
}
</style>
