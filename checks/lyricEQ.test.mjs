import ts from 'typescript'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { nearest, center, returnDelay, seekSeconds } from '../src/renderer/core/lyricPosition.ts'
import { initialEQ, restoreEQ, presets, canProcess } from '../src/renderer/plugins/player/equalizer.ts'

test('variable-height lyric selection and rebound target', () => {
  const lines = [20, 80, 20].map((offsetHeight, i) => ({ offsetHeight, offsetTop: [0, 20, 100][i] }))
  assert.equal(nearest(lines, -1), lines[0])
  assert.equal(nearest(lines, 82), lines[1])
  assert.equal(nearest(lines, 86), lines[2])
  assert.equal(center(lines[1]), 60)
  assert.ok(returnDelay >= 2500 && returnDelay <= 3000)
})

test('seek accounts for embedded and temporary offsets, clamping to duration', () => {
  assert.equal(seekSeconds(3000, 100, 500, 10), 2.4)
  assert.equal(seekSeconds(3000, 0, -500, 0), 3.5)
  assert.equal(seekSeconds(3000, 0, -500, 3), 3)
  assert.equal(seekSeconds(0, 0, 500, 3), 0)
})

test('ten bands, preset range, custom state and corrupt storage', () => {
  assert.equal(Object.keys(presets).length, 12)
  for (const gains of Object.values(presets)) {
    assert.equal(gains.length, 10)
    assert.ok(gains.every(n => Math.abs(n) <= 12))
  }
  const eq = { ...initialEQ(), enabled: true, bass: true, surround: true, name: '自定义' }
  eq.custom[0] = -12
  assert.deepEqual(restoreEQ(JSON.stringify(eq)), eq)
  eq.custom[0] = 13
  assert.deepEqual(restoreEQ(JSON.stringify(eq)), initialEQ())
  assert.deepEqual(restoreEQ('{'), initialEQ())
})

test('unknown, remote, network share and opaque sources stay native', () => {
  const page = 'file:///app/index.html'
  assert.ok(canProcess('file:///C:/track.wav', page))
  for (const url of ['http://localhost/music', 'https://cdn.example/test', 'file://server/music', 'blob:null/abc', 'unknown']) {
    assert.equal(canProcess(url, page), false)
  }
  assert.ok(canProcess('blob:https://app.example/id', 'https://app.example/'))
})

test('source routing keeps listeners and state but never reuses the local element for remote playback', () => {
  const source = readFileSync(new URL('../src/renderer/plugins/player/index.ts', import.meta.url), 'utf8')
  const { outputText } = ts.transpileModule(source.replaceAll('import.meta.url', "'file:///app/'"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  })
  class Audio extends EventTarget {
    pause() {}
    removeAttribute(name) { delete this[name] }
    load() {}
  }
  const window = { Audio, lxData: {} }
  const player = {}
  const vue = { ref: value => ({ value }), reactive: value => value, watch() {} }
  const load = name => name === './equalizer' ? { restoreEQ, canProcess } : vue
  Function('exports', 'require', 'window', 'localStorage', 'location', outputText)(
    player, load, window, { getItem: () => null }, { href: 'file:///app/index.html' })
  player.createAudio()
  player.setResource('file:///C:/tone.wav')
  const local = window.lxData.audio
  const seen = []
  const off = player.onPlaying(() => seen.push(window.lxData.audio))
  player.setPlaybackRate(1.25)
  player.setVolume(0.4)
  player.setResource('http://127.0.0.1/tone')
  const remote = window.lxData.audio
  assert.notEqual(local, remote)
  assert.equal(remote, player.getNativeAudio())
  assert.equal(remote.crossOrigin, undefined)
  assert.equal(remote.playbackRate, 1.25)
  assert.equal(remote.volume, 0.4)
  local.dispatchEvent(new Event('playing'))
  remote.dispatchEvent(new Event('playing'))
  player.setResource('file:///C:/next.wav')
  assert.equal(window.lxData.audio, local)
  local.dispatchEvent(new Event('playing'))
  off()
  local.dispatchEvent(new Event('playing'))
  assert.deepEqual(seen, [remote, local])
})
