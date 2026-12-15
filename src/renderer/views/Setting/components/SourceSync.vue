<template>
  <section :class="$style.sync">
    <label>远程音源仓同步地址
      <input type="text" :disabled="syncing" :value="appSetting['common.syncRepo']" @change="address">
    </label>
    <div>
      <label><input type="checkbox" :disabled="syncing" :checked="appSetting['common.syncStrict']" @change="strict"> 仅保留可用</label>
      <label><input type="checkbox" :checked="appSetting['common.syncStartup']" @change="startup"> 启动自动同步</label>
      <base-btn data-testid="sync-now" :disabled="syncing || testing" @click="runSync">立即同步音源</base-btn>
    </div>
    <p role="status" data-testid="sync-progress">{{ progress }}</p>
    <p>{{ details }}</p>
  </section>
</template>

<script setup lang="ts">
import { appSetting, mergeSetting, updateSetting } from '@renderer/store/setting'
import { testing } from '@renderer/core/sourcePool'
import { syncing, progress, details, runSync } from '@renderer/core/sourceSync'

const save = (setting: Partial<LX.AppSetting>) => {
  mergeSetting(setting)
  updateSetting(setting)
}
const address = (event: Event) => { save({ 'common.syncRepo': (event.target as HTMLInputElement).value.trim() }) }
const strict = (event: Event) => { save({ 'common.syncStrict': (event.target as HTMLInputElement).checked }) }
const startup = (event: Event) => { save({ 'common.syncStartup': (event.target as HTMLInputElement).checked }) }
</script>

<style module lang="less">
.sync {
  padding: 10px 0;
  line-height: 1.7;
  > label, div { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-bottom: 8px; }
  input[type=text] { flex: 1; min-width: 210px; background: var(--qq-btn-bg); color: inherit; border-radius: 6px; padding: 7px 10px; }
  input[type=text]:focus { outline: 1px solid var(--qq-accent); }
  p { overflow-wrap: anywhere; }
}
</style>
