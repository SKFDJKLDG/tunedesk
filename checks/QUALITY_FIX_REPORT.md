# TuneDesk 播放音质验证 · 2026-12-14

## 证据与范围

两张实拍中，弹窗勾选 Hi-Res、称“当前最高 SQ”及多档“当前可用”，底栏却为标准。歌曲标注不是音源承诺；没有当时的请求、音频或缓存，无法断定当时实际播了哪一档，也无法确定是否遇到超时或降级。

旧取址路径在 src/renderer/core/music/utils.ts:225 用主源 qualityList 与歌曲标注取交集，主源仅有 128k 时会收窄目标；online.ts:55 按目标查 URL 缓存，musicSdk 的 getMusicUrl 返回类型也不是音频测量。多源播放另走 player/action.ts:138，不能将上述旧路径直接认定为实拍原因。只按批次先返回或从低档结果起计宽限期都会漏掉较晚的高档。续做时已有逐档修复；本次进一步复现了估计结果先到、20ms 宽限提前截断 60ms 实测同档的失败（checks/sourcePolicy.test.mjs:185），修复后通过。

## 修复位置（src/renderer 下）

- core/sourcePolicy.ts:6、core/sourcePool.ts:77、core/sourceProbe.ts:37：默认 common.bestQuality=true，旧 flac24bit 等价自动；关闭自动时沿用 player.playQuality 上限。按歌曲标注依次尝试 24 位 FLAC、FLAC、320k、128k，每档跨批，每源检查自身能力。单源、顺序模式也走此路径。低于目标的实得候选留作回退。
- core/sourcePolicy.ts:59：仅实测命中本档才启动同档速度比较窗口；低档、未知、估计不提前截断。源初始化、解析采样和 canplay 有时限，逐档逐批可能累计，并非整首只等一次。不同批不做全局同档比速。core/useApp/usePlayer/usePreloadNextMusic.ts:61 有自定义源时跳过旧 URL 预取；播放直接探测，不复用旧目标缓存。
- core/player/action.ts:134、:613 以代次、歌曲对象和取消信号防过期结果，切换后恢复进度。playInfo 用于列表定位，不以偏好填充实播；core/sourcePool.ts:34、:151 清空旧状态、canplay 后写入共享 playingQuality。
- components/common/QualityBtn.vue:92、:145 与 core/qualityDisplay.ts:5 区分偏好、标注和播放。PlayBar/index.vue 和 PlayDetail/components/ControlBtns.vue 均复用同一按钮。仅识别到 128k 显示标准，自动降至标准时附原因；估计、未知单独标注。采样只识别文件头/帧，不证明母带来源或整段 VBR 平均码率。未采样的本地或旧路径不冒充实测。

## 回归与隔离生产版

Node 24.20.0，node --test checks/*.test.mjs 26/26（含 pdoneSourceSync 7 项、qualityDisplay 2 项、sourcePolicy 17 项）。npm run build（28.696s）、npm run lint、tsc --noEmit -p src/main 和 -p src/renderer 均退出 0。测试包含慢 1350ms SQ、顺序跨批、单源失败逐级下降、自动恢复、取消、采样和未知码率。

生产 dist/main.js，独立 --user-data-dir 和临时 APPDATA，静音，首启协议遮罩仅在测试页面隐藏，未代表用户签署。Playwright 点击喜欢列表、音质、主题和沉浸页。回环 HTTP 提供 FFmpeg 自制 40s MP3 128/320 和 FLAC 16/24 位，非公网源。主源仅标准、次源全档；另一次让主源声明 SQ 却返回 128k，服务端 128k 请求比 FLAC 早 1499ms，最终 audio.src 为 /flac、界面 SQ。默认源超时 5s。

以下截图位于 checks/screenshots/，逐张核对了按钮、勾选、标注与页脚，无截断。所列播放采样均 readyState=4、paused=false、无媒体错误。

|截图|实际音频与界面|
|---|---|
|quality-check-light.png|标注最高 SQ，自动 /flac，金色 SQ|
|quality-check-hq.png|手动 HQ，/320k，切换前 2.949s、切换后 4.610s；重启读到 false / 320k，双击 Hi-Res 曲仍播 HQ|
|quality-check-standard.png|手动标准 /128k，无高档失败提示|
|quality-check-hires.png|恢复自动，/flac24bit，Hi-Res；再次启动读到 true / flac24bit|
|quality-check-songhq.png|切歌标注最高 HQ，自动 /320k，HQ|
|quality-check-fallback.png|暗色，标注 SQ，高档全部失败，/128k，音源实得标准（高音质暂不可用）|
|quality-check-dark.png|暗色切回 /flac，金色 SQ，进入沉浸页两个按钮文本均 SQ|

主页面监听期间 console.error / pageerror 均 0，不涵盖附加监听前和其他进程。首次调试被首启遮罩拦截，调整临时夹具后完成上述验证。测试主 PID 27492、28452、26912、4908、1976、9748、19264 均已退出，临时目录 .tmp-qverify-1629 清理并确认不存在。未操作用户进程、原版数据、E:\Cache 或启动脚本，未提交、推送。截图目录被既有 .gitignore 忽略，文件留在本机。
