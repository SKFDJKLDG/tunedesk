export const presets: Record<string, number[]> = {
  原声: Array(10).fill(0),
  流行: [-1, 1, 3, 2, 0, -1, 1, 3, 2, 1],
  摇滚: [5, 4, 3, 1, -2, -2, 1, 3, 4, 5],
  电子: [5, 5, 2, 0, -2, 0, 2, 1, 4, 5],
  重低音: [8, 7, 5, 3, 1, 0, 0, 0, 0, 0],
  人声清晰: [-4, -3, -2, 0, 2, 4, 5, 3, 1, 0],
  '现场 Live': [2, 2, 0, 1, 3, 3, 2, 3, 2, 1],
  古典: [4, 3, 2, 1, -1, -1, 0, 1, 3, 4],
  爵士: [3, 2, 1, 2, 0, 1, 2, 3, 2, 3],
  民谣: [0, 1, 2, 3, 2, 2, 1, 0, 1, 2],
  ACG: [3, 2, 0, -1, 1, 2, 4, 4, 3, 2],
  柔和: [-2, 0, 1, 2, 2, 1, 0, -1, -3, -4],
}

export const initialEQ = () => ({ enabled: false, bass: false, surround: false, name: '原声', custom: [...presets.原声] })
export const restoreEQ = (raw: string | null) => {
  const fallback = initialEQ()
  if (!raw) return fallback
  try {
    const value: ReturnType<typeof initialEQ> = JSON.parse(raw)
    if (![value.enabled, value.bass, value.surround].every(v => typeof v === 'boolean')) return fallback
    if (![...Object.keys(presets), '自定义'].includes(value.name)) return fallback
    if (Array.isArray(value.custom) && value.custom.length === 10 && value.custom.every(v => Number.isFinite(v) && Math.abs(v) <= 12)) return value
  } catch {}
  return fallback
}

export const canProcess = (src: string, page: string) => {
  try {
    const url = new URL(src)
    const origin = new URL(page)
    if (url.protocol === 'file:') return !url.host && origin.protocol === 'file:'
    return url.protocol === 'blob:' && url.origin !== 'null' && url.origin === origin.origin
  } catch {
    return false
  }
}
