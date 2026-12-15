<template>
  <aside :class="[$style.aside, { [$style.fullscreen]: isFullscreen }]">
    <div :class="$style.brandBar">
      <div :class="$style.brand" data-testid="qq-aside-brand" @click="goRoute('/list', { id: loveList.id })">
        <span :class="$style.brandMark">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <path d="M5 14v-4" />
            <path d="M9.5 17V7" />
            <path d="M14 19V5" />
            <path d="M18.5 15V9" />
          </svg>
        </span>
        <span :class="$style.brandName">TuneDesk</span>
      </div>
      <button
        type="button"
        :class="[$style.sourceDotBtn, { [$style.sourceReady]: userApi.status }]"
        :title="sourceStatusTitle"
        data-testid="qq-aside-source-dot"
        @click="openSourceSettings"
      >
        <span :class="$style.sourceDot" />
      </button>
    </div>

    <div :class="$style.quickCards">
      <button
        type="button"
        :class="[$style.quickCard, { [$style.quickCardActive]: isRouteActive('SongList') }]"
        title="歌单广场"
        data-testid="qq-aside-songlist"
        @click="openSongListSquare"
      >
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5.5 9.5V20h13V9.5" />
          <path d="M9.5 20v-6h5v6" />
        </svg>
        <span>歌单广场</span>
      </button>
      <button
        type="button"
        :class="[$style.quickCard, { [$style.quickCardActive]: isRouteActive('Leaderboard') }]"
        title="排行榜"
        data-testid="qq-aside-leaderboard"
        @click="goRoute('/leaderboard')"
      >
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="9" />
          <polygon points="15.8 8.2 13.7 13.7 8.2 15.8 10.3 10.3 15.8 8.2" />
        </svg>
        <span>排行榜</span>
      </button>
    </div>

    <button type="button" :class="$style.dashedCreateBtn" title="新建歌单" data-testid="qq-aside-create-dashed" @click="startCreateList">
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
        <path d="M12 5v14M5 12h14" />
      </svg>
    </button>

    <nav :class="$style.primaryNav" role="navigation">
      <button
        type="button"
        :class="[$style.navItem, { [$style.active]: isListActive(loveList.id) }]"
        data-testid="qq-aside-love"
        @click="goRoute('/list', { id: loveList.id })"
        @contextmenu="handleListsItemRightClick($event, -1)"
      >
        <svg v-if="isListActive(loveList.id)" viewBox="0 0 24 24" width="17" height="17" fill="currentColor">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
        <svg v-else viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
        <span :class="$style.navLabel">喜欢<em v-if="loveCount > 0" :class="$style.navCount">·{{ loveCount }}</em></span>
      </button>

      <button
        type="button"
        :class="[$style.navItem, { [$style.active]: isRouteActive('Download') }]"
        data-testid="qq-aside-download"
        @click="goRoute('/download')"
      >
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v7" />
          <path d="M8.8 12.2L12 15.4l3.2-3.2" />
        </svg>
        <span :class="$style.navLabel">本地和下载<em v-if="downloadCount > 0" :class="$style.navCount">·{{ downloadCount }}</em></span>
      </button>

      <button
        type="button"
        :class="[$style.navItem, { [$style.active]: isListActive(defaultList.id) }]"
        data-testid="qq-aside-default"
        @click="goRoute('/list', { id: defaultList.id })"
        @contextmenu="handleListsItemRightClick($event, -2)"
      >
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <line x1="4" y1="6" x2="20" y2="6" />
          <line x1="4" y1="12" x2="14" y2="12" />
          <line x1="4" y1="18" x2="14" y2="18" />
          <polygon points="17 11 21 14 17 17 17 11" fill="currentColor" stroke="none" />
        </svg>
        <span :class="$style.navLabel">试听列表<em v-if="defaultCount > 0" :class="$style.navCount">·{{ defaultCount }}</em></span>
      </button>
    </nav>

    <div :class="$style.divider" />

    <div :class="$style.playlistHeader">
      <div :class="$style.playlistTabs">
        <button
          type="button"
          :class="[$style.playlistTab, { [$style.playlistTabActive]: playlistTab === 'created' }]"
          data-testid="qq-aside-tab-created"
          @click="playlistTab = 'created'"
        >
          自建歌单
        </button>
        <span :class="$style.playlistSep">|</span>
        <button
          type="button"
          :class="[$style.playlistTab, { [$style.playlistTabActive]: playlistTab === 'collected' }]"
          data-testid="qq-aside-tab-collected"
          @click="playlistTab = 'collected'"
        >
          收藏歌单
        </button>
      </div>
      <button type="button" :class="$style.playlistAddIcon" title="新建歌单" data-testid="qq-aside-create-plus" @click="startCreateList">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
    </div>

    <div class="scroll" :class="$style.playlistScroll">
      <div v-if="isCreatingList" :class="$style.newListBox">
        <input
          ref="newListInputRef"
          v-model="newListName"
          type="text"
          :class="$style.inlineInput"
          placeholder="输入歌单名称并回车"
          @keyup.enter="confirmCreateList"
          @keyup.esc="cancelCreateList"
          @blur="confirmCreateList"
        >
      </div>

      <ul :class="$style.playlistItems">
        <template v-for="node in playlistTree" :key="node.type === 'folder' ? node.id : node.list.id">
          <li v-if="node.type === 'folder'" :class="$style.folderGroup">
            <div
              :class="[$style.playlistItem, $style.folderRow, { [$style.active]: isListActive(node.id) }]"
              data-testid="qq-aside-folder"
              @click="goRoute('/list', { id: node.id })"
            >
              <button
                type="button"
                :class="[$style.folderChevronBtn, { [$style.expanded]: isFolderExpanded(node.name) }]"
                :title="isFolderExpanded(node.name) ? '收起文件夹' : '展开文件夹'"
                @click.stop="toggleFolder(node.name)"
              >
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="9 6 15 12 9 18" />
                </svg>
              </button>
              <div :class="$style.folderIcon">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
                </svg>
              </div>
              <span :class="$style.playlistName" :title="node.name">{{ node.name }}</span>
              <em v-if="getFolderCount(node) > 0" :class="$style.folderCount">{{ getFolderCount(node) }}</em>
            </div>
            <ul v-if="isFolderExpanded(node.name)" :class="$style.folderChildren">
              <li
                v-for="child in node.children"
                :key="child.list.id"
                :class="[$style.playlistItem, $style.folderChildItem, { [$style.active]: isListActive(child.list.id), [$style.fetching]: fetchingListStatus[child.list.id] }]"
                data-testid="qq-aside-folder-child"
                @click="goRoute('/list', { id: child.list.id })"
                @contextmenu="handleListsItemRightClick($event, getUserListIndex(child.list.id))"
              >
                <div :class="$style.playlistThumb">
                  <img v-if="listCovers[child.list.id]" :src="listCovers[child.list.id]" loading="lazy" decoding="async">
                  <svg v-else viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8">
                    <path d="M9 18V5l12-2v13" />
                    <circle cx="6" cy="18" r="3" />
                    <circle cx="18" cy="16" r="3" />
                  </svg>
                </div>
                <input
                  v-if="editingListId === child.list.id"
                  ref="renameInputRef"
                  v-model="editingListName"
                  type="text"
                  :class="$style.inlineInput"
                  @click.stop
                  @keyup.enter="confirmRenameList(child.list)"
                  @keyup.esc="editingListId = null"
                  @blur="confirmRenameList(child.list)"
                >
                <span v-else :class="$style.playlistName" :title="child.list.name">{{ child.label }}</span>
                <em v-if="(listCounts[child.list.id] ?? 0) > 0" :class="$style.childCount">{{ listCounts[child.list.id] }}</em>
              </li>
            </ul>
          </li>

          <li
            v-else
            :class="[$style.playlistItem, { [$style.active]: isListActive(node.list.id), [$style.fetching]: fetchingListStatus[node.list.id] }]"
            @click="goRoute('/list', { id: node.list.id })"
            @contextmenu="handleListsItemRightClick($event, getUserListIndex(node.list.id))"
          >
            <div :class="$style.playlistThumb">
              <img v-if="listCovers[node.list.id]" :src="listCovers[node.list.id]" loading="lazy" decoding="async">
              <svg v-else viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M9 18V5l12-2v13" />
                <circle cx="6" cy="18" r="3" />
                <circle cx="18" cy="16" r="3" />
              </svg>
            </div>
            <input
              v-if="editingListId === node.list.id"
              ref="renameInputRef"
              v-model="editingListName"
              type="text"
              :class="$style.inlineInput"
              @click.stop
              @keyup.enter="confirmRenameList(node.list)"
              @keyup.esc="editingListId = null"
              @blur="confirmRenameList(node.list)"
            >
            <span v-else :class="$style.playlistName" :title="node.list.name">{{ node.list.name }}</span>
          </li>
        </template>
      </ul>

      <div v-if="!displayedUserLists.length && !isCreatingList" :class="$style.emptyPlaylistTip" data-testid="qq-aside-empty-playlist">
        <span>{{ playlistTab === 'created' ? '点击 + 新建歌单' : '暂无收藏歌单' }}</span>
        <button
          v-if="playlistTab === 'collected'"
          type="button"
          :class="$style.emptyActionLink"
          @click="goRoute('/songList/list')"
        >
          去歌单广场收藏
        </button>
      </div>
    </div>

    <div :class="$style.bottomTools">
      <button
        type="button"
        :class="[$style.toolBtn, { [$style.toolBtnActive]: isRouteActive('Search') }]"
        title="搜索音乐"
        data-testid="qq-aside-tool-search"
        @click="goRoute('/search')"
      >
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
      </button>

      <button
        type="button"
        :class="[$style.toolBtn, { [$style.toolBtnActive]: isRouteActive('Setting') }]"
        title="设置"
        data-testid="qq-aside-tool-setting"
        @click="goRoute('/setting')"
      >
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      </button>

      <button
        type="button"
        :class="[$style.toolBtn, { [$style.toolBtnActive]: qqThemeMode === 'dark' }]"
        :title="qqThemeMode === 'light' ? '切换暗黑模式' : '切换浅色模式'"
        data-testid="qq-theme-toggle"
        @click="toggleQqTheme"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 6a2 2 0 1 0-2-2" />
          <path d="M12 6v2l8 5.4a1.6 1.6 0 0 1-.9 2.9H4.9a1.6 1.6 0 0 1-.9-2.9L12 8z" />
          <path d="M7 19h10" />
        </svg>
      </button>

      <button
        type="button"
        :class="[$style.toolBtn, { [$style.toolBtnActive]: isPlayQueueOpen }]"
        title="播放队列"
        data-testid="qq-aside-tool-queue"
        @click="togglePlayQueue"
      >
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
          <line x1="4" y1="6" x2="20" y2="6" />
          <line x1="4" y1="12" x2="15" y2="12" />
          <line x1="4" y1="18" x2="15" y2="18" />
          <path d="M18 12v6" />
          <circle cx="17" cy="18" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      </button>
    </div>

    <base-menu v-model="isShowMenu" :menus="menus" :xy="menuLocation" item-name="name" @menu-click="handleMenuClick" />
    <DuplicateMusicModal v-model:visible="isShowDuplicateMusicModal" :list-info="duplicateListInfo" />
    <ListSortModal v-model:visible="isShowListSortModal" :list-info="sortListInfo" />
    <ListUpdateModal v-model:visible="isShowListUpdateModal" />
  </aside>
