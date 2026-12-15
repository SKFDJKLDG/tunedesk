# TuneDesk 性能基线测量报告

> 测量时间：2026-12-15  
> 基线提交：`ceefd4e5`（`master`）  
> 测试环境：Windows 11，Electron `43.8.13`，Node `v24.20.0`，使用 `--user-data-dir` 隔离复制的用户真实 `LxDatas`（`my_list_music_info` 1067 首，其中「我喜欢」1023 首；`download_list` 1023 条，本地实存音频文件 34 个；`user_api.json` 407 KB）与 `--mute-audio`，未修改正式用户数据。

---

## 一、全维度测量总览

| 维度 | 实测指标 | 结果 | 评价 / 瓶颈等级 |
| --- | --- | --- | --- |
| **冷启动** | 进程启动 → `vueMounted` / `rendererInited` / `FCP` | `611ms` / `717ms` / `767ms` | 正常（Electron 基线），启动期有 3 个 50–58ms 长任务 |
| **热启动（4 次中位数）** | 进程启动 → `vueMounted` / `rendererInited` / `FCP` | `612.5ms` / `726ms` / `777.5ms` | 正常（冷/热几乎一致，主要耗时在主进程+渲染初始化链） |
| **打开千首歌单** | 点击「我喜欢」(1023 首) → 列表首屏渲染 | `11ms`（仅渲染 `8` 个 DOM 行，0 长任务） | **已达标**（虚拟列表工作正常） |
| **千首列表滚动** | 4 秒连续滚动「我喜欢」(scrollHeight 59334px) | `191 FPS`，`p50=5.0ms`，`p95=7.7ms`，`max=20ms`，`>50ms=0` | **已达标**（非常流畅） |
| **列表内筛选** | 输入关键词「周」过滤 1023 首列表 | `4ms`（0 长任务） | **已达标** |
| **聚合搜索 (`all`)** | 输入回车 → 结果列表可见（`周杰伦 晴天` / `陈奕迅` / `Taylor Swift` / 重复搜索 `周杰伦 晴天`） | `698ms` / `1048ms` / `999ms` / `588ms` | **P1 可优化**（`Promise.all` 等最慢源；重复搜未缓存） |
| **点播起播延迟** | 点击播放 → `<audio>` 真正推进（8 次实测：`checks/perf/play.mjs`） | `min=325ms`，`median=4456.5ms`，`max=9788ms`（首次 `7088ms`） | **P0 核心瓶颈**（5–10 秒，最高可达 20s+，存在 10x–100x 优化空间） |
| **空闲资源占用** | 仅主窗口，未播放 | `0.1%` 单核 CPU，`6` 进程，`662 MB` WS，`337 MB` Private | **已达标** |
| **播放态（列表页）** | 点播 1 首后停留在列表页（含已拉起的隐藏 lane 窗口） | `17%` 单核 CPU，`16` 进程，`1911 MB` WS，`1059 MB` Private | **P1/P2 内存瓶颈**（多出 `10` 个进程、`+1249 MB` WS、`+722 MB` 私有内存） |
| **播放态（歌词详情页）** | 点播后进入歌词详情页 | **`101.5%` 单核 CPU**，`16` 进程，`1927 MB` WS，`1097 MB` Private | **P0 CPU 瓶颈**（整整吃满 1 个 CPU 核心） |

---

## 二、各维度详细拆解与源码定位

### 1. 点播 / 换源 / 重播延迟（P0 最大瓶颈：实测 3.5s–9.8s）

`checks/perf/play.mjs` 8 次点播实测（`love` 列表不同位置 + 重复播放同一首）：

| 用例 | 耗时 | 网络请求数 | 新建 Lane 窗口 | 关键现象 |
| --- | --- | --- | --- | --- |
| `r0 love@0` | `7088ms` | 17 | **20** | 首播瞬间拉起 20 个隐藏 `BrowserWindow`；多个失效源反复重试 |
| `r0 love@40` | `9788ms` | 24 | 0 | 同一失效源 `music-dl.sayqz.com` 被请求 6 次，403/521 反复重试 |
| `r0 love@120` | `6896ms` | 15 | 0 | 高音质档位失败后才逐级降级 |
| `r0 love@300` | `2404ms` | 4 | 0 | 少数命中较快源 |
| `r0 love@500` | `5232ms` | 10 | 0 | 先等高音质探测失败，再试低音质 |
| `r0 love@800` | `3681ms` | 14 | 0 | 同上 |
| `r0 replay love@40` | `3466ms` | 9 | 0 | 隔几首后重播同一首歌，**完全没有复用缓存 URL**，重新探测 9 次请求 |
| `r0 replay2 love@40` | `325ms` | 5 | 0 | 连续第二次播同一首歌，仍然发 5 个请求（2 次 128KB sample + 重下），耗时 `325ms` |

