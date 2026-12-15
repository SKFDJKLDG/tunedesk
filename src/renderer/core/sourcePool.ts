import { reactive, ref } from '@common/utils/vueTools'
import { userApi } from '@renderer/store'
import { appSetting, mergeSetting, updateSetting } from '@renderer/store/setting'
import { probe, type Candidate } from './sourceProbe'
import { toOldMusicInfo } from '@renderer/utils'
import { getOtherSource } from './music/utils'
import { compareSources, qualities, playTarget, trackTiers, sourceSettings, playbackHistory, compete, lanes, timed, type Score } from './sourcePolicy'
import { saveMusicUrl, getMusicUrl as getStoreMusicUrl } from '@renderer/utils/ipc'

type Track = LX.Music.MusicInfoOnline
type Api = LX.UserApi.UserApiInfo
export const history = playbackHistory()
export const testing = ref(false)
export const playingQuality = ref<Pick<Score, 'quality' | 'estimated' | 'unknownRate'> | null>(null)
export const results = reactive<Record<string, { platform: string, ms: number, status: string, score?: Score }>>({})
export const ordered = () => {
  const order = appSetting['common.sourceOrder']
  const ids = order.length ? order : [appSetting['common.apiSource']]
  const rank = (api: Api) => ids.includes(api.id) ? ids.indexOf(api.id) : Infinity
  return [...userApi.list].sort((a, b) => rank(a) - rank(b))
}
export const enabled = (id: string) => !appSetting['common.disabledSources'].includes(id)
export const saveOrder = (ids: string[], disabled = appSetting['common.disabledSources']) => {
  history.reset()
  urlCache.clear()
  const setting = sourceSettings(ids, disabled)
  if (setting['common.apiSource'] === appSetting['common.apiSource'] &&
    JSON.stringify(ids) === JSON.stringify(appSetting['common.sourceOrder']) &&
    JSON.stringify(setting['common.disabledSources']) === JSON.stringify(appSetting['common.disabledSources'])) return
  mergeSetting(setting)
  updateSetting(setting)
}

const URL_CACHE_TTL = 20 * 60 * 1000
const URL_CACHE_MAX = 200
interface CachedSource {
  item: Candidate & { id: string }
  ts: number
}
const urlCache = new Map<string, CachedSource>()
const cacheKeyOf = (trackId: string, target: LX.Quality) => `${trackId}:${target}:${appSetting['common.disabledSources'].join(',')}`
const setUrlCache = (trackId: string, target: LX.Quality, item: Candidate & { id: string }) => {
  const key = cacheKeyOf(trackId, target)
  urlCache.delete(key)
  urlCache.set(key, { item, ts: Date.now() })
  if (urlCache.size > URL_CACHE_MAX) {
    const oldest = urlCache.keys().next().value
    if (oldest) urlCache.delete(oldest)
  }
}
const getUrlCache = (trackId: string, target: LX.Quality) => {
  const key = cacheKeyOf(trackId, target)
  const entry = urlCache.get(key)
  if (!entry) return null
  if (Date.now() - entry.ts > URL_CACHE_TTL) {
    urlCache.delete(key)
    return null
  }
  return entry.item
}

const limit = () => appSetting['common.sourceTimeout'] * 1000
let forget: (() => void) | undefined
let active: AbortController | undefined
let preloadCtl: AbortController | undefined
export const cancelSource = () => {
  playingQuality.value = null
  forget?.()
  active?.abort()
  preloadCtl?.abort()
}
const width = (count: number) => lanes(appSetting['common.sourceConcurrency'], count)
const stream = async(url: string, audio: HTMLAudioElement, signal: AbortSignal) => new Promise<void>((resolve, reject) => {
  const clear = () => {
    signal.removeEventListener('abort', fail)
    audio.removeEventListener('error', fail, true)
    audio.removeEventListener('canplay', ready)
  }
  const fail = (event: Event) => {
    if (event.type === 'error') event.stopImmediatePropagation()
    clear()
    audio.removeAttribute('src')
    audio.load()
    reject(new Error('音频加载失败'))
  }
  const ready = () => {
    clear()
    resolve()
  }
  signal.addEventListener('abort', fail)
  audio.addEventListener('error', fail, true)
  audio.addEventListener('canplay', ready)
  audio.src = url
})

