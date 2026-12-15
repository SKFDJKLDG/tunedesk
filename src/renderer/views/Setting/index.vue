<template>
  <div :class="$style.page">
    <div :class="$style.topHeader">
      <h1 :class="$style.pageTitle">设置</h1>
      <div :class="$style.modePills">
        <button
          type="button"
          class="qq-pill-btn"
          :class="{ active: qqThemeMode === 'light' }"
          data-testid="qq-setting-theme-light"
          @click="setQqTheme('light')"
        >
          浅色模式
        </button>
        <button
          type="button"
          class="qq-pill-btn"
          :class="{ active: qqThemeMode === 'dark' }"
          data-testid="qq-setting-theme-dark"
          @click="setQqTheme('dark')"
        >
          暗黑模式
        </button>
      </div>
    </div>

    <div :class="$style.main">
      <div class="scroll" :class="$style.toc">
        <ul :class="$style.tocList" role="toolbar">
          <li v-for="h2 in tocList" :key="h2.id" :class="$style.tocListItem" role="presentation">
            <h2
              :class="[$style.tocH2, { [$style.active]: avtiveComponentName == h2.id }]"
              role="tab"
              :aria-selected="avtiveComponentName == h2.id"
              :aria-label="h2.title"
              :data-testid="`qq-setting-tab-${h2.id}`"
              ignore-tip
              @click="toggleTab(h2.id)"
            >
              {{ h2.title }}
            </h2>
          </li>
        </ul>
      </div>

      <div ref="dom_content_ref" class="scroll" :class="$style.setting">
        <dl :class="$style.settingCard">
          <component :is="avtiveComponentName" />
        </dl>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, nextTick } from '@common/utils/vueTools'
import { useI18n } from '@renderer/plugins/i18n'
import { useRoute } from '@common/utils/vueRouter'
import { qqThemeMode, setQqTheme } from '@renderer/store/qqTheme'

import SettingBasic from './components/SettingBasic.vue'
import SettingPlay from './components/SettingPlay.vue'
import SettingPlayDetail from './components/SettingPlayDetail.vue'
import SettingDesktopLyric from './components/SettingDesktopLyric.vue'
import SettingSearch from './components/SettingSearch.vue'
import SettingList from './components/SettingList.vue'
import SettingDownload from './components/SettingDownload.vue'
import SettingSync from './components/SettingSync/index.vue'
import SettingOpenAPI from './components/SettingOpenAPI.vue'
import SettingHotKey from './components/SettingHotKey.vue'
import SettingNetwork from './components/SettingNetwork.vue'
import SettingOdc from './components/SettingOdc.vue'
import SettingBackup from './components/SettingBackup.vue'
import SettingOther from './components/SettingOther.vue'
import SettingUpdate from './components/SettingUpdate.vue'
import SettingAbout from './components/SettingAbout.vue'