</template>

<script setup lang="ts">
import { computed, nextTick, reactive, ref } from '@common/utils/vueTools'
import { useRoute, useRouter } from '@common/utils/vueRouter'
import { openUrl } from '@common/utils/electron'
import { LIST_IDS } from '@common/constants'
import { isFullscreen, userApi } from '@renderer/store'
import { appSetting } from '@renderer/store/setting'
import { defaultList, fetchingListStatus, loveList, userLists } from '@renderer/store/list/state'
import { createUserList, updateUserList } from '@renderer/store/list/action'
import { userClearListMusics, userRemoveUserList } from '@renderer/store/list/userDelete'
import { downloadList } from '@renderer/store/download/state'
import { setVisibleListDetail } from '@renderer/store/songList/action'
import { listCounts, listCovers } from '@renderer/store/listMeta'
import { isPlayQueueOpen, qqThemeMode, togglePlayQueue, toggleQqTheme } from '@renderer/store/qqTheme'
import { dialog } from '@renderer/plugins/Dialog'
import { useI18n } from '@renderer/plugins/i18n'
import musicSdk from '@renderer/utils/musicSdk'
import { buildPlaylistTree, type PlaylistTreeNode } from '@renderer/utils/playlistFolders'

import DuplicateMusicModal from '@renderer/views/List/MyList/components/DuplicateMusicModal.vue'
import ListSortModal from '@renderer/views/List/MyList/components/ListSortModal.vue'
import ListUpdateModal from '@renderer/views/List/MyList/components/ListUpdateModal.vue'
import useShare from '@renderer/views/List/MyList/useShare'
import useMenu from '@renderer/views/List/MyList/useMenu'
import useListUpdate from '@renderer/views/List/MyList/useListUpdate'
import useSort from '@renderer/views/List/MyList/useSort'
import useDuplicate from '@renderer/views/List/MyList/useDuplicate'

