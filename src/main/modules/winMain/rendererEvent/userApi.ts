import { WIN_MAIN_RENDERER_EVENT_NAME } from '@common/ipcNames'
import { mainHandle } from '@common/mainIpc'
import {
  getApiList,
  importApi,
  removeApi,
  setApi,
  getStatus,
  request,
  cancelRequest,
  setAllowShowUpdateAlert,
} from '@main/modules/userApi'
import { syncRepository } from '@main/modules/userApi/syncRepository'
import { closeLanes, invalidateLanes, sourceLane } from '@main/modules/userApi/lanes'
import { getWebContents, sendEvent } from '@main/modules/winMain/main'

export default () => {
  global.lx.event_app.on('main_window_close', closeLanes)
  global.lx.event_app.on('updated_config', (_, setting) => {
    if (setting['common.disabledSources']) invalidateLanes(setting['common.disabledSources'])
  })
  mainHandle<LX.UserApi.SyncRequest, LX.UserApi.SyncResult>(WIN_MAIN_RENDERER_EVENT_NAME.sync_sources, async({ event, params }) => {
    if (event.sender !== getWebContents()) throw new Error('仅主窗口可同步')
    return syncRepository(params, message => { sendEvent(WIN_MAIN_RENDERER_EVENT_NAME.sync_sources, message) })
  })
  mainHandle<LX.UserApi.Lane, LX.UserApi.LaneResult>(WIN_MAIN_RENDERER_EVENT_NAME.source_lane, async({ event, params }) => {
    if (event.sender !== getWebContents()) return null
    return sourceLane(params)
  })
  mainHandle<string, LX.UserApi.ImportUserApi>(WIN_MAIN_RENDERER_EVENT_NAME.import_user_api, async({ params: script }) => {
    return importApi(script)
  })

  mainHandle<string[], LX.UserApi.UserApiInfo[]>(WIN_MAIN_RENDERER_EVENT_NAME.remove_user_api, async({ params: apiIds }) => {
    return removeApi(apiIds)
  })

  mainHandle<LX.UserApi.UserApiSetApiParams>(WIN_MAIN_RENDERER_EVENT_NAME.set_user_api, async({ params: apiId }) => {
    await setApi(apiId)
  })

  mainHandle<LX.UserApi.UserApiInfo[]>(WIN_MAIN_RENDERER_EVENT_NAME.get_user_api_list, async() => {
    return getApiList()
  })

  mainHandle<LX.UserApi.UserApiStatus>(WIN_MAIN_RENDERER_EVENT_NAME.get_user_api_status, async() => {
    return getStatus()
  })

  mainHandle<LX.UserApi.UserApiSetAllowUpdateAlertParams>(WIN_MAIN_RENDERER_EVENT_NAME.user_api_set_allow_update_alert, async({ params: { id, enable } }) => {
    setAllowShowUpdateAlert(id, enable)
  })

  mainHandle<LX.UserApi.UserApiRequestParams>(WIN_MAIN_RENDERER_EVENT_NAME.request_user_api, async({ params }) => {
    return request(params)
  })
  mainHandle<LX.UserApi.UserApiRequestCancelParams>(WIN_MAIN_RENDERER_EVENT_NAME.request_user_api_cancel, async({ params: requestKey }) => {
    cancelRequest(requestKey)
  })
}

export const sendStatusChange = (status: LX.UserApi.UserApiStatus) => {
  sendEvent(WIN_MAIN_RENDERER_EVENT_NAME.user_api_status, status)
}
export const sendShowUpdateAlert = (info: LX.UserApi.UserApiUpdateInfo) => {
  sendEvent(WIN_MAIN_RENDERER_EVENT_NAME.user_api_show_update_alert, info)
}

