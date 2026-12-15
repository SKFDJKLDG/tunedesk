import { sample } from './sourceSample'
import { appSetting } from '@renderer/store/setting'
import { sourceLane } from '@renderer/utils/ipc'
import { qualities, timed, type Score } from './sourcePolicy'

export interface Candidate extends Score {
  url: string
  name: string
  platform: LX.OnlineSource
  expires: number
  ext: LX.Download.FileExt
}

let running = 0
const waiting = new Set<() => void>()
const acquire = async(signal: AbortSignal) => {
  signal.throwIfAborted()
  const cap = Math.max(appSetting['common.sourceConcurrency'] || 20, (appSetting['download.maxDownloadNum'] || 0) * 2, 16)
  while (running >= cap) {
    await new Promise<void>(resolve => {
      const wake = () => {
        waiting.delete(wake)
        signal.removeEventListener('abort', wake)
        resolve()
      }
      waiting.add(wake)
      signal.addEventListener('abort', wake)
    })
    signal.throwIfAborted()
  }
  running++
}

export const probe = async(api: LX.UserApi.UserApiInfo, target: LX.Quality, timeout: number, parent: AbortSignal,
  select: (sources: LX.UserApi.UserApiSources, signal: AbortSignal) => Promise<{ source: LX.OnlineSource, musicInfo: unknown }>,
  exact = false,
): Promise<Candidate> => {
  await acquire(parent)
  const key = crypto.randomUUID()
  try {
    const sources = await timed(10000, parent, async() => sourceLane({ key, id: api.id }))
    if (!sources || typeof sources === 'string') throw new Error('初始化失败')
    const begin = performance.now()
    const expires = begin + timeout
    return await timed(timeout, parent, async signal => {
      const { source, musicInfo } = await select(sources, signal)
      signal.throwIfAborted()
      const info = sources[source]
      if (!info?.actions.includes('musicUrl')) throw new Error('不支持该平台')
      if (exact && !info.qualitys.includes(target)) throw new Error('不支持该音质')
      for (const type of qualities(target, info.qualitys)) {
        if (exact && type !== target) continue
        signal.throwIfAborted()
        const request = { requestKey: crypto.randomUUID(), data: { source, action: 'musicUrl', info: { type, musicInfo } } }
        const url = await sourceLane({ key, request })
        signal.throwIfAborted()
        if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) continue
        const result = await sample(url, signal, begin, type).catch((err: Error) => {
          if (err instanceof TypeError) throw new Error('音频连接失败')
          throw err
        })
        return { ...result, url, name: api.name, platform: source, expires }
      }
      throw new Error('解析失败')
    })
  } finally {
    await sourceLane({ key }).catch(() => {})
    running--
    waiting.values().next().value?.()
  }
}
