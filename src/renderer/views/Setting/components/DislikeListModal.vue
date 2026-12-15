<template lang="pug">
material-modal(:show="modelValue" teleport="#view" height="80%" width="80%" @close="$emit('update:modelValue', false)")
  main(:class="$style.main")
    h2 {{ $t('setting__dislike_list_title') }}
    div(:class="$style.content")
      textarea.scroll(v-model="rules" :class="$style.textarea" :placeholder="$t('setting__dislike_list_input_tip')")
  div(:class="$style.footer")
    div(:class="$style.tips") {{ $t('setting__dislike_list_tips') }}
    base-btn(:class="$style.btn" @click="handleSave") {{ $t('setting__dislike_list_save_btn') }}
</template>

<script>
import { watch, ref } from '@common/utils/vueTools'
import { overwirteDislikeInfo } from '@renderer/core/dislikeList'
import { dislikeInfo } from '@renderer/store/dislikeList'

export default {
  props: {
    modelValue: {
      type: Boolean,
      default: false,
    },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const rules = ref('')

    const handleSave = async() => {
      if (rules.value.trim() != dislikeInfo.rules.trim()) {
        await overwirteDislikeInfo(rules.value)
      }
      emit('update:modelValue', false)
    }

    watch(() => props.modelValue, (visible) => {
      if (!visible) return
      rules.value = dislikeInfo.rules.length ? dislikeInfo.rules + '\n' : dislikeInfo.rules
    })

    return {
      rules,
      handleSave,
    }
  },
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.main {
  flex: auto;
  display: flex;
  flex-flow: column nowrap;
  justify-content: center;
  padding: 20px 22px 0;
  color: var(--qq-text-primary);

  h2 {
    margin: 0 0 14px;
    font-size: 16px;
    font-weight: 700;
    color: var(--qq-text-primary);
    line-height: 1.3;
  }
}

.content {
  flex: auto;
  max-height: 100%;
  display: flex;
}
.textarea {
  width: 100%;
  height: 100%;
  border: 1px solid var(--qq-border);
  outline: none;
  border-radius: 10px;
  padding: 10px 12px;
  background-color: var(--qq-main-bg);
  color: var(--qq-text-primary);
  box-sizing: border-box;
  font-family: inherit;
  font-size: 13px;
  line-height: 1.6;
  resize: none;

  &:focus {
    border-color: var(--qq-accent);
  }
}

.footer {
  box-sizing: border-box;
  flex: none;
  padding: 14px 22px 18px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}
.tips {
  font-size: 12px;
  line-height: 1.4;
  color: var(--qq-text-muted);
  white-space: pre-wrap;
}
.btn {
  min-width: 88px;
}

</style>
