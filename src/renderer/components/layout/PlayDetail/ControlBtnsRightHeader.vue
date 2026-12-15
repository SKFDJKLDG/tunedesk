<template>
  <header :class="$style.header">
    <button type="button" data-testid="qq-collapse-lyrics" :class="$style.collapseBtn" :title="$t('player__hide_detail_tip')" @click="hide">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="6 9 12 15 18 9" />
      </svg>
    </button>

    <ControlBtns :class="$style.controls" />
  </header>
</template>

<script setup lang="ts">
import ControlBtns from '../Toolbar/ControlBtns.vue'
import { setShowPlayerDetail } from '@renderer/store/player/action'

const hide = () => {
  setShowPlayerDetail(false)
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.header {
  flex: none;
  height: 56px;
  padding: 0 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  -webkit-app-region: drag;
}

.collapseBtn {
  -webkit-app-region: no-drag;
  width: 34px;
  height: 34px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: rgba(255, 255, 255, 0.78);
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

.controls {
  --qq-text-secondary: rgba(255, 255, 255, 0.78);
  --qq-text-primary: #fff;
  --qq-btn-bg: rgba(255, 255, 255, 0.12);
}
</style>
