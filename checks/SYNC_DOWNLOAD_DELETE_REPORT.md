# TuneDesk 歌单删歌同步删除已下载音乐交付报告

## 一、需求与实现总览

实现「关于下载的音乐，如果在我的歌单里面进行删除，已经下载的也要同步删除」，采用**用户主动删除专属二阶段 IPC 协议 + 严格路径安全边界 + 多歌单引用计数保护 + 播放器/下载任务安全释放**设计，绝不在移动歌单、换源、数据同步或导入覆盖时误删本地文件。

### 改动文件清单

| 层级 | 文件 | 改动说明 |
| --- | --- | --- |
| 配置与类型 | `src/common/defaultSetting.ts` | 新增 `'download.syncDelete': true`（默认开启，旧配置合并自动生效） |
| 配置与类型 | `src/common/types/app_setting.d.ts` | 声明 `'download.syncDelete': boolean` |
| 配置与类型 | `src/common/ipcNames.ts` | 注册 `list_user_delete`、`list_finish_delete` 专属 IPC 通道 |
| 配置与类型 | `src/common/types/download_list.d.ts` | 声明 `DeleteRequest`、`DeletePlan`（含 `filePaths`）、`DeleteResult` |
| 主进程校验 | `src/main/utils/index.ts` | `validSetting` 对 `'download.syncDelete'` 实施严格布尔值校验 |
| 主进程策略 | `src/main/modules/commonRenderers/list/downloadCleanup.ts` | 纯策略与路径边界模块：`candidates`、`inspect`、`filesFor`、`trashWithRetry`、`recycle` |
| 主进程协调 | `src/main/modules/commonRenderers/list/userDelete.ts` | 处理 `list_user_delete` / `list_finish_delete`，两阶段校验列表变更版本并移入回收站后删库 |
| 主进程注册 | `src/main/modules/commonRenderers/list/rendererEvent.ts` | 挂接 `registerCleanup()` |
| 渲染进程编排 | `src/renderer/store/list/userDelete.ts` | 暴露 `userRemoveListMusics`、`userClearListMusics`、`userRemoveUserList`，协调停下载、释放播放器、完成清理、刷新本地下载状态与 Toast 提示 |
| 下载任务释放 | `src/renderer/store/download/action.ts` | 新增 `stopDownloadTasksForDelete`（停止运行/等待任务并立即落盘状态）与 `removeLocalDownloadRecords`（同步清理内存列表与触发角标更新） |
| 播放器句柄释放 | `src/renderer/plugins/player/index.ts` | 完善 `setStop` 并新增 `getCurrentAudioSrc` / `releaseAudioFile`（`pause + removeAttribute('src') + load` 释放 Windows 文件锁） |
| 轻量提示 | `src/renderer/plugins/Toast/index.ts` | 新增适配浅/暗 QQ 主题的克制浮动提示 `showToast` |
| 设置界面 | `src/renderer/views/Setting/components/SettingDownload.vue` | 新增「从我的歌单删除歌曲时，同步删除已下载记录与本地文件」开关与说明文案 |
| 用户删除入口 | `src/renderer/views/List/MusicList/useMusicActions.js` | 单删 / 批删接入 `userRemoveListMusics` |
| 用户删除入口 | `src/renderer/store/listMeta.ts` | 点击取消喜欢（列表/在线列表/底栏/详情页）接入 `userRemoveListMusics` |
| 用户删除入口 | `src/renderer/core/player/action.ts` | 快捷键/深度链接 `uncollectMusic` 接入 `userRemoveListMusics` |
| 用户删除入口 | `src/renderer/core/useApp/usePlayer/usePlayStatus.ts` | 任务栏/托盘 `unCollect` 接入 `userRemoveListMusics` |
| 用户删除入口 | `src/renderer/components/layout/Aside/index.vue` | 侧栏歌单右键「删除」「清空歌单」接入 `userRemoveUserList` / `userClearListMusics` |
| 用户删除入口 | `src/renderer/views/List/MyList/index.vue` | 歌单列表右键「删除」「清空歌单」接入 `userRemoveUserList` / `userClearListMusics` |
| 用户删除入口 | `src/renderer/views/List/MyList/useMenu.js` | 歌单右键菜单补充「清空歌单」操作项 |
| 用户删除入口 | `src/renderer/views/List/MyList/components/DuplicateMusicModal.vue` | 去重弹窗手动删除接入 `userRemoveListMusics` |
| 用户删除入口 | `src/renderer/components/layout/PlayQueueDrawer.vue` | 播放队列移出我的歌单歌曲接入 `userRemoveListMusics`（`temp` 临时队列仍走底层移除不触发同步删） |
| 专项单测 | `checks/syncDownloadDelete.test.mjs` | 10 项核心策略、主进程协议、安全边界与入口静态约束测试 |