export const chooseSource = async(track: LX.Music.MusicInfo, target: LX.Quality, signal: AbortSignal,
  notify: (message: string) => void, audio?: HTMLAudioElement, allowOther = true,
): Promise<Candidate> => {
  const pool = ordered().filter(api => enabled(api.id))
  if (!pool.length) throw new Error('请先启用音乐源')
  const size = width(pool.length)
  const platforms = new Map<string, LX.UserApi.UserApiSources>()
  if (audio) pool.sort((a, b) => history.rank(a.id) - history.rank(b.id))
  const songs: Track[] = track.source === 'local' ? [] : [track]
  let matching: Promise<void> | undefined
  const match = async() => {
    if (!allowOther) return
    matching ??= timed(limit(), signal, async() => getOtherSource(track)).then(others => {
      for (const song of others) {
        if (!songs.some(s => s.source === song.source)) songs.push(song)
      }
    }).catch(() => {})
    return matching
  }
  const preferred = audio && history.preferred()
  if (preferred && preferred !== track.source) void match()
  const timer = audio ? setTimeout(() => { void match() }, 600) : undefined
  const fallback: Array<Candidate & { id: string }> = []
  const stalled = new Set<string>()
  try {
    if (!songs.length) await match()
    const tiers = audio ? qualities(target, ['flac24bit', 'flac', '320k', '128k']) : [target]
    for (const tier of tiers) {
      const tried = new Set<string>()
      while (true) {
        signal.throwIfAborted()
        const batch: Array<{ song: Track, api: Api }> = []
        for (const api of pool) {
          if (audio && batch.length && Math.sign(history.rank(batch[0].api.id)) !== Math.sign(history.rank(api.id))) break
          for (const song of songs) {
            if (audio && !trackTiers(target, song.meta._qualitys).includes(tier)) continue
            const key = api.id + ':' + song.source
            const info = platforms.get(api.id)?.[song.source]
            if (tried.has(key) || stalled.has(api.id)) continue
            if (platforms.has(api.id) && (!info?.actions.includes('musicUrl') || (audio && !info.qualitys.includes(tier)))) continue
            tried.add(key)
            batch.push({ api, song })
            break
          }
        }
        if (!batch.length && !matching && allowOther && (!audio || tier === '128k')) {
          await match()
          continue
        }
        if (!batch.length && matching) {
          const count = songs.length
          await matching
          if (songs.length !== count) continue
        }
        let failed = 0
        const jobs = batch.map(({ api, song }) => async(child: AbortSignal) => {
          try {
            const budget = audio && size < pool.length ? Math.min(limit(), 2000) : limit()
            const item = await probe(api, tier, budget, child, async info => {
              platforms.set(api.id, info)
              if (audio && !info[song.source]?.actions.includes('musicUrl')) {
                if (preferred && preferred !== song.source) await matching
                const other = songs.find(s => info[s.source]?.actions.includes('musicUrl') &&
                  trackTiers(target, s.meta._qualitys).includes(tier) && !tried.has(api.id + ':' + s.source))
                if (other) {
                  tried.add(api.id + ':' + other.source)
                  return { source: other.source, musicInfo: toOldMusicInfo(other) }
                }
              }
              return { source: song.source, musicInfo: toOldMusicInfo(song) }
            }, !!audio)
            child.throwIfAborted()
            if (audio) history.recover(api.id)
            return { ...item, id: api.id }
          } catch (err) {
            if (audio && !child.aborted && ++failed === size) void match()
            const message = (err as Error).message
            if (audio && !child.aborted && !message.startsWith('不支持')) {
              history.fail(api.id)
              if (message === '超时' || message === '初始化失败' || message === '音频连接失败' || /^HTTP (403|404|410|429|5\d\d)/.test(message)) {
                stalled.add(api.id)
              }
            }
            throw err
          }
        })
        const choices = await compete(jobs, tier, signal, size === 1 ? 0 : 150, size)
        signal.throwIfAborted()
        if (!audio && choices.length) return choices[0]
        if (batch.length && !choices.length) void match()
        fallback.push(...choices.filter(item => qualities(target, [item.quality]).length))
        fallback.sort(compareSources)
        for (const item of fallback.filter(item => item.quality === tier || (tier === '128k' && !batch.length))) {
          fallback.splice(fallback.indexOf(item), 1)
          try {
            await timed(limit(), signal, async child => stream(item.url, audio!, child))
            const played = () => { history.recover(item.id, item.platform) }
            audio!.addEventListener('playing', played, { once: true })
            const playbackError = () => { history.fail(item.id) }
            audio!.addEventListener('error', playbackError, { once: true })
            forget = () => {
              audio!.removeEventListener('playing', played)
              audio!.removeEventListener('error', playbackError)
            }
            return item
          } catch {
            signal.throwIfAborted()
            history.fail(item.id)
            void match()
          }
        }
        if (!batch.length) break
      }
    }
    throw new Error('全部音乐源播放失败')
  } finally {
    clearTimeout(timer)
  }
}

