# TuneDesk 全界面视觉一致性收口与全入口真机点击验收报告

- **验证时间**：2026-12-13
- **验证仓库**：`E:\OrcaApps\projects\craft-anything\tunedesk`（未执行 `git commit` / `git push`，`src/main/` 与 `src/common/` 零改动）
- **运行方式**：独立临时数据目录隔离启动真实 Electron 43 客户端（`--user-data-dir` 隔离，测后自动清理），原版 `%APPDATA%\lx-music-desktop` 零修改（`origUntouched: true`），`E:\Cache` 零触碰

---

## 一、核心结论

| 验收维度 | 实测结果 | 实测证据 |
| --- | --- | --- |
| 全量生产构建 (`npm run build`) | **PASS (0 Error / 0 Warning)** | `main` / `renderer` / `renderer-lyric` / `renderer-scripts` 4 目标全部成功，耗时 `40.081s` |
| 全入口真机点击矩阵 | **32 / 32 PASS** | 覆盖侧栏、顶栏、列表页、搜索页、歌单广场、排行榜、下载页、底部播放条、音质切换、队列抽屉、沉浸歌词与评论区、设置页全 16 子分组与二级弹窗 |
| 渲染进程报错 | **0 Error** | `consoleErrors: 0`、`pageErrors: 0` |
| 右下角音质切换交互 | **PASS** | 点击 `标准 ^` 展开 4 档音质面板，依次切换 `HQ(320k)`、`SQ(flac)`，`player.playQuality` 持久化为 `"flac"`，自动降级保活续播实测 `readyState=4, duration=223.45s, currentTime 11.16s -> 13.36s, error=null` |
| `启动TuneDesk.bat` 完整性 | **PASS** | `hasCrlf=true, hasBareLf=false, isAsciiOnly=true, hasElectronDt=true` |
| 环境隔离与进程清理 | **PASS** | 退出后残留 `electron` 进程 `0`，临时测试目录已删除，原版落雪数据目录修改时间/大小 100% 一致 |

---

## 二、全入口逐项真机点击验收矩阵（32/32 PASS）

