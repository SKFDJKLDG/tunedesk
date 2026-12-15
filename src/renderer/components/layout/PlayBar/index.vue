<template>
  <footer :class="$style.player">
    <!-- Left: Cover + Track Info + Quick Actions -->
    <div :class="$style.leftSection">
      <div
        :class="$style.coverBox"
        :title="musicInfo.name ? '展开沉浸歌词页' : '暂无播放歌曲'"
        data-testid="qq-playbar-cover"
        @click="showPlayerDetail"
        @contextmenu="handleToMusicLocation"
      >
        <img v-if="musicInfo.pic" :src="musicInfo.pic" decoding="async" @error="imgError">
        <div v-else :class="$style.emptyCover">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M9 18V5l12-2v13" />
            <circle cx="6" cy="18" r="3" />
            <circle cx="18" cy="16" r="3" />
          </svg>
        </div>
        <div v-if="musicInfo.name" :class="$style.coverOverlay">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 3 21 3 21 9" />
            <polyline points="9 21 3 21 3 15" />
            <line x1="21" y1="3" x2="14" y2="10" />
            <line x1="3" y1="21" x2="10" y2="14" />
          </svg>
        </div>
      </div>

      <div :class="$style.trackMeta">
        <div :class="$style.trackLine" :title="displayTitle" @click="handleCopy(displayTitle)">
          <span :class="$style.songName">{{ musicInfo.name || 'TuneDesk' }}</span>
          <span v-if="musicInfo.singer && !/切换到|全部音乐源|请先启用|正在匹配/.test(statusText)" :class="$style.singerName"> - {{ musicInfo.singer }}</span>
          <span v-else-if="statusText" :class="$style.singerName"> · {{ statusText }}</span>
        </div>
        <div :class="$style.trackActions">
          <button
            type="button"
            :class="[$style.miniBtn, { [$style.heartActive]: isCurrentLoved }]"
            :title="isCurrentLoved ? '取消喜欢' : '喜欢'"
            data-testid="qq-playbar-love"
            @click="handleToggleLove"
          >
            <svg v-if="isCurrentLoved" viewBox="0 0 24 24" width="15" height="15" fill="currentColor">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
            <svg v-else viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </button>

          <button type="button" :class="$style.miniBtn" title="添加到歌单" data-testid="qq-playbar-add" @click="addMusicTo">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <rect x="4" y="4" width="16" height="16" rx="3" />
              <path d="M12 8v8M8 12h8" />
            </svg>
          </button>

          <button type="button" :class="$style.miniBtn" title="沉浸歌词页" data-testid="qq-playbar-detail" @click="showPlayerDetail">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none" />
              <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
              <circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none" />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- Center: Transport Controls + Progress Slider -->
    <div :class="$style.centerSection">
      <div :class="$style.controlsRow">
        <div :class="$style.controlSlot">
          <common-toggle-play-mode-btn />
        </div>

        <button type="button" :class="$style.skipBtn" :aria-label="$t('player__prev')" title="上一首" @click="playPrev()">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" />
          </svg>
        </button>

        <button
          type="button"
          :class="$style.playCircleBtn"
          :aria-label="isPlay ? $t('player__pause') : $t('player__play')"
          :title="isPlay ? '暂停' : '播放'"
          @click="togglePlay"
        >
          <svg v-if="isPlay" viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <rect x="6.5" y="5" width="3.8" height="14" rx="1.2" />
            <rect x="13.7" y="5" width="3.8" height="14" rx="1.2" />
          </svg>
          <svg v-else viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M8 5.2v13.6a.8.8 0 0 0 1.24.67l10.2-6.8a.8.8 0 0 0 0-1.34L9.24 4.53A.8.8 0 0 0 8 5.2z" />
          </svg>
        </button>

        <button type="button" :class="$style.skipBtn" :aria-label="$t('player__next')" title="下一首" @click="playNext()">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
          </svg>
        </button>

        <div :class="$style.controlSlot">
          <common-volume-btn />
        </div>
      </div>

      <div :class="$style.progressRow">
        <span :class="$style.timeText">{{ nowPlayTimeStr }}</span>
        <div
          ref="progressTrackRef"
          :class="$style.progressWrap"
          @mousedown="handleProgressMouseDown"
        >
          <div :class="$style.progressRail">
            <div :class="$style.progressFill" :style="{ width: `${displayPercent}%` }" />
            <span :class="$style.progressThumb" :style="{ left: `${displayPercent}%` }" />
          </div>
        </div>
        <span :class="$style.timeText">{{ maxPlayTimeStr }}</span>
      </div>
    </div>

    <!-- Right: Quality Switcher, Sound Effect, Desktop Lyric, Play Queue -->
    <div :class="$style.rightSection">
      <div :class="$style.controlSlot">
        <common-quality-btn />
      </div>

      <div :class="$style.controlSlot">
        <common-sound-effect-btn />
      </div>

      <button
        type="button"
        :class="[$style.lyricBtn, { [$style.lyricBtnActive]: appSetting['desktopLyric.enable'] }]"
        :title="toggleDesktopLyricBtnTitle"
        data-testid="qq-playbar-lyric"
        @click="toggleDesktopLyric"
        @contextmenu="toggleLockDesktopLyric"
      >
        词
      </button>

      <button
        type="button"
        :class="[$style.queueBtn, { [$style.queueBtnActive]: isPlayQueueOpen }]"
        title="播放队列"
        data-testid="qq-playbar-queue"
        @click="togglePlayQueue"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
          <line x1="4" y1="6" x2="20" y2="6" />
          <line x1="4" y1="12" x2="15" y2="12" />
          <line x1="4" y1="18" x2="15" y2="18" />
          <path d="M18 12v6" />
          <circle cx="17" cy="18" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      </button>
    </div>

    <common-list-add-modal v-model:show="isShowAddMusicTo" :music-info="playMusicInfo.musicInfo" />
  </footer>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from '@common/utils/vueTools'
