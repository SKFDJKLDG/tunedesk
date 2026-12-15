import { ref } from '@common/utils/vueTools'
import { playMusicInfo } from '@renderer/store/player/state'
import { appSetting } from '@renderer/store/setting'
import { toOldMusicInfo } from '@renderer/utils'
import musicSdk from '@renderer/utils/musicSdk'
import { lanes, rankAvailable } from './sourcePolicy'
import { enabled, history, ordered, results, saveOrder, testing } from './sourcePool'
import { probe } from './sourceProbe'

const platforms = ['tx', 'kw', 'kg', 'mg', 'wy'] as const
const sample = { name: '晴天', singer: '周杰伦' }
const samples = [
  { ...sample, source: 'tx', songmid: '0039MnYb0qxYhV', strMediaMid: '0039MnYb0qxYhV' },
  { ...sample, source: 'wy', songmid: 186016 },
] as const
const current = () => {
  const item = playMusicInfo.musicInfo
  return item && 'progress' in item ? item.metadata.musicInfo : item
}
const title = (song: ReturnType<typeof current>) => {
  const { name, singer } = song ?? sample
  return '《' + name + ' - ' + singer + '》' + (song ? '（' + song.source + '）' : '（内置多平台样本）')
}
export const preview = () => title(current())
export const tested = ref('')
export const onlyPassed = () => {
  const ids = ordered().map(api => api.id)
  const disabled = ids.filter(id => !results[id]?.score)
  if (!testing.value && disabled.length < ids.length) saveOrder(ids, disabled)
}

export const benchmark = async() => {
  if (testing.value) return
  testing.value = true
  history.reset()
  for (const id of Object.keys(results)) Reflect.deleteProperty(results, id)
  const song = current()
  tested.value = title(song)
  const { name, singer } = song ?? sample
  const search = async(source: typeof platforms[number]) => {
    const data = await musicSdk[source].musicSearch.search(name + ' ' + singer, 1, 10).catch(() => null)
    return data?.list.find((item: { name: string, singer: string }) => item.name === name && item.singer.includes(singer))
  }
  const cache = new Map<string, ReturnType<typeof search>>()
  const pool = ordered().filter(api => enabled(api.id))
  const ctl = new AbortController()
  const size = lanes(appSetting['common.sourceConcurrency'], pool.length)
  const check = async(api: LX.UserApi.UserApiInfo) => {
    const begin = performance.now()
    results[api.id] = { platform: '', ms: 0, status: '测速中' }
    try {
      const item = await probe(api, 'flac24bit', appSetting['common.sourceTimeout'] * 1000, ctl.signal, async(sources, signal) => {
        if (song && song.source !== 'local' && sources[song.source]?.actions.includes('musicUrl')) {
          results[api.id].platform = song.source
          return { source: song.source, musicInfo: toOldMusicInfo(song) }
        }
        if (!song) {
          const builtIn = samples.find(item => sources[item.source]?.actions.includes('musicUrl'))
          if (builtIn) {
            results[api.id].platform = builtIn.source
            return { source: builtIn.source, musicInfo: builtIn }
          }
        }
        for (const source of platforms) {
          if (!sources[source]?.actions.includes('musicUrl')) continue
          results[api.id].platform = source
          if (!cache.has(source)) cache.set(source, search(source))
          const musicInfo = await cache.get(source)
          signal.throwIfAborted()
          if (musicInfo) return { source, musicInfo }
        }
        throw new Error('未匹配曲目')
      })
      const { quality, speed, ms, platform, estimated } = item
      results[api.id] = { platform, ms, status: estimated ? '已采样' : '可用', score: { quality, speed, ms, estimated } }
    } catch (err) {
      results[api.id].status = (err as Error).message
      results[api.id].ms = Math.round(performance.now() - begin)
    }
  }
  try {
    for (let i = 0; i < pool.length; i += size) await Promise.all(pool.slice(i, i + size).map(check))
    const ranked = rankAvailable(pool.map(api => api.id), results)
    const ids = ordered().map(api => api.id)
    if (ranked.length === ids.filter(enabled).length && ranked.every(id => ids.includes(id) && enabled(id))) {
      saveOrder(ids.map(id => enabled(id) ? ranked.shift()! : id))
    }
  } finally {
    testing.value = false
  }
}
