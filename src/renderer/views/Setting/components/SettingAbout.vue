<template>
  <dt id="about">{{ $t('setting__about') }}</dt>
  <dd>
    <div :class="$style.hero">
      <div :class="$style.logoMark">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
          <path d="M5 14v-4" />
          <path d="M9.5 17V7" />
          <path d="M14 19V5" />
          <path d="M18.5 15V9" />
        </svg>
      </div>
      <div :class="$style.heroText">
        <h4>TuneDesk</h4>
        <p>高保真桌面端音乐播放界面 · 基于开源 LX Music 桌面端内核构建，完整保留自定义源引擎、本地下载与独立桌面歌词能力。</p>
      </div>
    </div>
  </dd>
  <dd>
    <h3>开源致谢与许可</h3>
    <div class="p small">
      本软件核心内核基于开源项目 <strong>LX Music Desktop</strong>（By 落雪无痕），完全免费且无广告。上游开源仓库：
      <span class="hover underline" :aria-label="$t('setting__click_open')" @click="openUrl('https://github.com/lyswhut/lx-music-desktop#readme')">https://github.com/lyswhut/lx-music-desktop</span>
    </div>
    <div class="p small">
      常见问题与文档参考：
      <span class="hover underline" :aria-label="$t('setting__click_open')" @click="openUrl('https://lyswhut.github.io/lx-music-doc/desktop/faq')">桌面版常见问题</span>
    </div>
    <div class="p small">
      你已签署本软件的
      <base-btn min @click="handleShowPact">许可协议</base-btn>
      ，在线协议见
      <strong class="hover underline" :aria-label="$t('setting__click_open')" @click="openUrl('https://github.com/lyswhut/lx-music-desktop#%E9%A1%B9%E7%9B%AE%E5%8D%8F%E8%AE%AE')">开源许可说明</strong>。
    </div>
  </dd>
</template>

<script>
import { isShowPact } from '@renderer/store'
import { openUrl, clipboardWriteText } from '@common/utils/electron'

export default {
  name: 'SettingAbout',
  setup() {
    const handleShowPact = () => {
      isShowPact.value = true
    }
    return {
      openUrl,
      clipboardWriteText,
      handleShowPact,
    }
  },
}
</script>

<style lang="less" module>
.hero {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  border-radius: 10px;
  background-color: var(--qq-main-bg);
  border: 1px solid var(--qq-border);
}

.logoMark {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background-color: var(--qq-accent);
  color: var(--qq-play-icon-on-accent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.heroText {
  display: flex;
  flex-direction: column;
  gap: 4px;

  h4 {
    font-size: 16px;
    font-weight: 700;
    color: var(--qq-text-primary);
    margin: 0;
  }

  p {
    font-size: 12.5px;
    line-height: 1.5;
    color: var(--qq-text-secondary);
    margin: 0;
  }
}
</style>
