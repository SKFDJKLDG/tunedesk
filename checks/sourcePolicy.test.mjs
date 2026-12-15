import test from 'node:test'
import assert from 'node:assert/strict'
import { rankAvailable, timed, qualities } from '../src/renderer/core/sourcePolicy.ts'

test('按可用延迟排序，保留失败源相对顺序', () => {
  assert.deepEqual(rankAvailable(['a','b','c','d'], { b: {score:{quality:'128k',speed:10,ms:250}}, c: {score:{quality:'128k',speed:10,ms:30}} }), ['c','b','a','d'])
})
test('不升级或尝试不支持的音质', () => {
  assert.deepEqual(qualities('flac', ['128k','320k','flac24bit']), ['320k','128k'])
})
test('超时覆盖解析与加载，通知取消', async () => {
  let cancelled = false
  await assert.rejects(timed(15, new AbortController().signal, async signal => {
    signal.onabort = () => { cancelled = true }
    await new Promise(resolve => setTimeout(resolve, 40))
  }), /超时/)
  assert.ok(cancelled)
})
test('切歌立即终止旧任务', async () => {
  const ctl = new AbortController()
  const pending = timed(5000, ctl.signal, () => new Promise(() => {}))
  ctl.abort()
  await assert.rejects(pending, /取消/)
})

import { compareSources, compete, lanes } from '../src/renderer/core/sourcePolicy.ts'
test('6路默认、顺序模式与全部上限', () => {
  assert.deepEqual([lanes(6,10),lanes(1,10),lanes(0,32),lanes(8,3)],[6,1,20,3])
})
test('音质 > 吞吐 > 首包', () => {
  const sorted = [['128k',900,1],['flac',300,50],['flac',300,20],['flac',200,2]].map(([quality,speed,ms])=>({quality,speed,ms})).sort(compareSources)
  assert.deepEqual(sorted.map(x=>x.ms),[20,50,2,1])
})
test('低档先到，高档反超，落选请求取消',async()=>{
  let cancelled=false
  const tasks = ['128k','flac','320k'].map((quality,i)=>async signal=>{
    if(i===2) return new Promise(()=>signal.addEventListener('abort',()=>{cancelled=true}))
    await new Promise(r=>setTimeout(r,i*20))
    return {quality,speed:100,ms:i}
  })
  const found=await compete(tasks,'flac',new AbortController().signal,300)
  assert.equal(found[0].quality,'flac')
  assert.ok(cancelled)
})
test('保底等待期限不因第二个结果重置',async()=>{
  const jobs=[0,30,70].map((delay,i)=>async()=>{await new Promise(r=>setTimeout(r,delay));return {quality:'128k',speed:i,ms:delay}})
  const found=await compete(jobs,'128k',new AbortController().signal,50)
  assert.equal(found[0].speed,1)
})

test('大封面和容器估计，帧头实测，拒绝伪音频',async()=>{
  const { identify } = await import('../src/renderer/core/sourceSample.ts')
  const cover = new Uint8Array(131072)
  cover.set([73,68,51,4,0,0,0,9,0,0])
  for (const [b,ext] of [[cover,'mp3'],['0000ftypM4A ','m4a'],['OggS','ogg'],['MAC ','ape']]) {
    assert.deepEqual(identify(Buffer.from(b),'320k',''),{ext,quality:'320k',estimated:true})
  }
  assert.equal(identify(Buffer.from([255,251,144,0]),'320k','').quality,'128k')
  for (const mime of ['audio/aac','application/octet-stream']) {
    for (const body of ['', '  <html>', '\uFEFF <?xml', ' {}', ' []']) assert.throws(()=>identify(Buffer.from(body),'128k',mime))
    assert.ok(identify(Buffer.from([0,1,2]),'128k',mime).estimated)
  }
})
test('Range 降级与取消',async t=>{
  const { sample } = await import('../src/renderer/core/sourceSample.ts')
  for (const status of [403,416,0]) {
    const requests=[]
    t.mock.method(globalThis,'fetch',async (_,opts)=>{
      requests.push(opts.headers?.Range)
      if (requests.length===1) {
        if (!status) throw new TypeError()
        return new Response(null,{status})
      }
      return new Response(Buffer.alloc(8192),{headers:{'Content-Type':'audio/mpeg'}})
    })
    assert.ok((await sample('test',new AbortController().signal,0,'128k')).estimated)
    assert.deepEqual(requests,['bytes=0-131071',undefined])
    t.mock.restoreAll()
  }
  const ctl=new AbortController()
  const mock=t.mock.method(globalThis,'fetch',async()=>{ctl.abort();throw new TypeError()})
  await assert.rejects(sample('test',ctl.signal,0,'128k'))
  assert.equal(mock.mock.callCount(),1)
})

