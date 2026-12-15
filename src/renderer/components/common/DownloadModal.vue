<template>
  <material-modal :show="show" :bg-close="bgClose" :teleport="teleport" @close="handleClose">
    <main :class="$style.main" data-testid="qq-download-modal">
      <div :class="$style.header">
        <h2>选择下载音质</h2>
        <p :class="$style.sub">{{ info.name }}<span v-if="info.singer"> - {{ info.singer }}</span></p>
      </div>
      <div :class="$style.btnList">
        <base-btn v-if="userApi.list.length" data-testid="best-download" :class="$style.btn" @click="handleClick('flac24bit')">最高可用音质 · 同档优选最快</base-btn>
        <base-btn v-for="quality in qualitys" :key="quality.type" :class="$style.btn" @click="handleClick(quality.type)">
          {{ getTypeName(quality.type) }}{{ quality.size && ` · ${quality.size.toUpperCase()}` }}
        </base-btn>
        <p v-if="!qualitys.length && !userApi.list.length" :class="$style.empty">当前音源暂无可下载音质</p>
      </div>
    </main>
  </material-modal>
</template>

<script>
import { qualityList, userApi } from '@renderer/store'
import { createDownloadTasks } from '@renderer/store/download/action'

export default {
  props: {
    show: {
      type: Boolean,
      default: false,
    },
    musicInfo: {
      type: [Object, null],
      required: true,
    },
    listId: {
      type: String,
      default: '',
    },
    bgClose: {
      type: Boolean,
      default: true,
    },
    teleport: {
      type: String,
      default: '#root',
    },
  },
  emits: ['update:show'],
  setup() {
    return {
      qualityList,
      userApi,
    }
  },
  computed: {
    info() {
      return this.musicInfo || {}
    },
    sourceQualityList() {
      return this.qualityList[this.musicInfo.source] || []
    },
    qualitys() {
      return this.info.meta?.qualitys?.filter(quality => this.checkSource(quality.type)) || []
    },
  },
  methods: {
    handleClick(quality) {
      void createDownloadTasks([this.musicInfo], quality, this.listId)
      this.handleClose()
    },
    handleClose() {
      this.$emit('update:show', false)
    },
    getTypeName(quality) {
      switch (quality) {
        case 'flac24bit':
          return this.$t('download__lossless') + ' FLAC Hires'
        case 'flac':
        case 'ape':
        case 'wav':
          return this.$t('download__lossless') + ' ' + quality.toUpperCase()
        case '320k':
          return this.$t('download__high_quality') + ' ' + quality.toUpperCase()
        case '192k':
        case '128k':
          return this.$t('download__normal') + ' ' + quality.toUpperCase()
      }
    },
    checkSource(quality) {
      return this.sourceQualityList.includes(quality)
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
    line-height: 1.3;
  }
}

.sub {
  font-size: 12.5px;
  color: var(--qq-text-muted);
  .mixin-ellipsis-1();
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

.empty {
  text-align: center;
  padding: 12px 0;
  font-size: 13px;
  color: var(--qq-text-muted);
}

</style>