## 二、安全边界与防误删设计

1. **严防非删除路径误删**：
   - 底层 `list_music_move`（移动歌单）、`list_music_remove`（换源 `useMusicToggle.js` 与 `temp` 临时队列）、`event_list.*`（数据同步）、`list_data_overwire` / `list_music_overwrite`（导入覆盖与清空数据）**均不经过** `list_user_delete`，从机制上杜绝误删。
2. **多歌单共享引用保护**：
   - 执行列表删除后重新扫描所有剩余「我的歌单」（`default`、`love`、全部剩余 `userLists`），按 `source + (id / songmid / songId)` 匹配；仅当被删歌曲在所有剩余歌单中均不再存在时才触发同步删除。
   - 若执行二阶段清理期间发生并发列表变更（`revision` 变化）、设置关闭或下载目录切换，立刻中止（fail-closed）。
3. **严格下载目录边界与文件安全校验（`downloadCleanup.ts`）**：
   - 仅允许删除解析后真实路径严格位于 `download.savePath` 内的常规文件（`lstatSync` + `realpathSync.native` 逐级校验）：
     - 拒绝下载目录外路径、相对路径、UNC 路径（`\\server\share`）；
     - 拒绝 `..` 路径穿越、尾部点/空格绕过、Windows ADS 冒号（`:`）；
     - 拒绝符号链接、Windows 目录联接（Junction）、目录本身为符号链接、硬链接（`nlink !== 1`）以及伪装成音频后缀的目录；
     - 拒绝与其他未删下载记录或本地扫描歌曲（`source === 'local'`）共享同基名的文件。
   - 仅同步清理同目录同基名且受同一边界保护的配套文件（音频及已完成下载对应的 `.lrc`/`.jpg`/`.jpeg`/`.png`/`.webp`），无关文件（如 `.txt`）不触碰。
4. **Windows 文件占用处理与回收站优先**：
   - 优先调用 Electron `shell.trashItem` 移入系统回收站；
   - 若正在下载/等待中，先中止请求、调用下载 Worker `pauseTask` 关闭写句柄并落盘 `pause` 状态；
   - 若待删文件正在播放，自动停止播放并通过 `pause + removeAttribute('src') + load` 释放 Chromium 媒体文件句柄，并配合主进程 `trashWithRetry` 对瞬态 `EBUSY`/`EPERM`/`EACCES` 短退避重试；若仍失败则保留数据库记录并提示用户。

## 三、测试与静态检查结果

