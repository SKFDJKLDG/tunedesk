// 聚合搜索耗时（含各平台网络请求拆解）+ 点播后 20 个 lane 窗口下的 CPU/内存测量
// 用法：node checks/perf/search_and_cpu.mjs
import { execFileSync } from 'node:child_process'
import { launch, makeUserData, connectMainPage, kill, removeDir, sleep, waitFor, getJson, CDP } from './harness.mjs'

const userData = makeUserData()
const app = launch({ userData, extraArgs: ['--mute-audio'] })
const net = new Map()
const targets = new Map()
const hostOf = u => { try { const x = new URL(u); return x.host + x.pathname.slice(0, 28) } catch { return u.slice(0, 48) } }

const treeStats = () => {
  const ps = `$all = Get-CimInstance Win32_Process; $ids = @(${app.child.pid}); $i = 0; while ($i -lt $ids.Count) { $ids += @($all | Where-Object { $_.ParentProcessId -eq $ids[$i] } | ForEach-Object { $_.ProcessId }); $i++ }; $p = Get-Process -Id $ids -ErrorAction SilentlyContinue; [pscustomobject]@{ cpu = ($p | Measure-Object CPU -Sum).Sum; ws = ($p | Measure-Object WorkingSet64 -Sum).Sum; priv = ($p | Measure-Object PrivateMemorySize64 -Sum).Sum; n = $p.Count } | ConvertTo-Json -Compress`
  return JSON.parse(execFileSync('powershell', ['-NoProfile', '-Command', ps]).toString())
}

const cpuOver = async ms => {
  const a = treeStats(); const t = Date.now()
  await sleep(ms)
  const b = treeStats()
  return {
    cpuPercentOfOneCore: Math.round((b.cpu - a.cpu) / ((Date.now() - t) / 1000) * 1000) / 10,
    workingSetMB: Math.round(b.ws / 1048576),
    privateMB: Math.round(b.priv / 1048576),
    processes: b.n,
  }
}

