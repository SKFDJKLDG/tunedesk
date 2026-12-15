# QQ Music 桌面端结构分析与 TuneDesk 阶段一 UI 映射规范

> 调研日期：2026-12-13  
> 分析对象：本机只读安装目录 `C:\Program Files (x86)\Tencent\QQMusic`（仅结构/布局/配色元数据分析，严禁导出或复用任何腾讯版权图片、图标、字体或商标）  
> 视觉绝对基准：`qqmusic_light_ref.png`（默认浅色主基准）与 `qqmusic_dark_ref.png`（暗黑切换基准）  
> Craft Anything 调查存档：`docs/qqmusic-study.cany`

---

## 一、Craft Anything Deep 静态与进程状态核查

1. **进程状态核查**：
   - 扫描本机进程：`QQMusic`（PID `33148`）处于系统托盘最小化状态，`MainWindowHandle = 0`。遵循约束不唤起、不点击、不干扰用户原客户端，全部结构取证采用只读静态分析与参考截图精确测量完成。
2. **Craft Anything Deep 静态分析结果（已归档至 `docs/qqmusic-study.cany`）**：
   - `QQMusic.exe`（PE32 x86，MSVC 14.16，159 函数 / 979 字符串 / 13 导入库，PDB 路径 `E:\QQMusicPC\pdbRelease\QQMusic.pdb`）：轻量宿主壳。
   - `QQMusic.dll`（12.1 MB，PE32 x86）：核心桌面客户端模块，导入 `GF.dll`（腾讯界面框架）、`QQMusic_GFWrapper.DLL`、`QQMusicLyricFrame.dll`、`QQMediaPlayer.DLL`、`QQMusic_Lyric.DLL`、`QQMusicCommon.dll` 等，并搭配 `qmbrowser/` 与 `html/` 渲染现代主界面。
   - `QQMusicResource.dll`（258 KB，PE32 x86）：资源壳模块，配合外部 `Resource.rdb` 提供皮肤、字号与界面字符串资源。

---

## 二、`Resource.rdb` 只读解析实测结果

采用一次性内存只读脚本解析 `C:\Program Files (x86)\Tencent\QQMusic\Resource.rdb`（未提取任何图片、SVG、字体或版权资源落盘）：

- **容器结构**：
  - 文件大小：`12,051,000` 字节
  - 魔数：`531E98204F8542F0`（16 字节 ASCII）
  - 条目数：`1,519`（`0x05EF`）
  - 索引偏移：`0x24`，索引长度：`0x26C2C`，内容区基址：`0x26C50`（1,519 条 UTF-16LE 路径 + `(rel_offset, size)` 完全吻合）
  - 条目分布：`png (949)`, `gft (305)`, `svg (144)`, `gmd (53)`, `cso (21)`, `jpg (16)`, `bmp (14)`, `xml (9)`, `gif (6)`, `ico (1)`
- **关键 XML 元数据提取**：
  - `common.xml`（8,606 B）：声明 `CGFCoThemeMgr`、`CGFCoSkinMgr`、`CGFCoModeMgr`、`CCoXtmlTypeDefMgr` 等核心界面与主题管理组件。
  - `gf-config.xml`（496 B）：主题入口指向 `@thisres:Config\Theme.xml`。
  - `Default\Res\Config\Theme.xml`（102,304 B，2,111 行）：
    - 字体映射遵循 Windows 桌面端规范：`Microsoft YaHei` 为中文主字体，英数回退 `Segoe UI / Tahoma`，标准字号梯度集中在 `9pt (12px)`、`10pt (13.3px)`、`10.5pt (14px)`、`11pt (14.7px)`、`12pt (16px)`、`14pt (18.7px)`，常规权重 `400`、半粗 `500/600`、强调 `700/800`。
    - 颜色分组明确区分亮/暗皮肤图标色（`ButtonIconLight = 0xFF666666`、`ButtonIconDark = 0x66FFFFFF`）、正文/次级/灰度字色（`Text = 0x000000`、`UI = 0x444444`、`Gray = 0x808080`、`Disable = 0xBABABA`）以及列表斑马分隔双底色机制（`ListItemBackground1` / `ListItemBackground2`）。
  - `I18N\2052\QQMusicStringBundle.xml`（23,586 B）：确认歌曲列表排序与三列信息结构（`歌曲名`、`歌手`、`专辑`）。

