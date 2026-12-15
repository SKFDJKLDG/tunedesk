import { ref } from './utils/vueTools'

export const translationStatus = ref('')
export const languages = {
  off: '关闭',
  platform: '原平台译文',
  'zh-CN': '简体中文',
  'zh-TW': '繁體中文',
  en: 'English',
  ja: '日本語',
  ko: '한국어',
}

export function language(setting: { 'player.lyricLanguage': string, 'player.isShowLyricTranslation': boolean }) {
  return setting['player.isShowLyricTranslation'] ? setting['player.lyricLanguage'] || 'platform' : 'off'
}
