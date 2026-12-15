# TuneDesk 远程音源仓同步验收

2026-12-14，Windows，Node 24.20.0。仅在独立临时用户数据目录验证。**用户 TuneDesk 主进程仍运行，未备份或写入正式配置。** 未改启动批处理（复核 CRLF、. -dt），未操作 E:\Cache，未提交、推送或回滚既有改动。

## 上游与实际落盘

从 [README](https://github.com/pdone/lx-music-source/blob/main/README.md) 和 [健康状态](https://github.com/pdone/lx-music-source/blob/health-status/health-state.json) 在线读取。上游 updated_at 原文 2026-12-14 01:09。17 个目录，16 条状态，以下按本次实测排序，不是内置清单。

|序号|slug|上游|默认|严格|
|---|---|---|---|---|
|1|changqing|可用|启用、主源|启用、主源|
|2|feichangdao|可用|启用|启用|
|3|fish|可用|启用|启用|
|4|helloworld|可用|启用|启用|
|5|huanyin|可用|启用|启用|
|6|jiexiang|可用|启用|启用|
|7|qdy|可用|启用|启用|
|8|qingliang|可用|启用|启用|
|9|suyin|可用|启用|启用|
|10|xinglan|可用|启用|启用|
|11|flower|异常|启用|排除|
|12|grass|异常|启用|排除|
|13|hyw|异常|启用|排除|
|14|juhe|异常|启用|排除|
|15|xinghai|异常|启用|排除|
|16|yuningxi|未标注|启用|排除|
|—|huibq|失效|排除|排除|

## 实现清单

- src/main/modules/userApi/syncPolicy.ts:7、:23、:36：仅接收 HTTPS GitHub owner/repo 地址，重建上游路径，不跟随 README 提供的任意主机。去重、跳过 archive，目录为空、超 80 项、状态格式或时间无效、无交集均中止。单项无状态视作未标注。只清理目录中本次明确排除且此前由同仓同步的 ID；未列出的历史项不删除。
- src/main/modules/userApi/syncRepository.ts:4、:41：直连 raw.githubusercontent.com → gh-proxy.org → ghfast.top；每次 8 秒、每响应 2 MiB、并发 4、禁止重定向、只下载保留项。主窗口 IPC 校验、同步互斥，按目录、状态、下载进度显示。校验失败不写入；单项失败独立列明，不用失败响应替换旧脚本。
- src/main/modules/userApi/syncPolicy.ts:48、:82：文本提取 name、description、version、author、homepage。拒绝 HTML、缺名、空正文及 shutdown /s、child_process、execSync、spawnSync、Stop-Computer、Restart-Computer、部分 PowerShell 命令等特征；命中直接拦截，不再通过镜像重试。非完备安全审计，未执行或 eval 上游脚本。
- src/main/modules/userApi/utils.ts:53、src/common/types/user_api.d.ts:30：沿用 LX user_api.json/userApis 与 gz_，附加 syncRepo（小写 owner/repo）、syncSlug、syncStatus、syncedAt、scriptHash，不向界面返回脚本。先仓库及 slug，再解压内容 SHA-256，再唯一同名加作者或主页佐证；默认仓三源有定向兼容规则，作者或主页冲突不覆盖。更新保留 ID，新增分配独立 ID。
- src/renderer/core/sourceSync.ts:10、src/renderer/core/apiSource.ts:21、src/renderer/core/useApp/useInitUserApi.ts:181：成功项按状态分组和 slug 排序启用，复用 sourcePool 的顺序、禁用、主源、测速与竞速策略。同步源跳过旧式主源自动初始化。启动同步默认关闭。
- src/renderer/views/Setting/components/SettingBasic.vue:51、SourceSync.vue:1、SourcePriority.vue:19、UserApiModal.vue：基本设置 → 自定义源；地址、两开关、同步按钮、进度、结果、状态标签和原有测速/并发共用同一列表。

## 验证记录

|检查|结果|
|---|---|
|node --test checks/pdoneSourceSync.test.mjs|7/7，解析、双过滤、状态异常、危险文本、合并冲突、幂等、删除范围与主源切换|
|node --test checks/sourcePolicy.test.mjs|13/13；联合重跑 20/20。一次与构建并行运行出现断言 2 ≠ 1，截取日志未保留用例名，独立复测通过，未修改原测试|
|npm run build|通过，最终构建 1:24.643|
|npm run lint|修正初次检查问题后退出码 0|
|tsc --noEmit -p src/main、tsc --noEmit -p src/renderer|均退出码 0|

生产 Electron 以 . -dt -hidden、独立 --user-data-dir、APPDATA 和 LOCALAPPDATA 启动；仅在临时配置准备版本、协议状态、托盘及窗口尺寸。Playwright 实际点击设置、同步、开关和主题，读取临时 LxDatas/user_api.json 及 config_v2.json 对照，非模拟 HTTP。

1. 初始 0 项，两开关关闭，6 路。首次新增 16、更新 0、移除 0、拦截 0、失败 0，仅过滤 huibq。核验脚本压缩标志、仓库、同步时间、64 位哈希、顺序数组、禁用数组为空和首项主源，测速按钮可用。
2. 再点同步各计数均 0；16 项反序列化后深比较一致，包括 ID、脚本和时间。JSON 键排列可能变化，不主张文件逐字节一致。
3. 严格模式重启组 PID 29152 → 26432：重启仍为严格开、自动关、16 项。自动同步组 PID 15128 → 23892：自动开、严格关，重启自动同步各计数 0，主源显示按需加载。两组随后严格同步均移除 6，新增、更新、失败和拦截均 0，余 10 项。
4. 两组主窗口监听期间 console.error、pageerror 均 0；检查时只有 1 个窗口。普通隐藏窗口截图超时，改用 Electron capturePage 保持隐藏并刷新后，逐张目检 1250×840：[浅色](screenshots/pdone-light.png)、[暗色](screenshots/pdone-dark.png)、[异常及未标注](screenshots/pdone-tags.png)。地址、结果、并发、按钮和标签可读，列表内滚动可达末项。
5. 最终两组均退出码 0；复查带本次 td695- 临时目录标记的 Electron 残留 0。已有项目 Electron 主进程 PID 10436 仍在运行，未干预。未操作原版 LX 数据，三源合并用合成旧记录单测验证。

限制：未强制制造镜像断网或超时；远端状态不是音频可播放证明。本轮未点击测速或播放，避免运行第三方脚本；确认的是按钮、配置和策略回归。用户源与应用设置沿用两个独立存储文件，并非跨文件事务。正式配置写入需待用户关闭应用并另行确认。
