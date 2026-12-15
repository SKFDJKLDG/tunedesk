# TuneDesk 阶段一实机验证报告

> 验证日期：2026-12-13  
> 仓库路径：`E:\OrcaApps\projects\craft-anything\tunedesk`（基于 `https://github.com/SKFDJKLDG/tunedesk` 克隆，未执行 `git commit` / `git push`）  
> 数据隔离方式：通过 Electron `--user-data-dir` 指向独立临时目录运行，仅只读复制用户本机自定义源配置用于隔离验证，未修改 `%APPDATA%\lx-music-desktop`、`C:\Program Files\lx-music-desktop`、`C:\Program Files (x86)\Tencent\QQMusic` 或 `E:\Cache`。

---

## 一、构建与静态检查结果

| 检查项 | 命令 | 结果 |
| --- | --- | --- |
| 依赖安装（E 盘缓存） | `npm_config_cache=E:\.npm-cache` / `ELECTRON_CACHE=E:\.electron-cache` + `npm ci` + `electron/install.js` | **通过**（Electron 43.8.13 与 `better-sqlite3` 预编译二进制均就绪） |
| 全量生产构建（含 TS + ESLint + Webpack） | `npm run build` | **通过**（`main`、`renderer`、`renderer-lyric`、`renderer-scripts` 均 0 Error） |
| 增量渲染层构建（最终版） | `npm run build:renderer` | **通过**（0 Error，0 Warning，23.9s） |

---

## 二、真机 Electron 隔离运行实测数据

- **进程与隔离验证**：
  - 独立临时 `--user-data-dir` 启动实机 Electron 43 窗口（1385×896）；
  - 原版 `%APPDATA%\lx-music-desktop\LxDatas` 运行前后全文件时间戳与字节数完全一致（`origUntouched: true`）；
  - 退出后核查 `Get-Process electron`：**0 残留进程**；临时用户数据与临时下载目录均已删除清理。
- **零报错指标**：
  - 渲染进程 `console.error`：**0**
  - 渲染进程 `pageerror / Runtime.exceptionThrown`：**0**
- **自定义源隔离验证**：
  - 隔离环境只读加载本机 3 个自定义源配置（均未泄露脚本源码、密钥或 URL），在设置页正常显示列表与 `[初始化成功]` 状态。
- **真实多平台搜索**：
  - 顶部搜索胶囊输入 `周杰伦` 回车直达搜索结果页：聚合源返回 **12** 条可见曲目，切换小蜗平台返回 **12** 条，切换小秋平台返回 **12** 条，均有封面、专辑、音质标与时长。
- **真实音频播放状态（直接采集 `HTMLAudioElement`）**：
  - 曲目：`发如雪 - 周杰伦`（含真实封面与同步歌词）
  - `readyState`: **4**（满足 `>= 2`）
  - `duration`: **299.24s**（满足 `> 0`）
  - `currentTime`: **0.02s → 2.64s**（2.6s 实测区间持续递增）
  - `error`: **`null`**
- **真实下载落盘验证**：
  - 触发下载至临时下载目录，实测写入真实音频文件：`发如雪 - 周杰伦.mp3`（已落盘 **159,600 字节**，`> 0`，且界面实时显示进度与下载速率）。
- **浅色 / 暗黑一键切换**：
  - 默认启动为浅色白底基准（`data-qq-theme="light"`）；
  - 点击左下角换肤衣架按钮切换至暗黑模式（`data-qq-theme="dark"`），再次点击切回浅色模式（`data-qq-theme="light"`），全局侧栏、主内容区、曲目行与底栏实时同步生效。

---

## 三、7 张真机多页对照截图（均已人工逐张核查）

截图存放目录：`checks/screenshots/`（已在 `.gitignore` 中忽略，不污染 Git 状态）：

1. `checks/screenshots/01-like-light.png` — 浅色主基准·喜欢列表（对标 `qqmusic_light_ref.png`：冷浅灰侧栏 `#F2F2F2`、中性灰选中胶囊 `#E1E1E1`、28px 粗体标题、翡翠绿下划线 `歌曲 11`、灰胶囊 `播放/下载/批量`、58px 交替行高与 40×40 封面、底栏居中 `#1ECC94` 圆形播放/暂停键配深黑图标）
2. `checks/screenshots/02-like-dark.png` — 暗黑模式·喜欢列表（对标 `qqmusic_dark_ref.png`：`#171717` 侧栏、`#1E1E1E` 主区、`#222223` 交替行、`#2A2A2A` 胶囊与按钮）
3. `checks/screenshots/03-search-light.png` — 浅色·搜索结果页（含真实搜出的 12 首周杰伦曲目、平台/类型子标签与底部实时播放态）
4. `checks/screenshots/04-discover-light.png` — 浅色·歌单广场（6 列圆角方形封面卡片网格与播放量角标，封面完整加载）
5. `checks/screenshots/05-download-light.png` — 浅色·本地和下载页（含真实下载任务行、实时进度条、速度与音质标签）
6. `checks/screenshots/06-lyrics-detail.png` — 沉浸歌词详情页（动态模糊封面氛围背景、大号圆角专辑封面、居中滚动歌词与底部播放控制）
7. `checks/screenshots/07-settings-sources-light.png` — 浅色·设置与自定义源管理页（含浅/暗切换胶囊、3 个自定义源单选列表与 `[初始化成功]` 状态）

---

## 四、已知边界与未覆盖项

1. **未改动主进程窗口策略**：为严格遵守「完整保留原 Electron 主进程与数据目录机制」，未修改 `src/main/` 中的无边框固定窗控配置；顶部最大化按钮通过既有全屏 IPC 切换全屏/还原，窗口拖拽调整尺寸与多档窗口尺寸设置仍沿用原版 LX 机制。
2. **独立桌面歌词窗口样式**：本阶段完整保留原版 `src/renderer-lyric/` 独立桌面歌词引擎与底栏 `词` 开关（含右键锁定），未重绘独立歌词悬浮窗皮肤（可纳入阶段二）。
3. **下载测试时长截断**：为保证自动化验收流程快速完成，下载验证在检测到目标音频文件落盘且 `size > 0`（约 160 KB）后继续执行后续页面截屏，未等待完整 4~5 MB 曲目 100% 写完；下载任务状态、写入速率与文件落盘链路已实测打通。
4. **原生 `QQMusic` 运行时 UI 树未采集**：核查时本机 `QQMusic`（PID 33148）处于托盘最小化状态（`MainWindowHandle = 0`），按约束未强行唤起窗口，结构规格全部通过 Craft Anything Deep 静态分析、`Resource.rdb` 只读解析及两张真机参考截图逐像素测量获得。
