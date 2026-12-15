<template>
  <transition enter-active-class="animated-fast fadeIn" leave-active-class="animated-fast fadeOut">
    <div v-show="props.visible" :class="$style.noitem">
      <div v-if="appSetting['search.isShowHotSearch'] || (appSetting['search.isShowHistorySearch'] && historyList.length)" class="scroll" :class="$style.noitemListContainer">
        <dl v-if="appSetting['search.isShowHotSearch']" :class="[$style.noitemList, $style.noitemHotSearchList]">
          <dt :class="$style.noitemListTitle">{{ $t('search__hot_search') }}</dt>
          <dd v-for="(item, index) in hotSearchList" :key="index" :class="$style.noitemListItem" @click="handleSearch(item)">{{ item }}</dd>
        </dl>
        <dl v-if="appSetting['search.isShowHistorySearch'] && historyList.length" :class="$style.noitemList">
          <dt :class="$style.noitemListTitle">
            <span>{{ $t('history_search') }}</span>
            <button type="button" :class="$style.historyClearBtn" :title="$t('history_clear')" @click="clearHistoryList">
              清空
            </button>
          </dt>
          <dd
            v-for="(item, index) in historyList"
            :key="index + item"
            :class="$style.noitemListItem"
            :aria-label="$t('history_remove')"
            @contextmenu="removeHistoryWord(index)"
            @click="handleSearch(item)"
          >
            {{ item }}
          </dd>
        </dl>
      </div>
      <div v-else :class="$style.noitem_label">
        <p>{{ $t('search__welcome') }}</p>
      </div>
    </div>
  </transition>
</template>

<script setup>
import { watch, shallowRef } from '@common/utils/vueTools'
import { historyList } from '@renderer/store/search/state'
import { getHistoryList, removeHistoryWord, clearHistoryList } from '@renderer/store/search/action'
import { getList } from '@renderer/store/hotSearch'
import { appSetting } from '@renderer/store/setting'
import { useRouter } from '@common/utils/vueRouter'

const props = defineProps({
  visible: Boolean,
  source: {
    type: String,
    required: true,
  },
})

const hotSearchList = shallowRef([])

if (appSetting['search.isShowHotSearch']) {
  watch(() => props.visible, (visible) => {
    if (!visible) return
    void getList(props.source).then(list => {
      hotSearchList.value = list
    })
  }, {
    immediate: true,
  })

  watch(() => props.source, (source) => {
    if (!props.visible) return
    void getList(source).then(list => {
      if (source != props.source) return
      hotSearchList.value = list
    })
  })
}

if (appSetting['search.isShowHistorySearch']) {
  void getHistoryList()
}

const router = useRouter()
const handleSearch = (text) => {
  void router.replace({
    path: '/search',
    query: {
      text,
    },
  })
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.noitem {
  position: absolute;
  inset: 0;
  overflow: hidden;
  display: flex;
  flex-flow: column nowrap;
}

.noitemListContainer {
  padding: 20px 28px;
  flex: auto;
  min-height: 0;
}

.noitemList {
  + .noitemList {
    margin-top: 24px;
  }
}

.noitemHotSearchList {
  min-height: 96px;
}

.noitemListTitle {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--qq-text-primary);
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 12px;
}

.noitemListItem {
  display: inline-block;
  margin: 0 8px 8px 0;
  background-color: var(--qq-btn-bg);
  padding: 6px 14px;
  border-radius: 16px;
  transition: background-color 0.15s ease, color 0.15s ease;
  cursor: pointer;
  color: var(--qq-text-primary);
  .mixin-ellipsis-1();
  max-width: 180px;
  font-size: 13px;

  &:hover {
    background-color: var(--qq-btn-hover-bg);
    color: var(--qq-accent-text);
  }
}

.historyClearBtn {
  border: none;
  background: transparent;
  color: var(--qq-text-muted);
  font-size: 12px;
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 4px;

  &:hover {
    color: var(--qq-text-primary);
    background-color: var(--qq-btn-bg);
  }
}

.noitem_label {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;

  p {
    font-size: 16px;
    color: var(--qq-text-muted);
    text-align: center;
  }
}
</style>
