<template>
  <div :class="[$style.tagList, {[$style.active]: popupVisible}]">
    <div ref="dom_btn" :class="$style.label" data-testid="qq-taglist-btn" @click.stop="handleShow">
      <span>{{ tagName }}</span>
      <div :class="$style.icon">
        <svg version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" height="100%" viewBox="0 0 451.847 451.847" space="preserve">
          <use xlink:href="#icon-down" />
        </svg>
      </div>
    </div>
    <div :class="$style.popup" :style="popupStyle" :aria-hidden="!popupVisible" data-testid="qq-taglist-popup" @click.stop>
      <div :class="$style.list" class="scroll">
        <div :class="[$style.tag, { [$style.tagActive]: !props.tagId }]" data-testid="qq-taglist-item" @click="handleToggleTag('')">{{ $t('default') }}</div>
        <dl v-for="tagInfo in list" :key="tagInfo.name">
          <dt :class="$style.type">{{ tagInfo.name }}</dt>
          <dd v-for="tag in tagInfo.list" :key="tag.id" :class="[$style.tag, { [$style.tagActive]: props.tagId == tag.id }]" data-testid="qq-taglist-item" @click="handleToggleTag(tag.id)">{{ tag.name }}</dd>
        </dl>
      </div>
    </div>
  </div>
</template>

<script setup>
import { watch, shallowReactive, ref, onMounted, onBeforeUnmount, computed, reactive } from '@common/utils/vueTools'
import { setTags, getTags } from '@renderer/store/songList/action'
import { tags } from '@renderer/store/songList/state'
import { useRouter, useRoute } from '@common/utils/vueRouter'
import { useI18n } from '@renderer/plugins/i18n'

const props = defineProps({
  source: {
    type: String,
    required: true,
  },
  tagId: {
    type: String,
    required: true,
  },
  sortId: {
    type: [String, undefined],
    default: undefined,
  },
})

const router = useRouter()
const route = useRoute()
const t = useI18n()

const list = shallowReactive([])
const handleToggleTag = (id) => {
  void router.replace({
    path: route.path,
    query: {
      source: props.source,
      tagId: id,
      sortId: props.sortId,
    },
  })
  handleHide()
}
watch(() => props.source, async(source) => {
  if (!source) return
  // const source = (await getLeaderboardSetting()).source as LX.OnlineSource
  let tagInfo = tags[source]
  // console.log(await getTags(source))
  if (tagInfo == null) setTags(tagInfo = await getTags(source), source)

  list.splice(0, list.length, ...[{ name: window.i18n.t('songlist__tag_info_hot_tag'), list: [...tagInfo.hotTag] }, ...tagInfo.tags])
}, {
  immediate: true,
})
const tagName = computed(() => {
  if (!props.tagId) return t('default')
  for (const tags of list) {
    const tag = tags.list.find(t => t.id == props.tagId)
    if (tag) return tag.name
  }
  return props.tagId
})

const popupStyle = reactive({
  width: '645px',
  maxHeight: '250px',
})

const setTagPopupWidth = () => {
  window.setTimeout(() => {
    const dom_view = document.getElementById('view')
    popupStyle.width = dom_view.clientWidth * 0.96 + 'px'
    popupStyle.maxHeight = dom_view.clientHeight * 0.65 + 'px'
  }, 50)
}

const dom_btn = ref(null)
const popupVisible = ref(false)
const handleShow = () => popupVisible.value = !popupVisible.value
const handleHide = (evt) => {
  // if (e && e.target.parentNode != this.$refs.dom_popup && this.show) return this.show = false
  // console.log(this.$refs)
  if (evt && (evt.target == dom_btn.value || dom_btn.value?.contains(evt.target))) return
  popupVisible.value = false
}


onMounted(() => {
  setTagPopupWidth()
  document.addEventListener('click', handleHide)
  window.addEventListener('resize', setTagPopupWidth)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleHide)
  window.removeEventListener('resize', setTagPopupWidth)
})

</script>


<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.tagList {
  font-size: 12px;
  position: relative;

  &.active {
    .label {
      .icon {
        svg{
          transform: rotate(180deg);
        }
      }
    }
    .popup {
      opacity: 1;
      transform: scale(1);
      pointer-events: initial;
    }
  }
}

.label {
  height: 32px;
  padding: 0 14px;
  border-radius: 16px;
  background-color: var(--qq-btn-bg);
  transition: background-color 0.15s ease, color 0.15s ease;
  box-sizing: border-box;
  text-align: center;
  color: var(--qq-text-primary);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  display: inline-flex;
  align-items: center;

  span {
    flex: auto;
  }
  .icon {
    flex: none;
    margin-left: 7px;
    line-height: 0;
    color: var(--qq-text-muted);
    svg {
      width: 0.75em;
      transition: transform 0.2s ease;
      transform: rotate(0);
    }
  }

  &:hover {
    background-color: var(--qq-btn-hover-bg);
  }
}

.popup {
  position: absolute;
  top: 100%;
  width: 645px;
  max-width: 720px;
  left: 0;
  margin-top: 10px;
  border-radius: 12px;
  background-color: var(--qq-surface-elevated);
  border: 1px solid var(--qq-border);
  opacity: 0;
  transform: scale(0.96, 0.9);
  transform-origin: 0 0 0;
  transition: 0.2s ease;
  transition-property: transform, opacity;
  max-height: 360px;
  z-index: 40;
  pointer-events: none;
  box-shadow: var(--qq-shadow-lg);
  display: flex;

  &:before {
    content: " ";
    position: absolute;
    top: -7px;
    left: 24px;
    width: 0;
    height: 0;
    border-left: 7px solid transparent;
    border-right: 7px solid transparent;
    border-bottom: 7px solid var(--qq-surface-elevated);
  }
}
.list {
  padding: 14px 16px;
  box-sizing: border-box;
  width: 100%;
}

.type {
  padding-top: 12px;
  padding-bottom: 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--qq-text-muted);
}

.tag {
  display: inline-block;
  margin: 4px;
  background-color: var(--qq-btn-bg);
  color: var(--qq-text-primary);
  padding: 6px 12px;
  border-radius: 99px;
  font-size: 12.5px;
  transition: background-color 0.14s ease, color 0.14s ease;
  cursor: pointer;

  &:hover {
    background-color: var(--qq-btn-hover-bg);
  }
}

.tagActive {
  background-color: var(--qq-accent-soft) !important;
  color: var(--qq-accent-text) !important;
  font-weight: 600;
}

</style>
