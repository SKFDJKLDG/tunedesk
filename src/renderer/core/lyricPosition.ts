export const returnDelay = 2700
export const seekSeconds = (time: number, offset: number, temporary: number, duration: number) =>
  Math.min(duration > 0 ? duration : Infinity, Math.max(0, (time - offset - temporary) / 1000))

export const center = (line: HTMLElement) => line.offsetTop + line.offsetHeight / 2
export const nearest = (lines: HTMLElement[], y: number) => {
  let low = 0
  let high = lines.length - 1
  while (low < high) {
    const mid = (low + high) >> 1
    if (center(lines[mid]) + center(lines[mid + 1]) < y * 2) low = mid + 1
    else high = mid
  }
  return lines[low]
}
