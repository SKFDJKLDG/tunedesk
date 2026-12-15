<template>
  <div id="container" class="view-container">
    <layout-aside id="left" :style="{ width: `${asideWidth}px` }" />
    <div
      id="aside-resizer"
      data-testid="qq-aside-resizer"
      :class="{ resizing: isResizingAside }"
      title="拖动调整侧边栏宽度（双击恢复默认）"
      @mousedown.prevent="startResizeAside"
      @dblclick="resetAsideWidth"
    />
    <div id="right">
      <div id="main-surface">
        <layout-toolbar id="toolbar" />
        <layout-view id="view" />
      </div>
      <layout-play-bar id="player" />
    </div>
    <PlayQueueDrawer />
    <layout-icons />
    <layout-change-log-modal />
    <layout-update-modal />
    <layout-pact-modal />
    <layout-sync-mode-modal />
    <layout-sync-auth-code-modal />
    <layout-play-detail />
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from '@common/utils/vueTools'
import useApp from '@renderer/core/useApp'
import { initQqTheme } from '@renderer/store/qqTheme'
import { initListMeta } from '@renderer/store/listMeta'
import PlayQueueDrawer from '@renderer/components/layout/PlayQueueDrawer.vue'

const ASIDE_WIDTH_KEY = 'tunedesk.asideWidth'
const DEFAULT_ASIDE_WIDTH = 240
const MIN_ASIDE_WIDTH = 180
const MAX_ASIDE_WIDTH = 440

const clampAsideWidth = (w) => {
  const maxAllowed = Math.max(MIN_ASIDE_WIDTH, Math.min(MAX_ASIDE_WIDTH, window.innerWidth - 480))
  return Math.max(MIN_ASIDE_WIDTH, Math.min(maxAllowed, Math.round(w)))
}

const loadAsideWidth = () => {
  try {
    const raw = window.localStorage.getItem(ASIDE_WIDTH_KEY)
    const parsed = raw ? Number(raw) : NaN
    if (Number.isFinite(parsed) && parsed > 0) return clampAsideWidth(parsed)
  } catch {}
  return DEFAULT_ASIDE_WIDTH
}

const asideWidth = ref(loadAsideWidth())
const isResizingAside = ref(false)
let stopResizeListeners = null

const saveAsideWidth = (w) => {
  try {
    window.localStorage.setItem(ASIDE_WIDTH_KEY, String(w))
  } catch {}
}

const startResizeAside = (event) => {
  stopResizeListeners?.()
  const startX = event.clientX
  const startWidth = asideWidth.value
  isResizingAside.value = true
  document.body.style.cursor = 'col-resize'

  const onMove = (e) => {
    asideWidth.value = clampAsideWidth(startWidth + (e.clientX - startX))
  }
  const onUp = () => {
    stopResizeListeners?.()
    saveAsideWidth(asideWidth.value)
  }
  stopResizeListeners = () => {
    isResizingAside.value = false
    document.body.style.cursor = ''
    window.removeEventListener('mousemove', onMove)
    window.removeEventListener('mouseup', onUp)
    stopResizeListeners = null
  }
  window.addEventListener('mousemove', onMove)
  window.addEventListener('mouseup', onUp)
}

const resetAsideWidth = () => {
  asideWidth.value = DEFAULT_ASIDE_WIDTH
  saveAsideWidth(DEFAULT_ASIDE_WIDTH)
}

initQqTheme()
useApp()
initListMeta()

onMounted(() => {
  document.getElementById('root').style.display = 'block'
})

onBeforeUnmount(() => {
  stopResizeListeners?.()
})
</script>

<style lang="less">
@import './assets/styles/index.less';
@import './assets/styles/layout.less';

html {
  height: 100vh;
}
html, body {
  box-sizing: border-box;
}

body {
  user-select: none;
  height: 100%;
}
#root {
  height: 100%;
  position: relative;
  overflow: hidden;
  color: var(--qq-text-primary);
  background-color: var(--qq-sidebar-bg);
  transition: background-color @transition-normal, color @transition-normal;
  box-sizing: border-box;
}

.disableAnimation * {
  transition: none !important;
  animation: none !important;
}

.transparent {
  background: transparent;
  padding: @shadow-app;
  #body {
    border-radius: @radius-border;
  }
  #root {
    box-shadow: 0 0 @shadow-app rgba(0, 0, 0, 0.28);
    border-radius: @radius-border;
  }
}
.disableTransparent {
  background-color: var(--qq-sidebar-bg);
  &.windows:not(.windows-11, .fullscreen) #body {
    border-top: 1px solid var(--qq-border);
  }
}
.fullscreen {
  background-color: var(--qq-sidebar-bg);
}

#container {
  position: relative;
  display: flex;
  height: 100%;
  background-color: var(--qq-sidebar-bg);
}

#left {
  flex: none;
  width: @width-app-left;
  background-color: var(--qq-sidebar-bg);
}

#aside-resizer {
  position: relative;
  flex: none;
  width: 6px;
  margin: 0 -3px;
  cursor: col-resize;
  z-index: 20;
  -webkit-app-region: no-drag;

  &::after {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: 2px;
    width: 2px;
    background-color: var(--qq-accent);
    opacity: 0;
    transition: opacity 0.15s ease;
  }

  &:hover::after,
  &.resizing::after {
    opacity: 0.85;
  }
}

#right {
  flex: auto;
  min-width: 0;
  display: flex;
  flex-flow: column nowrap;
  background-color: var(--qq-main-bg);
  overflow: hidden;
  transition: background-color @transition-normal;
}

#main-surface {
  flex: auto;
  min-height: 0;
  display: flex;
  flex-flow: column nowrap;
  background-color: var(--qq-main-bg);
  transition: background-color @transition-normal;
}

#toolbar, #player {
  flex: none;
}

#view {
  position: relative;
  flex: auto;
  min-height: 0;
  overflow: hidden;
}

.view-container {
  transition: opacity @transition-normal;
}
#root.show-modal > .view-container {
  opacity: .96;
}
#view.show-modal > .view-container {
  opacity: .3;
}
</style>
