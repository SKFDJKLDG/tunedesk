import test from 'node:test'
import assert from 'node:assert/strict'
import { repository, slugs, health, classify, parseSource, mergeSources } from '../src/main/modules/userApi/syncPolicy.ts'
import { sourceSettings } from '../src/renderer/core/sourcePolicy.ts'

const repo = repository('https://github.com/Pdone/lx-music-source/')
const source = (syncSlug, name, syncStatus = '可用', body = 'throw Error()') => ({
  ...parseSource('/**\n * @name ' + name + '\n * @version 1\n */\n' + body), syncSlug, syncStatus,
})
const merge = (rows, entries, excluded = []) => mergeSources(rows, repo, entries, excluded)

test('仓库地址、直连和代理目录去重，排除归档', () => {
  assert.equal(repo, 'pdone/lx-music-source')
  for (const bad of ['http://github.com/x/y','https://github.com/a/b?foo','https://github.com/a/..','https://github.com.evil/a/b']) assert.throws(() => repository(bad))
  assert.deepEqual(slugs('https://raw.githubusercontent.com/o/r/main/a/latest.js\nhttps://proxy/raw.githubusercontent.com/o/r/main/a/latest.js\n./b/latest.js archive/c/latest.js archive/latest.js'), ['a','b'])
  assert.throws(() => slugs('<html>'))
})

test('状态表缺失、空、错误值与错误时间均中止', () => {
  for (const sources of [null, {}, [], { a: '未知' }, { b: '可用' }]) {
    assert.throws(() => health(JSON.stringify({ sources, updated_at: '2026-01-01 00:00' }), ['a']))
  }
  assert.throws(() => health('{"sources":{"a":"可用"}}', ['a']))
})

test('两种过滤及无标注', () => {
  const ids = ['a','b','c','d']
  const { map } = health(JSON.stringify({ sources: { a: '可用', b:'异常', c:'失效' }, updated_at: '2026-01-01 00:00' }), ids)
  assert.deepEqual(classify(ids, map, false).excluded, ['c'])
  assert.deepEqual(classify(ids, map, true).excluded, ['b','c','d'])
  assert.equal(classify(ids, map, false).keep.at(-1).status, '未标注')
})

test('拒绝危险文本与 HTML，正常文本不执行', () => {
  for (const body of ['shutdown /s','child_process','execSync','Stop-Computer','<html>']) assert.throws(() => source('x','x','可用',body))
  assert.throws(() => parseSource('<html>'))
  assert.equal(source('x','x').version, '1')
})

test('历史三源原位合并，保留手动同名冲突和禁用项', () => {
  const entries = [source('grass','野草🌾'),source('flower','野花🌷'),source('feichangdao','非常刀')]
  const old = entries.map(({ name, syncSlug }) => ({ name, id:syncSlug, script:'old' }))
  const manual = { name:'手动', id:'mine',script:'other' }
  const result = merge([...old,manual], [...entries,source('new','手动')])
  assert.equal(result.changed,3)
  assert.equal(result.failed.length,1)
  assert.deepEqual(result.rows.map(row => row.id), ['feichangdao','flower','grass','mine'])
  assert.equal(result.rows.at(-1), manual)
  assert.deepEqual(sourceSettings(result.rows.map(row => row.id), ['mine','deleted'])['common.disabledSources'], ['mine'])
})

test('内容优先于名称，重复同步幂等，slug 优先于改名', () => {
  const a = source('a','A')
  const first = merge([{ id:'1', name:'别名',script:a.script }], [a,{...a,syncSlug:'z'}])
  assert.equal(first.rows.length,1)
  const again = merge(first.rows,[a])
  assert.deepEqual(again.rows,first.rows)
  assert.equal(again.changed + again.added + again.removed,0)
  assert.equal(merge(again.rows,[source('a','新名')]).rows[0].id,'1')
})

test('只清除本仓显式排除，分组排序及主源切换', () => {
  const old = merge([], [source('bad','旧'),source('gone','未列')]).rows
  const other = { ...old[0], id:'other',syncRepo:'other/repo' }
  const result = merge([...old,other], [source('a','未知','未标注'),source('d','D'),source('b','异常','异常'),source('c','C')], ['bad'])
  assert.equal(result.removed,1)
  assert.deepEqual(result.rows.map(row => row.syncSlug), ['c','d','b','a','gone','bad'])
  assert.equal(sourceSettings(result.rows.map(row => row.id), [])['common.apiSource'], result.rows[0].id)
})
