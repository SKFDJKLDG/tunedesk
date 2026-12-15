// 性能测量用的 Electron/CDP 工具函数（只用于本地测量，不参与打包）
// - 复制用户 LxDatas 到临时目录，通过 --user-data-dir 隔离运行，不触碰正式数据
// - 通过 --remote-debugging-port 连接渲染进程，可选 --inspect-brk 连接主进程
import { spawn, execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

export const ROOT = resolve(import.meta.dirname, '../..')
export const ELECTRON = join(ROOT, 'node_modules/electron/dist/electron.exe')
const REAL_DATA = join(process.env.APPDATA ?? '', 'lx-music-desktop', 'LxDatas')

export const sleep = ms => new Promise(r => setTimeout(r, ms))

export const makeUserData = ({ copyReal = true } = {}) => {
  const dir = mkdtempSync(join(tmpdir(), 'td-perf-'))
  if (copyReal && existsSync(REAL_DATA)) {
    cpSync(REAL_DATA, join(dir, 'LxDatas'), { recursive: true, filter: src => !/[\\/]sync([\\/]|$)/.test(src) })
  }
  return dir
}

export const removeDir = dir => {
  for (let i = 0; i < 10; i++) {
    try { rmSync(dir, { recursive: true, force: true }); return } catch { execFileSync('cmd', ['/c', 'ping -n 2 127.0.0.1 >nul']) }
  }
}

let portSeed = 9400 + Math.floor(Math.random() * 400)
export const nextPort = () => portSeed++

export const launch = ({ userData, inspectBrk = false, extraArgs = [] } = {}) => {
  const rdp = nextPort()
  const insp = nextPort()
  const args = ['.', '-dt', `--user-data-dir=${userData}`, `--remote-debugging-port=${rdp}`, ...extraArgs]
  if (inspectBrk) args.unshift(`--inspect-brk=${insp}`)
  const env = { ...process.env, NODE_ENV: 'production' }
  delete env.ELECTRON_RUN_AS_NODE
  const t0 = Date.now()
  const child = spawn(ELECTRON, args, { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] })
  const lines = []
  const onData = stream => buf => {
    for (const line of buf.toString().split(/\r?\n/)) if (line.trim()) lines.push({ t: Date.now() - t0, stream, line: line.trim() })
  }
  child.stdout.on('data', onData('out'))
  child.stderr.on('data', onData('err'))
  return { child, t0, rdp, insp, lines }
}

export const kill = child => {
  try { execFileSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' }) } catch {}
}

export const getJson = async url => (await fetch(url)).json()

export const waitFor = async (fn, { timeout = 30000, interval = 25 } = {}) => {
  const end = Date.now() + timeout
  for (;;) {
    try { const v = await fn(); if (v) return v } catch {}
    if (Date.now() > end) throw new Error('waitFor timeout')
    await sleep(interval)
  }
}

export class CDP {
  static async connect(wsUrl) {
    const c = new CDP()
    c.ws = new WebSocket(wsUrl)
    c.id = 0
    c.pending = new Map()
    c.handlers = new Map()
    await new Promise((res, rej) => { c.ws.onopen = res; c.ws.onerror = rej })
    c.ws.onmessage = ev => {
      const msg = JSON.parse(ev.data)
      if (msg.id && c.pending.has(msg.id)) {
        const { res, rej } = c.pending.get(msg.id)
        c.pending.delete(msg.id)
        msg.error ? rej(new Error(msg.error.message)) : res(msg.result)
      } else if (msg.method) {
        for (const h of c.handlers.get(msg.method) ?? []) h(msg.params, msg.sessionId)
      }
    }
    return c
  }

  send(method, params = {}, sessionId) {
    const id = ++this.id
    this.ws.send(JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params }))
    return new Promise((res, rej) => this.pending.set(id, { res, rej }))
  }

  on(method, fn) {
    if (!this.handlers.has(method)) this.handlers.set(method, [])
    this.handlers.get(method).push(fn)
  }

  async eval(expression, awaitPromise = true) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result.value
  }

  close() { try { this.ws.close() } catch {} }
}

export const connectMainPage = async rdp => {
  const target = await waitFor(async () => {
    const list = await getJson(`http://127.0.0.1:${rdp}/json/list`)
    return list.find(t => t.type === 'page' && /index\.html/.test(t.url))
  }, { timeout: 60000, interval: 10 })
  return CDP.connect(target.webSocketDebuggerUrl)
}

export const stats = arr => {
  const s = [...arr].sort((a, b) => a - b)
  const median = s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2
  return { min: s[0], median, max: s[s.length - 1] }
}
