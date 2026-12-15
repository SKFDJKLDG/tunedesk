export interface SelectableItem {
  id: string
}

export interface DownloadTaskLike extends SelectableItem {
  isComplate?: boolean
  status: string
}

export const isAllVisibleSelected = <T extends SelectableItem>(
  visibleList: readonly T[],
  selectedList: readonly T[],
): boolean => {
  if (!visibleList.length || !selectedList.length) return false
  const selectedIds = new Set(selectedList.map(item => item.id))
  return visibleList.every(item => selectedIds.has(item.id))
}

export const isPartiallySelected = <T extends SelectableItem>(
  visibleList: readonly T[],
  selectedList: readonly T[],
): boolean => {
  if (!visibleList.length || !selectedList.length) return false
  const selectedIds = new Set(selectedList.map(item => item.id))
  let count = 0
  for (const item of visibleList) {
    if (selectedIds.has(item.id)) count++
  }
  return count > 0 && count < visibleList.length
}

export const toggleSelectAllVisible = <T extends SelectableItem>(
  visibleList: readonly T[],
  selectedList: readonly T[],
): T[] => {
  if (!visibleList.length) return []
  if (isAllVisibleSelected(visibleList, selectedList)) return []
  return [...visibleList]
}

export const pruneSelection = <T extends SelectableItem>(
  visibleList: readonly T[],
  selectedList: readonly T[],
): T[] => {
  if (!visibleList.length || !selectedList.length) return []
  const visibleMap = new Map<string, T>()
  for (const item of visibleList) {
    visibleMap.set(item.id, item)
  }
  const seen = new Set<string>()
  const next: T[] = []
  for (const item of selectedList) {
    if (seen.has(item.id)) continue
    const current = visibleMap.get(item.id)
    if (current) {
      seen.add(item.id)
      next.push(current)
    }
  }
  return next
}

export const toggleItemSelection = <T extends SelectableItem>(
  selectedList: readonly T[],
  item: T,
): T[] => {
  const exists = selectedList.some(entry => entry.id === item.id)
  if (exists) {
    return selectedList.filter(entry => entry.id !== item.id)
  }
  return [...selectedList, item]
}

export const isStartableDownloadTask = (task: DownloadTaskLike): boolean => {
  if (!task || task.isComplate) return false
  return task.status === 'pause' || task.status === 'error'
}

export const isPausableDownloadTask = (task: DownloadTaskLike): boolean => {
  if (!task || task.isComplate) return false
  return task.status === 'run' || task.status === 'waiting'
}

export const getStartableDownloadTasks = <T extends DownloadTaskLike>(tasks: readonly T[]): T[] => {
  return tasks.filter(isStartableDownloadTask)
}

export const getPausableDownloadTasks = <T extends DownloadTaskLike>(tasks: readonly T[]): T[] => {
  return tasks.filter(isPausableDownloadTask)
}
