<template>
  <div ref="dom_btns" :class="$style.control">
    <button
      type="button"
      :class="$style.btn"
      :aria-label="$t('min')"
      title="最小化"
      @click="minWindow"
    >
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
        <line x1="5" y1="12" x2="19" y2="12" />
      </svg>
    </button>
    <button
      type="button"
      :class="$style.btn"
      :title="isFullscreen ? '退出全屏' : maximized ? '还原' : '最大化'"
      @click="toggleFullscreen"
    >
      <svg v-if="maximized || isFullscreen" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
        <rect x="6" y="8" width="10" height="10" rx="1.5" />
        <path d="M9 8V6.5A1.5 1.5 0 0 1 10.5 5H17.5A1.5 1.5 0 0 1 19 6.5V13.5A1.5 1.5 0 0 1 17.5 15H16" />
      </svg>
      <svg v-else viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
        <rect x="5" y="5" width="14" height="14" rx="2" />
      </svg>
    </button>
    <button
      type="button"
      :class="[$style.btn, $style.close]"
      :aria-label="$t('close')"
      title="关闭"
      @click="closeWindow"
    >
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
        <line x1="6" y1="6" x2="18" y2="18" />
        <line x1="18" y1="6" x2="6" y2="18" />
      </svg>
    </button>
  </div>
</template>

<script setup lang="ts">
import { minWindow, closeWindow, setFullScreen, maxWindow, windowMaximized } from '@renderer/utils/ipc'
import { ref, onBeforeUnmount } from '@common/utils/vueTools'
import { isFullscreen } from '@renderer/store'

const dom_btns = ref()

const maximized = ref(false)
const syncMax = () => { void windowMaximized().then(value => { maximized.value = value }) }
window.addEventListener('resize', syncMax)
onBeforeUnmount(() => { window.removeEventListener('resize', syncMax) })
syncMax()

const toggleFullscreen = () => {
  if (!isFullscreen.value) {
    maxWindow()
    return
  }
  void setFullScreen(!isFullscreen.value).then((fullscreen) => {
    isFullscreen.value = fullscreen
  })
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.control {
  display: flex;
  align-items: center;
  gap: 2px;
  -webkit-app-region: no-drag;
  flex: none;
}

.btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 30px;
  border-radius: 6px;
  background: transparent;
  border: none;
  outline: none;
  cursor: pointer;
  color: var(--qq-text-secondary);
  transition: background-color 0.15s ease, color 0.15s ease;

  &:hover {
    background-color: var(--qq-btn-bg);
    color: var(--qq-text-primary);
  }

  &.close:hover {
    background-color: #E81123;
    color: #FFFFFF;
  }
}
</style>
