// 点播耗时拆解：记录每次点播期间 主窗口 + 各音源 lane 窗口 的网络请求时间线
// 用法：node checks/perf/play.mjs [轮数=1]
import { launch, makeUserData, connectMainPage, kill, removeDir, sleep, waitFor, getJson, CDP, stats } from './harness.mjs'

const ROUNDS = Number(process.argv[2] ?? 1)
const userData = makeUserData()
const app = launch({ userData, extraArgs: ['--mute-audio'] })
const net = new Map() // requestId+session -> record
const targets = new Map() // sessionId -> { kind, url, created }
const targetEvents = []

const hostOf = u => { try { const x = new URL(u); return x.host + x.pathname.slice(0, 24) } catch { return u.slice(0, 40) } }

try {
  const page = await connectMainPage(app.rdp)
  await waitFor(() => app.lines.find(l => l.line === 'check'), { timeout: 30000 })
  const ver = await getJson(`http://127.0.0.1:${app.rdp}/json/version`)
  const br = await CDP.connect(ver.webSocketDebuggerUrl)
  const attach = async info => {
    if (info.type !== 'page' || [...targets.values()].some(t => t.targetId === info.targetId)) return
    const kind = /index\.html/.test(info.url) ? 'main' : /lyric/.test(info.url) ? 'lyric' : 'lane'
    const created = Date.now()
    const { sessionId } = await br.send('Target.attachToTarget', { targetId: info.targetId, flatten: true })
    targets.set(sessionId, { kind, url: info.url, created, targetId: info.targetId })
    targetEvents.push({ t: created, kind, ev: 'attach' })
    await br.send('Network.enable', {}, sessionId).catch(() => {})
  }
  br.on('Target.targetCreated', p => { void attach(p.targetInfo) })
  br.on('Target.targetInfoChanged', p => { void attach(p.targetInfo) })
  br.on('Target.targetDestroyed', p => { targetEvents.push({ t: Date.now(), ev: 'destroy', id: p.targetId }) })
  br.on('Network.requestWillBeSent', (p, s) => {
    net.set(s + p.requestId, { s, url: p.request.url, method: p.request.method, type: p.type, range: p.request.headers.Range ?? p.request.headers.range, start: p.wallTime * 1000, mono: p.timestamp, off: p.wallTime - p.timestamp })
  })
  br.on('Network.responseReceived', (p, s) => {
    const r = net.get(s + p.requestId); if (!r) return
    r.status = p.response.status; r.ttfb = (p.timestamp + r.off) * 1000 - r.start
  })
  br.on('Network.loadingFinished', (p, s) => { const r = net.get(s + p.requestId); if (r) { r.end = (p.timestamp + r.off) * 1000; r.bytes = p.encodedDataLength } })
  br.on('Network.loadingFailed', (p, s) => { const r = net.get(s + p.requestId); if (r) { r.end = (p.timestamp + r.off) * 1000; r.failed = p.errorText + (p.canceled ? '(canceled)' : '') } })
  await br.send('Target.setDiscoverTargets', { discover: true })
  for (const t of (await br.send('Target.getTargets')).targetInfos) await attach(t)
  await sleep(3000)

  const ev = e => page.eval(e)
  await ev(`document.querySelector('[data-testid="qq-aside-love"]').click(); true`)
  await waitFor(() => ev(`document.querySelectorAll('[data-testid="qq-track-row"]').length > 0`))
  await sleep(800)

  const playAt = async (k, label) => {
    const name = await ev(`new Promise(resolve => {
      const row = document.querySelector('[data-testid="qq-track-row"]')
      let el = row.parentElement
      while (el && !(el.scrollHeight > el.clientHeight + 10 && /(auto|scroll)/.test(getComputedStyle(el).overflowY))) el = el.parentElement
      el.scrollTop = ${k} * row.offsetHeight
      setTimeout(() => {
        const box = el.getBoundingClientRect()
        const r = [...document.querySelectorAll('[data-testid="qq-track-row"]')].find(r => r.getBoundingClientRect().top >= box.top - 1)
        resolve(r.innerText.split('\\n').slice(0, 2).join(' / '))
      }, 400)
    })`)
    const t0 = Date.now()
    await ev(`(() => { const el = document.querySelector('[data-testid="qq-track-row"]').parentElement; const box = (() => { let e = el; while (e && !(e.scrollHeight > e.clientHeight + 10)) e = e.parentElement; return e.getBoundingClientRect() })(); const r = [...document.querySelectorAll('[data-testid="qq-track-row"]')].find(r => r.getBoundingClientRect().top >= box.top - 1); r.querySelector('button[title="播放"]').click(); return true })()`)
    const tPlay = await waitFor(() => ev(`(() => { const a = window.lxData?.audio; return a && !a.paused && a.currentTime > 0.05 && a.currentSrc ? Date.now() : 0 })()`), { interval: 10, timeout: 60000 }).catch(() => null)
    await sleep(300)
    const reqs = [...net.values()].filter(r => r.start >= t0 - 5 && r.start <= (tPlay ?? Date.now()))
      .map(r => ({ who: targets.get(r.s)?.kind ?? '?', type: r.type, at: Math.round(r.start - t0), ttfb: r.ttfb == null ? null : Math.round(r.ttfb), dur: r.end ? Math.round(r.end - r.start) : null, status: r.status, failed: r.failed, range: r.range, url: hostOf(r.url) }))
      .sort((a, b) => a.at - b.at)
    const lanes = targetEvents.filter(e => e.t >= t0 && e.t <= (tPlay ?? Date.now()) && e.kind === 'lane').length
    const res = { label, song: name, ms: tPlay ? tPlay - t0 : 'timeout', newLaneWindows: lanes, requests: reqs.length, src: await ev(`(window.lxData?.audio?.currentSrc || '').slice(0, 50)`), timeline: reqs }
    console.log(JSON.stringify({ ...res, timeline: undefined }))
    for (const r of reqs) console.log(`    +${String(r.at).padStart(6)}ms ${r.who.padEnd(5)} ${String(r.type).padEnd(6)} ttfb=${r.ttfb ?? '-'} dur=${r.dur ?? '-'} ${r.status ?? ''} ${r.failed ?? ''} ${r.range ? 'Range' : ''} ${r.url}`)
    return res
  }

  const all = []
  for (let round = 0; round < ROUNDS; round++) {
    for (const k of [0, 40, 120, 300, 500, 800]) { all.push(await playAt(k, `r${round} love@${k}`)); await sleep(2000) }
    all.push(await playAt(40, `r${round} replay love@40`)); await sleep(2000)
    all.push(await playAt(40, `r${round} replay2 love@40`)); await sleep(2000)
  }
  const ok = all.filter(r => typeof r.ms === 'number').map(r => r.ms)
  console.log('\nSUMMARY', JSON.stringify({ n: all.length, ok: ok.length, ...stats(ok), each: all.map(r => [r.label, r.ms, r.requests, r.newLaneWindows]) }))
  br.close(); page.close()
} catch (e) {
  console.error('ERROR', e)
} finally {
  kill(app.child)
  await sleep(1500)
  removeDir(userData)
}