**根因定位：**
1. **完全绕过本地文件与 SQLite `music_url` 缓存**（`src/renderer/core/player/action.ts:147-159`）：  
   只要 `userApi.list.length > 0`，`setMusicUrl` 就直接调用 `playSources()`，不仅跳过 `getStoreMusicUrl()` 缓存，还跳过了同函数原本为 `download` / `local` 准备的逻辑；同时 `src/renderer/core/useApp/usePlayer/usePreloadNextMusic.ts` 预加载写入 SQLite 的 URL 也被完全无视。另外「我喜欢」里即使已有 34 首本地已下载文件（`checks/perf/localcopies.cjs`），在线条目点播也未先查已完成的本地下载文件。
2. **首次点播并发拉起最多 20 个独立 Electron `BrowserWindow` 进程**（`src/main/modules/userApi/lanes.ts:38-88`、`src/main/modules/userApi/main.ts:58-98`）：  
   每个自定义源一个 `BrowserWindow`（独立 Chromium 渲染进程），首次点播把总进程数从 `6` 拉高到 `16+`，工作集内存从 `662 MB` 暴涨到 `1911 MB`（私有内存 `337 MB -> 1059 MB`）。
3. **音质档位严格串行 + 跨平台匹配延迟 1.6s**（`src/renderer/core/sourcePool.ts:85-175`）：  
   - `tiers`（`flac24bit` → `flac` → `320k` → `128k`）外层串行循环：高音质全军覆没前不会尝试下一档位；  
   - `match()`（`getOtherSource` 跨平台换源）延迟 `1600ms` 才触发；  
   - `compete()`（`src/renderer/core/sourcePolicy.ts:34-75`）命中可用源后还额外等 `350ms` `grace` 时间窗口。
4. **`sample()` 先下载 128KB 丢弃，且连接失败会双倍重试**（`src/renderer/core/sourceSample.ts:40-82`）：  
   - 每次点播先 `fetch(..., { headers: { Range: 'bytes=0-131071' } })` 至少读满 16KB 且满 `250ms` 后 `reader.cancel()` 丢弃数据，再让 `<audio>` 从 0 重新连接下载，白白多一次握手 + 250ms；  
   - `ERR_CONNECTION_CLOSED` 在 Chromium `fetch` 中抛出 `TypeError`，而第 79 行 `if (!(err instanceof TypeError)) throw err` 把所有 `TypeError` 都当成“服务器不支持 Range”再无 Range 重试一次！实测 `music-dl.sayqz.com` 在每个音质档位都被请求两次（单首歌共 6 次无效连接）。

---

### 2. 歌词详情页 CPU 占用（P0 CPU 瓶颈：实测 101.5% 单核）

- 列表页播放时 CPU 占用为 `17%`（单核），切入歌词详情页后立即飙升到 **`101.5%`**（持续吃满 1 个 CPU 核心）。
- **根因定位**（`src/renderer/components/layout/PlayDetail/index.vue:190-197`）：  
  详情页背景层设置了全屏级大半径高斯模糊滤镜，并叠加了无限关键帧位移动画：
  ```css
  filter: blur(64px) saturate(1.45) brightness(0.75);
  transform: scale(1.12);
  animation: drift 22s ease-in-out infinite alternate;
  @keyframes drift { to { transform: translate(3%, -2%) scale(1.24); } }
  ```
  全视口 `blur(64px)` 每帧重算或大纹理合成导致 GPU/软件合成线程持续满载。

---

### 3. 聚合搜索耗时（P1 瓶颈：实测 588ms–1048ms）