- **专项单测**（`node --test checks/syncDownloadDelete.test.mjs`）：**10 / 10 PASS**
  - 多音质/格式与稳定身份匹配（含 `id` / `songmid` / `songId` 与排除 `local`）；
  - 未完成残留音频与已完成配套 `.lrc`/封面文件清理、忽略无关文件；
  - 单删 / 批删 / 取消喜欢 / 清空歌单 / 删除自定义歌单全链路同步删记录与文件；
  - 双歌单共有歌曲只删其一保留、删最后一份后同步清理；
  - 移动歌单、换源调用底层接口绝不触发删除，及静态检查非删除模块无 `userDelete` 引用；
  - 关闭 `'download.syncDelete'` 后删歌保留下载记录与文件；默认值为 `true` 且主进程校验仅接受布尔值；
  - 运行中下载任务先停任务并删残留；
  - 目录外路径、`..` 穿越、Junction/符号链接越界、符号链接根目录、硬链接、伪装目录、ADS、UNC、共享文件全部 fail-closed 拒绝；
  - `trashWithRetry` 瞬态 `EBUSY` 重试成功与永久失败传播且保留 DB 记录；
  - 8 处渲染进程用户主动删除入口全部接入 `userDelete`。
- **全量回归单测**（`checks/*.test.mjs`）：**57 / 57 PASS**（原有 47 项 + 新增/扩展 10 项：lyricEQ 5、lyricTranslate 8、pdoneSourceSync 7、playbackSpeed 8、qualityDisplay 2、sourcePolicy 17、syncDownloadDelete 10）。
- **构建与静态检查**：
  - `npm run build`（`main`、`renderer`、`renderer-lyric`、`renderer-scripts`）：**PASS (exit 0)**
  - `npm run lint`：**PASS (exit 0, 0 errors, 0 warnings)**
  - `tsc --noEmit -p src/main` / `-p src/renderer` / `-p src/renderer-lyric`：**PASS (exit 0 / 0 / 0)**

## 四、隔离生产 Electron 真机端到端验收

- **运行环境与隔离方式**：Windows + 项目内置 Electron 运行生产产物 `dist/main.js`，启动参数 `. -dt --user-data-dir=<temp> --remote-debugging-port=<random>`，独立隔离 `APPDATA`、`LOCALAPPDATA` 与临时下载目录，未触碰用户真实 `%APPDATA%\lx-music-desktop` 或下载目录，仅清理自启测试 PID（`31752`、`33136`）。
- **实测结果**：
  1. **设置开关默认状态与浅/暗渲染**：打开「设置 → 下载设置」，开关默认勾选（`true`），主文案与副说明在浅/暗两套主题下均清晰对齐、无截断或错位；已保存实拍截图：
     - `checks/screenshots/sync-del-light.png`
     - `checks/screenshots/sync-del-dark.png`
  2. **关闭开关持久化**：点击取消勾选后重启同一隔离配置实例，读回状态保持 `false`。
  3. **开关关闭时保留文件**：在「喜欢」取消喜欢已下载歌曲，歌曲移出列表，下载记录及隔离目录内 `.wav`/`.lrc` 保持完好。
  4. **正在播放本地音频时同步删除**：重新打开开关；从「本地和下载」播放自制 5 秒 PCM WAV（实测 `paused=false`、`readyState>=2`），随后切回「喜欢」通过右键菜单点击「移除」；播放器自动停止并释放文件句柄，歌单数减 1，下载任务从数据库移除，隔离目录内真实 `.wav` 与 `.lrc` 均已移入回收站，页面弹出克制提示「已移除歌曲，并同步移入回收站 2 个已下载文件」。
  5. **多歌单共有保护**：歌曲同时位于「喜欢」与「共享测试歌单」，取消喜欢后「共享测试歌单」保留、下载记录及 `.wav`/`.lrc` 均保留；随后右键删除整个「共享测试歌单」并确认，下载记录与 `.wav`/`.lrc` 随即同步清除。
  6. **移动歌单不误删**：将已下载歌曲从「喜欢」移动至「移动目标歌单」，列表正确迁移，下载记录与 `.wav`/`.lrc` 完整保留。
  7. **运行卫生与交付核查**：主窗 `console.error = 0`、`pageerror = 0`；自启测试 Electron 残留进程数 `0`；`启动TuneDesk.bat` 核查保持 `CRLF` 且包含 `. -dt`；`package.json`、`package-lock.json` 未改动；未执行 `git commit` 或 `git push`。
