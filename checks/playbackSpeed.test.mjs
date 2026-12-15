import test from 'node:test'
import assert from 'node:assert/strict'
import ts from 'typescript'
import { readFileSync } from 'node:fs'
import * as policy from '../src/renderer/core/sourcePolicy.ts'

function setup(probe, match, count = 16) {
  const setting = { 'common.sourceOrder': [], 'common.disabledSources': [], 'common.sourceConcurrency': 4, 'common.sourceTimeout': 5 }
  const mocks = {
    '@common/utils/vueTools': { ref:value=>({value}), reactive:x=>x },
    '@renderer/store': { userApi:{list:Array.from({length:count}, (_,i)=>({id:String(i)}))} },
    '@renderer/store/setting': { appSetting:setting, mergeSetting:x=>Object.assign(setting,x), updateSetting:()=>{} },
    './sourcePolicy':policy, './sourceProbe':{probe}, '@renderer/utils':{toOldMusicInfo:x=>x},
    './music/utils':{getOtherSource:match},
  }
  const code = readFileSync(new URL('../src/renderer/core/sourcePool.ts',import.meta.url),'utf8')
  const pool = {}
  new Function('require','exports',ts.transpile(code,{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}))(id=>mocks[id]??{},pool)
  return {pool,setting}
}
const track = { source:'wy', name:'First', singer:'Artist', meta:{_qualitys:{}} }
class Audio extends EventTarget {
  set src(url) { queueMicrotask(()=>this.dispatchEvent(new Event('canplay'))) }
}
const candidate = {quality:'128k', speed:10, ms:1, expires:performance.now()+10000, url:'song', platform:'wy'}
test('cross-platform search starts before three stalled batches; no interim errors', async () => {
  const start = performance.now()
  let elapsed
  const messages = []
  const {pool} = setup(async () => {
    await new Promise(resolve=>setTimeout(resolve,710))
    throw Error('超时')
  }, async () => { elapsed=performance.now()-start; return [] })
  await assert.rejects(pool.playSources(track,new Audio(),m=>messages.push(m)),/全部/)
  console.log('match ms',elapsed)
  assert.ok(elapsed<2000)
  assert.deepEqual(messages,[])
})
test('playing winner leads next track, playback never overwrites manual results',async()=>{
  const calls=[]
  const {pool}=setup(async api=>{
    calls.push(api.id)
    if(api.id!=='4')throw Error('超时')
    return {...candidate}
  },async()=>[],5)
  const audio=new Audio()
  await pool.playSources(track,audio,()=>{})
  audio.dispatchEvent(new Event('playing'))
  calls.length=0
  await pool.playSources(track,audio,()=>{})
  assert.equal(calls[0],'4')
  assert.deepEqual(pool.results,{})
})

test('cooldown grows 3/4/5 minutes; manual reset and success clear it',()=>{
  const h=policy.playbackHistory()
  for(const minutes of [3,4,5,5]){
    h.fail('a',0)
    assert.equal(h.rank('a',minutes*60000-1),1)
    assert.equal(h.rank('a',minutes*60000),0)
  }
  h.recover('a','kw')
  assert.equal(h.preferred(),'kw')
  assert.equal(h.rank('a'),-1)
  h.reset()
  assert.equal(h.rank('a'),0)
  assert.equal(h.preferred(),undefined)
})

test('cancelled probes do not incur cooldown; rolling concurrency stays bounded',async()=>{
  let active=0, peak=0
  const {pool}=setup(async (api,tier,limit,signal)=>{
    peak=Math.max(peak,++active)
    try {
      if(api.id==='2')return {...candidate}
      if(api.id==='0')throw Error('超时')
      await new Promise(resolve=>signal.addEventListener('abort',resolve,{once:true}))
      throw Error('取消')
    } finally { active-- }
  },async()=>[])
  await pool.playSources(track,new Audio(),()=>{})
  assert.ok(peak<=4)
  assert.equal(pool.history.rank('0'),1)
  assert.equal(pool.history.rank('1'),0)
  pool.saveOrder(['1','0'])
  assert.equal(pool.history.rank('0'),0)
})

