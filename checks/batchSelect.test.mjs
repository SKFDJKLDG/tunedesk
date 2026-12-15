import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  getPausableDownloadTasks,
  getStartableDownloadTasks,
  isAllVisibleSelected,
  isPartiallySelected,
  isPausableDownloadTask,
  isStartableDownloadTask,
  pruneSelection,
  toggleItemSelection,
  toggleSelectAllVisible,
} from '../src/renderer/utils/batchSelect.ts'

const readRepoFile = (relPath) => readFileSync(new URL('../' + relPath, import.meta.url), 'utf8')

const makeItem = (id, name = id) => ({ id, name })

const makeDownloadTask = (id, status, isComplate = status === 'completed') => ({
  id,
  status,
  isComplate,
})

test('toggleSelectAllVisible switches between all-selected and cleared states cleanly', () => {
  const list = [makeItem('a'), makeItem('b'), makeItem('c')]

  assert.equal(isAllVisibleSelected([], []), false)
  assert.equal(isAllVisibleSelected(list, []), false)
  assert.equal(isPartiallySelected(list, []), false)
  assert.deepEqual(toggleSelectAllVisible([], [list[0]]), [])

  // None selected -> select all visible
  const allSelected = toggleSelectAllVisible(list, [])
  assert.deepEqual(allSelected.map(i => i.id), ['a', 'b', 'c'])
  assert.equal(isAllVisibleSelected(list, allSelected), true)
  assert.equal(isPartiallySelected(list, allSelected), false)

  // Partial selection -> select all visible
  const partial = [list[0]]
  assert.equal(isAllVisibleSelected(list, partial), false)
  assert.equal(isPartiallySelected(list, partial), true)
  const fromPartial = toggleSelectAllVisible(list, partial)
  assert.deepEqual(fromPartial.map(i => i.id), ['a', 'b', 'c'])

  // All selected -> deselect all
  const cleared = toggleSelectAllVisible(list, allSelected)
  assert.deepEqual(cleared, [])
  assert.equal(isAllVisibleSelected(list, cleared), false)
  assert.equal(isPartiallySelected(list, cleared), false)
})

test('select-all after search filtering only selects visible filtered items', () => {
  const fullList = [
    makeItem('s1', '晴天'),
    makeItem('s2', '稻香'),
    makeItem('s3', '七里香'),
    makeItem('s4', '晴天 Live'),
    makeItem('s5', '夜曲'),
  ]
  const filtered = fullList.filter(i => i.name.includes('晴天'))
  assert.deepEqual(filtered.map(i => i.id), ['s1', 's4'])

  // Select all under filter -> only s1 and s4
  const selected = toggleSelectAllVisible(filtered, [])
  assert.deepEqual(selected.map(i => i.id), ['s1', 's4'])
  assert.equal(isAllVisibleSelected(filtered, selected), true)
  assert.equal(isAllVisibleSelected(fullList, selected), false)
  assert.equal(isPartiallySelected(fullList, selected), true)

  // Toggle again under same filter -> clears selection
  assert.deepEqual(toggleSelectAllVisible(filtered, selected), [])

  // Narrowing filter when all fullList items were selected prunes hidden items
  const pruned = pruneSelection(filtered, fullList)
  assert.deepEqual(pruned.map(i => i.id), ['s1', 's4'])
  assert.equal(isAllVisibleSelected(filtered, pruned), true)
})

test('switching download tabs or removing items prunes stale selection without cross-tab leakage', () => {
  const tRun = makeDownloadTask('t_run', 'run', false)
  const tWait = makeDownloadTask('t_wait', 'waiting', false)
  const tPause = makeDownloadTask('t_pause', 'pause', false)
  const tErr = makeDownloadTask('t_err', 'error', false)
  const tDone = makeDownloadTask('t_done', 'completed', true)

  const allTab = [tRun, tWait, tPause, tErr, tDone]
  const runningTab = [tRun, tWait]
  const finishedTab = [tDone]
  const errorTab = [tErr]

  // Select all on "all" tab, then switch to "running" tab -> keeps only running/waiting
  const allSelected = toggleSelectAllVisible(allTab, [])
  const afterSwitchRunning = pruneSelection(runningTab, allSelected)
  assert.deepEqual(afterSwitchRunning.map(t => t.id), ['t_run', 't_wait'])

  // Switch from "running" tab to "finished" tab -> zero overlap, clears selection
  const afterSwitchFinished = pruneSelection(finishedTab, afterSwitchRunning)
  assert.deepEqual(afterSwitchFinished, [])

  // Select error item on "all" tab, switch to "error" tab, then remove item -> cleared
  const selectedErr = [tErr, tDone]
  const inErrorTab = pruneSelection(errorTab, selectedErr)
  assert.deepEqual(inErrorTab.map(t => t.id), ['t_err'])
  assert.deepEqual(pruneSelection([], inErrorTab), [])

  // Refreshed object instances with identical IDs rebind cleanly and deduplicate
  const refreshedDone = { ...tDone }
  const rebound = pruneSelection([refreshedDone], [tDone, tDone])
  assert.equal(rebound.length, 1)
  assert.equal(rebound[0], refreshedDone)
})

test('toggleItemSelection toggles single row selection by id', () => {
  const a = makeItem('a')
  const b = makeItem('b')
  let sel = toggleItemSelection([], a)
  assert.deepEqual(sel.map(i => i.id), ['a'])
  sel = toggleItemSelection(sel, b)
  assert.deepEqual(sel.map(i => i.id), ['a', 'b'])
  sel = toggleItemSelection(sel, { id: 'a', name: 'a' })
  assert.deepEqual(sel.map(i => i.id), ['b'])
})

