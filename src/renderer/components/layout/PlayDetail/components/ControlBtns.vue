<template lang="pug">
div(:class="$style.footerLeftControlBtns")
  common-quality-btn(dark-surface)
  common-sound-effect-btn
  LyricSettings
  button(:class="[$style.footerLeftControlBtn, $style.lrcBtn, { [$style.active]: appSetting['desktopLyric.enable'] }]" :aria-label="toggleDesktopLyricBtnTitle" data-testid="qq-detail-desktop-lyric" @click="toggleDesktopLyric" @contextmenu="toggleLockDesktopLyric")
    svg(v-show="appSetting['desktopLyric.enable']" version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" height="125%" viewBox="0 0 512 512" space="preserve")
      use(xlink:href="#icon-desktop-lyric-on")
    svg(v-show="!appSetting['desktopLyric.enable']" version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" height="125%" viewBox="0 0 512 512" space="preserve")
      use(xlink:href="#icon-desktop-lyric-off")
  button(:class="[$style.footerLeftControlBtn, { [$style.active]: isShowLrcSelectContent }]" :aria-label="$t('lyric__select')" data-testid="qq-detail-lrc-select" @click="toggleVisibleLrc")
    svg(version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" width="95%" viewBox="0 0 24 24" space="preserve")
      use(xlink:href="#icon-text")
  button(:class="[$style.footerLeftControlBtn, {[$style.active]: isShowPlayComment}]" :aria-label="$t('comment__show')" data-testid="qq-detail-comment" @click="toggleVisibleComment")
    svg(version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" width="95%" viewBox="0 0 24 24" space="preserve")
      use(xlink:href="#icon-comment")
  common-volume-btn(mute-id="detail-volume-mute")
  button(:class="$style.footerLeftControlBtn" title="播放队列" @click="togglePlayQueue") ☰
</template>

<script>
import LyricSettings from './LyricSettings.vue'
import { togglePlayQueue } from '@renderer/store/qqTheme'
import {
  isShowLrcSelectContent,
  isShowPlayComment,
} from '@renderer/store/player/state'
import {
  setShowPlayLrcSelectContentLrc,
  setShowPlayComment,
} from '@renderer/store/player/action'

import useToggleDesktopLyric from '@renderer/utils/compositions/useToggleDesktopLyric'
import { appSetting } from '@renderer/store/setting'

export default {
  components: { LyricSettings },
  setup() {
    const toggleVisibleLrc = () => {
      setShowPlayLrcSelectContentLrc(!isShowLrcSelectContent.value)
    }
    const toggleVisibleComment = () => {
      setShowPlayComment(!isShowPlayComment.value)
    }


    const {
      toggleDesktopLyricBtnTitle,
      toggleDesktopLyric,
      toggleLockDesktopLyric,
    } = useToggleDesktopLyric()

    return {
      togglePlayQueue,
      appSetting,
      isShowLrcSelectContent,
      toggleVisibleLrc,
      isShowPlayComment,
      toggleVisibleComment,
      toggleDesktopLyricBtnTitle,
      toggleDesktopLyric,
      toggleLockDesktopLyric,
    }
  },
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.footerLeftControlBtns {
  display: flex;
  flex-flow: row nowrap;
  justify-content: flex-end;
  align-items: center;
  gap: clamp(1px, .5vw, 8px);

  .footerLeftControlBtn {
    width: 28px;
    height: 28px;
    border-radius: 7px;
    color: rgba(255, 255, 255, 0.78);
    opacity: 0.85;
    cursor: pointer;
    transition: opacity @transition-fast, background-color @transition-fast, color @transition-fast;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: transparent;
    border: none;
    padding: 4px;

    &:hover {
      opacity: 1;
      background-color: rgba(255, 255, 255, 0.12);
      color: #FFFFFF;
    }

    &.active {
      color: var(--qq-accent) !important;
      background-color: rgba(30, 204, 148, 0.16);
      opacity: 1;
    }
  }

  .lrcBtn {
    width: 28px;
  }
}

</style>
