<template>
  <label :class="$style.language" :title="notice" @mousedown.stop @touchstart.stop>
    <select data-testid="lyric-language" aria-label="歌词翻译" :value="language(settings)" @change="change">
      <option v-for="(label, key) in languages" :key="key" :value="key">{{ label }}{{ ['off', 'platform'].includes(key) ? '' : ' · 在线' }}</option>
    </select>
    <span v-if="translationStatus" role="status">{{ translationStatus }}</span>
  </label>
</template>

<script setup>
import { language, languages, translationStatus } from './lyricLanguage'

defineProps({ settings: { type: Object, required: true } })
const emit = defineEmits(['update'])
const notice = '在线翻译仅发送纯歌词文本，不发送文件路径、元信息或标识。'
const change = event => {
  const value = event.target.value
  emit('update', { 'player.isShowLyricTranslation': value !== 'off', 'player.lyricLanguage': value === 'off' ? '' : value })
}
</script>

<style module>
.language {
  position: relative;
  max-width: 100%;
  display: inline-flex;
  align-items: center;
  font-size: 12px;
  gap: 4px;
}
.language span {
  position: absolute;
  right: 0;
  top: var(--translation-status-top, -15px);
  white-space: nowrap;
  font-size: 11px;
}
.language select {
  cursor: pointer;
  color: inherit;
  background: transparent;
  padding: 4px;
  max-width: 100%;
  border-radius: 6px;
  border: 1px solid #8888;
}
.language option {
  color: #222;
  background: white;
}
</style>