export default {
  name: 'Setting',
  components: {
    SettingBasic,
    SettingPlay,
    SettingPlayDetail,
    SettingDesktopLyric,
    SettingSearch,
    SettingList,
    SettingDownload,
    SettingSync,
    SettingOpenAPI,
    SettingHotKey,
    SettingNetwork,
    SettingOdc,
    SettingBackup,
    SettingOther,
    SettingUpdate,
    SettingAbout,
  },
  setup() {
    const t = useI18n()
    const route = useRoute()
    const dom_content_ref = ref(null)

    const tocList = computed(() => [
      { id: 'SettingBasic', title: t('setting__basic') },
      { id: 'SettingPlay', title: t('setting__play') },
      { id: 'SettingPlayDetail', title: t('setting__play_detail') },
      { id: 'SettingDesktopLyric', title: t('setting__desktop_lyric') },
      { id: 'SettingSearch', title: t('setting__search') },
      { id: 'SettingList', title: t('setting__list') },
      { id: 'SettingDownload', title: t('setting__download') },
      { id: 'SettingHotKey', title: t('setting__hot_key') },
      { id: 'SettingSync', title: t('setting__sync') },
      { id: 'SettingOpenAPI', title: t('setting__open_api') },
      { id: 'SettingNetwork', title: t('setting__network') },
      { id: 'SettingOdc', title: t('setting__odc') },
      { id: 'SettingBackup', title: t('setting__backup') },
      { id: 'SettingOther', title: t('setting__other') },
      { id: 'SettingUpdate', title: t('setting__update') },
      { id: 'SettingAbout', title: t('setting__about') },
    ])

    const avtiveComponentName = ref(route.query.name && tocList.value.some(item => item.id == route.query.name)
      ? route.query.name
      : tocList.value[0].id)

    const toggleTab = id => {
      avtiveComponentName.value = id
      void nextTick(() => {
        dom_content_ref.value?.scrollTo({
          top: 0,
          behavior: 'smooth',
        })
      })
    }

    return {
      tocList,
      avtiveComponentName,
      dom_content_ref,
      toggleTab,
      qqThemeMode,
      setQqTheme,
    }
  },
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.page {
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: var(--qq-main-bg);
  padding: 0 28px;
  box-sizing: border-box;
}

.topHeader {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 0 14px;
  border-bottom: 1px solid var(--qq-border);
}

.pageTitle {
  font-size: 28px;
  font-weight: 700;
  line-height: 1.25;
  color: var(--qq-text-primary);
  margin: 0;
}

.modePills {
  display: flex;
  align-items: center;
  gap: 8px;
}

.main {
  flex: auto;
  min-height: 0;
  display: flex;
  flex-flow: row nowrap;
  gap: 20px;
  padding-top: 14px;
}

.toc {
  flex: 0 0 156px;
  overflow-y: auto;
  padding-right: 4px;
}

.tocList {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.tocH2 {
  line-height: 1.4;
  .mixin-ellipsis-1();
  font-size: 13px;
  font-weight: 500;
  color: var(--qq-text-secondary);
  padding: 9px 12px;
  border-radius: 8px;
  transition: background-color 0.15s ease, color 0.15s ease;

  &:not(.active) {
    cursor: pointer;
    &:hover {
      background-color: var(--qq-row-hover-bg);
      color: var(--qq-text-primary);
    }
  }
  &.active {
    background-color: var(--qq-nav-active-bg);
    color: var(--qq-text-primary);
    font-weight: 600;
  }
}

.setting {
  flex: auto;
  min-width: 0;
  padding: 0 6px 24px 0;
  font-size: 13.5px;
  box-sizing: border-box;
  overflow-y: auto;
  height: 100%;

  :global {
    dt {
      font-size: 18px;
      font-weight: 700;
      color: var(--qq-text-primary);
      padding: 0 0 14px;
      margin: 0 0 18px;
      border-bottom: 1px solid var(--qq-border);
      border-left: none;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    dd {
      margin: 0 0 18px;
      padding-bottom: 18px;
      border-bottom: 1px solid var(--qq-border);
      color: var(--qq-text-primary);

      &:last-of-type {
        margin-bottom: 0;
        padding-bottom: 0;
        border-bottom: none;
      }

      > div {
        padding: 0 2px;
      }
    }

    h3 {
      font-size: 14px;
      font-weight: 600;
      color: var(--qq-text-primary);
      margin: 0 0 10px;
      display: flex;
      align-items: center;
      gap: 4px;
    }

    h4 {
      color: var(--qq-text-secondary);
      font-weight: 500;
    }

    .gap-top {
      margin-top: 10px;
    }

    .gap-left {
      margin-right: 16px;
      margin-bottom: 8px;
    }

    .p {
      padding: 5px 0;
      line-height: 1.6;
      color: var(--qq-text-secondary);
      .btn {
        + .btn {
          margin-left: 10px;
        }
      }
    }

    .small {
      font-size: 13px;
      color: var(--qq-text-secondary);
    }

    .underline {
      color: var(--qq-accent-text);
      text-decoration: underline;
      text-underline-offset: 2px;
      cursor: pointer;
    }

    .help-btn {
      padding: 0;
      margin: 0 0.4em;
      border: none;
      background: none;
      color: var(--qq-accent-text);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      &:hover {
        opacity: 0.78;
      }
    }
    .help-icon {
      margin: 0 0.35em;
      color: var(--qq-text-muted);
    }
  }
}

.settingCard {
  background-color: var(--qq-surface-card);
  border: 1px solid var(--qq-border);
  border-radius: 12px;
  padding: 20px 24px;
}
</style>
