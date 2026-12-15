<template>
  <div :class="[$style.container, { [$style.big]: big }]">
    <div :class="[$style.search, { [$style.active]: focus }]">
      <div :class="$style.form">
        <button type="button" :class="$style.searchIconBtn" title="搜索" @click="handleSearch">
          <slot>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
          </slot>
        </button>
        <input
          ref="dom_input"
          v-model.trim="text"
          :placeholder="placeholder || '搜索音乐'"
          @focus="handleFocus"
          @blur="handleBlur"
          @input="$emit('update:modelValue', text)"
          @change="sendEvent('change')"
          @keyup.enter="handleSearch"
          @keydown.arrow-down.arrow-up.prevent
          @keyup.arrow-down.prevent="handleKeyDown"
          @keyup.arrow-up.prevent="handleKeyUp"
          @contextmenu="handleContextMenu"
        >
        <button v-show="text" type="button" :class="$style.clearBtn" title="清空" @click="handleClearList">
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <line x1="6" y1="6" x2="18" y2="18" />
            <line x1="18" y1="6" x2="6" y2="18" />
          </svg>
        </button>
      </div>
      <div v-if="isShow && list && list.length" :class="$style.list" :style="listStyle">
        <ul ref="dom_list" @mouseleave="selectIndex = -1">
          <li
            v-for="(item, index) in list"
            :key="item"
            :class="{ [$style.select]: selectIndex === index }"
            @mouseenter="selectIndex = index"
            @mousedown.prevent="handleTemplistClick(index)"
          >
            <span>{{ item }}</span>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script>
import { clipboardReadText } from '@common/utils/electron'
import { HOTKEY_COMMON } from '@common/hotKey'
import { appSetting } from '@renderer/store/setting'

export default {
  props: {
    placeholder: {
      type: String,
      default: '搜索音乐',
    },
    list: {
      type: Array,
      default() {
        return []
      },
    },
    visibleList: {
      type: Boolean,
      default: false,
    },
    modelValue: {
      type: String,
      default: '',
    },
    big: {
      type: Boolean,
      default: false,
    },
    small: {
      type: Boolean,
      default: false,
    },
  },
  emits: ['update:modelValue', 'event'],
  data() {
    return {
      isShow: false,
      text: '',
      selectIndex: -1,
      focus: false,
      listStyle: {
        height: 0,
      },
    }
  },
  watch: {
    list() {
      if (!this.visibleList) return
      if (this.selectIndex > -1) this.selectIndex = -1
      this.$nextTick(() => {
        this.listStyle.height = (this.$refs.dom_list?.scrollHeight ?? 0) + 'px'
      })
    },
    modelValue(n) {
      this.text = n
    },
    visibleList(n) {
      n ? this.showList() : this.hideList()
    },
  },
  mounted() {
    if (appSetting['search.isFocusSearchBox']) this.handleFocusInput()
    this.handleRegisterEvent('on')
  },
  beforeUnmount() {
    this.handleRegisterEvent('off')
  },
  methods: {
    handleRegisterEvent(action) {
      let eventHub = window.key_event
      let name = action == 'on' ? 'on' : 'off'
      // eslint-disable-next-line @typescript-eslint/unbound-method
      eventHub[name](HOTKEY_COMMON.focusSearchInput.action, this.handleFocusInput)
    },
    handleFocusInput() {
      this.$refs.dom_input?.focus()
    },
    handleTemplistClick(index) {
      this.sendEvent('listClick', index)
    },
    handleFocus() {
      this.focus = true
      this.sendEvent('focus')
    },
    handleBlur() {
      setTimeout(() => {
        this.focus = false
        this.sendEvent('blur')
      }, 100)
    },
    handleSearch() {
      this.hideList()
      if (this.selectIndex < 0) {
        this.sendEvent('submit')
        return
      }
      this.sendEvent('listClick', this.selectIndex)
    },
    showList() {
      this.isShow = true
      this.$nextTick(() => {
        this.listStyle.height = (this.$refs.dom_list?.scrollHeight ?? 0) + 'px'
      })
    },
    hideList() {
      this.isShow = false
      this.listStyle.height = 0
      this.$nextTick(() => {
        this.selectIndex = -1
      })
    },
    sendEvent(action, data) {
      this.$emit('event', {
        action,
        data,
      })
    },
    handleKeyDown() {
      if (this.list.length) {
        this.selectIndex = this.selectIndex + 1 < this.list.length ? this.selectIndex + 1 : 0
      } else if (this.selectIndex > -1) {
        this.selectIndex = -1
      }
    },
    handleKeyUp() {
      if (this.list.length) {
        this.selectIndex = this.selectIndex - 1 < -1 ? this.list.length - 1 : this.selectIndex - 1
      } else if (this.selectIndex > -1) {
        this.selectIndex = -1
      }
    },
    handleContextMenu() {
      let str = clipboardReadText()
      str = str.trim().replace(/\t|\r\n|\n|\r/g, ' ').replace(/\s+/g, ' ')
      let dom_input = this.$refs.dom_input
      this.text = this.text.substring(0, dom_input.selectionStart) + str + this.text.substring(dom_input.selectionEnd, this.text.length)
      this.$emit('update:modelValue', this.text)
    },
    handleClearList() {
      this.text = ''
      this.$emit('update:modelValue', this.text)
      this.sendEvent('submit')
    },
  },
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.container {
  position: relative;
  width: clamp(200px, 28vw, 380px);
  -webkit-app-region: no-drag;
  height: 34px;
  -webkit-app-region: no-drag;
}

.big {
  width: 100%;
  max-width: 100%;
}

.search {
  position: relative;
  width: 100%;
  z-index: 20;
}

.form {
  display: flex;
  align-items: center;
  height: 34px;
  padding: 0 10px 0 12px;
  border-radius: 17px;
  background-color: var(--qq-search-bg);
  transition: background-color 0.16s ease, box-shadow 0.16s ease;

  input {
    flex: auto;
    min-width: 0;
    height: 100%;
    border: none;
    outline: none;
    background: transparent;
    color: var(--qq-text-primary);
    font-size: 13px;
    padding: 0 6px;

    &::placeholder {
      color: var(--qq-text-muted);
    }
  }
}

.active .form {
  background-color: var(--qq-search-focus-bg);
}

.searchIconBtn,
.clearBtn {
  flex: none;
  border: none;
  outline: none;
  background: transparent;
  color: var(--qq-text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 2px;
  cursor: pointer;

  &:hover {
    color: var(--qq-text-primary);
  }
}

.list {
  position: absolute;
  top: 40px;
  left: 0;
  right: 0;
  border-radius: 10px;
  background-color: var(--qq-surface-elevated);
  box-shadow: var(--qq-shadow-md);
  border: 1px solid var(--qq-border);
  overflow: hidden;
  transition: height 0.2s ease;
  font-size: 13px;

  ul {
    padding: 6px 0;
  }

  li {
    cursor: pointer;
    padding: 8px 14px;
    color: var(--qq-text-primary);
    transition: background-color 0.12s ease;
    line-height: 1.3;

    span {
      .mixin-ellipsis-1();
    }

    &.select,
    &:hover {
      background-color: var(--qq-row-hover-bg);
    }
  }
}
</style>
