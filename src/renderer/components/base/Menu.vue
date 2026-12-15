<template>
  <teleport to="#root">
    <ul ref="dom_menu" :class="$style.list" :style="menuStyles" role="menu" data-testid="qq-context-menu" :aria-hidden="!modelValue">
      <li
        v-for="item in menus"
        v-show="!item.hide && (item.action == 'download' ? appSetting['download.enable'] : true)"
        :key="item.action"
        :class="$style.listItem"
        role="menuitem"
        :tabindex="item.disabled ? -1 : 0"
        :aria-label="item[itemName]"
        ignore-tip
        :disabled="item.disabled ? true : null"
        @keydown.enter.space.prevent="menuClick(item)"
        @click="menuClick(item)"
      >
        {{ item[itemName] }}
      </li>
    </ul>
  </teleport>
</template>

<script>
import { computed } from '@common/utils/vueTools'
import useMenuLocation from '@renderer/utils/compositions/useMenuLocation'

import { appSetting } from '@renderer/store/setting'


export default {
  name: 'MenuToolBar',
  props: {
    modelValue: {
      type: Boolean,
      required: true,
    },
    xy: {
      type: Object,
      required: true,
    },
    menus: {
      type: Array,
      default() {
        return []
      },
    },
    itemName: {
      type: String,
      default: 'name',
    },
  },
  emits: ['update:modelValue', 'menu-click'],
  setup(props, { emit }) {
    const visible = computed(() => props.modelValue)
    const location = computed(() => props.xy)

    const onHide = () => {
      emit('update:modelValue', false)
      menuClick(null)
    }

    const { dom_menu, menuStyles } = useMenuLocation({
      visible,
      location,
      onHide,
    })

    const menuClick = (item) => {
      if (item?.disabled) return
      emit('menu-click', item)
    }

    return {
      dom_menu,
      menuStyles,
      menuClick,
      appSetting,
    }
  },
}
</script>


<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.list {
  font-size: 12.5px;
  position: absolute;
  opacity: 0;
  transform: scale(0.92);
  transform-origin: 0 0 0;
  transition: .14s ease;
  transition-property: transform, opacity;
  border-radius: 10px;
  padding: 5px;
  background-color: var(--qq-surface-elevated);
  border: 1px solid var(--qq-border);
  box-shadow: var(--qq-shadow-md);
  z-index: 60;
  overflow: hidden;
}
.listItem {
  cursor: pointer;
  min-width: 118px;
  line-height: 32px;
  padding: 0 12px;
  border-radius: 6px;
  text-align: left;
  color: var(--qq-text-primary);
  outline: none;
  transition: background-color 0.14s ease, color 0.14s ease;
  box-sizing: border-box;
  .mixin-ellipsis-1();

  &:hover, &:focus-visible {
    background-color: var(--qq-row-hover-bg);
  }
  &:active {
    background-color: var(--qq-nav-active-bg);
  }

  &[disabled] {
    cursor: default;
    opacity: .4;
    &:hover {
      background: none !important;
    }
  }
}

</style>
