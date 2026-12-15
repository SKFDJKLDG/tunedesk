import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, mkdirSync, symlinkSync, linkSync, readFileSync, rmSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { stripTypeScriptTypes } from 'node:module'
import { EventEmitter } from 'node:events'

const read = file => readFileSync('src/' + file, 'utf8')
const cleanupSrc = read('main/modules/commonRenderers/list/downloadCleanup.ts')
const { candidates, filesFor, inspect, recycle, trashWithRetry } = await import(
  'data:text/javascript,' + encodeURIComponent(stripTypeScriptTypes(cleanupSrc)),
)

const makeSong = (id = 'wy_1', source = 'wy', songmid = '1') => ({
  id,
  source,
  name: '测试歌曲',
  singer: '测试歌手',
  interval: '03:30',
  meta: { songId: songmid, songmid, albumName: '测试专辑', picUrl: '', _qualitys: { '128k': true } },
})

const makeTask = (song, filePath, ext = 'mp3', overrides = {}) => ({
  id: `${song.id}_128k_${ext}`,
  isComplate: true,
  status: 'completed',
  statusText: '已完成',
  downloaded: 1024,
  total: 1024,
  progress: 100,
  speed: '',
  writeQueue: 0,
  metadata: {
    musicInfo: song,
    url: 'http://example.com/a.' + ext,
    fileName: filePath ? filePath.split(/[\\/]/).pop() : 'a.' + ext,
    filePath,
    ext,
    quality: '128k',
  },
  ...overrides,
})

