interface Format {
  quality: LX.Quality
  ext: LX.Download.FileExt
  estimated?: boolean
  unknownRate?: boolean
}

export const identify = (b: Uint8Array, quality: LX.Quality, mime: string): Format => {
  const prefix = new TextDecoder().decode(b.subarray(0, 512)).trimStart()
  if (!prefix || '<{['.includes(prefix[0]) || /text\/|html|json|xml/i.test(mime)) throw new Error('非音频响应')
  const estimate = (ext: Format['ext']): Format => ({ ext, quality, estimated: true })
  const tag = String.fromCharCode(...b.slice(0, 4))
  if (String.fromCharCode(...b.slice(4, 8)) === 'ftyp') return estimate('m4a')
  if (tag === 'OggS') return estimate('ogg')
  if (tag === 'MAC ') return estimate('ape')
  if (b[0] === 255 && (b[1] & 246) === 240) return estimate('aac')
  if (b.length >= 22 && tag === 'fLaC' && (b[4] & 127) === 0) {
    const depth = ((b[20] & 1) << 4) + (b[21] >> 4) + 1
    return { quality: depth >= 24 ? 'flac24bit' : 'flac', ext: 'flac' }
  }
  if (b.length >= 35 && tag === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WAVE') {
    return { quality: b[34] >= 24 ? 'flac24bit' : 'flac', ext: 'wav' }
  }
  const start = tag.startsWith('ID3') ? 10 + b.slice(6, 10).reduce((n, x) => n * 128 + x, 0) : 0
  if (start >= b.length && b.length >= 10) return estimate('mp3')
  for (let i = start; i < Math.min(start + 32, b.length - 3); i++) {
    if (b[i] !== 255 || (b[i + 1] & 0xe6) !== 0xe2) continue
    const rate = b[i + 2] >> 4
    if (!rate || rate === 15) continue
    const mpeg1 = (b[i + 1] & 24) === 24
    if (mpeg1 && [9, 11, 14].includes(rate)) return { quality: rate === 14 ? '320k' : rate === 11 ? '192k' : '128k', ext: 'mp3' }
    return { ...estimate('mp3'), unknownRate: true }
  }
  if (/^(audio\/|application\/octet-stream\b)/i.test(mime)) {
    return estimate(/aac/i.test(mime) ? 'aac' : /mp4|m4a/i.test(mime) ? 'm4a' : /ogg/i.test(mime) ? 'ogg' : 'mp3')
  }
  throw new Error('非音频或无法识别音质')
}

const readSample = async(url: string, signal: AbortSignal, begin: number, type: LX.Quality, range: boolean) => {
  signal.throwIfAborted()
  const response = await fetch(url, { signal, cache: 'no-store', credentials: 'omit', headers: range ? { Range: 'bytes=0-131071' } : undefined })
  if (range && [403, 416].includes(response.status)) {
    void response.body?.cancel().catch(() => {})
    throw new TypeError('Range')
  }
  const reader = response.body?.getReader()
  if (!reader) throw new Error('空音频')
  try {
    const mime = response.headers.get('content-type') ?? ''
    if (!response.ok) throw new Error('HTTP ' + response.status)
    const data = new Uint8Array(131072)
    let count = 0
    let first = 0
    const start = performance.now()
    while (count < data.length) {
      const { done, value } = await reader.read()
      if (done) break
      if (!value.length) continue
      first ||= performance.now()
      const part = value.subarray(0, data.length - count)
      data.set(part, count)
      count += part.length
      if (count >= 16384) {
        if (performance.now() - start >= 60) break
        if (count >= 32768) {
          try {
            const parsed = identify(data.subarray(0, count), type, mime)
            if (!parsed.estimated) break
          } catch {}
        }
      }
    }
    if (!count) throw new Error('音频过短')
    const speed = Math.round(count * 1000 / 1024 / Math.max(1, performance.now() - start))
    return { ...identify(data.subarray(0, count), type, mime), ms: Math.round(first - begin), speed }
  } finally {
    void reader.cancel().catch(() => {})
  }
}

export const sample = async(url: string, signal: AbortSignal, begin: number, type: LX.Quality) => {
  try {
    return await readSample(url, signal, begin, type, true)
  } catch (err) {
    signal.throwIfAborted()
    if (!(err instanceof TypeError)) throw err
    return readSample(url, signal, begin, type, false)
  }
}