const route = useRoute()
const router = useRouter()
const t = useI18n()

const playlistTab = ref<'created' | 'collected'>('created')
const isCreatingList = ref(false)
const newListName = ref('')
const newListInputRef = ref<HTMLInputElement | null>(null)
const editingListId = ref<string | null>(null)
const editingListName = ref('')
const renameInputRef = ref<HTMLInputElement[] | HTMLInputElement | null>(null)
const rightClickItemIndex = ref(-10)

const loveCount = computed(() => listCounts[loveList.id] ?? 0)
const defaultCount = computed(() => listCounts[defaultList.id] ?? 0)
const downloadCount = computed(() => downloadList.length)

const displayedUserLists = computed(() => {
  return userLists.filter(item => playlistTab.value === 'collected' ? Boolean(item.sourceListId) : !item.sourceListId)
})

const FOLDER_STORAGE_KEY = 'tunedesk.expandedFolders'
const loadExpandedFolders = (): Record<string, boolean> => {
  try {
    const raw = window.localStorage.getItem(FOLDER_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') return parsed as Record<string, boolean>
    }
  } catch {}
  return {}
}
const expandedFolders = reactive<Record<string, boolean | undefined>>(loadExpandedFolders())
const isFolderExpanded = (name: string) => expandedFolders[name] !== false
const toggleFolder = (name: string) => {
  expandedFolders[name] = !isFolderExpanded(name)
  try {
    window.localStorage.setItem(FOLDER_STORAGE_KEY, JSON.stringify(expandedFolders))
  } catch {}
}
const playlistTree = computed(() => buildPlaylistTree(displayedUserLists.value))
const getFolderCount = (folder: Extract<PlaylistTreeNode, { type: 'folder' }>) => {
  return folder.children.reduce((sum, child) => sum + (listCounts[child.list.id] ?? 0), 0)
}

