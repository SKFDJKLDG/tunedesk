<template>
  <div :class="$style.anchor" @keydown.esc="open = false">
    <LyricLanguage :settings="appSetting" @update="updateSetting" />
    <button data-testid="lyric-settings" title="歌词设置" :aria-expanded="open" @click="open = !open">Aa</button>
    <template v-if="open">
      <div :class="$style.mask" @click="open = false" />
      <section :class="$style.card">
        <strong>歌词设置</strong>
        <div><span>翻译</span><LyricLanguage :settings="appSetting" @update="updateSetting" /></div>
        <small>在线翻译仅发送纯歌词文本，不发送文件路径、元信息或标识。</small>
        <div>
          <span>字号</span>
          <button @click="size(-10)">A−</button>{{ appSetting['playDetail.style.fontSize'] }}%
          <button @click="size(10)">A+</button>
        </div>
        <div>
          <span>偏移 {{ offset / 1000 }} s</span>
          <button @click="shift(offset - 500)">−0.5</button>
          <button @click="shift(offset + 500)">+0.5</button>
          <button @click="shift(0)">重置</button>
        </div>
        <div>
          <span>显示</span>
          <button v-for="(key, label) in options" :key="key" :aria-pressed="appSetting[key]" @click="updateSetting({ [key]: !appSetting[key] })">{{ label }}</button>
        </div>
        <div>
          <span>对齐</span>
          <button v-for="(value, label) in align" :key="value" :aria-pressed="appSetting['playDetail.style.align'] === value" @click="updateSetting({ 'playDetail.style.align': value })">{{ label }}</button>
        </div>
        <div>
          <span>背景</span>
          <button :aria-pressed="!pure" @click="updateSetting({ 'playDetail.pure': false })">封面柔光</button>
          <button :aria-pressed="pure" @click="updateSetting({ 'playDetail.pure': true })">纯净深色</button>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup>
import LyricLanguage from '@common/LyricLanguage.vue'
import { computed, ref } from '@common/utils/vueTools'
import { appSetting, updateSetting } from '@renderer/store/setting'
import { lyric } from '@renderer/store/player/lyric'
import { setLyricOffset } from '@renderer/core/lyric'

const open = ref(false)
const options = { 罗马音: 'player.isShowLyricRoma', 桌面词: 'desktopLyric.enable' }
const align = { 左对齐: 'left', 居中: 'center' }
const pure = computed(() => appSetting['playDetail.pure'])
const offset = computed(() => appSetting['playDetail.offset'])
const size = delta => {
  updateSetting({ 'playDetail.style.fontSize': Math.min(200, Math.max(90, appSetting['playDetail.style.fontSize'] + delta)) })
}
const shift = value => {
  updateSetting({ 'playDetail.offset': value })
  setLyricOffset(lyric.offset + value)
}
</script>

<style lang="less" module>
.anchor {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  @media (max-width: 1000px) {
    > label { width: 76px; }
  }
  button { background: none; border: none; cursor: pointer; color: inherit; }
}
.mask { position: fixed; inset: 0; z-index: 2; }
.card {
  position: absolute;
  bottom: 42px;
  right: -72px;
  z-index: 3;
  width: 292px;
  padding: 20px;
  border-radius: 16px;
  background: #27292df7;
  box-shadow: 0 10px 42px #0005;
  color: white;
  font-size: 13px;
  strong { font-size: 16px; }
  div { display: flex; align-items: center; gap: 6px; margin-top: 14px; }
  span { margin-right: auto; opacity: .75; }
  button {
    background: #ffffff12;
    border-radius: 10px;
    padding: 6px 10px;
    &:hover { background: #ffffff24; }
    &[aria-pressed=true] { background: #16654c; }
  }
}
</style>
