<template>
  <ul :class="[$style.list, $style[align]]" role="tablist">
    <li
      v-for="item in list"
      :key="item[itemKey]" :class="[$style.listItem, {[$style.active]: modelValue == item[itemKey]}]" tabindex="-1" role="tab"
      :aria-label="item[itemLabel]" ignore-tip :aria-selected="modelValue == item[itemKey]" @click="handleToggle(item[itemKey])"
    >
      <span :class="$style.label">{{ item[itemLabel] }}</span>
    </li>
  </ul>
</template>

<script>

export default {
  props: {
    list: {
      type: Array,
      default() {
        return []
      },
    },
    align: {
      type: String,
      default: 'left',
    },
    itemKey: {
      type: String,
      default: 'id',
    },
    itemLabel: {
      type: String,
      default: 'label',
    },
    modelValue: {
      type: [String, Number],
      default: '',
    },
  },
  emits: ['update:modelValue', 'change'],
  setup(props, { emit }) {
    const handleToggle = id => {
      if (id == props.modelValue) return
      emit('update:modelValue', id)
      emit('change', id)
    }

    return {
      handleToggle,
    }
  },
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.list {
  display: flex;
  flex-flow: row nowrap;
  font-size: 13.5px;
  gap: 24px;
  padding: 0;

  &.left {
    justify-content: flex-start;
  }
  &.center {
    justify-content: center;
  }
  &.right {
    justify-content: flex-end;
  }
}
.listItem {
  display: block;
  cursor: pointer;
  color: var(--qq-text-secondary);
  font-weight: 500;
  transition: color @transition-fast;

  &:hover {
    color: var(--qq-text-primary);
  }

  &.active {
    color: var(--qq-accent-text);
    font-weight: 600;
    cursor: default;

    >.label {
      &:after {
        opacity: 1;
        transform: translateX(-50%) scaleX(1);
      }
    }
  }
}

.label {
  display: block;
  position: relative;
  padding: 8px 0 10px;
  &:after {
    .mixin-after();
    left: 50%;
    bottom: 0;
    width: 24px;
    height: 3px;
    border-radius: 2px;
    transform: translateX(-50%) scaleX(0.4);
    opacity: 0;
    background-color: var(--qq-accent);
    transition: transform 0.18s ease, opacity 0.18s ease;
  }
}
</style>
