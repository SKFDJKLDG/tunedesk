<template>
  <button
    :class="[$style.btn, {[$style.min]: min}, {[$style.outline]: outline}]"
    tabindex="0"
    :disabled="disabled"
  >
    <slot />
  </button>
</template>

<script>
export default {
  props: {
    min: {
      type: Boolean,
    },
    outline: {
      type: Boolean,
      default: false,
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  },
}
</script>


<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 16px;
  cursor: pointer;
  padding: 7px 16px;
  color: var(--qq-text-primary);
  outline: none;
  transition: background-color 0.16s ease, color 0.16s ease;
  background-color: var(--qq-btn-bg);
  font-size: 13px;
  font-weight: 500;
  &[disabled] {
    opacity: .42;
    cursor: default;
  }

  &.outline {
    background-color: transparent;
    border: 1px solid var(--qq-border-strong);
  }

  &:hover:not([disabled]) {
    background-color: var(--qq-btn-hover-bg);
  }
  &:active:not([disabled]) {
    background-color: var(--qq-btn-active-bg);
  }
}

.min {
  padding: 5px 12px;
  font-size: 12.5px;
}

</style>
