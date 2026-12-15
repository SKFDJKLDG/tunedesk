<template>
  <material-modal :show="props.modelValue" teleport="#view" width="60%" @close="emit('update:model-value', $event)" @after-enter="$refs.input.focus()">
    <main class="scroll" :class="$style.main" data-testid="qq-open-list-modal">
      <h2>{{ $t('songlist__import_input_title') }}</h2>
      <div :class="$style.inputContent">
        <base-selection v-model="source" :class="$style.select" :list="props.sourceList" item-key="id" item-name="name" />
        <base-input
          ref="input"
          v-model.trim="text"
          :class="$style.input"
          :placeholder="$t('songlist__import_input_tip')"
          @submit="handleSubmit"
        />
      </div>
      <div :class="$style.footer">
        <div :class="$style.tips">
          <ul>
            <li>{{ $t('songlist__import_input_tip_1') }}</li>
            <li>{{ $t('songlist__import_input_tip_2') }}</li>
            <li>{{ $t('songlist__import_input_tip_3') }}</li>
            <li>
              {{ $t('songlist__import_input_tip_4') }}
              <span
                class="hover underline"
                aria-label="https://lyswhut.github.io/lx-music-doc/desktop/faq/cannot-open-songlist"
                @click="openUrl('https://lyswhut.github.io/lx-music-doc/desktop/faq/cannot-open-songlist')"
              >FAQ</span>
            </li>
          </ul>
        </div>
        <base-btn :class="$style.btn" @click="handleSubmit">{{ $t('songlist__import_input_btn_confirm') }}</base-btn>
      </div>
    </main>
  </material-modal>
</template>

<script setup>
import { openSongListInputInfo } from '@renderer/store/songList/state'
import { setOpenSongListInputInfo } from '@renderer/store/songList/action'
import { ref, watch } from '@common/utils/vueTools'
import { useRoute, useRouter } from '@common/utils/vueRouter'
import { openUrl } from '@common/utils/electron'

const props = defineProps({
  modelValue: Boolean,
  sourceList: {
    type: Array,
    required: true,
  },
})

const emit = defineEmits(['update:model-value'])

const router = useRouter()
const route = useRoute()
const text = ref('')
const source = ref('')

watch(() => props.modelValue, (visible) => {
  if (!visible) return
  source.value = openSongListInputInfo.source || route.query.source
  // text.value = openSongListInputInfo.text
})

const handleSubmit = () => {
  if (!text.value.length) return
  setOpenSongListInputInfo(text.value, source.value)
  void router.push({
    path: '/songList/detail',
    query: {
      source: source.value,
      id: text.value,
      refresh: 'true',
    },
  })
}

</script>


<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.main {
  padding: 20px 24px 20px;
  display: flex;
  flex-flow: column nowrap;
  min-height: 0;
  gap: 14px;
  color: var(--qq-text-primary);

  h2 {
    font-size: 16px;
    font-weight: 700;
    color: var(--qq-text-primary);
    line-height: 1.3;
    word-break: break-all;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--qq-border);
  }
}
.inputContent {
  display: flex;
  flex-flow: row nowrap;
  gap: 8px;
}
.select {
  width: auto;
  min-width: 112px;
}
.input {
  flex: auto;
  padding: 8px 12px;
  color: var(--qq-text-primary);
}
.footer {
  margin-top: 8px;
  display: flex;
  flex-flow: row nowrap;
  align-items: flex-end;
  gap: 16px;
}

.tips {
  flex: auto;
  font-size: 12px;
  color: var(--qq-text-muted);
  line-height: 1.6;
  ul {
    list-style: decimal;
    padding-left: 16px;
  }
}

.btn {
  min-width: 90px;
  background-color: var(--qq-accent) !important;
  color: var(--qq-play-icon-on-accent) !important;
  font-weight: 600;
}


</style>
