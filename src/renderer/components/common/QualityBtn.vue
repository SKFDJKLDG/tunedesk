<template>
  <div ref="dom_btn" :class="$style.wrapper">
    <button
      type="button"
      :class="[$style.triggerBtn, $style[activeOption.cls], { [$style.darkSurface]: darkSurface, [$style.open]: visible }]"
      :title="`播放音质：${activeOption.badge}（点击切换）`"
      data-testid="qq-quality-btn"
      @click.stop="togglePopup"
    >
      <span>{{ activeOption.badge }}</span>
      <svg viewBox="0 0 12 12" width="9" height="9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="3 7.5 6 4.5 9 7.5" />
      </svg>
    </button>

    <base-popup v-model:visible="visible" :btn-el="dom_btn">
      <div :class="$style.panel" data-testid="qq-quality-popover" @click.stop>
        <div :class="$style.panelHeader">
          <span :class="$style.panelTitle">音质偏好</span>
          <span :class="$style.panelSub">{{ headerHint }}</span>
        </div>

        <div :class="$style.optionList">
          <button
            v-for="item in qualityOptions"
            :key="item.key"
            type="button"
            :class="[$style.optionRow, { [$style.optionActive]: selectedQuality === item.key }]"
            :data-testid="`qq-quality-option-${item.key}`"
            @click="handleSelectQuality(item.key)"
          >
            <div :class="$style.optionLeft">
              <div :class="$style.optionTitleLine">
                <span :class="[$style.miniTag, $style[item.cls]]">{{ item.badge }}</span>
                <span :class="$style.optionTitle">{{ item.title }}</span>
              </div>
              <span :class="$style.optionDesc">{{ item.desc }}</span>
            </div>

            <div :class="$style.optionRight">
              <span :class="[$style.availTag, item.available ? $style.availOk : $style.availFallback]">
                {{ item.statusText }}
              </span>
              <svg
                v-if="selectedQuality === item.key"
                :class="$style.checkIcon"
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                stroke-width="2.4"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
          </button>
        </div>

        <div :class="$style.panelFooter">
          {{ footerHint }}
        </div>
      </div>
    </base-popup>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from '@common/utils/vueTools'
import { playingQuality } from '@renderer/core/sourcePool'
import { qualityDisplay } from '@renderer/core/qualityDisplay'
import { playTarget } from '@renderer/core/sourcePolicy'
import { appSetting, updateSetting } from '@renderer/store/setting'
import { playMusicInfo } from '@renderer/store/player/state'
import { getCurrentTime } from '@renderer/plugins/player'
import { reloadCurrentMusicQuality } from '@renderer/core/player/action'

defineProps<{
  darkSurface?: boolean
}>()

interface QualityMeta {
  key: LX.Quality
  badge: string
  title: string
  desc: string
  cls: 'hires' | 'sq' | 'hq' | 'std'
}

const QUALITY_LIST: QualityMeta[] = [
  { key: 'flac24bit', badge: 'Hi-Res', title: '自动最高', desc: '最高 Hi-Res，逐档向下匹配', cls: 'hires' },
  { key: 'flac', badge: 'SQ', title: 'SQ 无损品质', desc: 'FLAC CD 级无损音质', cls: 'sq' },
  { key: '320k', badge: 'HQ', title: 'HQ 高品质', desc: '320kbps 高清流畅音质', cls: 'hq' },
  { key: '128k', badge: '标准', title: '标准品质', desc: '128kbps 稳定省流播放', cls: 'std' },
]

const visible = ref(false)
const dom_btn = ref<HTMLElement | null>(null)
const selectedQuality = computed(() => playTarget(appSetting['common.bestQuality'], appSetting['player.playQuality']))
const display = computed(() => qualityDisplay(playingQuality.value, selectedQuality.value))
const activeOption = computed(() => ({
  badge: display.value.badge,
  cls: playingQuality.value?.unknownRate ? 'std' : QUALITY_LIST.find(item => item.key === playingQuality.value?.quality)?.cls ?? 'std',
}))

const currentOnlineInfo = computed<LX.Music.MusicInfoOnline | null>(() => {
  const m = playMusicInfo.musicInfo
  if (!m) return null
  const info = 'progress' in m ? m.metadata.musicInfo : m
  if (info.source === 'local') return null
  return info
})

const qualityOptions = computed(() => QUALITY_LIST.map(item => ({
  ...item,
  available: selectedQuality.value === item.key,
  statusText: item.key === 'flac24bit' ? '自动' : '上限',
})))

const headerHint = computed(() => {
  const meta = currentOnlineInfo.value?.meta._qualitys
  const highest = QUALITY_LIST.find(item => meta?.[item.key])
  return highest ? '歌曲标注最高 ' + highest.badge : '歌曲标注未知'
})