const sourceStatusTitle = computed(() => {
  const activeName = userApi.list.find(item => item.id === appSetting['common.apiSource'])?.name ?? appSetting['common.apiSource']
  return userApi.status
    ? `自定义源已就绪: ${activeName}`
    : `音乐源状态: ${userApi.message ?? activeName}`
})

const isRouteActive = (name: string) => route.meta.name === name
const isListActive = (id: string) => route.path === '/list' && route.query.id === id

const goRoute = (path: string, query?: Record<string, string>) => {
  void router.push({ path, query }).catch(() => {})
}

const openSongListSquare = () => {
  setVisibleListDetail(false)
  goRoute('/songList/list')
}

const openSourceSettings = () => {
  void router.push({ path: '/setting', query: { name: 'SettingBasic' } }).catch(() => {})
}

const getUserListIndex = (id: string) => userLists.findIndex(item => item.id === id)

const startCreateList = () => {
  playlistTab.value = 'created'
  isCreatingList.value = true
  newListName.value = ''
  void nextTick(() => {
    newListInputRef.value?.focus()
  })
}

const cancelCreateList = () => {
  isCreatingList.value = false
  newListName.value = ''
}

const confirmCreateList = async() => {
  if (!isCreatingList.value) return
  const name = newListName.value.trim()
  isCreatingList.value = false
  newListName.value = ''
  if (!name) return
  const id = `userlist_${Date.now()}`
  await createUserList({ name, id })
  goRoute('/list', { id })
}

