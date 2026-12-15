<template>
  <ul ref="dom_lists_list" class="scroll" :class="$style.boardStrip">
    <li
      v-for="(item, index) in list"
      :key="item.id"
      :class="[$style.boardPill, { [$style.active]: item.id == boardId, [$style.clicked]: rightClickItemIndex == index }]"
      :aria-label="item.name"
      @click="handleToggleList(item.id)"
      @contextmenu="handleRightClick($event, index)"
    >
      <span>{{ item.name }}</span>
    </li>
  </ul>
  <base-menu
    v-model="isShowMenu"
    :menus="menus"
    :xy="menuLocation"
    item-name="name"
    @menu-click="handleMenuClick"
  />
</template>

<script setup>
import { watch, shallowReactive, ref } from '@common/utils/vueTools'
import { getBoardsList, setBoard } from '@renderer/store/leaderboard/action'
import { boards } from '@renderer/store/leaderboard/state'
import useMenu from './useMenu'
import { useRouter, useRoute } from '@common/utils/vueRouter'

const props = defineProps({
  source: {
    type: String,
    required: true,
  },
  boardId: {
    type: [String, undefined],
    default: undefined,
  },
})

const emit = defineEmits(['show-menu'])

const router = useRouter()
const route = useRoute()

const list = shallowReactive([])
const rightClickItemIndex = ref(-1)

const handleToggleList = (id) => {
  void router.replace({
    path: route.path,
    query: {
      source: props.source,
      boardId: id,
    },
  })
}

const {
  menus,
  menuLocation,
  isShowMenu,
  showMenu,
  menuClick,
} = useMenu({ emit, list })

const handleRightClick = (event, index) => {
  rightClickItemIndex.value = index
  showMenu(event, index)
}

const handleMenuClick = (action) => {
  if (rightClickItemIndex.value < 0) return
  const index = rightClickItemIndex.value
  rightClickItemIndex.value = -1
  menuClick(action, index, props.source)
}

watch(() => props.source, async(source) => {
  if (!source) return
  let boardList = boards[source]
  if (boardList == null) setBoard(boardList = await getBoardsList(source), source)
  list.splice(0, list.length, ...boardList.list)
  if (!props.boardId && boardList.list.length) handleToggleList(boardList.list[0].id)
}, {
  immediate: true,
})

defineExpose({ hideMenu: handleMenuClick })
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.boardStrip {
  display: flex;
  flex-flow: row nowrap;
  gap: 8px;
  overflow-x: auto;
  overflow-y: hidden;
  padding-bottom: 6px;
}

.boardPill {
  flex: none;
  height: 30px;
  line-height: 30px;
  padding: 0 14px;
  border-radius: 15px;
  font-size: 12.5px;
  color: var(--qq-text-secondary);
  background-color: var(--qq-btn-bg);
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;

  &:hover {
    background-color: var(--qq-btn-hover-bg);
    color: var(--qq-text-primary);
  }

  &.active {
    background-color: var(--qq-accent-soft);
    color: var(--qq-accent-text);
    font-weight: 600;
  }

  &.clicked {
    background-color: var(--qq-btn-active-bg);
  }
}
</style>
