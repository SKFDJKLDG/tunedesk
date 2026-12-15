<template>
  <transition name="qq-detail-slide" @after-enter="handleAfterEnter" @after-leave="handleAfterLeave">
    <div v-if="isShowPlayerDetail" :class="[$style.container, { fullscreen: isFullscreen }]" data-testid="qq-play-detail" @contextmenu="handleContextMenu">
      <div :class="$style.bgLayer" :style="bgStyle" />
      <div :class="$style.bgScrim" />

      <ControlBtnsRightHeader />

      <div :class="[$style.main, { [$style.showComment]: isShowPlayComment }]">
        <div class="left" :class="$style.left">
          <div :class="$style.coverCard">
            <img v-if="musicInfo.pic" :class="$style.img" :src="musicInfo.pic">
            <div v-else :class="$style.coverPlaceholder">
              <svg viewBox="0 0 24 24" width="64" height="64" fill="none" stroke="currentColor" stroke-width="1.3">
                <path d="M9 18V5l12-2v13" />
                <circle cx="6" cy="18" r="3" />
                <circle cx="18" cy="16" r="3" />
              </svg>
            </div>
          </div>
          <div class="description" :class="$style.description">
            <h2 :class="$style.trackTitle" :title="musicInfo.name">{{ musicInfo.name || '暂无播放' }}</h2>
            <p :class="$style.trackMeta">
              <span>{{ musicInfo.singer || '未知歌手' }}</span>
              <span v-if="musicInfo.album"> · {{ musicInfo.album }}</span>
            </p>
          </div>
        </div>

        <transition enter-active-class="animated fadeIn" leave-active-class="animated fadeOut">
          <LyricPlayer v-if="visibled" />
        </transition>

        <music-comment
          v-if="visibled"
          :class="$style.comment"
          :show="isShowPlayComment"
          :music-info="playMusicInfo.musicInfo"
          @close="hideComment"
        />
      </div>

      <transition enter-active-class="animated fadeIn" leave-active-class="animated fadeOut">
        <play-bar v-if="visibled" />
      </transition>


    </div>
  </transition>
</template>

<script>
import { computed, ref, watch } from '@common/utils/vueTools'
import { isFullscreen } from '@renderer/store'
import {
  isShowPlayerDetail,
  isShowPlayComment,
  musicInfo,
  playMusicInfo,
} from '@renderer/store/player/state'
import {
  setShowPlayerDetail,
  setShowPlayComment,
  setShowPlayLrcSelectContentLrc,
} from '@renderer/store/player/action'
import LyricPlayer from './LyricPlayer.vue'
import PlayBar from './PlayBar.vue'
import MusicComment from './components/MusicComment/index.vue'
import ControlBtnsRightHeader from './ControlBtnsRightHeader.vue'
import { registerAutoHideMounse, unregisterAutoHideMounse } from './autoHideMounse'
import { appSetting } from '@renderer/store/setting'
import { closeWindow, maxWindow, minWindow, setFullScreen } from '@renderer/utils/ipc'