export const resolveDownloadSource = async(track: LX.Music.MusicInfo, target: LX.Quality, signal: AbortSignal,
  notify: (message: string) => void, allowOther = true,
): Promise<Candidate> => {
  const cached = getUrlCache(track.id, target)
  if (cached && cached.quality === target) return cached
  const pool = ordered().filter(api => enabled(api.id))
  if (!pool.length) throw new Error('请先启用音乐源')
  pool.sort((a, b) => history.rank(a.id) - history.rank(b.id))
  const size = Math.min(width(pool.length), 4)
  const platforms = new Map<string, LX.UserApi.UserApiSources>()
  const songs: Track[] = track.source === 'local' ? [] : [track]
  let matching: Promise<void> | undefined
  const match = async() => {
    if (!allowOther) return
    matching ??= timed(limit(), signal, async() => getOtherSource(track)).then(others => {
      for (const song of others) {
        if (!songs.some(s => s.source === song.source)) songs.push(song)
      }
    }).catch(() => {})
    return matching
  }
  const preferred = history.preferred()
  if (preferred && preferred !== track.source) void match()
  const stalled = new Set<string>()
  const tried = new Set<string>()
  if (!songs.length) await match()
  while (true) {
    signal.throwIfAborted()
    const batch: Array<{ song: Track, api: Api }> = []
    for (const api of pool) {
      if (batch.length && Math.sign(history.rank(batch[0].api.id)) !== Math.sign(history.rank(api.id))) break
      for (const song of songs) {
        const key = api.id + ':' + song.source
        const info = platforms.get(api.id)?.[song.source]
        if (tried.has(key) || stalled.has(api.id)) continue
        if (platforms.has(api.id) && !info?.actions.includes('musicUrl')) continue
        tried.add(key)
        batch.push({ api, song })
        break
      }
    }
    if (!batch.length && !matching && allowOther) {
      await match()
      continue
    }
    if (!batch.length && matching) {
      const count = songs.length
      await matching
      if (songs.length !== count) continue
    }
    if (!batch.length) break
    const jobs = batch.map(({ api, song }) => async(child: AbortSignal) => {
      try {
        const budget = Math.min(limit(), 2500)
        const item = await probe(api, target, budget, child, async info => {
          platforms.set(api.id, info)
          if (!info[song.source]?.actions.includes('musicUrl')) {
            if (preferred && preferred !== song.source) await matching
            const other = songs.find(s => info[s.source]?.actions.includes('musicUrl') && !tried.has(api.id + ':' + s.source))
            if (other) {
              tried.add(api.id + ':' + other.source)
              return { source: other.source, musicInfo: toOldMusicInfo(other) }
            }
          }
          return { source: song.source, musicInfo: toOldMusicInfo(song) }
        }, false)
        child.throwIfAborted()
        history.recover(api.id, item.platform)
        return { ...item, id: api.id }
      } catch (err) {
        const message = (err as Error).message
        if (!child.aborted && !message.startsWith('不支持')) {
          history.fail(api.id)
          if (message === '超时' || message === '初始化失败' || message === '音频连接失败' || /^HTTP (403|404|410|429|5\d\d)/.test(message)) {
            stalled.add(api.id)
          }
        }
        throw err
      }
    })
    const choices = await compete(jobs, target, signal, size === 1 ? 0 : 120, size)
    signal.throwIfAborted()
    if (choices.length) {
      const best = choices[0] as Candidate & { id: string }
      setUrlCache(track.id, target, best)
      if (best.quality !== target) setUrlCache(track.id, best.quality, best)
      if (track.source !== 'local' && typeof saveMusicUrl === 'function') {
        void saveMusicUrl(track, best.quality, best.url).catch(() => {})
      }
      return best
    }
    void match()
  }
  notify('全部音乐源解析失败')
  throw new Error('全部音乐源解析失败')
}

