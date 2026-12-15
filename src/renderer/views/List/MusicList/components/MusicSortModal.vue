<template>
  <material-modal :show="show" teleport="#view" @close="handleClose" @after-enter="$refs.input.focus()">
    <main :class="$style.main">
      <h2>{{ selectedNum > 0 ? $t('music_sort__title_multiple', { num: selectedNum }) : $t('music_sort__title', { name: musicInfo ? musicInfo.name : '' }) }}</h2>
      <base-input
        ref="input"
        v-model="sortNum"
        :class="$style.input"
        type="number"
        :placeholder="$t('music_sort__input_tip')"
        @submit="handleSubmit" @blur="verify"
      />
      <div :class="$style.footer">
        <base-btn :class="$style.btn" @click="handleSubmit">{{ $t('btn_confirm') }}</base-btn>
      </div>
    </main>
  </material-modal>
</template>

<script>
export default {
  props: {
    show: {
      type: Boolean,
      default: false,
    },
    musicInfo: {
      type: Object,
      default() {
        return {}
      },
    },
    selectedNum: {
      type: Number,
      default: 0,
    },
  },
  emits: ['update:show', 'confirm'],
  data() {
    return {
      sortNum: '',
    }
  },
  watch: {
    show(n) {
      if (n) {
        this.sortNum = ''
      }
    },
  },
  methods: {
    handleClose() {
      this.$emit('update:show', false)
    },
    verify() {
      let num = /^[1-9]\d*/.exec(this.sortNum)
      num = num ? parseInt(num[0]) : ''
      this.sortNum = num.toString()
      return num
    },
    handleSubmit() {
      let num = this.verify()
      if (this.sortNum == '') return
      this.handleClose()
      this.$emit('confirm', num)
    },
  },
}
</script>


<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.main {
  padding: 20px 24px 20px;
  max-width: 460px;
  min-width: 320px;
  display: flex;
  flex-flow: column nowrap;
  min-height: 0;
  gap: 14px;
  color: var(--qq-text-primary);

  h2 {
    font-size: 15px;
    font-weight: 700;
    color: var(--qq-text-primary);
    line-height: 1.4;
    word-break: break-all;
  }
}

.input {
  padding: 8px 12px;
}
.footer {
  margin-top: 4px;
  display: flex;
  justify-content: flex-end;
}
.btn {
  min-width: 82px;
}


</style>