try {
  const page = await connectMainPage(app.rdp)
  await waitFor(() => app.lines.find(l => l.line === 'check'), { timeout: 30000 })
  const ver = await getJson(`http://127.0.0.1:${app.rdp}/json/version`)
  const br = await CDP.connect(ver.webSocketDebuggerUrl)
  const attach = async info => {
    if (info.type !== 'page' || [...targets.values()].some(t => t.targetId === info.targetId)) return
    const kind = /index\.html/.test(info.url) ? 'main' : /lyric/.test(info.url) ? 'lyric' : 'lane'
    const { sessionId } = await br.send('Target.attachToTarget', { targetId: info.targetId, flatten: true })
    targets.set(sessionId, { kind, url: info.url, targetId: info.targetId })
    await br.send('Network.enable', {}, sessionId).catch(() => {})
  }
  br.on('Target.targetCreated', p => { void attach(p.targetInfo) })
  br.on('Target.targetInfoChanged', p => { void attach(p.targetInfo) })
  br.on('Network.requestWillBeSent', (p, s) => {
    net.set(s + p.requestId, { s, url: p.request.url, type: p.type, start: p.wallTime * 1000, off: p.wallTime - p.timestamp })
  })
  br.on('Network.responseReceived', (p, s) => {
    const r = net.get(s + p.requestId); if (!r) return
    r.status = p.response.status; r.ttfb = (p.timestamp + r.off) * 1000 - r.start
  })
  br.on('Network.loadingFinished', (p, s) => { const r = net.get(s + p.requestId); if (r) r.end = (p.timestamp + r.off) * 1000 })
  br.on('Network.loadingFailed', (p, s) => { const r = net.get(s + p.requestId); if (r) { r.end = (p.timestamp + r.off) * 1000; r.failed = p.errorText } })
  await br.send('Target.setDiscoverTargets', { discover: true })
  for (const t of (await br.send('Target.getTargets')).targetInfos) await attach(t)
  await sleep(3000)

  const ev = e => page.eval(e)

  // 先切到聚合音乐搜索页（避免沿用上次搜索的歌单 tab）
  await ev(`location.hash = '#/search?source=all&type=music'; true`)
  await sleep(500)

  // 1. 聚合搜索测试
  const searchResults = []
  let prevSig = ''
  for (const kw of ['周杰伦 晴天', '陈奕迅', 'Taylor Swift', '周杰伦 晴天']) {
    const isRepeat = kw === '周杰伦 晴天' && searchResults.length > 0
    if (isRepeat) {
      // 先切到我喜欢，再重新搜一次同关键词验证是否命中缓存
      await ev(`document.querySelector('[data-testid="qq-aside-love"]').click(); true`)
      await sleep(400)
      prevSig = ''
    }
    const t0 = Date.now()
    const ok = await ev(`(() => {
      const i = [...document.querySelectorAll('input')].find(e => /搜索/.test(e.placeholder || ''))
      if (!i) return 'no input'
      i.focus(); i.value = ${JSON.stringify(kw)}; i.dispatchEvent(new Event('input', { bubbles: true }))
      i.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true }))
      return 'ok'
    })()`)
    const done = await waitFor(() => ev(`(() => {
      if (!/search/.test(location.hash)) return 0
      const rows = [...document.querySelectorAll('[data-testid="qq-track-row"]')].filter(r => r.offsetParent)
      if (!rows.length) return 0
      const sig = rows.slice(0, 3).map(r => r.innerText.split('\\n')[0]).join('|')
      return sig && sig !== ${JSON.stringify(prevSig)} ? { t: Date.now(), sig, count: rows.length } : 0
    })()`), { interval: 10, timeout: 30000 }).catch(() => null)

    const tEnd = done ? done.t : Date.now()
    if (done) prevSig = done.sig
    await sleep(500)
    const reqs = [...net.values()].filter(r => r.start >= t0 - 5 && r.start <= tEnd + 50 && !/y\.gtimg\.cn|p\.qpic\.cn|music\.126\.net/.test(r.url))
      .map(r => ({
        at: Math.round(r.start - t0),
        ttfb: r.ttfb == null ? null : Math.round(r.ttfb),
        dur: r.end ? Math.round(r.end - r.start) : null,
        status: r.status ?? null,
        failed: r.failed ?? null,
        url: hostOf(r.url),
      }))
      .sort((a, b) => (b.dur ?? 0) - (a.dur ?? 0))
    const item = { kw, repeat: isRepeat, input: ok, ms: done ? tEnd - t0 : 'timeout(30s)', visibleRows: done?.count ?? 0, networkReqs: reqs.length, slowestReqs: reqs.slice(0, 8) }
    console.log('SEARCH', JSON.stringify(item))
    searchResults.push(item)
    await sleep(1000)
  }

  // 2. 点播并测量带 20 个 lane 窗口时的 CPU 与内存
  await ev(`document.querySelector('[data-testid="qq-aside-love"]').click(); true`)
  await waitFor(() => ev(`document.querySelectorAll('[data-testid="qq-track-row"]').length > 0`))
  await sleep(600)

  const tPlay0 = Date.now()
  await ev(`document.querySelectorAll('[data-testid="qq-track-row"]')[0].querySelector('button[title="播放"]').click(); true`)
  const tPlayed = await waitFor(() => ev(`(() => { const a = window.lxData?.audio; return a && !a.paused && a.currentTime > 0.05 && a.currentSrc ? Date.now() : 0 })()`), { interval: 10, timeout: 45000 }).catch(() => null)
  console.log('PLAY_LOVE_0', JSON.stringify({ ms: tPlayed ? tPlayed - tPlay0 : 'timeout' }))
  await sleep(1500)

  const cpuList = await cpuOver(10000)
  console.log('CPU_PLAYING_LIST_VIEW', JSON.stringify(cpuList))

  // 打开歌词详情页
  await ev(`document.querySelector('[data-testid="qq-playbar-detail"], [data-testid="qq-playbar-cover"]')?.click(); true`)
  await sleep(1500)
  const cpuLyric = await cpuOver(10000)
  console.log('CPU_PLAYING_LYRIC_DETAIL', JSON.stringify(cpuLyric))

  const heapMB = await ev('Math.round(performance.memory.usedJSHeapSize / 1048576)')
  console.log('RENDERER_HEAP_MB', heapMB)

  br.close(); page.close()
} catch (e) {
  console.error('ERROR', e)
} finally {
  kill(app.child)
  await sleep(1500)
  removeDir(userData)
}
