<template>
  <div :class="$style.container">
    <div :class="$style.heroHeader">
      <div :class="$style.heroCover" :style="{ backgroundImage: 'url(' + (picUrl || listDetailInfo.info.img) + ')' }" />
      <div :class="$style.heroInfo">
        <h2 :title="listDetailInfo.info.name">{{ listDetailInfo.info.name }}</h2>
        <p :title="listDetailInfo.info.desc">{{ listDetailInfo.info.desc }}</p>
        <div :class="$style.heroActions">
          <button
            type="button"
            class="qq-pill-btn primary"
            :disabled="!!listDetailInfo.noItemLabel"
            @click="playSongListDetail(listDetailInfo.id, listDetailInfo.source, listDetailInfo.list)"
          >
            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor">
              <path d="M8 5.2v13.6a.7.7 0 0 0 1.08.58l10.2-6.8a.7.7 0 0 0 0-1.16l-10.2-6.8A.7.7 0 0 0 8 5.2z" />
            </svg>
            <span>{{ $t('list__play') }}</span>
          </button>
          <button
            type="button"
            class="qq-pill-btn"
            :disabled="!!listDetailInfo.noItemLabel"
            @click="addSongListDetail(listDetailInfo.id, listDetailInfo.source, listDetailInfo.info.name)"
          >
            {{ $t('list__collect') }}
          </button>
          <button type="button" class="qq-pill-btn" @click="handleBack">{{ $t('back') }}</button>
        </div>
      </div>
    </div>
    <div :class="$style.list">
      <material-online-list
        ref="listRef"
        :page="listDetailInfo.page"
        :limit="listDetailInfo.limit"
        :total="listDetailInfo.total"
        :list="listDetailInfo.list"
        :no-item="listDetailInfo.noItemLabel"
        @play-list="handlePlayList"
        @toggle-page="togglePage"
      />
    </div>
  </div>
</template>

<script lang="ts">
import { ref, watch } from '@common/utils/vueTools'
import { listDetailInfo } from '@renderer/store/songList/state'
import { setVisibleListDetail } from '@renderer/store/songList/action'
import { useRouter } from '@common/utils/vueRouter'
import { addSongListDetail, playSongListDetail } from './action'
import useList from './useList'
import useKeyBack from './useKeyBack'

const source = ref<LX.OnlineSource>('kw')
const id = ref<string>('')
const page = ref<number>(1)
const picUrl = ref<string>('')
const refresh = ref<boolean>(false)

interface Query {
  source?: string
  id?: string
  page?: string
  picUrl?: string
  refresh?: 'true'
  fromName?: string
}

const verifyQueryParams = async function(this: any, to: { query: Query, path: string }, from: any, next: (route?: { path: string, query: Query }) => void) {
  let _source = to.query.source
  let _id = to.query.id
  let _page: string | undefined = to.query.page
  let _picUrl: string | undefined = to.query.picUrl
  let _refresh: 'true' | undefined = to.query.refresh

  if (_source == null || _id == null) {
    if (listDetailInfo.key) {
      _source = listDetailInfo.source
      _id = listDetailInfo.id
      _page = listDetailInfo.page.toString()
      _picUrl = listDetailInfo.info.img
    } else {
      setVisibleListDetail(false)
      next({ path: '/songList/list', query: {} })
      return
    }

    next({
      path: to.path,
      query: { ...to.query, source: _source, id: _id, page: _page, picUrl: _picUrl, refresh: _refresh },
    })
    return
  }
  next()
  setVisibleListDetail(true)
  source.value = _source as LX.OnlineSource
  id.value = _id
  page.value = _page ? parseInt(_page) : 1
  picUrl.value = _picUrl ?? ''
  refresh.value = _refresh ? _refresh == 'true' : false
  if (to.query.fromName) window.lx.songListInfo.fromName = to.query.fromName
}

export default {
  beforeRouteEnter: verifyQueryParams,
  beforeRouteUpdate: verifyQueryParams,
  setup() {
    const router = useRouter()

    const {
      listRef,
      listDetailInfo,
      getListData,
      handlePlayList,
    } = useList()

    const togglePage = (page: number) => {
      void getListData(source.value, id.value, page, refresh.value)
    }

    const handleBack = () => {
      setVisibleListDetail(false)
      if (window.lx.songListInfo.fromName) void router.replace({ name: window.lx.songListInfo.fromName })
      else router.back()
    }

    useKeyBack(handleBack)

    watch([source, id, page, refresh], async([_source, _id, _page, _refresh]) => {
      if (!_source || !_id) return router.replace({ path: '/songList/list' })
      void getListData(_source, _id, _page, _refresh)
    }, {
      immediate: true,
    })

    return {
      source,
      id,
      page,
      picUrl,
      listDetailInfo,
      listRef,
      togglePage,
      addSongListDetail,
      playSongListDetail,
      handlePlayList,
      handleBack,
    }
  },
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.container {
  display: flex;
  flex-flow: column nowrap;
  background-color: var(--qq-main-bg);
}

.heroHeader {
  flex: none;
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 10px 28px 16px;
}

.heroCover {
  flex: none;
  width: 112px;
  height: 112px;
  border-radius: 12px;
  background-position: center;
  background-size: cover;
  background-color: var(--qq-cover-fallback-bg);
  box-shadow: var(--qq-shadow-sm);
}

.heroInfo {
  flex: auto;
  min-width: 0;

  h2 {
    font-size: 22px;
    font-weight: 700;
    color: var(--qq-text-primary);
    margin: 0 0 6px;
    .mixin-ellipsis-1();
  }

  p {
    font-size: 12.5px;
    line-height: 1.5;
    color: var(--qq-text-muted);
    margin: 0 0 12px;
    .mixin-ellipsis(2);
  }
}

.heroActions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.list {
  position: relative;
  width: 100%;
  min-height: 0;
  flex: auto;
  height: 100%;
}
</style>