import { useRouter } from '@common/utils/vueRouter'
import { clipboardWriteText } from '@common/utils/electron'
import { LIST_IDS } from '@common/constants'
import { appSetting } from '@renderer/store/setting'
import {
  isPlay,
  musicInfo,
  playInfo,
  playMusicInfo,
  statusText,
} from '@renderer/store/player/state'
import { playProgress } from '@renderer/store/player/playProgress'
import { setMusicInfo, setShowPlayerDetail } from '@renderer/store/player/action'
import { playNext, playPrev, togglePlay } from '@renderer/core/player'
import usePlayProgress from '@renderer/utils/compositions/usePlayProgress'
import useToggleDesktopLyric from '@renderer/utils/compositions/useToggleDesktopLyric'
import { isLovedMusic, toggleLoveMusic } from '@renderer/store/listMeta'
import { isPlayQueueOpen, togglePlayQueue } from '@renderer/store/qqTheme'
import { formatMusicName } from '@renderer/utils'

const router = useRouter()
const isShowAddMusicTo = ref(false)
const progressTrackRef = ref<HTMLElement | null>(null)
const isDragging = ref(false)
const dragRatio = ref(0)

const {
  nowPlayTimeStr,
  maxPlayTimeStr,
  progress,
} = usePlayProgress()

const {
  toggleDesktopLyricBtnTitle,
  toggleDesktopLyric,
  toggleLockDesktopLyric,
} = useToggleDesktopLyric()

const displayTitle = computed(() => {
  return musicInfo.name
    ? formatMusicName(appSetting['download.fileName'], musicInfo.name, musicInfo.singer)
    : 'TuneDesk'
})

const isCurrentLoved = computed(() => isLovedMusic(playMusicInfo.musicInfo))

const displayPercent = computed(() => {
  const val = isDragging.value ? dragRatio.value : (progress.value || 0)
  return Math.max(0, Math.min(100, val * 100))
})

const calcRatio = (clientX: number) => {
  const rect = progressTrackRef.value?.getBoundingClientRect()
  if (!rect?.width) return 0
  return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
}

const handleMouseMove = (event: MouseEvent) => {
  if (!isDragging.value) return
  dragRatio.value = calcRatio(event.clientX)
}

const handleMouseUp = () => {
  if (!isDragging.value) return
  isDragging.value = false
  if (playProgress.maxPlayTime > 0) {
    window.app_event.setProgress(dragRatio.value * playProgress.maxPlayTime)
  }
}

const handleProgressMouseDown = (event: MouseEvent) => {
  isDragging.value = true
  dragRatio.value = calcRatio(event.clientX)
}

document.addEventListener('mousemove', handleMouseMove)
document.addEventListener('mouseup', handleMouseUp)
onBeforeUnmount(() => {
  document.removeEventListener('mousemove', handleMouseMove)
  document.removeEventListener('mouseup', handleMouseUp)
})

const showPlayerDetail = () => {
  if (!playMusicInfo.musicInfo) return
  setShowPlayerDetail(true)
}

const handleCopy = (text: string) => {
  if (text && text !== 'TuneDesk') clipboardWriteText(text)
}

const imgError = () => {
  setMusicInfo({ pic: null })
}

const handleToggleLove = () => {
  if (!playMusicInfo.musicInfo) return
  void toggleLoveMusic(playMusicInfo.musicInfo)
}

const addMusicTo = () => {
  if (!musicInfo.id) return
  isShowAddMusicTo.value = true
}