- `周杰伦 晴天`：`698ms`；`陈奕迅`：`1048ms`；`Taylor Swift`：`999ms`；切换列表后再次搜索 `周杰伦 晴天`：`588ms`。
- **根因定位**（`src/renderer/store/search/music/action.ts:91-120`）：
  1. `sourceId == 'all'` 使用 `Promise.all(task)` 等待全部平台返回后才一次性 `setLists()` 渲染，整体延迟被最慢/超时的平台拖住；
  2. 单源分支（113 行）有 `if (listInfo?.key == key && listInfo?.list.length) return listInfo?.list` 内存缓存，但 `'all'` 分支（91 行）没有缓存检查，重复搜同一关键词仍会重新请求全部平台。

---

### 4. 启动耗时（P3：冷启动 767ms FCP / 热启动 777.5ms FCP）

`checks/perf/startup.mjs` 5 次实测时间轴：

| 阶段 | 冷启动 (Run 1) | 热启动中位数 (Run 2–5) |
| --- | --- | --- |
| `appStarting` | `199ms` | `195ms` |
| `mainInit` | `246ms` | `242.5ms` |
| `dbInited` | `255ms` | `250.5ms` |
| `target` (渲染进程创建) | `317ms` | `302ms` |
| `navStart` | `391ms` | `384.5ms` |
| `domInteractive` | `430ms` | `422ms` |
| `domContentLoaded` | `497ms` | `501ms` |
| `vueMounted` | `611ms` | `612.5ms` |
| `rendererInited` (`check`) | `717ms` | `726ms` |
| `fcp` | `767ms` | `777.5ms` |

- 主进程 + Electron 启动到渲染 `navStart` 约 `385ms`（属于 Electron 43 物理基线），渲染加载到 `vueMounted` 约 `228ms`（含 3 个 50–58ms 长任务：`initPlugins`、`mountComponents`、同步/数据初始化）。
- 注意：目前能压缩的空间在 ~`200–350ms` 级别（例如延迟非首屏插件/同步服务初始化、并行化 `useDataInit` 中的串行 `await`），无法做到 100 倍（7ms 启动是不可能的）。

---

## 三、优化路线建议（不破坏任何现有功能）

| 优先级 | 优化项 | 预期收益 | 风险 / 复杂度 |
| --- | --- | --- | --- |
| **P0-1** | **播放缓存 + 本地已下载文件优先 + 预加载接管**（`action.ts` / `usePreloadNextMusic.ts`）<br>点播前先查本地已下载完成文件 → 查 SQLite `music_url` 有效缓存（带快速连通验证），切歌前 `usePreloadNextMusic` 提前把下一首 URL 解析好写入缓存 | 命中缓存/本地/预加载的切歌与重播：`3.5s–9.8s` → **`20–80ms`**（**50x–100x+**） | 低 |
| **P0-2** | **修复 `sourceSample.ts` 网络错误重试 & 缩短探测损耗**<br>区分 `TypeError`（网络断开 `ERR_CONNECTION_CLOSED` 直接失败，不再无 Range 重试）；探测阈值从 `250ms/16KB` 缩减到 `HEAD`/首包即确认或与 `<audio>` 并发 | 失效源请求减半；首次探测减少 `250ms+` 丢包重连 | 低 |
| **P0-3** | **优化 `sourcePool.ts` 多源并发策略**<br>历史失败源快速熔断跳过；首播优先用上次成功源/平台，必要时提前触发 `match()`；减少无效 `grace` 等待 | 无缓存首次冷点播：`5–10s` → **`0.4–1.5s`**（**5x–15x**） | 中 |
| **P0-4** | **歌词详情页模糊背景去动画 / 离线降采样**（`PlayDetail/index.vue`）<br>用小尺寸离屏缩小图或静态模糊层替代全屏 `blur(64px)` + 22s 无限 `drift` 动画 | 歌词详情页 CPU：**`101.5%` → `< 5%`**（**20x+**） | 极低 |
| **P1-1** | **聚合搜索增量上屏 + 结果缓存**（`store/search/music/action.ts`）<br>先回先渲染（或设短合并窗口）不必等最慢平台超时；为 `'all'` 加上与单源一致的 key 缓存 | 重复搜索：`588ms` → **`< 10ms`**；首屏感知提速 `2x–3x` | 中 |
| **P2-1** | **Lane 窗口池化/按需延迟与内存回收**（`lanes.ts`）<br>限制常驻空闲 lane 上限或用轻量 VM/Worker 替代 20 个完整 `BrowserWindow` | 播放态内存：`1911 MB` → **`< 750 MB`**，进程数 `16` → `7–9` | 中高 |
| **P3-1** | **渲染初始化与启动长任务延后**（`useApp/index.ts` / `useDataInit.ts`）<br>同步服务、OpenAPI、更新检查等非首屏任务延后到首屏绘制之后 | 首屏可交互提前 `~100–200ms` | 低 |

