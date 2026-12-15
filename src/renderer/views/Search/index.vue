<template>
  <div :class="$style.container">
    <div :class="$style.topHeader">
      <h1 :class="$style.pageTitle">
        <template v-if="searchText">搜索“{{ searchText }}”</template>
        <template v-else>搜索音乐</template>
      </h1>
      <div :class="$style.tabRow">
        <base-tab v-model="source" :list="sources" @change="handleSourceChange" />
        <base-tab v-model="searchType" :list="searchTypes" @change="handleTypeChange" />
      </div>
    </div>
    <div :class="$style.main">
      <song-list-list v-if="searchType == 'songlist'" v-show="searchText" :page="page" :source-id="source" />
      <music-list v-else v-show="searchText" :page="page" :source-id="source" />
      <blank-view :visible="!searchText" :source="source" />
    </div>
  </div>
</template>

<script>
import { useRoute, useRouter } from '@common/utils/vueRouter'
import { searchText } from '@renderer/store/search/state'
import { getSearchSetting, setSearchSetting } from '@renderer/utils/data'
import { sources as _sources } from '@renderer/store/search/music'

import MusicList from './MusicList/index.vue'
import SongListList from './SongListList/index.vue'
import BlankView from './components/BlankView.vue'
import { computed, ref } from '@common/utils/vueTools'
import { sourceNames } from '@renderer/store'

const source = ref('kw')
const searchType = ref(null)
const page = ref(1)

const verifyQueryParams = async(to, from, next) => {
  let _source = to.query.source
  let _type = to.query.type
  let _page = to.query.page

  if (_source == null || _type == null) {
    const setting = await getSearchSetting()
    _source ??= setting.source
    _type ??= setting.type

    next({
      path: to.path,
      query: { ...to.query, source: _source, type: _type, page: _page },
    })
    return
  }
  source.value = _source
  searchType.value = _type

  if (_page) page.value = parseInt(_page)

  if (to.query.text != null) {
    searchText.value = to.query.text
    if (!_page) page.value = 1
  }
  next()
  void setSearchSetting({ source: _source, type: _type })
}

export default {
  components: {
    MusicList,
    SongListList,
    BlankView,
  },
  beforeRouteEnter: verifyQueryParams,
  beforeRouteUpdate: verifyQueryParams,
  setup() {
    const route = useRoute()
    const router = useRouter()

    const sources = computed(() => _sources.map(id => ({
      id,
      label: sourceNames.value[id],
    })))

    const handleSourceChange = (id) => {
      void router.replace({
        path: route.path,
        query: {
          ...route.query,
          source: id,
          page: 1,
        },
      })
    }

    const searchTypes = computed(() => [
      { label: window.i18n.t('search__type_music'), id: 'music' },
      { label: window.i18n.t('search__type_songlist'), id: 'songlist' },
    ])

    const handleTypeChange = (type) => {
      void router.replace({
        path: route.path,
        query: {
          ...route.query,
          type,
          page: 1,
        },
      })
    }

    return {
      sources,
      source,
      handleSourceChange,
      searchTypes,
      searchType,
      handleTypeChange,
      page,
      searchText,
    }
  },
}
</script>

<style lang="less" module>
.container {
  display: flex;
  flex-flow: column nowrap;
  background-color: var(--qq-main-bg);
}

.topHeader {
  flex: none;
  padding: 6px 28px 8px;
}

.pageTitle {
  font-size: 26px;
  font-weight: 700;
  line-height: 1.25;
  color: var(--qq-text-primary);
  margin: 0 0 12px;
}

.tabRow {
  display: flex;
  flex-flow: row nowrap;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--qq-border);
}

.main {
  position: relative;
  flex: auto;
  min-height: 0;
}
</style>