---

## 三、实机参考截图逐像素测量（浅色主基准 vs 暗黑模式）

基于用户提供的两张真机截图（`qqmusic_light_ref.png` 1926×1044、`qqmusic_dark_ref.png` 1917×1028）实测：

| 区域 / 元素 | 实测尺寸 / 比例（映射到桌面逻辑 px） | 浅色基准（默认） | 暗黑模式 |
| --- | --- | --- | --- |
| 外层画布 / 左侧固定栏 | 实测 `226px @1926w` → 逻辑 `208px` | `#F2F2F2`（实测 `#F6F6F6`） | `#171717`（实测 `#171718`） |
| 侧栏顶部双快捷卡片 | 并排等宽圆角卡，高 `46px`，圆角 `10px` | `#E8E8E8`（实测 `#EFEFEF`） | `#222223` |
| 侧栏虚线新建条 `+` | 满宽圆角胶囊，高 `30px`，圆角 `15px` | 虚线边框 `#CCCCCC` | 虚线边框 `#38383A` |
| 侧栏选中项胶囊 | 满宽内缩圆角胶囊，高 `40px`，圆角 `10px` | `#E1E1E1`（深黑字 `#1A1A1A`） | `#2A2A2A`（亮白字 `#F2F2F2`） |
| 主内容区背景 | 右侧主区 | `#FAFAFA` / `#FFFFFF` | `#1E1E1E`（实测 `#1E1E1F`） |
| 顶部拖动栏 / 搜索框 | 高 `56px`；搜索胶囊宽 `~300px` 高 `34px` 圆角 `17px` | `#E6E6E6` | `#282828`（实测 `#343435`） |
| 页面主标题 | 左对齐粗体 `28px`，行高 `1.25` | `#1A1A1A` | `#F2F2F2` |
| 子标签选中态 | 文字 + 底部居中短横条（`22px × 3px`） | 翡翠绿 `#1ECC94` / `#00C278` | 翡翠绿 `#1ECC94` |
| 柔和操作胶囊按钮 | `▶ 播放` / `↓ 下载` / `☰ 批量`，高 `32px` 圆角 `16px` | `#E8E8E8`（悬停 `#DCDCDC`） | `#2A2A2A`（悬停 `#363638`） |
| 曲目列表行 | 实测行高 `58px`，圆角 `8px`，双色交替 + 悬停高亮 | 交替 `#FAFAFA` / `#F5F5F5`，悬停 `#EFEFEF` | 交替 `#1E1E1F` / `#222223`，悬停 `#262626` |
| 曲目行封面图 | `40px × 40px`，圆角 `6px` | 柔和灰占位底 | 深灰占位底 |
| 底部播放条 | 全宽底栏高 `76px`，顶部 `1px` 分割线 | `#F6F6F6`（线 `#EAEAEA`） | `#171717`（线 `#282828`） |
| 底栏封面图 | `46px × 46px`，圆角 `6px` | 点击展开动态模糊沉浸歌词页 | 同左 |
| 底栏居中主播放键 | `38px × 38px` 圆形，内部播放/暂停图标深黑 `#141414` | `#1ECC94`（悬停 `#18B884`） | `#1ECC94`（悬停 `#24D99F`） |
| 音质描边标签（非侵权） | 极小圆角描边标（`Hi-Res` / `FLAC` / `SQ` / `HQ`） | `SQ/FLAC` 琥珀 `#E59838`，`HQ` 翡翠 `#1ECC94` | 同左 |

> **色彩纪律**：翡翠绿 `#1ECC94` 仅克制用于：子标签选中文字与短下划线、底部居中圆形播放键、进度条已播段、当前播放歌曲标题与少量开启状态图标；绝不大面积涂抹侧栏或主背景。

---

## 四、TuneDesk（LX Music）功能与页面映射规范

完整保留 `tunedesk` 主进程、数据目录（`userData` / `portable`）、自定义源引擎、多平台 SDK、音频播放、下载内核与独立桌面歌词窗口，仅重写 `src/renderer/` 视觉与交互层：