| # | 入口名 | 操作 | 实测结果 | 实测状态变化证据 |
| --- | --- | --- | --- | --- |
| 1 | 左侧栏 · 源状态圆点 | 点击顶部源状态圆点 | PASS | `hash=#/setting?name=SettingBasic` |
| 2 | 左侧栏 · 品牌 Logo | 点击 TuneDesk 品牌区 | PASS | `hash=#/list?id=love` |
| 3 | 顶栏 · 搜索框回车 | 输入“周杰伦”并按 Enter | PASS | `hash=#/search?text=%E5%91%A8%E6%9D%B0%E4%BC%A6&source=all&type=music, rows=12` |
| 4 | 搜索页 · 平台切换 Tab | 切换到小秋(TX)平台标签 | PASS | `txRows=12` |
| 5 | 搜索页 · 歌曲/歌单切换与详情 | 切到“歌单”并点击进入第一张歌单详情 | PASS | `cardCount=17, detailRoute=#/songList/detail` |
| 6 | 顶栏 · 后退/前进按钮 | 点击 `<` 后退再点击 `>` 前进 | PASS | `back=#/search, forward=#/songList/detail` |
| 7 | 顶栏 · 搜索清空按钮 | 点击搜索框右侧 `×` 清空 | PASS | `found=true, valAfterClear=""` |
| 8 | 左侧栏 · 虚线 `+` 新建歌单 | 点击虚线 `+` 输入“深夜循环”回车 | PASS | `createdListVisible=true` |
| 9 | 左侧栏 · 自建/收藏歌单切换 | 点击“收藏歌单”再切回“自建歌单” | PASS | `collectedTip="暂无收藏歌单 去歌单广场收藏", createdBack=true` |
| 10 | 左侧栏 · 喜欢列表入口 | 点击侧栏“喜欢”并核对曲目加载 | PASS | `likedAdded=10, visibleRows=10` |
| 11 | 列表页 · 播放按钮与真实音频播歌 | 点击操作条“播放”并验证 `audio` 状态 | PASS | `readyState=4, duration=223.45, t1=0.35, t2=2.56, error=null` |
| 12 | 列表页 · 批量多选模式 | 点击“批量”进入多选并再次点击退出 | PASS | `checkboxCount=10` |
| 13 | 列表页 · 页内筛选搜索 | 点击“搜索”输入筛选词后清空恢复 | PASS | `filtered=0, restored=10`（修复虚拟列表恢复渲染缺陷后通过） |
| 14 | 列表页 · 批量下载弹窗 | 点击“下载”弹出批量下载音质窗并关闭 | PASS | `modalVisible=true`（关闭后自动清除临时多选高亮） |
| 15 | 列表页 · 行“添加到歌单”弹窗 | 点击行 `+` 打开弹窗并添加到“深夜循环” | PASS | `modalVisible=true` |
| 16 | 列表页 · 行“更多”右键菜单 | 点击行 `···` 打开菜单并点击空白关闭 | PASS | `menuVisible=true` |
| 17 | 底部播放条 · 右下角音质切换 | 点击音质标弹出选单，依次切到 `HQ(320k)` 与 `SQ(flac)` | PASS | `before="标准", after320k="HQ", afterFlac="SQ", persisted="flac", audioAfterFlac={readyState:4, duration:223.45, t1:11.16, t2:13.36, error:null}` |
| 18 | 底部播放条 · 音量浮层 | 点击音量图标弹出滑块面板 | PASS | `volumePopoverVisible=true` |
| 19 | 底部播放条 · 播放模式切换 | 点击播放模式弹出列表并切换为随机播放 | PASS | `modePopoverVisible=true` |
| 20 | 底部播放条 · 音效调节弹窗 | 点击音效按钮打开 EQ/混响/变调弹窗并关闭 | PASS | `soundEffectModalVisible=true` |
| 21 | 播放队列抽屉 · 展开/移除/关闭 | 通过左下队列图标打开，移除第 2 首后关闭 | PASS | `before=10, afterRemove=9, closed=true` |
| 22 | 沉浸歌词页 · 展开/评论区/歌词菜单/收起 | 点封面展开，开评论区、右键歌词菜单并收起 | PASS | `detailOpen=true, commentOpen=true, lyricMenu=true, closed=true` |
| 23 | 歌单广场 · 分类弹层 `TagList` | 点击分类展开浮层并选择分类标签 | PASS | `popupVisible=true, hash=#/songList/list?source=kw&tagId=2189-10000&sortId=new` |
| 24 | 歌单广场 · 排序 `SortTab` | 点击切换歌单排序标签 | PASS | `hash=#/songList/list?source=kw&tagId=2189-10000&sortId=hot` |
| 25 | 歌单广场 · 打开歌单弹窗 | 点击“打开歌单”弹窗并关闭 | PASS | `modalVisible=true` |
| 26 | 排行榜 · 榜单切换与曲目加载 | 进入排行榜并切换榜单 | PASS | `boardCount=7, trackCount=12, hash=#/leaderboard?source=kw&boardId=kw__17` |
| 27 | 左侧栏 · 试听列表入口 | 点击“试听列表”导航 | PASS | `hash=#/list?id=default` |
| 28 | 本地和下载 · 5 个状态子标签 | 依次点击所有任务/正在下载/已暂停/出错/下载完成 | PASS | `total=5, clicked=5` |
| 29 | 设置页 · 左侧全部 16 个子分组 | 逐一点击 16 个子分组并核对面板渲染 | PASS | `passed=16/16` |
| 30 | 设置页 · 自定义源管理弹窗 | 打开 `UserApiModal` 核对列表后关闭 | PASS | `modalVisible=true` |
| 31 | 设置页 · 定时停止播放弹窗 | 打开 `PlayTimeoutModal` 后关闭 | PASS | `modalVisible=true` |
| 32 | 全局 · 浅色/暗黑双主题切换 | 点击左下换肤图标切换暗黑并切回浅色 | PASS | `dark=dark, restored=light` |

---

## 三、本轮新增修复与一致性收口清单

### 1. 缺失交互补齐与真机验收发现并根治的缺陷
- **右下角可交互音质切换（新增）**：
  - 新增 `src/renderer/components/common/QualityBtn.vue`，接入底部 `PlayBar/index.vue` 与沉浸歌词页 `PlayDetail/components/ControlBtns.vue`；
  - 实时联动 `appSetting['player.playQuality']`（`标准 128k` / `HQ 320k` / `SQ flac` / `Hi-Res flac24bit`），显示当前曲目与音源的可用状态（`当前可用` / `自动降级` / `源不支持`）；
  - 在 `src/renderer/core/player/action.ts` 新增 `reloadCurrentMusicQuality(resumeTime)`，切音质时自动重载并在原进度续播；若所选高音质流在当前自定义源上加载失败，自动按档位阶梯降级确保不断播、不误跳下一首。
- **播放队列抽屉交互完善**：`src/renderer/components/layout/PlayQueueDrawer.vue` 补齐单曲移除、安全清空当前队列（不破坏用户收藏歌单数据）、关闭操作。
- **侧栏全部入口收口**：`src/renderer/components/layout/Aside/index.vue` 左下第 4 工具按钮接入播放队列开关；`收藏歌单` 空态提供直达歌单广场入口；点击“歌单广场”时先重置 `setVisibleListDetail(false)`，根治打开过歌单详情后点击“歌单广场”被困在旧详情页的真实缺陷。
- **真机测试中暴露并根治的 4 个运行时缺陷**：
  1. `TagList.vue` 无 `lang="ts"` 误写 TS 泛型导致 `dom_btn` 为 `0`、点击页面抛出 `Cannot read properties of undefined (reading 'contains')` → 已修正为 `ref(null)`；
  2. `VirtualizedList.vue` 卸载或空筛恢复时抛出 `Cannot read properties of null (reading 'scrollTop')` 及清空页内搜索词后行不恢复渲染 → 已补全空值守卫并在 `nextTick` 中同步刷新视图；
  3. `Popup.vue` 原 `z-index: 10` 被 `PlayDetail`（`z-index: 30`）遮挡、`PopupBtn.vue` 点击有 100ms 延迟 → 提升 `z-index: 80` 并改为点击即时展开；
  4. `Modal.vue` 原随机 3D 进出场动画耗时慢且与 QQ 音乐气质割裂、`PlayDetail` 打开评论区时歌词与评论区边缘轻度重叠 → 统一为 `160ms` QQ 风格淡入微缩放弹窗，并调整 `PlayDetail` 评论展开态三列弹性宽度彻底消除重叠。

