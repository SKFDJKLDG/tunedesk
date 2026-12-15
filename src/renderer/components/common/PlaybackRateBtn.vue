<template>
  <material-popup-btn :class="$style.btnContent">
    <button type="button" :class="[$style.btn, { [$style.active]: playbackRate != 1 }]" :aria-label="`${$t('player__playback_rate')}${playbackRate}x`" data-testid="qq-rate-btn">
      <svg version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" width="100%" viewBox="0 0 24 24" space="preserve">
        <use xlink:href="#icon-plex" />
      </svg>
    </button>
    <template #content>
      <div :class="$style.setting">
        <div :class="$style.info">
          <span>{{ playbackRate.toFixed(2) }}x</span>
          <div :class="$style.control">
            <base-checkbox
              id="player__playback_preserves_pitch"
              :model-value="appSetting['player.preservesPitch']"
              :label="$t('player__playback_preserves_pitch')"
              @update:model-value="updatePreservesPitch"
            />
            <base-btn min @click="handleUpdatePlaybackRate(100)">{{ $t('player__playback_rate_reset_btn') }}</base-btn>
          </div>
        </div>
        <base-slider-bar :class="$style.slider" :value="playbackRate * 100" :min="50" :max="200" @change="handleUpdatePlaybackRate" />
      </div>
    </template>
  </material-popup-btn>
</template>

<script setup>
// import { computed } from '@common/utils/vueTools'
import { playbackRate } from '@renderer/store/player/playbackRate'
import { appSetting, updateSetting } from '@renderer/store/setting'

const handleUpdatePlaybackRate = (val) => {
  window.app_event.setPlaybackRate(Math.round(val) / 100)
}


const updatePreservesPitch = (enabled) => {
  updateSetting({ 'player.preservesPitch': enabled })
}

// const icon = computed(() => {
//   return playbackRate.value == 0
//     ? '#icon-volume-off-outline'
//     : playbackRate.value < 0.3
//       ? '#icon-volume-low-outline'
//       : playbackRate.value < 0.7
//         ? '#icon-volume-medium-outline'
//         : '#icon-volume-high-outline'
// })

</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';
.btnContent {
  flex: none;
  height: 100%;
}

.btn {
  position: relative;
  color: inherit;
  justify-content: center;
  align-items: center;
  transition: color 0.15s ease, background-color 0.15s ease;
  cursor: pointer;
  background-color: transparent;
  border: none;
  border-radius: 6px;
  width: 26px;
  height: 26px;
  display: flex;
  flex-flow: column nowrap;
  padding: 4px;

  svg {
    transition: opacity @transition-fast;
    opacity: 0.78;
  }
  &:hover {
    background-color: var(--qq-btn-bg);
    svg {
      opacity: 1;
    }
  }

  &.active {
    svg {
      color: var(--qq-accent);
      opacity: 1;
    }
  }
}

.setting {
  display: flex;
  flex-flow: column nowrap;
  padding: 4px;
  gap: 10px;
  width: 280px;
  color: var(--qq-text-primary);
}

.info {
  display: flex;
  flex-flow: row nowrap;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  font-weight: 600;
  span {
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
  }
}
.control {
  align-items: center;
  display: flex;
  gap: 10px;
}

.slider {
  width: 100%;
}


</style>