const confirmRenameList = (item: LX.List.UserListInfo) => {
  if (editingListId.value !== item.id) return
  const name = editingListName.value.trim()
  editingListId.value = null
  if (name && name !== item.name) {
    void updateUserList([{ ...item, name }])
  }
}

const { handleImportList, handleExportList } = useShare()
const { isShowListUpdateModal, handleUpdateSourceList } = useListUpdate()
const { isShowListSortModal, sortListInfo, handleSortList } = useSort()
const { isShowDuplicateMusicModal, duplicateListInfo, handleDuplicateList } = useDuplicate()

const handleOpenSourceDetailPage = async(listInfo: LX.List.UserListInfo) => {
  const { source, sourceListId } = listInfo
  if (!source || !sourceListId) return
  const sdk: any = musicSdk[source]
  let url: string | undefined
  if (sourceListId.includes('board__')) {
    const id = sourceListId.replace('board__', '')
    url = sdk?.leaderboard?.getDetailPageUrl?.(id)
  } else if (typeof sdk?.songList?.getDetailPageUrl === 'function') {
    url = await sdk.songList.getDetailPageUrl(sourceListId)
  }
  if (url) void openUrl(url)
}

const handleRename = (index: number) => {
  const target = userLists[index]
  if (!target) return
  editingListId.value = target.id
  editingListName.value = target.name
  void nextTick(() => {
    const el = Array.isArray(renameInputRef.value) ? renameInputRef.value[0] : renameInputRef.value
    el?.focus()
    el?.select()
  })
}

const handleClear = (listInfo: LX.List.MyListInfo) => {
  const displayName = listInfo.id === LIST_IDS.LOVE
    ? '喜欢'
    : listInfo.id === LIST_IDS.DEFAULT
      ? '试听列表'
      : listInfo.name
  void dialog.confirm({
    message: `确定要清空歌单「${displayName}」中的所有歌曲吗？`,
    confirmButtonText: t('lists__remove_tip_button'),
  }).then(isClear => {
    if (!isClear) return
    void userClearListMusics([listInfo.id])
  })
}

const handleRemove = (listInfo: LX.List.UserListInfo) => {
  void dialog.confirm({
    message: t('lists__remove_tip', { name: listInfo.name }),
    confirmButtonText: t('lists__remove_tip_button'),
  }).then(isRemove => {
    if (!isRemove) return
    void userRemoveUserList([listInfo.id])
    if (route.path === '/list' && route.query.id === listInfo.id) {
      goRoute('/list', { id: LIST_IDS.LOVE })
    }
  })
}

const {
  menus,
  menuLocation,
  isShowMenu,
  showMenu,
  menuClick,
} = useMenu({
  emit: () => {},
  handleImportList,
  handleExportList,
  handleUpdateSourceList,
  handleOpenSourceDetailPage,
  handleSortList,
  handleDuplicateList,
  handleRename,
  handleClear,
  handleRemove,
})