| QQ 音乐区域 / 页面 | TuneDesk 路由 / 模块映射 | 核心交互保留与升级 |
| --- | --- | --- |
| 左侧栏顶部品牌 | `Aside/index.vue` | 极简 `TuneDesk` 原创图标与字标 + 自定义源就绪状态指示点（点击直达设置自定义源） |
| 左侧栏双快捷卡片 | `/songList/list`（歌单广场）+ `/leaderboard`（排行榜） | 并排圆角功能卡，一键直达推荐歌单与多平台榜单 |
| 左侧栏虚线 `+` 条 | 新建自建歌单 | 点击在歌单区就地创建新歌单（调用 `createUserList`） |
| 左侧栏主导航 | `喜欢·N` (`/list?id=love`)、`本地和下载` (`/download`)、`试听列表·N` (`/list?id=default`) | 中性灰选中胶囊 `#E1E1E1`/`#2A2A2A`，实时显示列表曲目数 |
| 左侧栏底部歌单区 | `自建歌单 \| 收藏歌单  +` + 24×24 缩略图列表 | 合并原 LX `/list` 的次级侧栏至主侧栏，**彻底消除三栏结构**；完整保留歌单右键菜单（重命名/删除/排序/去重/导入导出/源同步） |
| 左侧栏最左下角工具栏 | 自定义源快捷入口、设置齿轮 (`/setting`)、**浅色/暗黑一键换肤衣架**、播放队列开关 | 默认浅色，点击衣架图标瞬间在浅色/暗黑模式间切换并持久化 |
| 顶部无边框栏 | `Toolbar/index.vue` | `< >` 路由前进后退 + 圆角胶囊搜索框（支持联想下拉、回车直达 `/search`）+ 极简窗控按钮（最小化 / 全屏切换 / 关闭） |
| 喜欢 / 试听 / 自建歌单页 | `views/List/index.vue` + `MusicList/index.vue` | 28px 粗体页标题 + 翡翠绿下划线 `歌曲 N` + 灰胶囊操作条（`播放`/`下载`/`批量` + 页内搜索筛选）+ 58px 三列曲目表（40×40 封面、音质/源标、悬停浮现播放/红心/下载/加歌单/更多） |
| 搜索结果页 | `views/Search/index.vue` + `OnlineList/index.vue` | 顶部多平台源切换 + 歌曲/歌单切换 + 统一 58px 三列曲目表（含封面、SQ/HQ/FLAC 标、悬停快捷操作）+ 热门/历史搜索胶囊 |
| 歌单广场 & 歌单详情 | `views/songList/List/` & `Detail/` | 现代圆角封面卡片网格 + 分类筛选 + 详情页大封面头图 + 统一三列曲目表 |
| 排行榜 | `views/Leaderboard/` | 多平台源切换 + 榜单胶囊切换 + 统一三列曲目表 |
| 本地和下载 | `views/Download/index.vue` | 统一标题/状态子标签 + 进度条/音质标/快捷播放与定位文件 |
| 底部全宽播放条 | `PlayBar/index.vue` + `PlayQueueDrawer.vue` | 左 46×46 封面+歌名歌手+爱心/收藏/更多；中 5 键（含居中大号 `#1ECC94` 圆键配 `#141414` 图标）+ 细长进度条与时间；右音质标、音效、桌面歌词 `词`、右侧滑出式播放队列抽屉 |
| 沉浸歌词详情页 | `PlayDetail/index.vue` | 动态模糊封面氛围背景 + 大封面卡片 + 高亮居中歌词 + 极简底控 |
| 设置与自定义源页 | `views/Setting/` | 统一浅/暗中性灰卡片表单，突出自定义源管理、导入、切换与实时初始化状态展示 |

---

## 五、样式架构组织

- `src/renderer/assets/styles/qq-tokens.less`：集中定义浅色（`[data-qq-theme='light']`）与暗黑（`[data-qq-theme='dark']`）全套语义色值、圆角、阴影、间距与字号变量，并同步映射到 LX 原有 `--color-*` 变量以保证所有内置弹窗与子页完全统一。
- `src/renderer/store/qqTheme.ts`：响应式双主题控制器，默认 `light`，支持一键切换 `light`/`dark` 并持久化至 `localStorage`。
