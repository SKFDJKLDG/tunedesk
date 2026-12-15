<template>
  <material-popup-btn ref="btn_ref" :class="$style.btnContent">
    <button type="button" :class="$style.btn" :title="nextTogglePlayName" :aria-label="nextTogglePlayName" data-testid="qq-playmode-btn">
      <svg
        v-if="appSetting['player.togglePlayMethod'] == 'listLoop'"
        version="1.1"
        xmlns="http://www.w3.org/2000/svg"
        xlink="http://www.w3.org/1999/xlink"
        height="80%" viewBox="0 0 24 24" space="preserve"
      >
        <use xlink:href="#icon-list-loop" />
      </svg>
      <svg
        v-else-if="appSetting['player.togglePlayMethod'] == 'random'"
        version="1.1"
        xmlns="http://www.w3.org/2000/svg"
        xlink="http://www.w3.org/1999/xlink"
        width="100%" viewBox="0 0 24 24" space="preserve"
      >
        <use xlink:href="#icon-list-random" />
      </svg>
      <svg
        v-else-if="appSetting['player.togglePlayMethod'] == 'list'"
        version="1.1"
        xmlns="http://www.w3.org/2000/svg"
        xlink="http://www.w3.org/1999/xlink"
        width="100%" viewBox="0 0 32 32" space="preserve"
      >
        <use xlink:href="#icon-list-order" />
      </svg>
      <svg
        v-else-if="appSetting['player.togglePlayMethod'] == 'singleLoop'"
        version="1.1"
        xmlns="http://www.w3.org/2000/svg"
        xlink="http://www.w3.org/1999/xlink"
        width="100%" viewBox="0 0 24 24" space="preserve"
      >
        <use xlink:href="#icon-single-loop" />
      </svg>
      <svg v-else version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" width="100%" viewBox="0 0 32 32" space="preserve">
        <use xlink:href="#icon-single" />
      </svg>
    </button>
    <template #content>
      <div :class="$style.setting" data-testid="qq-playmode-popover">
        <button type="button" :class="[$style.modeItem, { [$style.modeActive]: appSetting['player.togglePlayMethod'] == 'listLoop' }]" :aria-label="$t('player__play_toggle_mode_list_loop')" data-testid="qq-playmode-listLoop" @click="toggleMode('listLoop')">
          <svg version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" width="16" height="16" viewBox="0 0 24 24" space="preserve">
            <use xlink:href="#icon-list-loop" />
          </svg>
          <span>列表循环</span>
        </button>
        <button type="button" :class="[$style.modeItem, { [$style.modeActive]: appSetting['player.togglePlayMethod'] == 'random' }]" :aria-label="$t('player__play_toggle_mode_random')" data-testid="qq-playmode-random" @click="toggleMode('random')">
          <svg version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" width="16" height="16" viewBox="0 0 24 24" space="preserve">
            <use xlink:href="#icon-list-random" />
          </svg>
          <span>随机播放</span>
        </button>
        <button type="button" :class="[$style.modeItem, { [$style.modeActive]: appSetting['player.togglePlayMethod'] == 'list' }]" :aria-label="$t('player__play_toggle_mode_list')" data-testid="qq-playmode-list" @click="toggleMode('list')">
          <svg version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" width="16" height="16" viewBox="0 0 32 32" space="preserve">
            <use xlink:href="#icon-list-order" />
          </svg>
          <span>顺序播放</span>
        </button>
        <button type="button" :class="[$style.modeItem, { [$style.modeActive]: appSetting['player.togglePlayMethod'] == 'singleLoop' }]" :aria-label="$t('player__play_toggle_mode_single_loop')" data-testid="qq-playmode-singleLoop" @click="toggleMode('singleLoop')">
          <svg version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" width="16" height="16" viewBox="0 0 24 24" space="preserve">
            <use xlink:href="#icon-single-loop" />
          </svg>
          <span>单曲循环</span>
        </button>
        <button type="button" :class="[$style.modeItem, { [$style.modeActive]: appSetting['player.togglePlayMethod'] == 'none' }]" :aria-label="$t('player__play_toggle_mode_off')" data-testid="qq-playmode-none" @click="toggleMode('none')">
          <svg version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" width="16" height="16" viewBox="0 0 32 32" space="preserve">
            <use xlink:href="#icon-single" />
          </svg>
          <span>单曲播完停</span>
        </button>
      </div>
    </template>
  </material-popup-btn>
</template>

<script setup>
import { ref } from '@common/utils/vueTools'
// import useNextTogglePlay from '@renderer/utils/compositions/useNextTogglePlay'
// import useToggleDesktopLyric from '@renderer/utils/compositions/useToggleDesktopLyric'
// import { musicInfo, playMusicInfo } from '@renderer/store/player/state'
import { appSetting } from '@renderer/store/setting'
import useNextTogglePlay from '@renderer/utils/compositions/useNextTogglePlay'

const btn_ref = ref(null)

const {
  nextTogglePlayName,
  toggleNextPlayMode,
} = useNextTogglePlay()

const toggleMode = (mode) => {
  btn_ref.value.hide()
  toggleNextPlayMode(mode)
}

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
}

.setting {
  display: flex;
  flex-direction: column;
  min-width: 132px;
  gap: 2px;
}

.modeItem {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  height: 32px;
  padding: 0 10px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--qq-text-primary);
  font-size: 12.5px;
  cursor: pointer;
  transition: background-color 0.14s ease, color 0.14s ease;

  &:hover {
    background-color: var(--qq-row-hover-bg);
  }
}

.modeActive {
  background-color: var(--qq-accent-soft);
  color: var(--qq-accent-text);
  font-weight: 600;
}


</style>
