import { invalidateLanes } from './lanes'
import { repository, slugs, health, classify, parseSource, mergeSources } from './syncPolicy'
import { storedSources, replaceSources } from './utils'

const mirrors = ['https://', 'https://gh-proxy.org/', 'https://ghfast.top/https://']
const read = async<T>(path: string, parse: (text: string) => T): Promise<T> => {
  const errors: string[] = []
  for (const prefix of mirrors) {
    const controller = new AbortController()
    const timer = setTimeout(() => { controller.abort() }, 8000)
    try {
      const response = await fetch(prefix + 'raw.githubusercontent.com/' + path, { signal: controller.signal, redirect: 'error' })
      if (response.status !== 200 || !response.body) throw new Error('HTTP ' + String(response.status))
      if (/html/i.test(response.headers.get('content-type') ?? '')) throw new Error('HTML')
      const reader = response.body.getReader()
      const chunks: Buffer[] = []
      let size = 0
      while (true) {
        const chunk = await reader.read()
        if (chunk.done) break
        size += chunk.value.length
        if (size > 2097152) throw new Error('超过 2 MiB')
        chunks.push(Buffer.from(chunk.value))
      }
      const text = new TextDecoder('utf8', { fatal: true }).decode(Buffer.concat(chunks))
      if (/^\s*<(?:!doctype|html|head|body)/i.test(text)) throw new Error('HTML')
      return parse(text)
    } catch (error) {
      const message = (error as Error).message
      if (message.startsWith('拦截 ')) throw error
      errors.push(controller.signal.aborted ? '超时' : message)
    } finally {
      clearTimeout(timer)
      controller.abort()
    }
  }
  throw new Error(path.split('/').pop()! + '：直连及镜像失败 ' + errors.join(' / '))
}

let busy = false
const release = () => { busy = false }
export const syncRepository = async({ repo: url, strict }: LX.UserApi.SyncRequest, progress: (message: string) => void): Promise<LX.UserApi.SyncResult> => {
  if (busy) throw new Error('已有同步任务')
  const repo = repository(url)
  busy = true
  try {
    const ids = await read(repo + '/main/README.md', slugs)
    progress('读取健康状态…')
    const { map, updated } = await read(repo + '/health-status/health-state.json', text => health(text, ids))
    const { keep, excluded } = classify(ids, map, strict)
    const entries: Parameters<typeof mergeSources>[2] = []
    const blocked: string[] = []
    const failed: string[] = []
    const total = keep.length
    let done = 0
    progress('下载音源 0 / ' + String(total))
    const worker = async() => {
      for (let item = keep.shift(); item; item = keep.shift()) {
        try {
          const entry = await read(repo + '/main/' + item.slug + '/latest.js', parseSource)
          entries.push({ ...entry, syncSlug: item.slug, syncStatus: item.status })
        } catch (error) {
          const message = (error as Error).message
          const target = message.startsWith('拦截 ') ? blocked : failed
          target.push(item.slug + '：' + message)
        } finally {
          progress('下载音源 ' + String(++done) + ' / ' + String(total))
        }
      }
    }
    await Promise.all(Array.from({ length: 4 }, worker))
    const previous = storedSources()
    const merged = mergeSources(previous, repo, entries, excluded)
    const scripts = new Map(merged.rows.map(row => [row.id, row.script]))
    invalidateLanes(previous.filter(row => scripts.get(row.id) !== row.script).map(row => row.id))
    return {
      list: replaceSources(merged.rows),
      synced: merged.synced,
      updated,
      added: merged.added,
      changed: merged.changed,
      removed: merged.removed,
      blocked,
      failed: [...failed, ...merged.failed],
      excluded,
    }
  } finally {
    release()
  }
}