test('warm lane ignores old response, releases cancelled request and reaps on idle',async t=>{
  const {EventEmitter}=await import('node:events')
  t.mock.timers.enable({apis:['setTimeout']})
  let builds=0
  const win=new EventEmitter()
  const ipc=new EventEmitter()
  const sent=[]
  win.webContents=Object.assign(new EventEmitter(),{ipc,send:(...args)=>sent.push(args)})
  win.loadURL=async()=>{}
  let closed=false
  win.isDestroyed=()=>closed
  win.destroy=()=>{closed=true}
  const mocks={
    './utils':{getScript:async()=>'',getUserApis:()=>[{id:'a'}]},
    './main':{getProxy:()=>null,buildWindow:()=>{builds++;return {win}}},
    './rendererEvent/name':{default:{init:'init',response:'response',request:'request'}},
  }
  const code=readFileSync(new URL('../src/main/modules/userApi/lanes.ts',import.meta.url),'utf8')
  const lanes={}
  new Function('require','exports',ts.transpile(code,{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}))(id=>mocks[id]??{},lanes)
  const init=lanes.sourceLane({id:'a',key:'old'})
  ipc.emit('lane:init',null,{status:true,data:{sources:{wy:{}}}})
  await init
  const old=lanes.sourceLane({key:'old',request:{requestKey:'old'}})
  await lanes.sourceLane({key:'old'})
  assert.equal(await old,null)
  assert.deepEqual(sent.find(([name])=>name==='lane:cancel'),['lane:cancel','old'])
  await lanes.sourceLane({id:'a',key:'new'})
  const current=lanes.sourceLane({key:'new',request:{requestKey:'new'}})
  for(const requestKey of ['old','new'])ipc.emit('lane:response',null,{status:true,data:{requestKey,result:{data:{url:requestKey}}}})
  assert.equal(await current,'new')
  assert.equal(builds,1)
  await lanes.sourceLane({key:'new'})
  t.mock.timers.tick(149999)
  assert.equal(closed,false)
  t.mock.timers.tick(1)
  assert.equal(closed,true)
})

test('manual test freezes current title, uses exact song, sorts passes and excludes untested',async()=>{
  const probe=async(api,tier,limit,signal,select)=>{
    const {musicInfo}=await select({wy:{actions:['musicUrl']}},signal)
    if(api.id==='0')throw Error('超时')
    return {...candidate,ms:musicInfo.songmid===186016?11:7}
  }
  const {pool,setting}=setup(probe,async()=>[],3)
  setting['common.disabledSources']=['2']
  const player={musicInfo:track}
  const mocks={
    '@common/utils/vueTools':{ref:value=>({value})},
    '@renderer/store/player/state':{playMusicInfo:player},
    '@renderer/store/setting':{appSetting:setting},
    '@renderer/utils':{toOldMusicInfo:x=>x},
    './sourcePolicy':policy,'./sourcePool':pool,'./sourceProbe':{probe},
  }
  const code=readFileSync(new URL('../src/renderer/core/sourceBenchmark.ts',import.meta.url),'utf8')
  const bench={}
  new Function('require','exports',ts.transpile(code,{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}))(id=>mocks[id]??{},bench)
  await bench.benchmark()
  player.musicInfo=null
  assert.equal(bench.tested.value,'《First - Artist》（wy）')
  assert.equal(pool.results['1'].ms,7)
  assert.equal(pool.results['0'].status,'超时')
  assert.equal(pool.results['2'],undefined)
  assert.deepEqual(setting['common.sourceOrder'],['1','0','2'])
  bench.onlyPassed()
  assert.deepEqual(setting['common.disabledSources'],['0','2'])
  await bench.benchmark()
  assert.match(bench.tested.value,/样本/)
  assert.equal(pool.results['0'],undefined)
  assert.equal(pool.results['1'].ms,11)
})

test('first four quick failures start matching; matched platform wins without stale retries',async()=>{
  let matched=false
  const other={...track,source:'kw'}
  const {pool}=setup(async(api,tier,limit,signal,select)=>{
    if(Number(api.id)<4)throw Error('失败')
    const choice=await select({kw:{actions:['musicUrl'],qualitys:['128k']}},signal)
    if(choice.source!=='kw')throw Error('不支持该平台')
    return {...candidate,platform:'kw'}
  },async()=>{matched=true;return [other]},5)
  await pool.playSources(track,new Audio(),()=>{})
  assert.equal(matched,true)
})

test('unplayable audio is penalized, next candidate loads without interim errors',async()=>{
  const {pool}=setup(async api=>({...candidate,url:api.id,speed:100-Number(api.id)}),async()=>[],2)
  class BrokenFirst extends EventTarget {
    removeAttribute(){}
    load(){}
    set src(value){
      this.url=value
      queueMicrotask(()=>this.dispatchEvent(new Event(value==='0'?'error':'canplay')))
    }
  }
  const audio=new BrokenFirst()
  const messages=[]
  await pool.playSources(track,audio,m=>messages.push(m))
  assert.equal(audio.url,'1')
  assert.equal(pool.history.rank('0'),1)
  assert.deepEqual(messages,[])
})