export default {
  name: 'CorePlayDetail',
  components: {
    ControlBtnsRightHeader,
    LyricPlayer,
    PlayBar,
    MusicComment,
  },
  setup() {
    const visibled = ref(false)
    let clickTime = 0

    const bgStyle = computed(() => {
      if (appSetting['playDetail.pure'] || !musicInfo.pic) return {}
      return {
        backgroundImage: `url("${musicInfo.pic}")`,
      }
    })

    const hide = () => {
      setShowPlayerDetail(false)
    }

    const handleContextMenu = () => {
      if (window.performance.now() - clickTime > 400) {
        clickTime = window.performance.now()
        return
      }
      clickTime = 0
      hide()
    }

    const hideComment = () => {
      setShowPlayComment(false)
    }

    const handleAfterEnter = () => {
      if (isFullscreen.value) registerAutoHideMounse()
      visibled.value = true
    }

    const handleAfterLeave = () => {
      setShowPlayLrcSelectContentLrc(false)
      hideComment()
      visibled.value = false
      unregisterAutoHideMounse()
    }

    watch(isShowPlayerDetail, (val) => {
      if (val) visibled.value = true
    }, { immediate: true })

    watch(isFullscreen, val => {
      (val ? registerAutoHideMounse : unregisterAutoHideMounse)()
    })

    return {
      appSetting,
      playMusicInfo,
      isShowPlayerDetail,
      isShowPlayComment,
      musicInfo,
      bgStyle,
      hide,
      handleContextMenu,
      hideComment,
      handleAfterEnter,
      handleAfterLeave,
      visibled,
      isFullscreen,
      fullscreenExit() {
        void setFullScreen(false).then((fullscreen) => {
          isFullscreen.value = fullscreen
        })
      },
      min() {
        minWindow()
      },
      max() {
        maxWindow()
      },
      close() {
        closeWindow()
      },
    }
  },
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.container {
  position: absolute;
  display: flex;
  flex-flow: column nowrap;
  inset: 0;
  background-color: #141619;
  z-index: 30;
  overflow: hidden;
  border-radius: @radius-border;
  color: rgba(255, 255, 255, 0.92);
  -webkit-app-region: no-drag;
  contain: strict;
  box-sizing: border-box;

  * {
    box-sizing: border-box;
  }
}

.bgLayer {
  position: absolute;
  inset: -40px;
  background-size: cover;
  background-position: center;
  filter: blur(64px) saturate(1.45) brightness(0.75);
  transform: scale(1.12);
  z-index: -2;
  animation: drift 22s ease-in-out infinite alternate;
  transition: background-image 0.6s ease;
}

@keyframes drift { to { transform: translate(3%, -2%) scale(1.24); } }
.bgScrim {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 28% 40%, rgba(28, 34, 42, 0.56), rgba(14, 16, 20, 0.84));
  z-index: -1;
}

.main {
  flex: auto;
  min-height: 0;
  overflow: hidden;
  display: flex;
  align-items: center;
  margin: 0 56px;
  gap: 48px;
  position: relative;

  &.showComment {
    gap: 20px;

    :global {
      .left {
        flex-basis: 21%;
      }
      .right {
        flex-basis: 24%;
        padding-right: 8px;
      }
      .comment {
        opacity: 1;
        transform: scaleX(1);
      }
    }
  }
}

.left {
  flex: 0 0 38%;
  display: flex;
  flex-flow: column nowrap;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  transition: flex-basis @transition-normal;
}

.coverCard {
  width: clamp(170px, min(25vw, 36vh), 380px);
  height: clamp(170px, min(25vw, 36vh), 380px);
  max-width: 100%;
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 22px 48px rgba(0, 0, 0, 0.48);
  background-color: rgba(255, 255, 255, 0.06);
}

.img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.coverPlaceholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.35);
}

.description {
  width: clamp(170px, min(25vw, 36vh), 380px);
  max-width: 100%;
  margin-top: 22px;
  text-align: center;
}

.trackTitle {
  font-size: 20px;
  font-weight: 700;
  color: #FFFFFF;
  margin: 0 0 6px;
  .mixin-ellipsis-1();
}

.trackMeta {
  font-size: 13.5px;
  color: rgba(255, 255, 255, 0.68);
  .mixin-ellipsis-1();
}

.comment {
  position: absolute;
  right: 0;
  top: 0;
  width: 46%;
  height: 100%;
  opacity: 0;
  transform: scaleX(0);
  background-color: rgba(22, 24, 28, 0.92);
  border-radius: 12px;
}

:global {
  .qq-detail-slide-enter-active,
  .qq-detail-slide-leave-active {
    transition: transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.18s ease;
  }
  .qq-detail-slide-enter-from,
  .qq-detail-slide-leave-to {
    transform: translateY(100%);
    opacity: 0.4;
  }
}
</style>
