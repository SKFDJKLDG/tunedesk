import { ref } from '@common/utils/vueTools'
import { userApi } from '@renderer/store'
import { appSetting } from '@renderer/store/setting'
import { onSourceProgress, syncSources } from '@renderer/utils/ipc'
import { ordered, saveOrder, testing, results } from './sourcePool'

export const syncing = ref(false)
export const progress = ref('')
export const details = ref('')
export const runSync = async() => {
  if (syncing.value || testing.value) return
  syncing.value = true
  progress.value = '读取远程目录…'
  details.value = ''
  const repo = appSetting['common.syncRepo']
  const off = onSourceProgress(({ params }) => { if (syncing.value) progress.value = params })
  try {
    const report = await syncSources({ repo, strict: appSetting['common.syncStrict'] })
    userApi.list = report.list
    const synced = report.synced
    const rest = ordered().filter(row => !synced.includes(row.id)).map(row => row.id)
    for (const id of Object.keys(results)) if (!rest.includes(id)) Reflect.deleteProperty(results, id)
    saveOrder([...synced, ...rest], appSetting['common.disabledSources'].filter(id => !synced.includes(id)))
    const { added, changed, removed, blocked, failed, excluded, updated } = report
    progress.value = `新增 ${added} · 更新 ${changed} · 移除 ${removed} · 拦截 ${blocked.length} · 失败 ${failed.length} · 上游 ${updated}`
    details.value = [...excluded.map(id => '过滤 ' + id), ...blocked, ...failed].join('；')
  } catch (error) {
    progress.value = '同步失败：' + (error as Error).message
  } finally {
    off()
    syncing.value = false
  }
}