test('主源跟随启用顺序，移除失效 ID，全部关闭回到 temp',async()=>{
  const { sourceSettings } = await import('../src/renderer/core/sourcePolicy.ts')
  const ids=['非常刀','野草','野花']
  const setting=sourceSettings(ids,['非常刀','野花','过期'])
  assert.equal(setting['common.apiSource'],'野草')
  assert.deepEqual(setting['common.disabledSources'],['非常刀','野花'])
  assert.deepEqual(setting['common.sourceOrder'],ids)
  assert.equal(sourceSettings(ids,ids)['common.apiSource'],'temp')
  assert.equal(sourceSettings(ids,[])['common.apiSource'],'非常刀')
})
test('估计档不抢占稍后实测同档',async()=>{
  const result=await compete([
    async()=>({quality:'320k',estimated:true,speed:500,ms:5}),
    async()=>({quality:'320k',speed:100,ms:10}),
  ],'320k',new AbortController().signal)
  assert.equal(result[0].speed,100)
})

test('错误响应不得作为播放或下载候选，普通 GET 也必须校验',async t=>{
  const { sample } = await import('../src/renderer/core/sourceSample.ts')
  for (const [status,body] of [[200,''],[200,' <html>'],[200,'{"error":true}'],[200,'<?xml'],[503,'error']]) {
    t.mock.method(globalThis,'fetch',async (_,opts)=>opts.headers
      ? new Response(null,{status:416})
      : new Response(body,{status,headers:{'Content-Type':'application/octet-stream'}}))
    await assert.rejects(sample('test',new AbortController().signal,0,'128k'))
    t.mock.restoreAll()
  }
})

test('slow SQ beats fast standard beyond 1200ms', async () => {
  const jobs = ['128k','flac'].map((quality,i) => async () => {
    await new Promise(resolve => setTimeout(resolve,i*1350))
    return { quality, speed:100, ms:i*1350 }
  })
  assert.equal((await compete(jobs,'flac24bit',new AbortController().signal))[0].quality,'flac')
})

test('automatic, SQ metadata, HQ and standard ceilings, reset', async () => {
  const { playTarget, trackTiers } = await import('../src/renderer/core/sourcePolicy.ts')
  const song = { flac:{}, '320k':{} }
  const tiers = (auto, q) => trackTiers(playTarget(auto,q),song)
  assert.deepEqual(tiers(false,'flac24bit'),['flac','320k','128k'])
  assert.deepEqual(tiers(false,'320k'),['320k','128k'])
  assert.deepEqual(tiers(false,'128k'),['128k'])
  assert.deepEqual(tiers(true,'128k'),['flac','320k','128k'])
})

test('real pool: sequential batches, single source, fallback, manual and reset', async () => {
  const { default: ts } = await import('typescript')
  const { readFileSync } = await import('node:fs')
  const policy = await import('../src/renderer/core/sourcePolicy.ts')
  const apis = [{ id:'primary', types:['128k'] }, { id:'other', types:['128k','320k','flac'] }]
  const setting = { 'common.sourceOrder':[], 'common.disabledSources':[], 'common.sourceConcurrency':1,
    'common.sourceTimeout':2, 'common.bestQuality':true, 'player.playQuality':'128k' }
  const attempts = []
  let failHigh = false
  const probe = async (api, tier, limit, signal, select, exact) => {
    assert.equal(exact,true)
    await select({ wy:{actions:['musicUrl'],qualitys:api.types} })
    if (!api.types.includes(tier)) throw Error('unsupported')
    attempts.push(tier)
    if (failHigh && tier !== '128k') throw Error('failed')
    return { quality:tier, expires:performance.now()+limit, ms:1, speed:10, url:tier }
  }
  const mocks = {
    '@common/utils/vueTools':{ref:value=>({value}), reactive:x=>x},
    '@renderer/store':{userApi:{list:apis}}, '@renderer/store/setting':{appSetting:setting},
    './sourcePolicy':policy, './sourceProbe':{probe}, '@renderer/utils':{toOldMusicInfo:x=>x},
  }
  const code = readFileSync(new URL('../src/renderer/core/sourcePool.ts',import.meta.url),'utf8')
  const pool = {}
  new Function('require','exports',ts.transpile(code,{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}))(id=>mocks[id]??{},pool)
  class Audio extends EventTarget {
    set src(value) { this.url=value; queueMicrotask(()=>this.dispatchEvent(new Event('canplay'))) }
  }
  const audio = new Audio()
  const song = {source:'wy',meta:{_qualitys:{flac:{},'320k':{}}}}
  async function check(expected) {
    attempts.length=0
    await pool.playSources(song,audio,()=>{})
    assert.deepEqual(attempts,expected)
    assert.equal(audio.url,expected.at(-1))
    assert.equal(pool.playingQuality.value.quality,audio.url)
    pool.cancelSource()
    assert.equal(pool.playingQuality.value,null)
  }
  await check(['flac'])
  setting['common.disabledSources']=['primary']
  failHigh = true
  await check(['flac','320k','128k'])
  failHigh = false
  setting['common.bestQuality']=false
  await check(['128k'])
  setting['player.playQuality']='320k'
  await check(['320k'])
  setting['common.bestQuality']=true
  await check(['flac'])
})

test('估计档不提前结束仍在时限内的实测同档请求', async () => {
  const found = await compete([
    async () => ({ quality:'flac', estimated:true, speed:300, ms:1 }),
    async () => {
      await new Promise(resolve => setTimeout(resolve, 60))
      return { quality:'flac', speed:100, ms:60 }
    },
  ], 'flac', new AbortController().signal, 20)
  assert.equal(found[0].estimated, undefined)
})