const footerHint = computed(() => display.value.message)

const togglePopup = () => {
  visible.value = !visible.value
}

const handleDocumentClick = (evt: MouseEvent) => {
  if (!visible.value) return
  if (dom_btn.value && evt.target instanceof Node && dom_btn.value.contains(evt.target)) return
  visible.value = false
}

document.addEventListener('click', handleDocumentClick)
onBeforeUnmount(() => {
  document.removeEventListener('click', handleDocumentClick)
})

const handleSelectQuality = (key: LX.Quality) => {
  const prev = selectedQuality.value
  updateSetting({ 'player.playQuality': key, 'common.bestQuality': key === 'flac24bit' })
  visible.value = false
  if (prev !== key && currentOnlineInfo.value) reloadCurrentMusicQuality(getCurrentTime(), key)
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.wrapper {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.triggerBtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  height: 22px;
  padding: 0 7px;
  border-radius: 5px;
  background-color: transparent;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.25px;
  cursor: pointer;
  user-select: none;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, transform 0.12s ease;

  &:active {
    transform: scale(0.96);
  }

  &.hires {
    color: var(--qq-badge-sq);
    border: 1px solid var(--qq-badge-sq);

    &:hover,
    &.open {
      background-color: rgba(212, 146, 30, 0.12);
    }
  }

  &.sq {
    color: var(--qq-badge-sq);
    border: 1px solid var(--qq-badge-sq);

    &:hover,
    &.open {
      background-color: rgba(212, 146, 30, 0.12);
    }
  }

  &.hq {
    color: var(--qq-badge-hq);
    border: 1px solid var(--qq-badge-hq);

    &:hover,
    &.open {
      background-color: var(--qq-accent-soft);
    }
  }

  &.std {
    color: var(--qq-text-secondary);
    border: 1px solid var(--qq-border-strong);

    &:hover,
    &.open {
      background-color: var(--qq-btn-bg);
      color: var(--qq-text-primary);
    }
  }

  &.darkSurface.std {
    color: rgba(255, 255, 255, 0.88);
    border-color: rgba(255, 255, 255, 0.4);

    &:hover,
    &.open {
      background-color: rgba(255, 255, 255, 0.14);
      border-color: rgba(255, 255, 255, 0.72);
    }
  }
}

.panel {
  width: min(268px, 88vw);
  max-height: 75vh;
  overflow: auto;
  padding: 4px 2px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: var(--qq-text-primary);
}

.panelHeader {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 6px 4px;
  border-bottom: 1px solid var(--qq-border);
}

.panelTitle {
  font-size: 13px;
  font-weight: 700;
  color: var(--qq-text-primary);
}

.panelSub {
  font-size: 11px;
  color: var(--qq-text-muted);
}

.optionList {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.optionRow {
  width: 100%;
  border: none;
  border-radius: 8px;
  background: transparent;
  padding: 8px 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  cursor: pointer;
  text-align: left;
  transition: background-color 0.14s ease;

  &:hover {
    background-color: var(--qq-row-hover-bg);
  }
}

.optionActive {
  background-color: var(--qq-accent-soft);

  &:hover {
    background-color: var(--qq-accent-soft);
  }
}

.optionLeft {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.optionTitleLine {
  display: flex;
  align-items: center;
  gap: 6px;
}

.miniTag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 16px;
  padding: 0 5px;
  border-radius: 3px;
  font-size: 10px;
  font-weight: 700;
  line-height: 1;

  &.hires,
  &.sq {
    color: var(--qq-badge-sq);
    border: 1px solid var(--qq-badge-sq);
  }

  &.hq {
    color: var(--qq-badge-hq);
    border: 1px solid var(--qq-badge-hq);
  }

  &.std {
    color: var(--qq-text-secondary);
    border: 1px solid var(--qq-border-strong);
  }
}

.optionTitle {
  font-size: 13px;
  font-weight: 600;
  color: var(--qq-text-primary);
}

.optionDesc {
  font-size: 11px;
  color: var(--qq-text-muted);
}

.optionRight {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: none;
}

.availTag {
  font-size: 10.5px;
  padding: 1px 6px;
  border-radius: 99px;
}

.availOk {
  color: var(--qq-accent-text);
  background-color: var(--qq-accent-soft);
}

.availFallback {
  color: var(--qq-text-muted);
  background-color: var(--qq-btn-bg);
}

.checkIcon {
  color: var(--qq-accent);
  flex: none;
}

.panelFooter {
  padding: 4px 6px 0;
  border-top: 1px solid var(--qq-border);
  font-size: 11px;
  line-height: 1.45;
  color: var(--qq-text-muted);
}
</style>
