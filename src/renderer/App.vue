<template>
  <div id="container" class="view-container">
    <layout-aside id="left" />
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
import { onMounted } from '@common/utils/vueTools'
import useApp from '@renderer/core/useApp'
import { initQqTheme } from '@renderer/store/qqTheme'
import { initListMeta } from '@renderer/store/listMeta'
import PlayQueueDrawer from '@renderer/components/layout/PlayQueueDrawer.vue'

initQqTheme()
useApp()
initListMeta()

onMounted(() => {
  document.getElementById('root').style.display = 'block'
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
