<template>
  <header :class="[$style.toolbar, { [$style.fullscreen]: isFullscreen }]">
    <div :class="$style.leftGroup">
      <div :class="$style.historyBtns">
        <button type="button" :class="$style.navArrow" title="后退" data-testid="qq-nav-back" @click="goBack">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <button type="button" :class="$style.navArrow" title="前进" data-testid="qq-nav-forward" @click="goForward">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>
      <SearchInput />
    </div>
    <ControlBtns />
  </header>
</template>

<script setup lang="ts">
import { useRouter } from '@common/utils/vueRouter'
import { isFullscreen } from '@renderer/store'
import ControlBtns from './ControlBtns.vue'
import SearchInput from './SearchInput.vue'

const router = useRouter()

const goBack = () => {
  router.back()
}

const goForward = () => {
  router.forward()
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.toolbar {
  display: flex;
  height: @height-toolbar;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px 0 24px;
  -webkit-app-region: drag;
  z-index: 5;
  background-color: var(--qq-main-bg);
  transition: background-color @transition-normal;

  &.fullscreen {
    -webkit-app-region: no-drag;
  }
}

.leftGroup {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 0;
}

.historyBtns {
  display: flex;
  align-items: center;
  gap: 4px;
  -webkit-app-region: no-drag;
  flex: none;
}

.navArrow {
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--qq-text-muted);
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
</style>
