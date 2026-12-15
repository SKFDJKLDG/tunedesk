import type { Score } from './sourcePolicy'

const badges: Record<LX.Quality, string> = { ape: 'APE', wav: 'WAV', flac24bit: 'Hi-Res', flac: 'SQ', '320k': 'HQ', '192k': '192k', '128k': '标准' }

export const qualityDisplay = (actual: Pick<Score, 'quality' | 'estimated' | 'unknownRate'> | null, target: LX.Quality) => {
  if (!actual || actual.unknownRate) return { badge: '音质', message: '当前播放：音质未知' }
  const label = badges[actual.quality]
  if (actual.estimated) {
    const estimate = actual.quality === '128k' ? '128k' : label
    return { badge: '约' + estimate, message: '当前播放：估计为 ' + estimate + '（未实测）' }
  }
  const fallback = actual.quality === '128k' && target !== '128k'
  return { badge: label, message: fallback ? '当前播放：音源实得标准（高音质暂不可用）' : '当前播放：' + label }
}