const handleToMusicLocation = () => {
  const listId = playMusicInfo.listId
  if (!listId || listId === LIST_IDS.DOWNLOAD || !playMusicInfo.musicInfo) return
  if (playInfo.playIndex === -1) return
  void router.push({
    path: '/list',
    query: {
      id: listId,
      scrollIndex: String(playInfo.playIndex),
    },
  })
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.player {
  position: relative;
  height: @height-player;
  background-color: var(--qq-player-bg);
  border-top: 1px solid var(--qq-border);
  padding: 0 clamp(10px, 1.5vw, 22px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: clamp(8px, 1vw, 18px);
  box-sizing: border-box;
  z-index: 6;
  transition: background-color @transition-normal, border-color @transition-normal;
}

.leftSection {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 280px;
  min-width: 190px;
  flex: 0 1 clamp(190px, 24vw, 360px);
}

.coverBox {
  position: relative;
  width: 46px;
  height: 46px;
  border-radius: 6px;
  overflow: hidden;
  flex: none;
  cursor: pointer;
  background-color: var(--qq-cover-fallback-bg);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  &:hover .coverOverlay {
    opacity: 1;
  }
}

.emptyCover {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--qq-cover-fallback-icon);
}

.coverOverlay {
  position: absolute;
  inset: 0;
  background-color: rgba(0, 0, 0, 0.45);
  color: #FFFFFF;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.16s ease;
}

.trackMeta {
  min-width: 0;
  flex: auto;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.trackLine {
  font-size: 13px;
  line-height: 1.3;
  cursor: pointer;
  .mixin-ellipsis-1();
}

.songName {
  color: var(--qq-text-primary);
  font-weight: 500;
}

.singerName {
  color: var(--qq-text-muted);
}

.trackActions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.miniBtn {
  border: none;
  background: transparent;
  padding: 2px;
  color: var(--qq-text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: color 0.15s ease, transform 0.12s ease;

  &:hover {
    color: var(--qq-text-primary);
  }
  &:active {
    transform: scale(0.92);
  }
}

.heartActive {
  color: var(--qq-heart-active) !important;
}

.centerSection {
  flex: 1;
  max-width: 48vw;
  min-width: 228px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.controlsRow {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: clamp(10px, 1.3vw, 20px);
}

.controlSlot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 24px;
  color: var(--qq-text-secondary);
}

.skipBtn {
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--qq-text-primary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: color 0.15s ease, background-color 0.15s ease;

  &:hover {
    color: var(--qq-accent-text);
    background-color: var(--qq-btn-bg);
  }
}

.playCircleBtn {
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 50%;
  background-color: var(--qq-accent);
  color: var(--qq-play-icon-on-accent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.15s ease, transform 0.12s ease;

  &:hover {
    background-color: var(--qq-accent-hover);
    transform: scale(1.04);
  }
  &:active {
    transform: scale(0.96);
  }
}

.progressRow {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
}

.timeText {
  font-size: 11px;
  color: var(--qq-text-muted);
  font-variant-numeric: tabular-nums;
  min-width: 34px;
  text-align: center;
}

.progressWrap {
  flex: auto;
  height: 14px;
  display: flex;
  align-items: center;
  cursor: pointer;

  &:hover .progressThumb {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.1);
  }
}

.progressRail {
  position: relative;
  width: 100%;
  height: 3px;
  border-radius: 2px;
  background-color: var(--qq-progress-track);
}

.progressFill {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  border-radius: 2px;
  background-color: var(--qq-accent);
}

.progressThumb {
  position: absolute;
  top: 50%;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background-color: var(--qq-text-primary);
  transform: translate(-50%, -50%);
  transition: transform 0.12s ease, opacity 0.15s ease;
  box-shadow: 0 0 3px rgba(0, 0, 0, 0.25);
}

.rightSection {
  width: 240px;
  flex: 0 0 clamp(185px, 21vw, 310px);
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
}

.lyricBtn {
  width: 24px;
  height: 24px;
  border: 1.4px solid var(--qq-text-secondary);
  border-radius: 4px;
  background: transparent;
  color: var(--qq-text-secondary);
  font-size: 12px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: color 0.15s ease, border-color 0.15s ease, background-color 0.15s ease;

  &:hover {
    color: var(--qq-text-primary);
    border-color: var(--qq-text-primary);
  }
}

.lyricBtnActive {
  color: var(--qq-accent-text) !important;
  border-color: var(--qq-accent) !important;
  background-color: var(--qq-accent-soft);
}

.queueBtn {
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
  transition: background-color 0.15s ease, color 0.15s ease;

  &:hover {
    background-color: var(--qq-btn-bg);
    color: var(--qq-text-primary);
  }
}

.queueBtnActive {
  color: var(--qq-accent-text);
  background-color: var(--qq-accent-soft);
}
</style>