const handleListsItemRightClick = (event: MouseEvent, index: number) => {
  if (index < -2) return
  rightClickItemIndex.value = index
  showMenu(event, index)
}

const handleMenuClick = (action: any) => {
  if (rightClickItemIndex.value < -2) return
  const index = rightClickItemIndex.value
  rightClickItemIndex.value = -10
  menuClick(action, index)
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.aside {
  display: flex;
  flex-flow: column nowrap;
  height: 100%;
  background-color: var(--qq-sidebar-bg);
  color: var(--qq-text-primary);
  padding: 12px 12px 10px;
  box-sizing: border-box;
  transition: background-color @transition-normal, color @transition-normal;
  -webkit-app-region: drag;
  user-select: none;

  &.fullscreen {
    -webkit-app-region: no-drag;
  }
}

.brandBar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 36px;
  padding: 0 4px 8px;
  flex: none;
}

.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  -webkit-app-region: no-drag;
}

.brandMark {
  width: 26px;
  height: 26px;
  border-radius: 8px;
  background-color: var(--qq-accent);
  color: var(--qq-play-icon-on-accent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.brandName {
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.2px;
  color: var(--qq-text-primary);
}

.sourceDotBtn {
  -webkit-app-region: no-drag;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: none;
  background: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  &:hover {
    background-color: var(--qq-nav-hover-bg);
  }
}

.sourceDot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: #E5A93C;
  transition: background-color 0.2s ease;
}

.sourceReady .sourceDot {
  background-color: var(--qq-accent);
}

.quickCards {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-bottom: 10px;
  flex: none;
  -webkit-app-region: no-drag;
}

.quickCard {
  height: 48px;
  border: none;
  border-radius: 10px;
  background-color: var(--qq-sidebar-card-bg);
  color: var(--qq-text-primary);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  cursor: pointer;
  transition: background-color 0.16s ease, color 0.16s ease;

  span {
    font-size: 11px;
    font-weight: 500;
    color: var(--qq-text-secondary);
  }

  &:hover {
    background-color: var(--qq-sidebar-card-hover);
  }
}

.quickCardActive {
  background-color: var(--qq-nav-active-bg);
  color: var(--qq-text-primary);

  span {
    color: var(--qq-text-primary);
    font-weight: 600;
  }
}

.dashedCreateBtn {
  -webkit-app-region: no-drag;
  flex: none;
  height: 30px;
  width: 100%;
  margin-bottom: 14px;
  border-radius: 15px;
  border: 1px dashed var(--qq-border-dashed);
  background: transparent;
  color: var(--qq-text-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: border-color 0.16s ease, color 0.16s ease, background-color 0.16s ease;

  &:hover {
    border-color: var(--qq-text-secondary);
    color: var(--qq-text-primary);
    background-color: var(--qq-nav-hover-bg);
  }
}

.primaryNav {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: none;
  -webkit-app-region: no-drag;
}

.navItem {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 40px;
  padding: 0 12px;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: var(--qq-text-primary);
  font-size: 13.5px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.16s ease, color 0.16s ease;

  &:hover {
    background-color: var(--qq-nav-hover-bg);
  }

  &.active {
    background-color: var(--qq-nav-active-bg);
    font-weight: 600;
  }
}

.navLabel {
  .mixin-ellipsis-1();
  flex: auto;
}

.navCount {
  font-style: normal;
  font-weight: 400;
  color: var(--qq-text-secondary);
}

.divider {
  height: 1px;
  background-color: var(--qq-border);
  margin: 14px 4px 12px;
  flex: none;
}

.playlistHeader {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 6px 8px;
  flex: none;
  -webkit-app-region: no-drag;
}

.playlistTabs {
  display: flex;
  align-items: center;
  gap: 6px;
}

.playlistTab {
  border: none;
  background: transparent;
  padding: 0;
  font-size: 12px;
  color: var(--qq-text-muted);
  cursor: pointer;
  transition: color 0.15s ease;

  &:hover {
    color: var(--qq-text-primary);
  }
}

.playlistTabActive {
  color: var(--qq-text-primary);
  font-weight: 600;
}

.playlistSep {
  font-size: 11px;
  color: var(--qq-border-strong);
}

.playlistAddIcon {
  width: 24px;
  height: 24px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--qq-text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;

  &:hover {
    background-color: var(--qq-nav-hover-bg);
    color: var(--qq-text-primary);
  }
}

.playlistScroll {
  flex: auto;
  min-height: 0;
  -webkit-app-region: no-drag;
  padding-right: 8px;
}

.newListBox {
  padding: 2px 4px 6px;
}

.inlineInput {
  width: 100%;
  height: 30px;
  padding: 0 8px;
  border-radius: 6px;
  border: 1px solid var(--qq-accent);
  background-color: var(--qq-surface-card);
  color: var(--qq-text-primary);
  font-size: 12.5px;
  outline: none;
  box-sizing: border-box;
}

.playlistItems {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.playlistItem {
  display: flex;
  align-items: center;
  gap: 9px;
  height: 38px;
  padding: 0 8px;
  border-radius: 8px;
  cursor: pointer;
  transition: background-color 0.15s ease;

  &:hover {
    background-color: var(--qq-nav-hover-bg);
  }

  &.active {
    background-color: var(--qq-nav-active-bg);
    font-weight: 600;
  }

  &.fetching {
    opacity: 0.55;
  }
}

.playlistThumb {
  width: 24px;
  height: 24px;
  border-radius: 5px;
  overflow: hidden;
  flex: none;
  background-color: var(--qq-cover-fallback-bg);
  color: var(--qq-cover-fallback-icon);
  display: flex;
  align-items: center;
  justify-content: center;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.playlistName {
  font-size: 13px;
  color: var(--qq-text-primary);
  .mixin-ellipsis-1();
  flex: auto;
}

.folderGroup {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.folderRow {
  gap: 5px;
  padding: 0 8px 0 4px;
}

.folderChevronBtn {
  width: 18px;
  height: 18px;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: var(--qq-text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  flex: none;
  cursor: pointer;
  transition: transform 0.15s ease, color 0.15s ease;

  &:hover {
    color: var(--qq-text-primary);
  }

  &.expanded svg {
    transform: rotate(90deg);
  }

  svg {
    transition: transform 0.15s ease;
  }
}

.folderIcon {
  width: 20px;
  height: 20px;
  border-radius: 5px;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--qq-accent-text);
}

.folderCount,
.childCount {
  font-style: normal;
  font-size: 11px;
  color: var(--qq-text-muted);
  flex: none;
  margin-left: 4px;
}

.folderChildren {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding-left: 16px;
}

.folderChildItem {
  height: 34px;
  gap: 8px;
  padding: 0 8px;
}

.emptyPlaylistTip {
  padding: 16px 8px;
  font-size: 12px;
  color: var(--qq-text-muted);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}

.emptyActionLink {
  border: none;
  border-radius: 99px;
  background-color: var(--qq-btn-bg);
  color: var(--qq-accent-text);
  font-size: 11.5px;
  font-weight: 500;
  padding: 4px 10px;
  cursor: pointer;
  transition: background-color 0.14s ease;

  &:hover {
    background-color: var(--qq-btn-hover-bg);
  }
}

.bottomTools {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-around;
  height: 42px;
  padding-top: 8px;
  border-top: 1px solid var(--qq-border);
  -webkit-app-region: no-drag;
}

.toolBtn {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--qq-text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;

  &:hover {
    background-color: var(--qq-nav-hover-bg);
    color: var(--qq-text-primary);
  }
}

.toolBtnActive {
  color: var(--qq-accent-text);
}
</style>
