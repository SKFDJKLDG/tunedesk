<template>
  <section :class="$style.pool">
    <div>测速曲目：{{ preview() }}</div>
    <div>
      <base-btn data-testid="speed-test" :disabled="syncing || testing || !list.some(api => enabled(api.id))" @click="benchmark">{{ testing ? '测速中…' : '一键测速并按速度排序' }}</base-btn>
      <label>优选模式
        <base-selection data-testid="source-lanes" :list="lanes" item-key="id" item-name="label" :model-value="appSetting['common.sourceConcurrency']" @update:model-value="updateSetting({ 'common.sourceConcurrency': $event })" />
      </label>
      <label>单源超时
        <base-selection data-testid="source-timeout" :list="timeouts" item-key="id" item-name="label" :model-value="appSetting['common.sourceTimeout']" @update:model-value="updateSetting({ 'common.sourceTimeout': $event })" />
      </label>
    </div>
    <label><input type="checkbox" :checked="appSetting['common.bestQuality']" @change="best"> 自动优选最高音质，同档下载速度优先</label>
    <div v-if="tested">
      本次测速曲目：{{ tested }}
      <base-btn data-testid="only-passed" :disabled="testing || syncing || !list.some(api => results[api.id]?.score)" @click="onlyPassed">仅启用本次测通源</base-btn>
    </div>
    <div v-for="(api, i) in list" :key="api.id" data-testid="source-row">
      <input type="checkbox" :checked="enabled(api.id)" :disabled="testing" :aria-label="api.name" @change="toggle(api.id)">
      <small v-if="api.syncStatus" :class="api.syncStatus === '可用' ? $style.good : $style.tag">{{ api.syncStatus }}</small>
      <span>{{ i + 1 }}. {{ api.name }}</span>
      <small v-if="results[api.id]" :class="{ [$style.bad]: !['测速中', '可用', '已采样'].includes(results[api.id].status) }">
        {{ results[api.id].platform }} · {{ results[api.id].status }}
        <template v-if="results[api.id].score"> · {{ results[api.id].score?.estimated ? '估计 ' : '' }}{{ results[api.id].score?.quality }} · {{ results[api.id].score?.speed }} KiB/s · 首包</template>
        {{ results[api.id].ms }} ms
      </small>
      <small v-else>未测</small>
      <button :disabled="testing || !i" title="上移" @click="move(i, -1)">↑</button>
      <button :disabled="testing || i === list.length - 1" title="下移" @click="move(i, 1)">↓</button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from '@common/utils/vueTools'
import { appSetting, updateSetting } from '@renderer/store/setting'
import { syncing } from '@renderer/core/sourceSync'
import { benchmark, preview, tested, onlyPassed } from '@renderer/core/sourceBenchmark'
import { enabled, ordered, results, saveOrder, testing } from '@renderer/core/sourcePool'

const list = computed(ordered)
const ids = () => list.value.map(item => item.id)
const move = (i: number, delta: number) => {
  const order = ids()
  order.splice(i + delta, 0, ...order.splice(i, 1))
  saveOrder(order)
}
const toggle = (id: string) => {
  const disabled = appSetting['common.disabledSources']
  saveOrder(ids(), enabled(id) ? [...disabled, id] : disabled.filter(item => item !== id))
}
const lanes = [1, 3, 4, 6, 8, 12, 0].map(id => ({ id, label: id === 1 ? '顺序' : id ? id + ' 路' : '全部（最多 20 路）' }))
const timeouts = [3, 5, 8, 10, 15].map(id => ({ id, label: id + ' 秒' }))
const best = (event: Event) => {
  updateSetting({ 'common.bestQuality': (event.target as HTMLInputElement).checked })
}
</script>

<style module lang="less">
.pool {
  min-height: 0;
  position: relative;
  :global(.selection-list) { scrollbar-width: thin; max-height: 220px; }
  flex-shrink: 0;
  > div { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 5px 0; }
  > div > span { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  > div[data-testid]:hover { background: var(--qq-row-hover-bg); border-radius: 8px; }
  label { display: inline-flex; align-items: center; gap: 8px; --selection-width: 9rem; }
  button { color: inherit; background: var(--qq-btn-bg); border-radius: 5px; padding: 5px 9px; cursor: pointer; }
  button:disabled { opacity: .35; }
}
.tag, .good { background: var(--qq-btn-bg); padding: 3px 7px; border-radius: 6px; }
.good { color: var(--qq-accent); }
.bad { color: #e04c52; }
</style>