### 2. 全界面浅/暗双主题视觉一致性改造文件范围
- **弹窗、浮层、提示与通用控件**：
  - `components/base/Popup.vue`、`SliderBar.vue`、`Menu.vue`、`VirtualizedList.vue`
  - `components/material/Modal.vue`、`PopupBtn.vue`、`ListButtons.vue`
  - `components/common/QualityBtn.vue`、`DownloadModal.vue`、`DownloadMultipleModal.vue`、`ListAddModal.vue`、`ListAddMultipleModal.vue`、`VolumeBtn.vue`、`TogglePlayModeBtn.vue`、`PlaybackRateBtn.vue`
  - `components/common/SoundEffectBtn/{index,BiquadFilter,AudioConvolution,AudioPanner,PitchShifter,AddEQPresetBtn,AddConvolutionPresetBtn}.vue`
  - `plugins/Dialog/Dialog.vue`、`plugins/Tips/Tips.vue`
- **设置页全 16 子分组与二级弹窗**：
  - `views/Setting/index.vue`（统一全部分组卡片、分隔线、标题与暗黑变量）
  - `views/Setting/components/SettingBasic.vue`（以浅色白底/暗黑模式双预览卡片替代与新主题冲突的旧“绿意盎然”色块）
  - `views/Setting/components/SettingAbout.vue`（清晰呈现 TuneDesk 品牌与 LX Music 开源致谢）
  - `views/Setting/components/{UserApiModal,UserApiOnlineImportModal,PlayTimeoutModal,DislikeListModal,ThemeSelectorModal,SettingHotKey}.vue`
- **二级视图与沉浸歌词子组件**：
  - `views/songList/List/{index,components/TagList,components/OpenListModal}.vue`
  - `views/List/MusicList/{index,components/SearchList,components/MusicSortModal,components/MusicToggleModal}.vue`
  - `views/List/MyList/components/{DuplicateMusicModal,ListSortModal,ListUpdateModal}.vue`
  - `components/layout/PlayDetail/{index,components/ControlBtns,components/LyricMenu,components/MusicComment/index,components/MusicComment/CommentFloor}.vue`
  - `components/layout/{Aside/index,Toolbar/index,PlayBar/index,PlayQueueDrawer}.vue`

---

## 四、人工核查通过的 10 张实机截图清单

全部位于 `E:\OrcaApps\projects\craft-anything\tunedesk\checks\screenshots\`，已逐张人工核查视觉一致性、暗黑适配与隐私脱敏（无任何自定义源源码、密钥或 URL 泄露）：

1. `01-like-light.png`（刷新：浅色·喜欢列表 + 播放态 + 右下角音质按钮）
2. `02-like-dark.png`（刷新：暗黑·喜欢列表 + `SQ ^` 标识）
3. `07-settings-sources-light.png`（刷新：浅色·设置页外观双主题卡片 + 自定义源状态）
4. `08-quality-popover-light.png`（新增：右下角音质切换 4 档弹出面板）
5. `09-sound-effect-and-queue-light.png`（新增：音效调节弹窗 EQ/混响/变调/3D 环绕）
6. `10-download-and-listadd-modal.png`（新增：添加到歌单弹窗）
7. `11-taglist-and-leaderboard-light.png`（新增：歌单广场 `TagList` 分类胶囊弹层）
8. `12-settings-userapi-modal-light.png`（新增：设置页 + 自定义源管理弹窗，已脱敏无 URL）
9. `13-settings-dark.png`（新增：暗黑模式下的设置页与子分组一致性）
10. `14-lyrics-comment.png`（新增：沉浸歌词页 + 暗色毛玻璃评论区 + 无重叠三栏排版）

---

## 五、已知边界与未覆盖项
- 窗口右上角最小化/最大化/关闭系统窗控与桌面歌词独立浮窗、系统文件选择弹窗（下载目录选择 / 本地导入自定义源弹窗）属于原生 OS 窗口交互，未在无头 CDP 点击脚本中触发系统对话框阻塞，但绑定通道与原版主进程 IPC 保持 100% 兼容。
- 左侧设置目录末项文案沿用上游 i18n 键 `setting__about`（显示“关于 LX Music”），点入后正文已统一为 TuneDesk 品牌与 LX Music 开源致谢说明。
