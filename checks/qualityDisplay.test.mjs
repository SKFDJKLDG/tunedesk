import test from 'node:test'
import assert from 'node:assert/strict'
import { qualityDisplay } from '../src/renderer/core/qualityDisplay.ts'

test('实播独立于偏好，切歌清空，估计不冒充实测', () => {
  assert.equal(qualityDisplay({ quality:'flac' }, 'flac24bit').badge, 'SQ')
  assert.equal(qualityDisplay(null, '128k').badge, '音质')
  assert.equal(qualityDisplay({ quality:'192k' }, '320k').badge, '192k')
  assert.match(qualityDisplay({ quality:'128k', estimated:true }, '128k').message, /未实测/)
  assert.match(qualityDisplay({ quality:'128k' }, 'flac').message, /音源实得标准（高音质暂不可用）/)
  assert.equal(qualityDisplay({ quality:'128k' }, '128k').message, '当前播放：标准')
})

test('other MP3 frame rates are not measured standard', async () => {
  const { identify } = await import('../src/renderer/core/sourceSample.ts')
  const frame = identify(Buffer.from([255,251,160,0]),'128k','audio/mpeg')
  assert.equal(qualityDisplay(frame,'flac').badge,'音质')
  assert.equal(qualityDisplay({quality:'128k',estimated:true},'128k').badge,'约128k')
})
