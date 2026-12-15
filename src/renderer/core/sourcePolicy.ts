const order: LX.Quality[] = ['flac24bit', 'flac', '320k', '192k', '128k']
export const qualities = (target: LX.Quality, supported: LX.Quality[]) => {
  return order.slice(Math.max(0, order.indexOf(target))).filter(q => supported.includes(q))
}

export const playTarget = (auto: boolean, preference: LX.Quality) => auto ? 'flac24bit' : preference

export const trackTiers = (target: LX.Quality, metadata: Partial<Record<LX.Quality, unknown>>) =>
  qualities(target, ['flac24bit', 'flac', '320k', '128k']).filter(q => q === '128k' || !!metadata?.[q])

export const lanes = (setting: number, count: number) => Math.min(setting || 20, count, 20)

export interface Score {
  quality: LX.Quality
  speed: number
  ms: number
  estimated?: boolean
  unknownRate?: boolean
  expires?: number
}

export const compareSources = (a: Score, b: Score) => {
  return order.indexOf(a.quality) - order.indexOf(b.quality) || Number(!!a.estimated) - Number(!!b.estimated) || b.speed - a.speed || a.ms - b.ms
}

export const rankAvailable = (ids: string[], scores: Record<string, { score?: Score }>) => {
  return [...ids].sort((a, b) => {
    const left = scores[a]?.score
    const right = scores[b]?.score
    return left && right ? compareSources(left, right) : Number(!!right) - Number(!!left)
  })
}

export const compete = async<T extends Score>(
  jobs: Array<(signal: AbortSignal) => Promise<T>>,
  target: LX.Quality,
  parent: AbortSignal,
  grace = 1200,
  concurrency = jobs.length,
): Promise<T[]> => {
  parent.throwIfAborted()
  const controller = new AbortController()
  const found: T[] = []
  let timer: ReturnType<typeof setTimeout> | undefined
  let pending = jobs.length
  if (!pending) return found
  return new Promise(resolve => {
    const finish = () => {
      if (controller.signal.aborted) return
      clearTimeout(timer)
      parent.removeEventListener('abort', finish)
      controller.abort()
      resolve(found.sort(compareSources))
    }
    parent.addEventListener('abort', finish)
    let next = 0
    const launch = () => {
      if (controller.signal.aborted || next >= jobs.length) return
      const job = jobs[next++]
      void job(controller.signal).then(result => {
        if (controller.signal.aborted) return
        found.push(result)
        if (result.quality === target && !result.estimated && !result.unknownRate) {
          const remaining = result.expires == null ? grace : Math.max(0, result.expires - performance.now() - 250)
          timer ??= setTimeout(finish, Math.min(grace, remaining))
        }
      }).catch(() => {}).finally(() => {
        if (!--pending) finish()
        else if (!found.length || !timer) launch()
        else if (pending === jobs.length - next) finish()
      })
    }
    for (let i = 0; i < Math.min(concurrency, jobs.length); i++) launch()
  })
}

export const timed = async<T>(ms: number, parent: AbortSignal, run: (signal: AbortSignal) => Promise<T>) => {
  if (parent.aborted) throw new Error('取消')
  const ctl = new AbortController()
  const cancel = () => { ctl.abort(new Error('取消')) }
  parent.addEventListener('abort', cancel)
  const timer = setTimeout(() => { ctl.abort(new Error('超时')) }, ms)
  try {
    return await Promise.race([
      new Promise<never>((resolve, reject) => {
        ctl.signal.addEventListener('abort', () => { reject(ctl.signal.reason) }, { once: true })
      }),
      run(ctl.signal),
    ])
  } finally {
    clearTimeout(timer)
    parent.removeEventListener('abort', cancel)
  }
}

export const sourceSettings = (ids: string[], disabled: string[]) => ({
  'common.sourceOrder': ids,
  'common.disabledSources': disabled.filter(id => ids.includes(id)),
  'common.apiSource': ids.find(id => !disabled.includes(id)) ?? 'temp',
})

export const playbackHistory = () => {
  const failures = new Map<string, { count: number, until: number }>()
  const ready = new Set<string>()
  let winner = ''
  let platform: LX.OnlineSource | undefined
  return {
    preferred() { return winner ? platform : undefined },
    reset() {
      failures.clear()
      ready.clear()
      winner = ''
    },
    fail(id: string, now = Date.now()) {
      ready.delete(id)
      const count = (failures.get(id)?.count ?? 0) + 1
      failures.set(id, { count, until: now + Math.min(5, 2 + count) * 60000 })
      if (winner === id) winner = ''
    },
    recover(id: string, played?: LX.OnlineSource) {
      failures.delete(id)
      ready.add(id)
      if (played) {
        winner = id
        platform = played
      }
    },
    rank(id: string, now = Date.now()) {
      if (winner && ready.has(id)) return id === winner ? -1 : -0.5
      return Number((failures.get(id)?.until ?? 0) > now)
    },
  }
}
