<template lang="pug">
material-modal(:show="modelValue" bg-close max-height="90%" teleport="#view" @close="handleClose")
  main.scroll(:class="$style.main" data-testid="qq-userapi-modal")
    h2 {{ $t('user_api__title') }}
    SourcePriority
    ul.scroll(v-if="apiList.length" :class="$style.content")
      li(v-for="(api, index) in apiList" :key="api.id" :class="[$style.listItem, {[$style.active]: appSetting['common.apiSource'] == api.id}]")
        div(:class="$style.listLeft")
          h3
            | {{ api.name }} {{ api.syncStatus || '' }}
            span(v-if="api.version") {{ /^\d/.test(api.version) ? `v${api.version}` : api.version }}
            span(v-if="api.author") {{ api.author }}
          p {{ api.description }}
          div
            base-checkbox(:id="`user_api_${api.id}`" v-model="api.allowShowUpdateAlert" :class="$style.checkbox" :label="$t('user_api__allow_show_update_alert')" @change="handleChangeAllowUpdateAlert(api, $event)")
        base-btn(:class="$style.listBtn" outline :aria-label="$t('user_api__btn_remove')" @click.stop="handleRemove(index)")
          svg(v-once version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" viewBox="0 0 212.982 212.982" space="preserve")
            use(xlink:href="#icon-delete")
    div(v-else :class="$style.content")
      div(:class="$style.noitem") {{ $t('user_api__noitem') }}
    div(:class="$style.note")
      p(:class="[$style.ruleLink]")
        | {{ $t('user_api__readme') }}
        span.hover.underline(aria-label="https://lxmusic.toside.cn/desktop/custom-source" @click="handleOpenUrl('https://lyswhut.github.io/lx-music-doc/desktop/custom-source')") FAQ
      p {{ $t('user_api__note') }}
    div(:class="$style.footer")
      base-btn(:class="$style.footerBtn" @click="isShowOnlineImportModal = true") {{ $t('user_api__btn_import_online') }}
      base-btn(:class="$style.footerBtn" @click="handleImport") {{ $t('user_api__btn_import') }}
      //- base-btn(:class="$style.footerBtn" @click="handleExport") {{ $t('user_api__btn_export') }}
    UserApiOnlineImportModal(v-model:show="isShowOnlineImportModal" @import="importUserApi")
</template>

<script>
import { importUserApi, removeUserApi, showSelectDialog, setAllowShowUserApiUpdateAlert } from '@renderer/utils/ipc'
import { readFile } from '@common/utils/nodejs'
import { openUrl } from '@common/utils/electron'
import SourcePriority from './SourcePriority.vue'
import { ordered, saveOrder } from '@renderer/core/sourcePool'
import { userApi } from '@renderer/store'
import { appSetting } from '@renderer/store/setting'
import { computed, ref } from '@common/utils/vueTools'
import { dialog } from '@renderer/plugins/Dialog'

import UserApiOnlineImportModal from './UserApiOnlineImportModal.vue'

export default {
  components: {
    SourcePriority,
    UserApiOnlineImportModal,
  },
  props: {
    modelValue: {
      type: Boolean,
      default: false,
    },
  },
  emits: ['update:modelValue'],
  setup() {
    const isShowOnlineImportModal = ref(false)
    const apiList = computed(() => userApi.list)

    return {
      userApi,
      apiList,
      appSetting,
      isShowOnlineImportModal,
    }
  },
  methods: {
    async importUserApi(script) {
      return importUserApi(script).then(({ apiList }) => {
        userApi.list = apiList
        saveOrder(ordered().map(item => item.id))
      }).catch((err) => {
        void dialog(this.$t('user_api_import__failed', { message: err.message }))
      })
    },
    handleImport() {
      if (this.userApi.list.length > 20) {
        this.$dialog({
          message: this.$t('user_api__max_tip'),
          confirmButtonText: this.$t('ok'),
        })
        return
      }
      void showSelectDialog({
        title: this.$t('user_api__import_file'),
        properties: ['openFile'],
        filters: [
          { name: 'LX API File', extensions: ['js'] },
          { name: 'All Files', extensions: ['*'] },
        ],
      }).then(async result => {
        if (result.canceled) return
        return readFile(result.filePaths[0]).then(async data => {
          return this.importUserApi(data.toString())
        })
      })
    },
    handleExport() {

    },
    async handleRemove(index) {
      const api = this.apiList[index]
      if (!api) return
      userApi.list = await removeUserApi([api.id])
      saveOrder(ordered().map(item => item.id))
    },
    handleClose() {
      this.$emit('update:modelValue', false)
    },
    handleOpenUrl(url) {
      void openUrl(url)
    },
    handleChangeAllowUpdateAlert(api, enable) {
      void setAllowShowUserApiUpdateAlert(api.id, enable)
    },
  },
}
</script>


<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.main {
  padding: 20px 22px 18px;
  max-width: min(680px, 90vw);
  max-height: 84vh;
  min-width: 460px;
  display: flex;
  flex-flow: column nowrap;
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

.name {
  color: var(--qq-accent-text);
}

.checkbox {
  margin-top: 6px;
  font-size: 12.5px;
  color: var(--qq-text-secondary);
}

.content {
  flex: auto;
  min-height: 112px;
  max-height: 360px;
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.listItem {
  display: flex;
  flex-flow: row nowrap;
  align-items: center;
  gap: 12px;
  transition: background-color 0.16s ease, border-color 0.16s ease;
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid var(--qq-border);
  background-color: var(--qq-main-bg);

  &:hover {
    background-color: var(--qq-row-hover-bg);
  }
  &.active {
    border-color: var(--qq-accent);
    background-color: var(--qq-accent-soft);
  }
  h3 {
    font-size: 14px;
    font-weight: 600;
    color: var(--qq-text-primary);
    word-break: break-all;
    span {
      font-size: 11.5px;
      font-weight: 400;
      color: var(--qq-text-muted);
      margin-left: 6px;
    }
  }
  p {
    margin-top: 4px;
    font-size: 12.5px;
    color: var(--qq-text-secondary);
    word-break: break-all;
  }
}
.noitem {
  height: 100px;
  font-size: 14px;
  color: var(--qq-text-muted);
  display: flex;
  justify-content: center;
  align-items: center;
}
.listLeft {
  flex: auto;
  min-width: 0;
  display: flex;
  flex-flow: column nowrap;
  justify-content: center;
}
.listBtn {
  flex: none;
  height: 30px;
  width: 30px;
  padding: 0;
  border-radius: 8px !important;
  display: flex;
  justify-content: center;
  align-items: center;
  svg {
    width: 15px;
    height: 15px;
  }
}
.note {
  margin-top: 14px;
  padding: 10px 12px;
  border-radius: 8px;
  background-color: var(--qq-main-bg);
  font-size: 12px;
  line-height: 1.5;
  color: var(--qq-text-muted);
  p {
    + p {
      margin-top: 4px;
    }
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
