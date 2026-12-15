import test from 'node:test'
import assert from 'node:assert/strict'
import {
  FOLDER_PREFIX,
  isFolderId,
  getFolderName,
  makeFolderId,
  parsePlaylistName,
  getFolderChildLists,
  buildPlaylistTree,
} from '../src/renderer/utils/playlistFolders.ts'

const makeList = (id, name) => ({ id, name, sourceListId: undefined })

test('folder id helpers round-trip cleanly', () => {
  const id = makeFolderId('日系二次元')
  assert.equal(id, `${FOLDER_PREFIX}日系二次元`)
  assert.equal(isFolderId(id), true)
  assert.equal(getFolderName(id), '日系二次元')
  assert.equal(isFolderId('love'), false)
  assert.equal(isFolderId(null), false)
})

test('parsePlaylistName splits folder and child label only on valid " / "', () => {
  assert.deepEqual(parsePlaylistName('日系二次元 / 泽野弘之专区'), { folder: '日系二次元', label: '泽野弘之专区' })
  assert.deepEqual(parsePlaylistName('普通歌单'), { folder: null, label: '普通歌单' })
  assert.deepEqual(parsePlaylistName(' / 空前缀'), { folder: null, label: ' / 空前缀' })
  assert.deepEqual(parsePlaylistName('空后缀 / '), { folder: null, label: '空后缀 / ' })
})

test('buildPlaylistTree groups folder children and preserves flat items in order', () => {
  const lists = [
    makeList('1', '日系二次元 / 泽野弘之专区'),
    makeList('2', '单独歌单'),
    makeList('3', '日系二次元 / 燃系番剧 OP·ED'),
    makeList('4', '华语与国创 / 华语女声流行'),
  ]
  const tree = buildPlaylistTree(lists)
  assert.equal(tree.length, 3)
  assert.equal(tree[0].type, 'folder')
  assert.equal(tree[0].name, '日系二次元')
  assert.deepEqual(tree[0].children.map(c => c.label), ['泽野弘之专区', '燃系番剧 OP·ED'])
  assert.equal(tree[1].type, 'item')
  assert.equal(tree[1].list.id, '2')
  assert.equal(tree[2].type, 'folder')
  assert.equal(tree[2].name, '华语与国创')
  assert.deepEqual(getFolderChildLists('日系二次元', lists).map(l => l.id), ['1', '3'])
})
