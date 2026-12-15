// 启动耗时测量：同一隔离数据目录连续启动 N 次（第 1 次为冷启动：无 V8 code cache / GPU cache）
// 用法：node checks/perf/startup.mjs [次数=5]
import { launch, makeUserData, connectMainPage, kill, removeDir, sleep, waitFor, stats } from './harness.mjs'

const N = Number(process.argv[2] ?? 5)
const userData = makeUserData()
const runs = []

const PAGE_METRICS = `(() => {
  const nav = performance.getEntriesByType('navigation')[0]
  const fcp = performance.getEntriesByName('first-contentful-paint')[0]
  const res = performance.getEntriesByType('resource').filter(r => /\\.(js|css)$/.test(r.name))
    .map(r => ({ name: r.name.split('/').pop(), start: Math.round(r.startTime), dur: Math.round(r.duration), size: r.decodedBodySize }))
  return {
    timeOrigin: performance.timeOrigin,
    domInteractive: nav?.domInteractive, domContentLoaded: nav?.domContentLoadedEventEnd, load: nav?.loadEventEnd,
    fcp: fcp?.startTime, res,
    nodes: document.querySelectorAll('*').length,
    heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
  }
})()`

try {
  for (let i = 0; i < N; i++) {
    const app = launch({ userData })
    try {
      const cdp = await connectMainPage(app.rdp)
      const tTarget = Date.now() - app.t0
      // #root 内出现可见内容（Vue 挂载完成）
      const mount = await waitFor(() => cdp.eval(`(() => { const r = document.querySelector('#root'); return r && r.children.length && r.getBoundingClientRect().height > 0 ? performance.timeOrigin + performance.now() : 0 })()`), { interval: 5 })
      // 主进程打印 check = 渲染进程 sendInited 之后
      await waitFor(() => app.lines.find(l => l.line === 'check'), { timeout: 30000 })
      await sleep(3000)
      const m = await cdp.eval(PAGE_METRICS)
      const rel = v => (v == null ? null : Math.round(m.timeOrigin + v - app.t0))
      const lineT = text => app.lines.find(l => l.line.includes(text))?.t ?? null
      const r = {
        run: i + 1,
        appStarting: lineT('App starting'),
        mainInit: lineT('init'),
        dbInited: lineT('db inited'),
        target: tTarget,
        navStart: rel(0),
        domInteractive: rel(m.domInteractive),
        domContentLoaded: rel(m.domContentLoaded),
        fcp: rel(m.fcp),
        vueMounted: Math.round(mount - app.t0),
        rendererInited: lineT('check'),
        nodes: m.nodes,
        heapMB: m.heapMB,
      }
      if (i === 0) r.resources = m.res
      runs.push(r)
      console.log(JSON.stringify(r))
      cdp.close()
    } finally {
      kill(app.child)
      await sleep(1500)
    }
  }
} finally {
  removeDir(userData)
}

const keys = ['appStarting', 'mainInit', 'dbInited', 'target', 'navStart', 'domInteractive', 'domContentLoaded', 'fcp', 'vueMounted', 'rendererInited']
const warm = runs.slice(1)
console.log('\n指标(ms, 相对进程启动)  冷启动  | 热启动 min/median/max')
for (const k of keys) {
  const s = warm.length ? stats(warm.map(r => r[k]).filter(v => v != null)) : {}
  console.log(`${k.padEnd(18)} ${String(runs[0][k]).padStart(6)}  | ${s.min}/${s.median}/${s.max}`)
}
