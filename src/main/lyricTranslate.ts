import { createHash } from 'crypto'
import { mkdir, readFile, writeFile, rename } from 'fs/promises'
import { join } from 'path'

export interface Request {
  id: string
  source: string
  platform: string
  target: string
}

const hash = (value: string) => createHash('sha256').update(value).digest('hex')
const stamp = /\[((?:\d+:){0,2}\d+)(?:\.(\d+))?\]/g
function rows(lrc: string) {
  return lrc.split(/(\r\n|\n|\r)/).map(raw => {
    const prefix = raw.match(/^\s*(?:\[(?:\d+:){0,2}\d+(?:\.\d+)?\]\s*)+/)?.[0] ?? ''
    const times = Array.from(prefix.matchAll(stamp), m => m[1].split(':').reduce((sum, n) => sum * 60 + Number(n), 0) + Number('0.' + (m[2] ?? '0')))
    const text = prefix ? raw.slice(prefix.length).replace(/<\d+(?::\d+(?:[.:]\d+)?|,\d+)>/g, '').trim() : ''
    if (/^\[[a-z]+:|^(?:[a-z]:[\\/]|file:|https?:\/\/)/i.test(text)) return { raw, prefix, times, text: '' }
    return { raw, prefix, times, text }
  })
}

export function plan({ source, platform, target }: Request) {
  const chinese = new Map<number, string>()
  if (target == 'zh-CN') {
    for (const { times, text } of rows(platform)) {
      if (/\p{Script=Han}/u.test(text) && !/[ぁ-ヿ가-힣]/.test(text)) times.forEach(t => chinese.set(t, text))
    }
  }
  const missing = new Set<string>()
  const lines = rows(source).map(({ raw, prefix, times, text }) => {
    if (!text) return () => raw
    const existing = chinese.get(times[0])
    if (existing && times.every(t => chinese.get(t) == existing)) return () => prefix + existing
    missing.add(text)
    return (results: Map<string, string>) => prefix + (results.get(text) ?? '')
  })
  return { texts: [...missing], fill: (results: Map<string, string>) => lines.map(line => line(results)).join('') }
}

async function translate(text: string, target: string, signal: AbortSignal) {
  const query = new URLSearchParams({ sl: 'auto', tl: target, q: text })
  const urls = [
    'https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&' + query.toString(),
    'https://clients5.google.com/translate_a/t?client=dict-chrome-ex&' + query.toString(),
  ]
  for (const [i, url] of urls.entries()) {
    signal.throwIfAborted()
    const controller = new AbortController()
    const cancel = () => { controller.abort() }
    signal.addEventListener('abort', cancel)
    const timeout = setTimeout(cancel, 6500)
    try {
      const response = await fetch(url, { signal: controller.signal, redirect: 'error' })
      if (!response.ok) continue
      const data = await response.json()
      const parts = data?.[0]
      if (!Array.isArray(parts)) continue
      if (!i && !parts.every(pair => Array.isArray(pair) && typeof pair[0] == 'string')) continue
      const value = i ? parts[0] : parts.map(pair => pair[0]).join('')
      if (typeof value == 'string' && value.trim() && !/[\r\n]/.test(value)) return value.trim()
    } catch {
      // Try the secondary endpoint unless cancelled.
    } finally {
      clearTimeout(timeout)
      signal.removeEventListener('abort', cancel)
    }
  }
  throw new Error('Translation unavailable')
}

export function createTranslator(dir: string) {
  let active: AbortController | undefined
  return async(request: Request) => {
    active?.abort()
    const job = active = new AbortController()
    const { target, source, id, platform } = request
    if (!id || !source || !['zh-CN', 'zh-TW', 'en', 'ja', 'ko'].includes(target)) return ''
    const { texts, fill } = plan(request)
    const results = new Map<string, string>()
    if (!texts.length) return fill(results)
    const key = hash(JSON.stringify([id, hash(source), target, target == 'zh-CN' ? platform : '']))
    const file = join(dir, key + '.json')
    try {
      const cached = JSON.parse(await readFile(file, 'utf8'))
      if (Array.isArray(cached) && cached.length == texts.length && cached.every(v => typeof v == 'string' && v && !/[\r\n]/.test(v))) {
        return job.signal.aborted ? '' : fill(new Map(texts.map((text, index) => [text, cached[index]])))
      }
    } catch {}
    try {
      for (let i = 0; i < texts.length; i += 4) {
        await Promise.all(texts.slice(i, i + 4).map(async text => {
          results.set(text, await translate(text, target, job.signal))
        }))
      }
      job.signal.throwIfAborted()
    } catch {
      job.abort()
      return ''
    }
    try {
      await mkdir(dir, { recursive: true })
      const tmp = file + Date.now().toString()
      await writeFile(tmp, JSON.stringify(texts.map(text => results.get(text))))
      await rename(tmp, file)
    } catch {}
    return job.signal.aborted ? '' : fill(results)
  }
}
