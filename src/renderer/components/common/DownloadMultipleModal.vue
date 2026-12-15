<template>
  <material-modal :show="show" :bg-close="bgClose" :teleport="teleport" @close="handleClose">
    <main :class="$style.main" data-testid="qq-download-multi-modal">
      <div :class="$style.header">
        <h2>{{ $t('download__multiple_tip', { len: list.length }) }}</h2>
        <p :class="$style.sub">{{ $t('download__multiple_tip2') }}</p>
      </div>
      <div :class="$style.btnList">
        <base-btn :class="$style.btn" @click="handleClick('128k')">{{ $t('download__normal') }} · 128K</base-btn>
        <base-btn :class="$style.btn" @click="handleClick('flac24bit')">最高可用音质 · 同档优选最快</base-btn>
        <base-btn :class="$style.btn" @click="handleClick('320k')">{{ $t('download__high_quality') }} · 320K</base-btn>
        <base-btn :class="$style.btn" @click="handleClick('flac')">{{ $t('download__lossless') }} · FLAC</base-btn>
      </div>
    </main>
  </material-modal>
</template>

<script>
import { createDownloadTasks } from '@renderer/store/download/action'

export default {
  props: {
    show: {
      type: Boolean,
      default: false,
    },
    bgClose: {
      type: Boolean,
      default: true,
    },
    listId: {
      type: String,
      default: '',
    },
    list: {
      type: Array,
      default() {
        return []
      },
    },
    teleport: {
      type: String,
      default: '#root',
    },
  },
  emits: ['update:show', 'confirm'],
  methods: {
    handleClick(quality) {
      void createDownloadTasks(this.list.filter(item => item.source != 'local'), quality, this.listId)
      this.handleClose()
      this.$emit('confirm')
    },
    handleClose() {
      this.$emit('update:show', false)
    },
  },
}
</script>


<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.main {
  padding: 22px 24px 20px;
  max-width: 420px;
  min-width: 320px;
  display: flex;
  flex-flow: column nowrap;
  justify-content: center;
  gap: 16px;
}

.header {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding-right: 20px;

  h2 {
    font-size: 16px;
    font-weight: 700;
    color: var(--qq-text-primary);
    line-height: 1.35;
  }
}

.sub {
  font-size: 12px;
  color: var(--qq-text-muted);
  line-height: 1.4;
}

.btnList {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.btn {
  width: 100%;
  height: 38px;
  border-radius: 10px !important;
  font-size: 13px;
  font-weight: 500;
}

</style>