---

## 四、优化前后对比实测结果（P0 → P1 → P2 实施后）

> 以下结果基于全新 `npm run build` 产物（68/68 单元测试全部通过，0 失败）在同一台机器与相同隔离 `LxDatas` 副本上重测得到。

| 指标 | 优化前（基线 `ceefd4e5`） | 优化后 | 变化 / 提速倍数 |
| --- | --- | --- | --- |
| **点播本地已下载歌曲 (`love@0`)** | `7088ms`（17 次网络请求，拉起 20 个 lane） | **`529ms`**（`file://` 直放，3 次请求，0 个 lane） | **提速 13.4x**（独立测试 `PLAY_LOVE_0`：`6616ms → 141ms`，**提速 46.9x**） |
| **隔曲重播同一首歌 (`replay love@40`)** | `3466ms`（9 次网络请求，全量重探） | **`143ms`**（命中内存/SQLite URL 缓存，3 次请求） | **提速 24.2x** |
| **连续重播同一首歌 (`replay2 love@40`)** | `325ms`（5 次请求，含 2 次 128KB sample） | **`125ms`**（3 次请求，直接 `<audio>` 206 流） | **提速 2.6x** |
| **无缓存快速源点播 (`love@300`)** | `2404ms` | **`1190ms`**（缩短 `sample` 探测 & `grace`） | **提速 2.0x** |
| **播放态进程数 & 工作集内存** | `16` 进程，`1911 MB` WS / `1059 MB` Private | **`6` 进程，`726 MB` WS / `400 MB` Private** | **内存下降 62%（-1185 MB）**，少 10 个常驻进程 |
| **播放态 CPU（列表页）** | `17%` 单核 | **`10.6%` 单核** | **-37.6%** |
| **播放态 CPU（歌词详情页）** | `101.5%` 单核 | **`79%` 单核**（已移除 `drift` 无限动画，模糊降为 `36px`；剩余开销来自全屏模糊层上的逐帧歌词遮罩合成） | **-22.2%** |
| **聚合搜索 (`周杰伦 晴天`)** | `698ms`（首次） / `588ms`（重复） | **`485ms`**（首次渐进上屏） / **`216ms`**（命中 `'all'` 缓存，含路由切换） | 首次 **1.44x**，重复 **2.72x** |
| **热启动中位数 (`vueMounted` / `FCP`)** | `612.5ms` / `777.5ms` | **`547ms` / `706.5ms`** | `-65.5ms` / `-71ms` |

### 已实施的源码改动清单
- **P0-1 本地文件优先 + URL 缓存 + 预加载恢复**：[action.ts](file:///e:/OrcaApps/projects/craft-anything/tunedesk/src/renderer/core/player/action.ts)、[sourcePool.ts](file:///e:/OrcaApps/projects/craft-anything/tunedesk/src/renderer/core/sourcePool.ts)、[usePreloadNextMusic.ts](file:///e:/OrcaApps/projects/craft-anything/tunedesk/src/renderer/core/useApp/usePlayer/usePreloadNextMusic.ts)
- **P0-2 `sample()` 采样加速**：[sourceSample.ts](file:///e:/OrcaApps/projects/craft-anything/tunedesk/src/renderer/core/sourceSample.ts)
- **P0-3 多源失败快速熔断 & 缩短 `match`/`grace` 等待**：[sourcePool.ts](file:///e:/OrcaApps/projects/craft-anything/tunedesk/src/renderer/core/sourcePool.ts)
- **P0-4 歌词详情页背景去动画降模糊**：[PlayDetail/index.vue](file:///e:/OrcaApps/projects/craft-anything/tunedesk/src/renderer/components/layout/PlayDetail/index.vue)
- **P1-1 聚合搜索渐进刷新与 TTL 缓存**：[search/music/action.ts](file:///e:/OrcaApps/projects/craft-anything/tunedesk/src/renderer/store/search/music/action.ts)
- **P2-1 空闲 Lane 窗口池上限收敛（`MAX_IDLE_LANES = 4`）**：[lanes.ts](file:///e:/OrcaApps/projects/craft-anything/tunedesk/src/main/modules/userApi/lanes.ts)

