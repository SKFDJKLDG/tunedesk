<template>
  <div id="my-list" :class="$style.container">
    <MusicList ref="musicList" :list-id="listId" />
  </div>
</template>

<script>
import { getListPrevSelectId } from '@renderer/utils/data'
import { LIST_IDS } from '@common/constants'
import MusicList from './MusicList/index.vue'

export default {
  name: 'List',
  components: {
    MusicList,
  },
  async beforeRouteEnter(to, from, next) {
    let id = to.query.id
    if (!id) {
      id = (await getListPrevSelectId()) || LIST_IDS.LOVE
      next({
        path: to.path,
        query: { id },
      })
    } else next()
  },
  beforeRouteUpdate(to, from) {
    if (to.query.updated) return
    let id = to.query.id
    if (id == null) return
    this.listId = id
    const scrollIndex = to.query.scrollIndex
    const isAnimation = from.query.id == to.query.id
    this.$refs.musicList?.handleRestoreScroll(scrollIndex, isAnimation)

    return {
      path: '/list',
      query: { id, updated: true },
    }
  },
  beforeRouteLeave() {
    this.$refs.musicList?.saveListPosition()
  },
  data() {
    return {
      listId: LIST_IDS.LOVE,
    }
  },
  created() {
    this.listId = this.$route.query.id || LIST_IDS.LOVE
  },
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.container {
  overflow: hidden;
  height: 100%;
  display: flex;
  flex-direction: column;
  position: relative;
  background-color: var(--qq-main-bg);
}
</style>
