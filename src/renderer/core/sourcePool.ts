import { reactive, ref } from '@common/utils/vueTools'
import { userApi } from '@renderer/store'
import { appSetting, mergeSetting, updateSetting } from '@renderer/store/setting'
import { probe, type Candidate } from './sourceProbe'
import { toOldMusicInfo } from '@renderer/utils'
import { getOtherSource } from './music/utils'
import { compareSources, qualities, playTarget, trackTiers, sourceSettings, playbackHistory, compete, lanes, timed, type Score } from './sourcePolicy'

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
  const setting = sourceSettings(ids, disabled)
  if (setting['common.apiSource'] === appSetting['common.apiSource'] &&
    JSON.stringify(ids) === JSON.stringify(appSetting['common.sourceOrder']) &&
    JSON.stringify(setting['common.disabledSources']) === JSON.stringify(appSetting['common.disabledSources'])) return
  mergeSetting(setting)
  updateSetting(setting)
}

const limit = () => appSetting['common.sourceTimeout'] * 1000
let forget: (() => void) | undefined
let active: AbortController | undefined
export const cancelSource = () => {
  playingQuality.value = null
  forget?.()
  active?.abort()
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
  const timer = audio ? setTimeout(() => { void match() }, 1600) : undefined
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
              if (message === '超时' || message === '初始化失败') stalled.add(api.id)
            }
            throw err
          }
        })
        const choices = await compete(jobs, tier, signal, size === 1 ? 0 : 350, size)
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

export const playSources = async(track: LX.Music.MusicInfo, audio: HTMLAudioElement, notify: (message: string) => void, requested?: LX.Quality) => {
  cancelSource()
  const ctl = new AbortController()
  active = ctl
  const target = requested ?? playTarget(appSetting['common.bestQuality'], appSetting['player.playQuality'])
  try {
    const item = await timed(Math.max(15000, limit() * 3), ctl.signal, async signal => chooseSource(track, target, signal, notify, audio))
    if (!ctl.signal.aborted) playingQuality.value = { quality: item.quality, estimated: item.estimated, unknownRate: item.unknownRate }
  } finally {
    if (active === ctl) active = undefined
  }
}
