<template lang="pug">
material-modal(:show="modelValue" teleport="#view" @close="handleCloseModal" @after-enter="$refs.dom_input.focus()")
  main(:class="$style.main" data-testid="qq-play-timeout-modal")
    h2 {{ $t('play_timeout') }}
    div(:class="$style.content")
      div(:class="[$style.row, $style.inputGroup]")
        base-input(ref="dom_input" v-model="time" :class="$style.input" type="number")
        p(:class="$style.inputLabel") {{ $t('play_timeout_unit') }}
      div(:class="$style.row")
        base-checkbox(id="play_timeout_end" :model-value="appSetting['player.waitPlayEndStop']" :label="$t('play_timeout_end')" @update:model-value="updateSetting({'player.waitPlayEndStop': $event})")
      div(:class="[$style.row, $style.tip, { [$style.show]: !!timeLabel }]")
        p {{ $t('play_timeout_tip', { time: timeLabel }) }}
    div(:class="$style.footer")
      base-btn(:class="$style.footerBtn" @click="handleCancel") {{ $t(timeLabel ? 'play_timeout_stop' : 'play_timeout_close') }}
      base-btn(:class="$style.footerBtn" @click="handleConfirm") {{ $t(timeLabel ? 'play_timeout_update' : 'play_timeout_confirm') }}
</template>

<script>
import { useTimeout, startTimeoutStop, stopTimeoutStop } from '@renderer/core/player/timeoutStop'
import { ref } from '@common/utils/vueTools'
import { appSetting, updateSetting } from '@renderer/store/setting'

const MAX_MIN = 1440

const rxp = /([1-9]\d*)/

export default {
  props: {
    modelValue: {
      type: Boolean,
      default: false,
    },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const { timeLabel } = useTimeout()
    const time = ref(appSetting['player.waitPlayEndStopTime'])

    const handleCloseModal = () => {
      emit('update:modelValue', false)
    }
    const handleCancel = () => {
      if (timeLabel.value) {
        stopTimeoutStop()
      }
      handleCloseModal()
    }
    const verify = () => {
      const orgText = time.value
      let text = time.value

      if (rxp.test(text)) {
        text = RegExp.$1
        if (parseInt(text) > MAX_MIN) {
          text = MAX_MIN
        }
      } else {
        text = ''
      }
      time.value = text
      return text && orgText == text ? parseInt(text) : ''
    }
    const handleConfirm = () => {
      let time = verify()
      if (time == '') return
      if (appSetting['player.waitPlayEndStopTime'] != time) updateSetting({ 'player.waitPlayEndStopTime': time })
      startTimeoutStop(time * 60)
      handleCloseModal()
    }
    return {
      appSetting,
      updateSetting,
      timeLabel,
      time,
      handleCloseModal,
      handleCancel,
      handleConfirm,
    }
  },
}
</script>


<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.main {
  padding: 20px 24px 20px;
  max-width: 440px;
  min-width: 340px;
  display: flex;
  flex-flow: column nowrap;
  justify-content: center;
  min-height: 0;
  color: var(--qq-text-primary);

  h2 {
    font-size: 16px;
    font-weight: 700;
    color: var(--qq-text-primary);
    line-height: 1.3;
    text-align: left;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--qq-border);
  }
}
.content {
  padding-top: 14px;
  font-size: 13.5px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.row {
  padding-top: 2px;
}
.inputGroup {
  display: flex;
  align-items: center;
}
.input {
  flex: auto;
}
.inputLabel {
  flex: none;
  margin-left: 10px;
  color: var(--qq-text-secondary);
}
.tip {
  visibility: hidden;
  font-size: 12px;
  color: var(--qq-accent-text);

  &.show {
    visibility: visible;
  }
}
.footer {
  margin-top: 16px;
  display: flex;
  flex-flow: row nowrap;
  gap: 10px;
}
.footerBtn {
  flex: 1;
  height: 36px;
  line-height: 36px;
  padding: 0 12px !important;
  border-radius: 18px !important;
  .mixin-ellipsis-1();
}
.ruleLink {
  .mixin-ellipsis-1();
}

</style>
