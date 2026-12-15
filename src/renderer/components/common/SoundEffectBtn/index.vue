<template>
  <button type="button" :class="$style.btn" aria-label="音效" :title="bypass ? '音效 · 原生直出' : '音效'" data-testid="qq-sound-effect-btn" @click="visible = true">
    <svg width="18" height="18" viewBox="0 0 24 24" :fill="eq.enabled && !bypass ? '#1ecc94' : 'currentColor'">
      <use xlink:href="#icon-tune-variant" />
    </svg>
  </button>
  <material-modal :show="visible" bg-close :close-btn="false" max-width="630px" :teleport="teleport" @close="visible = false">
    <main :class="$style.panel" data-testid="qq-sound-effect-modal">
      <header>
        <h2>音效</h2>
        <button data-testid="eq-power" :aria-pressed="eq.enabled" @click="eq.enabled = !eq.enabled">{{ eq.enabled ? '已开启' : '已关闭' }}</button>
        <button @click="reset">重置</button>
        <button aria-label="关闭音效面板" @click="visible = false">×</button>
      </header>
      <nav>
        <button v-for="name in names" :key="name" :aria-pressed="eq.name === name" @click="select(name)">{{ name }}</button>
      </nav>
      <div :class="$style.bands">
        <label v-for="(hz, i) in freqs" :key="hz">
          {{ gains[i] > 0 ? '+' : '' }}{{ gains[i] }}
          <input type="range" min="-12" max="12" :aria-label="hz + ' Hz'" :value="gains[i]" @input="adjust(i, $event.target.valueAsNumber)">
          {{ hz >= 1000 ? hz / 1000 + 'k' : hz }}
        </label>
      </div>
      <footer>
        <button :aria-pressed="eq.bass" @click="eq.bass = !eq.bass">低音增强</button>
        <button :aria-pressed="eq.surround" @click="eq.surround = !eq.surround">环绕</button>
        <span>±12 dB · Hz</span>
      </footer>
      <p v-if="bypass">当前音源无法确认可采集，已原生直出。音效将在支持的音源上生效。</p>
      <details :class="$style.advanced">
        <summary>高级音效</summary>
        <AudioConvolution />
        <AudioPanner />
        <PitchShifter />
      </details>
    </main>
  </material-modal>
</template>

<script setup>
import { ref, computed } from '@common/utils/vueTools'
import { eq, freqs, bypass } from '@renderer/plugins/player'
import AudioConvolution from './AudioConvolution.vue'
import AudioPanner from './AudioPanner.vue'
import PitchShifter from './PitchShifter.vue'
import { presets, initialEQ } from '@renderer/plugins/player/equalizer'

defineProps({ teleport: { type: String, default: '#root' } })
const visible = ref(false)
const names = [...Object.keys(presets), '自定义']
const gains = computed(() => eq.name === '自定义' ? eq.custom : presets[eq.name])
const reset = () => {
  Object.assign(eq, initialEQ())
}
const select = name => {
  eq.name = name
  eq.enabled = name !== '原声'
  if (!eq.enabled) eq.bass = eq.surround = false
}
const adjust = (index, value) => {
  if (eq.name !== '自定义') eq.custom = [...gains.value]
  eq.custom[index] = value
  select('自定义')
}
</script>

<style lang="less" module>
.btn {
  width: 26px;
  height: 26px;
  display: grid;
  place-items: center;
  cursor: pointer;
  color: inherit;
  background: none;
  border: 0;
  &:hover { color: #1ecc94; }
}
.panel {
  padding: 22px 26px;
  color: var(--qq-text-primary);
  background: var(--qq-surface-elevated);
  font-size: 13px;
  header, nav, footer { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  header { margin-bottom: 16px; }
  h2 { font-size: 19px; margin-right: auto; }
  button {
    border: 0;
    border-radius: 16px;
    color: inherit;
    background: var(--qq-btn-bg);
    padding: 6px 13px;
    cursor: pointer;
    &:hover { background: var(--qq-btn-hover-bg); }
    &[aria-pressed=true] { background: #1ecc94; color: #082e23; }
  }
  span, p { color: var(--qq-text-secondary); margin-left: auto; }
  p { margin-top: 14px; }
}
.advanced {
  margin-top: 16px;
  summary { cursor: pointer; color: var(--qq-text-secondary); }
  > div { margin-top: 12px; }
}
.bands {
  display: flex;
  justify-content: space-around;
  padding: 20px 0;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  label { display: grid; justify-items: center; gap: 9px; }
  input {
    appearance: auto;
    writing-mode: vertical-lr;
    direction: rtl;
    height: min(22vh, 158px);
    width: 20px;
    accent-color: #1ecc94;
    cursor: pointer;
  }
}
</style>
