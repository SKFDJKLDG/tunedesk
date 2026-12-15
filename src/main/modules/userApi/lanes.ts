import { getScript, getUserApis } from './utils'
import { buildWindow, getProxy } from './main'
import { sendShowUpdateAlert } from '@main/modules/winMain'
import names from './rendererEvent/name'

interface Lease {
  requestKey?: string
  finish?: (result: LX.UserApi.LaneResult) => void
}
interface Lane {
  win: Electron.BrowserWindow
  slot: number
  sources?: LX.UserApi.UserApiSources
  leases: Map<string, Lease>
  timer?: NodeJS.Timeout
  idleSince?: number
}

const MAX_IDLE_LANES = 4

const alerted = new Set<string>()
const lanes = new Map<string, Lane>()
const owners = new Map<string, string>()
const close = (id: string) => {
  const lane = lanes.get(id)
  if (!lane) return
  lanes.delete(id)
  clearTimeout(lane.timer)
  for (const [key, lease] of lane.leases) {
    owners.delete(key)
    lease.finish?.(null)
  }
  if (!lane.win.isDestroyed()) lane.win.destroy()
}

export const closeLanes = () => {
  for (const id of lanes.keys()) close(id)
}
export const invalidateLanes = (ids: string[]) => { ids.forEach(close) }

const create = (api: LX.UserApi.UserApiInfo) => {
  if (lanes.size >= 20) {
    const idle = [...lanes].find(([, lane]) => !lane.leases.size)
    if (!idle) return
    close(idle[0])
  }
  const used = new Set([...lanes.values()].map(lane => lane.slot))
  let slot = 0
  while (used.has(slot)) slot++
  const { win, page } = buildWindow(slot)
  const lane: Lane = { win, slot, leases: new Map() }
  lanes.set(api.id, lane)
  const dispose = () => {
    if (lanes.get(api.id) === lane) close(api.id)
  }
  lane.timer = setTimeout(dispose, 10000)
  win.once('closed', dispose)
  win.webContents.once('render-process-gone', dispose)
  win.webContents.once('preload-error', dispose)
  const ipc = win.webContents.ipc
  ipc.on('lane:' + names.response, (_, response) => {
    for (const lease of lane.leases.values()) {
      if (!lease.requestKey || response.data?.requestKey !== lease.requestKey) continue
      const url = response.status && response.data.result?.data?.url
      lease.finish?.(typeof url === 'string' ? url : null)
      lease.requestKey = lease.finish = undefined
      break
    }
  })
  ipc.once('lane:' + names.showUpdateAlert, (_, { data }) => {
    if (!api.allowShowUpdateAlert || api.id === global.lx.appSetting['common.apiSource'] || alerted.has(api.id)) return
    alerted.add(api.id)
    sendShowUpdateAlert({ name: api.name, description: api.description, log: data.log, updateUrl: data.updateUrl })
  })
  ipc.once('lane:' + names.init, (_, response) => {
    if (!response.status || !response.data?.sources) {
      dispose()
      return
    }
    clearTimeout(lane.timer)
    lane.sources = response.data.sources
    for (const lease of lane.leases.values()) {
      lease.finish?.(response.data.sources)
      lease.finish = undefined
    }
  })
  void Promise.all([win.loadURL(page), getScript(api.id)]).then(([, script]) => {
    if (!win.isDestroyed()) win.webContents.send(names.initEnv, { ...api, script, proxy: getProxy() })
  }).catch(dispose)
  return lane
}

export const sourceLane = async({ key, id, request }: LX.UserApi.Lane): Promise<LX.UserApi.LaneResult> => {
  if (id) {
    const api = getUserApis().find(item => item.id === id)
    if (!api || owners.has(key)) return null
    const lane = lanes.get(id) ?? create(api)
    if (!lane) return null
    owners.set(key, id)
    const lease: Lease = {}
    lane.idleSince = undefined
    lane.leases.set(key, lease)
    if (lane.sources) {
      clearTimeout(lane.timer)
      return lane.sources
    }
    return new Promise(resolve => { lease.finish = resolve })
  }
  const owner = owners.get(key)
  if (!owner) return null
  const lane = lanes.get(owner)!
  const lease = lane.leases.get(key)!
  if (request) {
    if (!lane.sources || lease.finish) return null
    return new Promise(resolve => {
      lease.finish = resolve
      lease.requestKey = request.requestKey
      try {
        lane.win.webContents.send(names.request, request)
      } catch {
        close(owner)
      }
    })
  }
  owners.delete(key)
  lane.leases.delete(key)
  lease.finish?.(null)
  if (lease.requestKey && !lane.win.isDestroyed()) lane.win.webContents.send('lane:cancel', lease.requestKey)
  if (!lane.leases.size) {
    if (!lane.sources) close(owner)
    else {
      lane.idleSince = Date.now()
      lane.timer = setTimeout(() => { close(owner) }, 150000)
      const idleLanes = [...lanes.entries()]
        .filter(([, l]) => !l.leases.size && l.sources)
        .sort((a, b) => (a[1].idleSince ?? 0) - (b[1].idleSince ?? 0))
      while (idleLanes.length > MAX_IDLE_LANES) {
        const oldest = idleLanes.shift()
        if (oldest) close(oldest[0])
      }
    }
  }
  return null
}
