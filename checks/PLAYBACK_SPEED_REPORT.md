# TuneDesk 步骤一：并行起播与测速（2026-12-14）

## 实测（不是理论估算）

Windows、Electron 43.8.13、生产 dist、-dt。每组独立临时 --user-data-dir、APPDATA、LOCALAPPDATA；临时收藏两首 Alpha/Beta，演唱者 Artist，原平台 wy。Playwright 双击真实列表歌曲，以捕获阶段 dblclick 为零点，记录 HTMLAudioElement.playing 及首次观测 currentTime > 0.08 且未暂停；两者都不是麦克风或声卡回录。自制 10 秒 440 Hz PCM WAV，回环 HTTP，16 个测试脚本、4 路并发、配置 5 秒、自动最高；0–11 交替挂起/报错，12–15 返回音频，分两组仅支持 wy 或仅支持 kw。SDK 搜索在临时页面内替换为确定性结果，保留实际匹配、IPC、脚本窗口、采样和播放器。每格一次，非统计分位数。

|路径|首曲 playing / 进度观测|第二首 playing / 进度观测|首曲跨平台计时器|第二首重试故障源|
|---|---:|---:|---:|---:|
|wy → wy|3341 / 3482 ms (0.082171 s)|48 / 187 ms (0.082378 s)|1615 ms|0|
|wy → kw|3196 / 3338 ms (0.083889 s)|59 / 196 ms (0.083398 s)|1610 ms|0|

- 首曲两组 0–11 各请求一次，12、13 返回后结束，14、15 未启动。按 td-lane 分区比对窗口 ID，两组各保留同一批 14 个热窗口，第二首实际调用 2 个且均复用，无新建。第二首请求只到 12、13。两组 SDK 首次 kw 搜索分别在 104 / 95 ms，可能来自封面等共享匹配，不能归为池独立启动；表中计时为池 1600 ms 回调观测值，快失败也可先触发。第二首跨平台组 SDK 首次搜索 1 ms。
- 状态采样只见「正在获取播放地址」「音乐加载中...」和清空，无中间失败提示；监听期未见 console.error / pageerror。开发调试参数下存在 Electron 安全配置 warning，不算 error。
- 暂停 Beta 进入设置，预览与本次结果头均为《Beta - Artist》（wy），实际 kw 成功 4 条在前，另 6 超时、6 错误。手动测速会重新探测故障源并允许逐档请求，不计入播放重试。一键筛选后窗口总数 6（含主窗口、常规 API 窗口），同目录重启读回禁用 user_api_0 到 user_api_11，主源 user_api_15。验证结束自有 Electron/Node 临时标记进程数 0；中途一次试验重启衍生进程已按临时目录和父 PID 核对后定向终止。
- 修改前先跑新测试：模拟 16 源、每项 710 ms 故障，原池 2930 ms 才调匹配，第二首优先源断言也失败。最终同用例 783 ms。不是原版 Electron 点击耗时。中间版本跨平台第二首曾达 6085 ms，修正热源分组和跨平台选择后得上表。

## 理论基线与根因

旧版同平台分批并等待整批，全部档位耗尽后才找其他平台。4 路、前 12 源每批有挂起、单源 5 秒，单档仅等待预算就约 3×5=15 秒，未含窗口初始化和匹配；默认 6 路则约 2×5=10 秒。未实测原版生产完整耗时，不据此计算加速比。

- 修改前 src/renderer/views/Setting/components/SourcePriority.vue:4 → src/renderer/core/sourcePool.ts:157–189：只测启用源，目标 flac24bit。按 tx、kw、kg、mg、wy 筛 musicUrl，各搜「晴天 周杰伦」第 1 页 5 条；异常或空才下一平台，首个非空取第一条，不核名，解析失败不再换平台。src/renderer/core/sourceProbe.ts:49–66 按支持档位解析和采样；此前普通播放也会写测速结果。
- src/renderer/core/sourceBenchmark.ts:11–90、src/renderer/views/Setting/components/SourcePriority.vue:3–31：冻结播放器当前/已选项（含暂停、下载原曲），无曲则内置晴天 tx / wy 标识，其他平台按名和歌手搜索；每行显示实际平台。结果只属于本轮，未测独立，按音质、实测优先、吞吐、首包排序，失败后置；仅启用测通源沿用 saveOrder 持久化，无成功时按钮禁用。样本标识参考 [QQ 音乐示例](https://skillhub.360.com/skills/tencentmusic/qqmusic-skills/qqmusic) 和 [网易云歌曲链接示例](https://cloud.tencent.com/developer/article/1737783)，不保证公网版权、可用性或所有脚本字段兼容。
- src/main/modules/userApi/lanes.ts:19–128：原按临时 key 建窗、释放即销毁，现按源 ID 共享初始化和窗口，租约及 requestKey 隔离返回，空闲 150 秒回收，最多 20 窗。src/main/modules/userApi/renderer/preload.js:71–80、178–179、228–233 关联并中断 lx.request；第三方自建任意异步逻辑不能强制终止，迟到响应不再交付。src/main/modules/userApi/index.ts:21、syncRepository.ts:75、src/main/modules/winMain/rendererEvent/userApi.ts:18–21 处理删除、同步变更、禁用和主窗口退出。
- src/renderer/core/sourcePool.ts:64–193、sourcePolicy.ts:34–76、102–134：按音质分层，槽位释放即补位；4 路等有限并发且源数超宽度时，单次解析/采样上限取配置与 2 秒较小者，初始化另限 10 秒，同档确定音质最多再等 350 ms，整轮上限 max(15 秒, 3×配置)。慢源可能被提前跳过，全部挂起时并不保证 2 秒出声。首组失败或 1.6 秒触发共享匹配。真实错误冷却 3/4/5 分钟、取消不罚、成功恢复，playing 后优先热源，手动测速/调序/勾选重置。冷却为降权而非永久禁用。
- src/renderer/core/player/action.ts:93–156 的 LX getMusicPlayUrl 重试仅在无自定义源路径；src/renderer/core/useApp/usePlayer/usePlayEvent.ts:63、90 对有自定义源禁用外层 25 秒及错误两次刷新，池内捕获无效音频，竞速期间不推送换源报错。

## 校验

node --test checks/*.test.mjs：原 26 + checks/playbackSpeed.test.mjs 新 8 = 34/34。覆盖滚动并发、取消、冷却、热窗口与迟到响应、虚拟时钟回收、跨平台、无效音频、测速冻结和筛选。npm run build、npm run lint、node_modules/.bin/tsc --noEmit -p src/main 及 -p src/renderer 均退出 0。未改锁文件和启动脚本，未提交或推送。未使用用户原版数据、公网音源或 E 盘缓存。
