import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createTranslator, plan } from '../src/main/lyricTranslate.ts'

const source = '[ar:private]\r\n[00:01.00][00:03.000] hello\r\n\r\n[00:02]world\r\n[00:04]\r\n'
const request = { id: 'private-id', source, platform: '[00:02.00]世界', target: 'zh-CN' }

test('preserves tags, multi-time lines, whitespace and metadata; Chinese reuse by timestamp', () => {
  const { texts, fill } = plan(request)
  assert.deepEqual(texts, ['hello'])
  assert.equal(fill(new Map([['hello', '你好']])), source.replace('hello', '你好').replace('world', '世界'))
  assert.deepEqual(plan({ ...request, platform: '[00:02]世界です' }).texts, ['hello', 'world'])
  assert.deepEqual(plan({ ...request, target: 'ja' }).texts, ['hello', 'world'])
})

async function fixture(t, fetch) {
  const dir = await mkdtemp(join(tmpdir(), 'translate-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  t.mock.method(globalThis, 'fetch', fetch)
  return createTranslator(dir)
}

test('out of order responses, disk cache, invalidation and disabled modes', async t => {
  const calls = []
  const translate = await fixture(t, async url => {
    const text = new URL(url).searchParams.get('q')
    calls.push(text)
    assert.ok(!url.includes('private'))
    if (text === 'hello') await new Promise(resolve => setTimeout(resolve, 20))
    return Response.json([[[text.toUpperCase()]]])
  })
  const input = { ...request, target: 'ko' }
  for (const target of ['off', 'platform']) await translate({ ...input, target })
  assert.equal(calls.length, 0)
  for (let i = 0; i < 2; i++) assert.equal(await translate(input), source.replace('hello', 'HELLO').replace('world', 'WORLD'))
  assert.deepEqual(calls, ['hello', 'world'])
  for (const patch of [{ id: 'b' }, { target: 'ja' }, { source: source + '\n' }]) await translate({ ...input, ...patch })
  assert.equal(calls.length, 8)
})

test('bad primary, secondary fallback, malformed failure', async t => {
  let fail = false
  const translate = await fixture(t, async url => Response.json(!fail && url.includes('clients5') ? [['你好', 'en']] : []))
  assert.match(await translate(request), /你好/)
  fail = true
  assert.equal(await translate({ ...request, id: 'new' }), '')
})

test('switch cancels an outstanding request', async t => {
  let started
  const ready = new Promise(resolve => { started = resolve })
  const translate = await fixture(t, async (_, { signal }) => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('cancel')))
    started()
  }))
  const older = translate(request)
  await ready
  await translate({ ...request, target: 'off' })
  assert.equal(await older, '')
})

test('IPC wiring includes language and translated lyric status in both windows', async () => {
  const read = async file => readFile(new URL('../src/' + file, import.meta.url), 'utf8')
  assert.match(await read('main/modules/winLyric/utils.ts'), /player\.lyricLanguage/)
  assert.match(await read('renderer-lyric/core/mainWindowChannel.ts'), /translationStatus.value = event.data.translationStatus/)
  assert.match(await read('renderer/core/lyric.ts'), /tlrc: displayTranslation\(\)/)
})

test('player distinguishes centiseconds, milliseconds and whole seconds', async () => {
  const code = await readFile(new URL('../src/common/utils/lyric-font-player/line-player.js', import.meta.url), 'utf8')
  const stub = code.replace(/^import .*$/m, 'class TimeoutTools {}')
  const { default: Player } = await import('data:text/javascript;base64,' + Buffer.from(stub).toString('base64'))
  const player = new Player()
  player.setLyric('[00:01.01][00:02]A\n[00:01.001]B', ['[00:01.010][00:02.000]甲\n[00:01.001]乙'])
  assert.deepEqual(player.lines.map(line => [line.time, line.extendedLyrics]), [[1001, ['乙']], [1010, ['甲']], [2000, ['甲']]])
})

test('hour tags and word timing do not enter outbound text', () => {
  const req = { ...request, source: '[01:02:03.234]<12,23>first<02:03.00> light\n[00:02]file:///private\n[00:03][ar:private]' }
  assert.deepEqual(plan(req).texts, ['first light'])
})

test('all platform lines reused without network', async t => {
  const translate = await fixture(t, async () => { throw Error('unexpected network') })
  const platform = '[00:02]世界\n[00:01.0][00:03.00]你好'
  assert.equal(await translate({ ...request, platform }), source.replace('hello', '你好').replace('world', '世界'))
  assert.equal(globalThis.fetch.mock.callCount(), 0)
})
