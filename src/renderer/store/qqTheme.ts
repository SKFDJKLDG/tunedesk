import { ref } from '@common/utils/vueTools'

export type QQThemeMode = 'light' | 'dark'

const STORAGE_KEY = 'tunedesk_qq_theme'

const readInitialTheme = (): QQThemeMode => {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {}
  return 'light'
}

export const qqThemeMode = ref<QQThemeMode>(readInitialTheme())
export const isPlayQueueOpen = ref(false)

export const applyQqThemeDom = (mode: QQThemeMode) => {
  document.documentElement.setAttribute('data-qq-theme', mode)
  try {
    window.localStorage.setItem(STORAGE_KEY, mode)
  } catch {}
}

export const setQqTheme = (mode: QQThemeMode) => {
  qqThemeMode.value = mode
  applyQqThemeDom(mode)
}

export const toggleQqTheme = () => {
  setQqTheme(qqThemeMode.value === 'light' ? 'dark' : 'light')
}

export const initQqTheme = () => {
  applyQqThemeDom(qqThemeMode.value)
}

export const togglePlayQueue = () => {
  isPlayQueueOpen.value = !isPlayQueueOpen.value
}

export const closePlayQueue = () => {
  isPlayQueueOpen.value = false
}
