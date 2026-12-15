<template>
  <footer :class="$style.footer">
    <div :class="$style.progressRow">
      <span :class="$style.time">{{ nowPlayTimeStr }}</span>
      <div :class="$style.progressContent">
        <common-progress-bar
          :class-name="$style.progress"
          :progress="progress"
          :handle-transition-end="handleTransitionEnd"
          :is-active-transition="isActiveTransition"
        />
      </div>
      <span :class="$style.time">{{ maxPlayTimeStr }}</span>
    </div>

    <div :class="$style.bottomRow">
      <div :class="$style.leftTools">
        <button title="喜欢" @click="toggleLoveMusic(playMusicInfo.musicInfo)">{{ isLovedMusic(playMusicInfo.musicInfo) ? "♥" : "♡" }}</button>
        <button title="添加到歌单" @click="adding = true">＋</button>
        <common-list-add-modal v-model:show="adding" :music-info="playMusicInfo.musicInfo" />
        <common-toggle-play-mode-btn />
        <common-playback-rate-btn />
      </div>

      <div :class="$style.centerControls">
        <button type="button" :class="$style.skipBtn" :aria-label="$t('player__prev')" @click="playPrev()">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
            <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" />
          </svg>
        </button>

        <button type="button" :class="$style.playCircleBtn" :aria-label="isPlay ? $t('player__pause') : $t('player__play')" @click="togglePlay">
          <svg v-if="isPlay" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
            <rect x="6.5" y="5" width="3.8" height="14" rx="1.2" />
            <rect x="13.7" y="5" width="3.8" height="14" rx="1.2" />
          </svg>
          <svg v-else viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
            <path d="M8 5.2v13.6a.8.8 0 0 0 1.24.67l10.2-6.8a.8.8 0 0 0 0-1.34L9.24 4.53A.8.8 0 0 0 8 5.2z" />
          </svg>
        </button>

        <button type="button" :class="$style.skipBtn" :aria-label="$t('player__next')" @click="playNext()">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
            <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
          </svg>
        </button>
      </div>

      <div :class="$style.rightTools">
        <control-btns />
      </div>
    </div>
  </footer>
</template>

<script setup>
import { playNext, playPrev, togglePlay } from '@renderer/core/player'
import { ref } from '@common/utils/vueTools'
import { toggleLoveMusic, isLovedMusic } from '@renderer/store/listMeta'
import { playMusicInfo, isPlay } from '@renderer/store/player/state'
import usePlayProgress from '@renderer/utils/compositions/usePlayProgress'
import ControlBtns from './components/ControlBtns.vue'

const adding = ref(false)
const {
  nowPlayTimeStr,
  maxPlayTimeStr,
  progress,
  isActiveTransition,
  handleTransitionEnd,
} = usePlayProgress()
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.footer {
  flex: none;
  padding: 12px 4vw 22px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.progressRow {
  display: flex;
  align-items: center;
  gap: 12px;
}

.time {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.65);
  font-variant-numeric: tabular-nums;
  min-width: 38px;
}

.progressContent {
  position: relative;
  flex: auto;
  height: 14px;
  display: flex;
  align-items: center;
}

.progress {
  height: 3px;
  background-color: rgba(255, 255, 255, 0.2) !important;
}

.bottomRow {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.leftTools {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 0;
  > button { color: white; background: none; border: none; cursor: pointer; font-size: 20px; }
}
.centerControls {
  flex: none;
  display: flex;
  align-items: center;
  gap: 24px;
}

.skipBtn {
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: rgba(255, 255, 255, 0.88);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;

  &:hover {
    background-color: rgba(255, 255, 255, 0.12);
    color: #FFFFFF;
  }
}

.playCircleBtn {
  width: 44px;
  height: 44px;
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
    transform: scale(1.05);
  }
}

.rightTools {
  min-width: 0;
  flex: 1;
  display: flex;
  justify-content: flex-end;
  color: rgba(255, 255, 255, 0.8);

  button:not([data-testid="qq-quality-btn"]) {
    color: rgba(255, 255, 255, 0.82) !important;
  }
}
@media (max-width: 940px) {
  .footer { padding-inline: 20px; }
  .centerControls { gap: 12px; }
  .leftTools { gap: 4px; }
}
</style>
