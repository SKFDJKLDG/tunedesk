<template>
  <div :class="$style.container">
    <div v-show="!props.listInfo.noItemLabel" ref="dom_list_ref" :class="$style.listContent" class="scroll">
      <ul :class="$style.grid">
        <li v-for="item in props.listInfo.list" :key="item.id" :class="$style.card" @click="toDetail(item)">
          <div :class="$style.coverWrap">
            <img :class="$style.img" loading="lazy" decoding="async" :src="item.img">
            <span v-if="item.play_count != null" :class="$style.playBadge">
              <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor">
                <path d="M8 5.2v13.6a.7.7 0 0 0 1.08.58l10.2-6.8a.7.7 0 0 0 0-1.16l-10.2-6.8A.7.7 0 0 0 8 5.2z" />
              </svg>
              {{ item.play_count }}
            </span>
            <div :class="$style.hoverPlayCircle">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                <path d="M8 5.2v13.6a.7.7 0 0 0 1.08.58l10.2-6.8a.7.7 0 0 0 0-1.16l-10.2-6.8A.7.7 0 0 0 8 5.2z" />
              </svg>
            </div>
          </div>
          <div :class="$style.meta">
            <h4 :class="$style.cardTitle" :title="item.name">{{ item.name }}</h4>
            <p :class="$style.author">
              {{ item.author }}
              <span v-if="visibleSource" class="qq-badge qq-badge-source">{{ item.source }}</span>
            </p>
          </div>
        </li>
      </ul>
      <div :class="$style.pagination">
        <material-pagination :count="props.listInfo.total" :limit="props.listInfo.limit" :page="props.listInfo.page" @btn-click="togglePage" />
      </div>
    </div>
    <transition enter-active-class="animated fadeIn" leave-active-class="animated fadeOut">
      <div v-show="props.listInfo.noItemLabel" :class="$style.noitem">
        <p v-text="props.listInfo.noItemLabel" />
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref } from '@common/utils/vueTools'
import type { ListInfo, ListInfoItem } from '@renderer/store/songList/state'
import { useRoute, useRouter } from '@common/utils/vueRouter'

const props = withDefaults(defineProps<{
  listInfo: ListInfo
  visibleSource?: boolean
}>(), {
  visibleSource: false,
})

const router = useRouter()
const route = useRoute()

const dom_list_ref = ref<HTMLElement | null>(null)

const emit = defineEmits(['toggle-page'])

const togglePage = (page: number) => {
  emit('toggle-page', page)
}

const toDetail = (info: ListInfoItem) => {
  void router.push({
    path: '/songList/detail',
    query: {
      source: info.source,
      id: info.id,
      picUrl: info.img,
      fromName: route.name as string,
    },
  })
}

defineExpose({
  scrollTo(top: number) {
    dom_list_ref.value?.scrollTo({ top })
  },
  getScrollTop() {
    return dom_list_ref.value?.scrollTop ?? 0
  },
})
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.container {
  overflow: hidden;
  height: 100%;
  display: flex;
  flex-flow: column nowrap;
  position: relative;
}

.listContent {
  position: absolute;
  inset: 0;
  box-sizing: border-box;
  padding: 18px 28px 20px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  @media (min-width: 1000px) { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  @media (min-width: 1190px) { grid-template-columns: repeat(5, minmax(0, 1fr)); }
  @media (min-width: 1410px) { grid-template-columns: repeat(6, minmax(0, 1fr)); }
  @media (min-width: 1630px) { grid-template-columns: repeat(7, minmax(0, 1fr)); }
  gap: 20px 18px;
}

.card {
  display: flex;
  flex-direction: column;
  cursor: pointer;

  &:hover {
    .img {
      transform: scale(1.04);
    }
    .hoverPlayCircle {
      opacity: 1;
      transform: translateY(0);
    }
    .cardTitle {
      color: var(--qq-accent-text);
    }
  }
}

.coverWrap {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 10px;
  overflow: hidden;
  background-color: var(--qq-cover-fallback-bg);
}

.img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.25s ease;
}

.playBadge {
  position: absolute;
  right: 8px;
  bottom: 8px;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 7px;
  border-radius: 10px;
  background-color: rgba(0, 0, 0, 0.52);
  color: #FFFFFF;
  font-size: 11px;
  backdrop-filter: blur(4px);
}

.hoverPlayCircle {
  position: absolute;
  left: 50%;
  top: 50%;
  margin: -22px 0 0 -22px;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background-color: var(--qq-accent);
  color: var(--qq-play-icon-on-accent);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transform: translateY(4px);
  transition: opacity 0.18s ease, transform 0.18s ease;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.28);
}

.meta {
  padding-top: 8px;
}

.cardTitle {
  font-size: 13.5px;
  font-weight: 500;
  color: var(--qq-text-primary);
  line-height: 1.4;
  transition: color 0.15s ease;
  .mixin-ellipsis-2();
}

.author {
  margin-top: 4px;
  font-size: 12px;
  color: var(--qq-text-muted);
  .mixin-ellipsis-1();
}

.pagination {
  text-align: center;
  padding: 22px 0 12px;
}

.noitem {
  position: absolute;
  inset: 0;
  display: flex;
  justify-content: center;
  align-items: center;

  p {
    font-size: 16px;
    color: var(--qq-text-muted);
  }
}
</style>