function setupDir(t) {
  const dir = mkdtempSync(join(tmpdir(), 'td-unit-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const root = join(dir, 'downloads')
  mkdirSync(root)
  const song = makeSong()
  const row = makeTask(song, join(root, 'a.wav'), 'wav')
  const moved = []
  const run = (rows = [row], tracks = []) => recycle(root, row, rows, tracks, async file => { moved.push(file) })
  return { dir, root, song, row, moved, run }
}

/**
 * 构造一个内存仿真主进程环境，验证 userDelete.ts 完整协议：
 * - 单删 / 批删 / 取消喜欢 / 清空歌单 / 删除整单
 * - 多歌单共有保护
 * - 移动歌单 / 换源底层删除绝不触发
 * - 关闭开关保留下载记录与本地文件
 * - 运行中任务停止后同步删除
 */
async function createHarness(t, initialSetting = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'td-harness-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const savePath = join(dir, 'downloads')
  mkdirSync(savePath)

  const lists = new Map([
    ['default', []],
    ['love', []],
  ])
  const userLists = []
  let downloadRows = []
  const trashed = []
  const handles = new Map()
  const eventList = new EventEmitter()

  eventList.list_music_remove = async(listId, ids) => {
    const idSet = new Set(ids)
    lists.set(listId, (lists.get(listId) ?? []).filter(m => !idSet.has(m.id)))
    eventList.emit('list_changed')
  }
  eventList.list_music_clear = async(ids) => {
    for (const id of ids) lists.set(id, [])
    eventList.emit('list_changed')
  }
  eventList.list_remove = async(ids) => {
    const idSet = new Set(ids)
    for (let i = userLists.length - 1; i >= 0; i--) {
      if (idSet.has(userLists[i].id)) userLists.splice(i, 1)
    }
    for (const id of ids) lists.delete(id)
    eventList.emit('list_changed')
  }
  eventList.list_music_move = async(fromId, toId, musicInfos) => {
    const ids = new Set(musicInfos.map(m => m.id))
    lists.set(fromId, (lists.get(fromId) ?? []).filter(m => !ids.has(m.id)))
    lists.set(toId, [...(lists.get(toId) ?? []), ...musicInfos])
    eventList.emit('list_changed')
  }

  const dbService = {
    async getAllUserList() { return [...userLists] },
    async getListMusics(id) { return [...(lists.get(id) ?? [])] },
    async getDownloadList() { return downloadRows.map(r => ({ ...r, metadata: { ...r.metadata } })) },
    async downloadInfoRemove(ids) {
      const idSet = new Set(ids)
      downloadRows = downloadRows.filter(r => !idSet.has(r.id))
    },
  }

  const prevGlobalLx = globalThis.lx
  globalThis.lx = {
    appSetting: {
      'download.syncDelete': true,
      'download.savePath': savePath,
      ...initialSetting,
    },
    worker: { dbService },
    event_list: eventList,
  }
  t.after(() => { globalThis.lx = prevGlobalLx })

  // 动态装配 userDelete 逻辑（使用真实源码，仅替换 electron/mainIpc/ipcNames/constants 桥接）
  let trashImpl = async(file) => {
    trashed.push(file)
    rmSync(file, { force: true })
  }

  const userDeleteSrc = read('main/modules/commonRenderers/list/userDelete.ts')
    .replace("import { shell } from 'electron'", 'const shell = { trashItem: (f) => globalThis.__tdTrash(f) }')
    .replace("import { mainHandle } from '@common/mainIpc'", 'const mainHandle = (name, fn) => globalThis.__tdHandles.set(name, fn)')
    .replace("import { PLAYER_EVENT_NAME } from '@common/ipcNames'", "const PLAYER_EVENT_NAME = { list_user_delete: 'list_user_delete', list_finish_delete: 'list_finish_delete' }")
    .replace("import { LIST_IDS } from '@common/constants'", "const LIST_IDS = { DEFAULT: 'default', LOVE: 'love' }")
    .replace("import { candidates, inspect, recycle, trashWithRetry } from './downloadCleanup'", 'const { candidates, inspect, recycle, trashWithRetry } = globalThis.__tdCleanup')

  globalThis.__tdTrash = (file) => trashImpl(file)
  globalThis.__tdHandles = handles
  globalThis.__tdCleanup = { candidates, inspect, recycle, trashWithRetry }
  t.after(() => {
    delete globalThis.__tdTrash
    delete globalThis.__tdHandles
    delete globalThis.__tdCleanup
  })

  const mod = await import('data:text/javascript,' + encodeURIComponent(stripTypeScriptTypes(userDeleteSrc)))
  mod.default()

  const invokeUserDelete = async(params, beforeFinish) => {
    const sender = { id: 101 }
    const plan = await handles.get('list_user_delete')({ event: { sender }, params })
    if (!plan.token) return { plan, result: null }
    if (beforeFinish) await beforeFinish(plan)
    const result = await handles.get('list_finish_delete')({ event: { sender }, params: plan.token })
    return { plan, result }
  }

  return {
    dir,
    savePath,
    lists,
    userLists,
    getDownloadRows: () => downloadRows,
    setDownloadRows: (rows) => { downloadRows = rows },
    trashed,
    eventList,
    invokeUserDelete,
    setTrashImpl: (fn) => { trashImpl = fn },
  }
}

test('last reference only, all formats, same source and stable identity', () => {
  const song = makeSong('wy_1', 'wy', '1')
  const rows = [makeTask(song, 'a.wav', 'wav'), makeTask(song, 'a.mp3', 'mp3')]
  for (const other of [song, { ...song, id: 'other', meta: { songmid: '1' } }]) {
    assert.deepEqual(candidates([song], [other], rows), [])
  }
  for (const other of [{ ...song, source: 'kg' }, makeSong('wy_2', 'wy', '2')]) {
    assert.deepEqual(candidates([song], [other], rows), rows)
  }
  assert.deepEqual(candidates([{ ...song, source: 'local' }], [], rows), [])
  assert.throws(() => candidates([song], null, rows))
})

test('partial audio and matching sidecars (.lrc/.jpg), ignores unrelated files', async t => {
  const { root, row, moved, run } = setupDir(t)
  Object.assign(row, { status: 'pause', isComplate: false, downloaded: 8 })
  for (const ext of ['wav', 'lrc', 'jpg', 'txt']) writeFileSync(join(root, 'a.' + ext), '12345678')
  await run()
  assert.equal(moved.length, 1)
  row.isComplate = true
  moved.length = 0
  await run()
  assert.equal(moved.length, 3)
  assert.ok(moved.includes(join(root, 'a.wav')))
  assert.ok(moved.includes(join(root, 'a.lrc')))
  assert.ok(moved.includes(join(root, 'a.jpg')))
  assert.ok(!moved.includes(join(root, 'a.txt')))
})

test('single delete, batch delete, unlove, clear list, and delete custom list sync-delete files and records', async t => {
  const h = await createHarness(t)
  const s1 = makeSong('wy_1', 'wy', '101')
  const s2 = makeSong('kw_2', 'kw', '202')
  const s3 = makeSong('tx_3', 'tx', '303')
  const s4 = makeSong('kg_4', 'kg', '404')
  const s5 = makeSong('mg_5', 'mg', '505')

  const createFiles = (base) => {
    const audio = join(h.savePath, `${base}.mp3`)
    const lrc = join(h.savePath, `${base}.lrc`)
    writeFileSync(audio, 'audio-bytes')
    writeFileSync(lrc, '[00:00.00]lyric')
    return { audio, lrc }
  }
  const f1 = createFiles('song1')
  const f2 = createFiles('song2')
  const f3 = createFiles('song3')
  const f4 = createFiles('song4')
  const f5 = createFiles('song5')

  h.lists.set('love', [s1, s2, s3])
  h.lists.set('default', [s4])
  h.userLists.push({ id: 'user_1', name: '自建歌单1', locationUpdateTime: null })
  h.lists.set('user_1', [s5])

  h.setDownloadRows([
    makeTask(s1, f1.audio, 'mp3'),
    makeTask(s2, f2.audio, 'mp3'),
    makeTask(s3, f3.audio, 'mp3'),
    makeTask(s4, f4.audio, 'mp3'),
    makeTask(s5, f5.audio, 'mp3'),
  ])

  // 1) 单删 / 取消喜欢
  const r1 = await h.invokeUserDelete({ kind: 'songs', listId: 'love', ids: [s1.id] })
  assert.equal(r1.result.count, 2)
  assert.deepEqual(r1.result.removed, [`${s1.id}_128k_mp3`])
  assert.equal(existsSync(f1.audio), false)
  assert.equal(existsSync(f1.lrc), false)

  // 2) 批量删除选中歌曲
  const r2 = await h.invokeUserDelete({ kind: 'songs', listId: 'love', ids: [s2.id, s3.id] })
  assert.equal(r2.result.count, 4)
  assert.equal(existsSync(f2.audio), false)
  assert.equal(existsSync(f3.audio), false)
  assert.equal(h.lists.get('love').length, 0)

  // 3) 清空歌单（default）
  const r3 = await h.invokeUserDelete({ kind: 'clear', ids: ['default'] })
  assert.equal(r3.result.count, 2)
  assert.equal(existsSync(f4.audio), false)
  assert.equal(existsSync(f4.lrc), false)

  // 4) 删除整个自建歌单
  const r4 = await h.invokeUserDelete({ kind: 'lists', ids: ['user_1'] })
  assert.equal(r4.result.count, 2)
  assert.equal(existsSync(f5.audio), false)
  assert.equal(existsSync(f5.lrc), false)
  assert.equal(h.getDownloadRows().length, 0)
})

test('shared song across two playlists preserves download record and files until last reference is deleted', async t => {
  const h = await createHarness(t)
  const s1 = makeSong('wy_shared', 'wy', '777')
  const audio = join(h.savePath, 'shared.flac')
  const lrc = join(h.savePath, 'shared.lrc')
  writeFileSync(audio, 'flac-data')
  writeFileSync(lrc, '[00:01.00]line')

  h.userLists.push({ id: 'u_a', name: 'A', locationUpdateTime: null }, { id: 'u_b', name: 'B', locationUpdateTime: null })
  h.lists.set('u_a', [s1])
  h.lists.set('u_b', [{ ...s1, id: 'wy_alias', meta: { songmid: '777' } }])
  h.setDownloadRows([makeTask(s1, audio, 'flac')])

  // 只删 u_a 中的一份 -> 仍存在于 u_b（按 source + songmid 匹配），保留下载记录与文件
  const first = await h.invokeUserDelete({ kind: 'songs', listId: 'u_a', ids: [s1.id] })
  assert.equal(first.plan.token, '')
  assert.equal(first.result, null)
  assert.equal(h.getDownloadRows().length, 1)
  assert.equal(existsSync(audio), true)
  assert.equal(existsSync(lrc), true)

  // 删除最后一处引用 u_b -> 同步删除
  const second = await h.invokeUserDelete({ kind: 'lists', ids: ['u_b'] })
  assert.equal(second.result.count, 2)
  assert.equal(h.getDownloadRows().length, 0)
  assert.equal(existsSync(audio), false)
  assert.equal(existsSync(lrc), false)
})

test('removing a song from love cascades to all custom playlists and sync-deletes download record and local files', async t => {
  const h = await createHarness(t)
  const s1 = makeSong('wy_cascade', 'wy', '888')
  const audio = join(h.savePath, 'cascade.flac')
  const lrc = join(h.savePath, 'cascade.lrc')
  writeFileSync(audio, 'flac-data')
  writeFileSync(lrc, '[00:01.00]line')

  h.userLists.push({ id: 'u_a', name: 'A', locationUpdateTime: null })
  h.lists.set('love', [s1])
  h.lists.set('default', [s1])
  h.lists.set('u_a', [{ ...s1, id: 'wy_cascade_alias', meta: { songmid: '888' } }])
  h.setDownloadRows([makeTask(s1, audio, 'flac')])

  const res = await h.invokeUserDelete({ kind: 'songs', listId: 'love', ids: [s1.id] })
  assert.equal(h.lists.get('love').length, 0)
  assert.equal(h.lists.get('default').length, 0)
  assert.equal(h.lists.get('u_a').length, 0)
  assert.equal(res.result.count, 2)
  assert.equal(h.getDownloadRows().length, 0)
  assert.equal(existsSync(audio), false)
  assert.equal(existsSync(lrc), false)
})

test('move playlist and toggle source underlying calls never trigger sync download deletion', async t => {
  const h = await createHarness(t)
  const s1 = makeSong('wy_move', 'wy', '888')
  const audio = join(h.savePath, 'move.mp3')
  writeFileSync(audio, 'mp3-data')

  h.userLists.push({ id: 'u_target', name: '目标', locationUpdateTime: null })
  h.lists.set('love', [s1])
  h.lists.set('u_target', [])
  h.setDownloadRows([makeTask(s1, audio, 'mp3')])

  // 移动歌单调用 list_music_move
  await h.eventList.list_music_move('love', 'u_target', [s1])
  assert.equal(h.lists.get('love').length, 0)
  assert.equal(h.lists.get('u_target').length, 1)
  assert.equal(h.getDownloadRows().length, 1)
  assert.equal(existsSync(audio), true)

  // 换源调用底层 list_music_remove（不走 list_user_delete）
  await h.eventList.list_music_remove('u_target', [s1.id])
  assert.equal(h.lists.get('u_target').length, 0)
  assert.equal(h.getDownloadRows().length, 1)
  assert.equal(existsSync(audio), true)

  // 静态断言：换源、移动、导入备份不引用 userDelete
  const toggleSrc = read('renderer/views/List/MusicList/useMusicToggle.js')
  assert.ok(!toggleSrc.includes('userDelete'))
  assert.ok(toggleSrc.includes("from '@renderer/store/list/listManage'"))
  assert.ok(!read('renderer/components/common/ListAddModal.vue').includes('userDelete'))
  assert.ok(!read('renderer/components/common/ListAddMultipleModal.vue').includes('userDelete'))
  assert.ok(!read('renderer/views/Setting/components/SettingOther.vue').includes('userDelete'))
})

test('disabling download.syncDelete keeps download records and files; default is true and validated strictly', async t => {
  const defaultSrc = read('common/defaultSetting.ts')
  assert.match(defaultSrc, /'download\.syncDelete':\s*true/)
  const mainUtilsSrc = read('main/utils/index.ts')
  assert.match(mainUtilsSrc, /if\s*\(key\s*===\s*'download\.syncDelete'\)\s*return\s*typeof\s*value\s*===\s*'boolean'/)

  const h = await createHarness(t, { 'download.syncDelete': false })
  const s1 = makeSong('wy_off', 'wy', '999')
  const audio = join(h.savePath, 'keep.mp3')
  const lrc = join(h.savePath, 'keep.lrc')
  writeFileSync(audio, 'mp3-data')
  writeFileSync(lrc, '[00:00.00]keep')

  h.lists.set('love', [s1])
  h.setDownloadRows([makeTask(s1, audio, 'mp3')])

  const res = await h.invokeUserDelete({ kind: 'songs', listId: 'love', ids: [s1.id] })
  assert.equal(res.plan.token, '')
  assert.equal(res.result, null)
  assert.equal(h.lists.get('love').length, 0)
  assert.equal(h.getDownloadRows().length, 1)
  assert.equal(existsSync(audio), true)
  assert.equal(existsSync(lrc), true)
})

test('running download task is stopped before finishing and removes partial residual file', async t => {
  const h = await createHarness(t)
  const s1 = makeSong('wy_run', 'wy', '555')
  const audio = join(h.savePath, 'partial.mp3')
  writeFileSync(audio, 'partial-bytes')

  h.lists.set('love', [s1])
  const row = makeTask(s1, audio, 'mp3', { isComplate: false, status: 'run', downloaded: 13 })
  h.setDownloadRows([row])

  const { plan, result } = await h.invokeUserDelete({ kind: 'songs', listId: 'love', ids: [s1.id] }, async() => {
    // 模拟渲染进程停止下载任务并将状态写回 pause
    row.status = 'pause'
  })
  assert.deepEqual(plan.ids, [row.id])
  assert.equal(result.count, 1)
  assert.deepEqual(result.removed, [row.id])
  assert.equal(h.getDownloadRows().length, 0)
  assert.equal(existsSync(audio), false)
})

test('fail closed for outside dir, traversal, junction/symlink, hardlink, directory, ADS, shared and local scan', async t => {
  const { root, row, moved, run, dir } = setupDir(t)
  const file = row.metadata.filePath
  const outside = join(dir, 'outside.wav')
  writeFileSync(file, 'data')
  writeFileSync(outside, 'secret')
  symlinkSync(dir, join(root, 'escape_junction'), 'junction')
  symlinkSync(root, join(root, 'link'), 'junction')
  linkSync(outside, join(root, 'hard.wav'))
  mkdirSync(join(root, 'd.wav'))

  const badPaths = [
    outside,
    root + '/x/../a.wav',
    root + '\\..\\outside.wav',
    join(root, 'escape_junction', 'outside.wav'),
    join(root, 'link', 'a.wav'),
    join(root, 'hard.wav'),
    join(root, 'd.wav'),
    file + ':ads',
    '\\\\server\\share\\a.wav',
  ]
  for (const badPath of badPaths) {
    row.metadata.filePath = badPath
    row.metadata.fileName = badPath.split(/[\\/]/).pop()
    await assert.rejects(run())
  }

  // 目录本身是 junction 也必须拒绝
  const linkRoot = join(dir, 'root_junction')
  symlinkSync(root, linkRoot, 'junction')
  assert.throws(() => inspect(linkRoot, join(linkRoot, 'a.wav')), /Unsafe download path/)

  // 共享下载记录或本地扫描音乐共享同基名文件必须拒绝
  row.metadata.filePath = file
  row.metadata.fileName = 'a.wav'
  await assert.rejects(run([row, { ...row, id: 'other' }]), /Shared download/)
  await assert.rejects(run([row], [{ source: 'local', meta: { filePath: file } }]), /Shared download/)
  assert.deepEqual(moved, [])
  assert.equal(existsSync(outside), true)
})

test('trashWithRetry retries transient EBUSY and propagates permanent failure without dropping DB row', async t => {
  let calls = 0
  await trashWithRetry('x.mp3', async() => {
    calls++
    if (calls < 3) {
      const err = new Error('resource busy')
      err.code = 'EBUSY'
      throw err
    }
  }, 5, 5)
  assert.equal(calls, 3)

  const h = await createHarness(t)
  const s1 = makeSong('wy_busy', 'wy', '666')
  const audio = join(h.savePath, 'busy.mp3')
  writeFileSync(audio, 'locked')
  h.lists.set('love', [s1])
  h.setDownloadRows([makeTask(s1, audio, 'mp3')])
  h.setTrashImpl(async() => {
    throw new Error('permanent failure')
  })

  const { result } = await h.invokeUserDelete({ kind: 'songs', listId: 'love', ids: [s1.id] })
  assert.equal(result.failed, true)
  assert.equal(result.count, 0)
  assert.deepEqual(result.removed, [])
  assert.equal(h.getDownloadRows().length, 1)
  assert.equal(existsSync(audio), true)
})

test('all user-delete renderer entry points are wired to userDelete module', () => {
  const wiredFiles = [
    'renderer/views/List/MusicList/useMusicActions.js',
    'renderer/store/listMeta.ts',
    'renderer/core/player/action.ts',
    'renderer/core/useApp/usePlayer/usePlayStatus.ts',
    'renderer/components/layout/Aside/index.vue',
    'renderer/views/List/MyList/index.vue',
    'renderer/views/List/MyList/components/DuplicateMusicModal.vue',
    'renderer/components/layout/PlayQueueDrawer.vue',
  ]
  for (const file of wiredFiles) {
    assert.ok(read(file).includes('userDelete'), `${file} must route through userDelete`)
  }
  assert.ok(filesFor)
})

test('reject a junction above the save directory and swapped target during trash retry', async t => {
  const h = await createHarness(t)
  const link = join(h.dir, 'alias')
  const sub = join(h.savePath, 'group')
  mkdirSync(sub)
  symlinkSync(h.savePath, link, 'junction')
  const audio = join(sub, 'song.mp3')
  writeFileSync(audio, 'audio')
  assert.throws(() => inspect(join(link, 'group'), join(link, 'group', 'song.mp3')))
  const song = makeSong()
  h.lists.set('love', [song])
  h.setDownloadRows([makeTask(song, audio)])
  let attempts = 0
  h.setTrashImpl(async () => {
    attempts++
    if (attempts === 1) {
      rmSync(audio)
      mkdirSync(audio)
      throw Error('busy')
    }
  })
  const { result } = await h.invokeUserDelete({ kind: 'clear', ids: ['love'] })
  assert.equal(attempts, 1)
  assert.equal(result.failed, true)
  assert.equal(h.getDownloadRows().length, 1)
})

test('recheck references between phases and preserve local scan even on whole-list clear', async t => {
  const h = await createHarness(t)
  const song = makeSong()
  const audio = join(h.savePath, 'song.mp3')
  writeFileSync(audio, 'audio')
  h.setDownloadRows([makeTask(song, audio)])
  h.lists.set('love', [song])
  await h.invokeUserDelete({ kind: 'clear', ids: ['love'] }, () => h.lists.set('default', [song]))
  assert.equal(h.getDownloadRows().length, 1)
  h.lists.get('default').push({ source: 'local', id: 'local', meta: { filePath: audio } })
  await h.invokeUserDelete({ kind: 'clear', ids: ['default'] })
  assert.equal(h.getDownloadRows().length, 1)
  assert.deepEqual(h.trashed, [])
})

test('failed list write and uncertain final DB read cannot clean downloads', async t => {
  const h = await createHarness(t)
  const song = makeSong()
  const audio = join(h.savePath, 'song.mp3')
  writeFileSync(audio, 'audio')
  h.setDownloadRows([makeTask(song, audio)])
  h.lists.set('love', [song])
  h.eventList.list_music_remove = async () => { throw Error('write failed') }
  await assert.rejects(h.invokeUserDelete({ kind: 'songs', listId: 'love', ids: [song.id] }))
  const { result } = await h.invokeUserDelete({ kind: 'clear', ids: ['love'] }, () => {
    globalThis.lx.worker.dbService.getAllUserList = async () => { throw Error('unavailable') }
  })
  assert.equal(result.failed, true)
  assert.equal(h.getDownloadRows().length, 1)
  assert.deepEqual(h.trashed, [])
})

test('player release follows actual media URL, not stale task ID or online fallback', async () => {
  const src = read('renderer/store/list/userDelete.ts')
  const code = src.slice(src.indexOf('const normalizePath'), src.indexOf('const formatResultToast'))
  const matches = new Function('getCurrentAudioSrc', 'playMusicInfo', stripTypeScriptTypes(code) + ';return isPlayingPlannedDownload')
  const plan = { ids: ['a'], filePaths: ['C:\\audio\\test 1.wav'] }
  const current = { musicInfo: { id: 'a', progress: 1 } }
  assert.ok(matches(() => 'file:///C:/audio/test%201.wav', current)(plan))
  for (const url of ['https://example.org/song', 'file:///C:/audio/test2.wav']) {
    assert.equal(matches(() => url, current)(plan), false)
  }
})