const bindPlaybackListeners = (audio: HTMLAudioElement, id: string, platform: LX.OnlineSource) => {
  const played = () => { history.recover(id, platform) }
  audio.addEventListener('playing', played, { once: true })
  const playbackError = () => { history.fail(id) }
  audio.addEventListener('error', playbackError, { once: true })
  forget = () => {
    audio.removeEventListener('playing', played)
    audio.removeEventListener('error', playbackError)
  }
}

export const playCachedSource = async(track: LX.Music.MusicInfo, audio: HTMLAudioElement, requested?: LX.Quality): Promise<boolean> => {
  cancelSource()
  const ctl = new AbortController()
  active = ctl
  const target = requested ?? playTarget(appSetting['common.bestQuality'], appSetting['player.playQuality'])
  try {
    const cached = getUrlCache(track.id, target)
    if (cached) {
      try {
        await timed(Math.min(limit(), 5000), ctl.signal, async child => stream(cached.url, audio, child))
        bindPlaybackListeners(audio, cached.id, cached.platform)
        if (!ctl.signal.aborted) playingQuality.value = { quality: cached.quality, estimated: cached.estimated, unknownRate: cached.unknownRate }
        return true
      } catch {
        ctl.signal.throwIfAborted()
        urlCache.delete(cacheKeyOf(track.id, target))
      }
    }
    if (track.source !== 'local' && typeof getStoreMusicUrl === 'function') {
      for (const q of qualities(target, ['flac24bit', 'flac', '320k', '128k'])) {
        const cachedUrl = await getStoreMusicUrl(track, q).catch(() => '')
        if (!cachedUrl) continue
        try {
          await timed(Math.min(limit(), 5000), ctl.signal, async child => stream(cachedUrl, audio, child))
          if (!ctl.signal.aborted) playingQuality.value = { quality: q, estimated: true }
          return true
        } catch {
          ctl.signal.throwIfAborted()
        }
      }
    }
    return false
  } finally {
    if (active === ctl) active = undefined
  }
}

export const playSources = async(track: LX.Music.MusicInfo, audio: HTMLAudioElement, notify: (message: string) => void, requested?: LX.Quality) => {
  cancelSource()
  const ctl = new AbortController()
  active = ctl
  const target = requested ?? playTarget(appSetting['common.bestQuality'], appSetting['player.playQuality'])
  try {
    const item = await timed(Math.max(15000, limit() * 3), ctl.signal, async signal => chooseSource(track, target, signal, notify, audio))
    const resolved = item as Candidate & { id?: string }
    if (resolved.id) {
      setUrlCache(track.id, target, resolved as Candidate & { id: string })
      if (resolved.quality !== target) setUrlCache(track.id, resolved.quality, resolved as Candidate & { id: string })
    }
    if (track.source !== 'local' && typeof saveMusicUrl === 'function') {
      void saveMusicUrl(track, item.quality, item.url).catch(() => {})
    }
    if (!ctl.signal.aborted) playingQuality.value = { quality: item.quality, estimated: item.estimated, unknownRate: item.unknownRate }
  } finally {
    if (active === ctl) active = undefined
  }
}

export const preloadSource = async(track: LX.Music.MusicInfo) => {
  preloadCtl?.abort()
  const ctl = new AbortController()
  preloadCtl = ctl
  const target = playTarget(appSetting['common.bestQuality'], appSetting['player.playQuality'])
  if (getUrlCache(track.id, target)) return
  try {
    const item = await timed(Math.max(15000, limit() * 3), ctl.signal, async signal => chooseSource(track, target, signal, () => {}, undefined, true))
    const resolved = item as Candidate & { id?: string }
    if (resolved.id) {
      setUrlCache(track.id, target, resolved as Candidate & { id: string })
      if (resolved.quality !== target) setUrlCache(track.id, resolved.quality, resolved as Candidate & { id: string })
    }
    if (track.source !== 'local' && typeof saveMusicUrl === 'function') {
      void saveMusicUrl(track, item.quality, item.url).catch(() => {})
    }
  } catch {
    // preload best-effort only
  } finally {
    if (preloadCtl === ctl) preloadCtl = undefined
  }
}