test('download task batch eligibility accurately distinguishes startable and pausable tasks', () => {
  const tasks = [
    makeDownloadTask('run_1', 'run', false),
    makeDownloadTask('wait_1', 'waiting', false),
    makeDownloadTask('pause_1', 'pause', false),
    makeDownloadTask('err_1', 'error', false),
    makeDownloadTask('done_1', 'completed', true),
    makeDownloadTask('done_weird', 'pause', true),
  ]

  assert.equal(isStartableDownloadTask(tasks[0]), false)
  assert.equal(isStartableDownloadTask(tasks[1]), false)
  assert.equal(isStartableDownloadTask(tasks[2]), true)
  assert.equal(isStartableDownloadTask(tasks[3]), true)
  assert.equal(isStartableDownloadTask(tasks[4]), false)
  assert.equal(isStartableDownloadTask(tasks[5]), false)

  assert.equal(isPausableDownloadTask(tasks[0]), true)
  assert.equal(isPausableDownloadTask(tasks[1]), true)
  assert.equal(isPausableDownloadTask(tasks[2]), false)
  assert.equal(isPausableDownloadTask(tasks[3]), false)
  assert.equal(isPausableDownloadTask(tasks[4]), false)
  assert.equal(isPausableDownloadTask(tasks[5]), false)

  assert.deepEqual(getStartableDownloadTasks(tasks).map(t => t.id), ['pause_1', 'err_1'])
  assert.deepEqual(getPausableDownloadTasks(tasks).map(t => t.id), ['run_1', 'wait_1'])
})

test('Download view template and composables wire batch controls, checkboxes, tab cleanup and legacy shortcuts', () => {
  const downloadVue = readRepoFile('src/renderer/views/Download/index.vue')
  const downloadUseList = readRepoFile('src/renderer/views/Download/useList.js')
  const tokensLess = readRepoFile('src/renderer/assets/styles/qq-tokens.less')

  // Toolbar controls & batch entries
  assert.ok(downloadVue.includes('data-testid="qq-download-batch-btn"'))
  assert.ok(downloadVue.includes('data-testid="qq-download-select-all-btn"'))
  assert.ok(downloadVue.includes('data-testid="qq-download-selected-count"'))
  assert.ok(downloadVue.includes('data-testid="qq-download-batch-start-btn"'))
  assert.ok(downloadVue.includes('data-testid="qq-download-batch-pause-btn"'))
  assert.ok(downloadVue.includes('data-testid="qq-download-batch-remove-btn"'))
  assert.ok(downloadVue.includes('data-testid="qq-download-batch-exit-btn"'))
  assert.ok(downloadVue.includes("isAllSelected ? '取消全选' : '全选'"))
  assert.ok(downloadVue.includes('data-testid="qq-download-select-all-check"'))
  assert.ok(downloadVue.includes('data-testid="qq-download-row-check"'))

  // Preserves Ctrl+A, Ctrl+click, Shift+click and right-click menu
  assert.ok(downloadVue.includes('handleSelectData(index)'))
  assert.ok(downloadVue.includes('handleListItemRightClick'))
  assert.ok(downloadUseList.includes('key_shift_down'))
  assert.ok(downloadUseList.includes('key_mod_down'))
  assert.ok(downloadUseList.includes('key_mod+a_down'))
  assert.ok(downloadUseList.includes('pruneSelection'))

  // Shared QQ pill button & checkbox styles
  assert.ok(tokensLess.includes('.qq-pill-btn'))
  assert.ok(tokensLess.includes('.qq-checkbox'))
})

test('MusicList view preserves toolbar buttons, wires batch select-all/download/remove and keeps Item 38 userDelete', () => {
  const musicListVue = readRepoFile('src/renderer/views/List/MusicList/index.vue')
  const musicActionsJs = readRepoFile('src/renderer/views/List/MusicList/useMusicActions.js')

  assert.ok(musicListVue.includes('data-testid="qq-list-play-btn"'))
  assert.ok(musicListVue.includes('data-testid="qq-list-download-btn"'))
  assert.ok(musicListVue.includes('data-testid="qq-list-batch-btn"'))
  assert.ok(musicListVue.includes('data-testid="qq-list-select-all-btn"'))
  assert.ok(musicListVue.includes('data-testid="qq-list-select-all-check"'))
  assert.ok(musicListVue.includes('data-testid="qq-list-row-check"'))
  assert.ok(musicListVue.includes('data-testid="qq-list-batch-download-btn"'))
  assert.ok(musicListVue.includes('data-testid="qq-list-batch-add-btn"'))
  assert.ok(musicListVue.includes('data-testid="qq-list-batch-remove-btn"'))
  assert.ok(musicListVue.includes("isAllSelected ? '取消全选' : '全选'"))
  assert.ok(musicListVue.includes('isAllVisibleSelected(filteredList.value, selectedList.value)'))
  assert.ok(musicListVue.includes('pruneSelection'))
  assert.ok(musicListVue.includes('handleRemoveMusic(0, false)'))

  // Item 38: userDelete sync download delete must remain wired
  assert.ok(musicActionsJs.includes('userRemoveListMusics'))
  assert.ok(musicActionsJs.includes("from '@renderer/store/list/userDelete'"))
})
