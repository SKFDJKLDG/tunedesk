# TuneDesk「本地和下载」与「喜欢 / 歌单」批量与全选操作交付报告

## 一、功能实现总览

在现有工作区为「本地和下载」与「喜欢 / 歌单」页面补齐 QQ 音乐风格的可视化「批量」与「全选 / 取消全选」操作，统一浅/暗双色圆角复选框与胶囊工具栏按钮，保持原有快捷键、右键批量操作及歌单同步删已下载文件（Item 38 `userDelete`）链路完全兼容。

### 改动文件清单

| 层级 | 文件 | 改动说明 |
| --- | --- | --- |
| 公共纯逻辑 | `src/renderer/utils/batchSelect.ts` | 新增无外部依赖的纯函数模块：`isAllVisibleSelected`、`isPartiallySelected`、`toggleSelectAllVisible`、`pruneSelection`、`toggleItemSelection`、`isStartableDownloadTask`、`isPausableDownloadTask`、`getStartableDownloadTasks`、`getPausableDownloadTasks` |
| 公共视觉样式 | `src/renderer/assets/styles/qq-tokens.less` | 新增浅/暗双色统一圆角复选框样式 `.qq-checkbox`（含勾选与半选 `indeterminate` 态，与 `.qq-pill-btn` 风格一致） |
| 本地和下载 | `src/renderer/views/Download/index.vue` | 顶部 `actionBar` 新增「批量」入口；批量模式下提供「全选 / 取消全选」、「已选 N」计数、「开始」（无未完成可开始项禁用）、「暂停」（无运行/等待项禁用）、「删除」、「完成（退出批量）」及表头/每行圆角复选框；单点行或复选框直接切换选态，保留原有非批量双击与右键操作 |
| 本地和下载 | `src/renderer/views/Download/useList.js` | 新增 `toggleSelectAll`、`toggleItemSelect`、`handleBatchRowSelect`；监听 `list` 与 `activeTab`，在切换页签或任务移除/状态迁移时自动通过 `pruneSelection` 清理不在当前页签内的过期选态；完整保留 `Ctrl+A`、`Ctrl+点击`、`Shift+点击` |
| 本地和下载 | `src/renderer/views/Download/useTaskActions.js` | 新增 `handleBatchStartTasks`、`handleBatchPauseTasks`、`handleBatchRemoveTasks`（删除后清空选态），兼容保留原有右键/行悬停单双任务动作 |
| 喜欢 / 歌单 | `src/renderer/views/List/MusicList/index.vue` | 保持原有「播放」「下载」「批量」按钮位置与样式；进入批量模式后立即显示作用于 `filteredList` 的「全选 / 取消全选」按钮与表头全选复选框；`selectedList.length > 0` 时展示「下载」（受 `appSetting['download.enable']` 控制）、「加入歌单」、「移除」（保持经 `handleRemoveMusic(0, false)` 走 Item 38 `userRemoveListMusics` 链路）；监听 `filteredList` 与 `props.listId` 自动裁剪/重置选态，批量模式下屏蔽双击误播 |
| 专项单测 | `checks/batchSelect.test.mjs` | 基于 `import.meta.url` 解析路径（任意目录可运行），覆盖 7 项核心逻辑与模板/入口静态校验 |
| 真机截图 | `checks/screenshots/batch-download-light.png` | 「本地和下载」批量全选浅色模式真机实拍 |
| 真机截图 | `checks/screenshots/batch-download-dark.png` | 「本地和下载」批量全选暗色模式真机实拍 |
| 真机截图 | `checks/screenshots/batch-list-light.png` | 「喜欢」歌单批量全选浅色模式真机实拍 |

## 二、单元测试与静态检查结果

1. **专项单测**（`checks/batchSelect.test.mjs`）：**7 / 7 PASS**
   - 在非仓根临时目录（`$env:TEMP`）独立运行 `node --test E:\OrcaApps\projects\craft-anything\tunedesk\checks\batchSelect.test.mjs`：**7 / 7 PASS (exit 0)**；
   - 覆盖场景：全选 / 取消全选循环切换与半选状态、搜索筛选后全选仅选中可见项与收窄筛选自动裁剪、切下载页签/删任务后过期选态清理防串选、单行勾选切换、下载任务可开始（`pause`/`error` 且未完成）与可暂停（`run`/`waiting` 且未完成）精确判定、Download 与 MusicList 模板关键入口及 Item 38 `userDelete` 校验。
2. **全量回归单测**（仓根运行 `node --test checks/*.test.mjs`）：**64 / 64 PASS**（原有 57 项 + 新增 7 项全部通过）。
3. **构建与静态检查**：
   - `npm run lint`：**PASS (exit 0, 0 errors, 0 warnings)**
   - `npx tsc --noEmit -p src/main`：**PASS (exit 0)**
   - `npx tsc --noEmit -p src/renderer`：**PASS (exit 0)**
   - `npx tsc --noEmit -p src/renderer-lyric`：**PASS (exit 0)**
   - `npm run build`（`main`、`renderer`、`renderer-lyric`、`renderer-scripts`）：**PASS (exit 0)**

## 三、隔离生产 Electron 真机端到端验收

- **运行环境与隔离方式**：Windows + 项目内置 Electron 启动生产构建 `dist/main.js`，启动参数 `. -dt --user-data-dir=<temp>/userData --remote-debugging-port=<random>`，独立设置临时 `APPDATA`、`LOCALAPPDATA` 及隔离下载目录，并启动本地 `127.0.0.1` 慢速流回环服务模拟可开始/可暂停下载任务；未触碰用户 `%APPDATA%\lx-music-desktop` 或任何既有进程。
- **「本地和下载」页实测结果**：
  1. 点「批量」进入批量模式，顶部出现「全选」「已选 0」「开始（禁用）」「暂停（禁用）」「删除（禁用）」「完成」，表头与 4 行任务均出现对齐的圆角复选框；
  2. 点「全选」后 4 行全部勾选、表头复选框勾选、计数显示「已选 4」、按钮文案切换为「取消全选」、「开始」与「删除」启用、「暂停」禁用（当前无运行/等待任务）；同步截取浅/暗双色真机截图 `checks/screenshots/batch-download-light.png` 与 `checks/screenshots/batch-download-dark.png` 并肉眼核查排版与勾选对齐；
  3. 点「取消全选」后 4 行全部取消勾选、计数归零「已选 0」、文案恢复「全选」；
  4. 单点第 1、2 行（未按 Ctrl/Shift）勾选已暂停与出错任务（表头复选框进入半选 `indeterminate=true`）→ 点「开始」后任务进入下载中状态（「开始」禁用、「暂停」启用）→ 点「暂停」后任务恢复已暂停（「暂停」禁用、「开始」启用）；
  5. 保持选中 2 条未完成任务状态下切换至「下载完成」页签，选态自动清理为「已选 0」；在「下载完成」全选 2 条后切换至「已暂停」页签，选态同样自动清理为「已选 0」，无跨页签串选；
  6. 切回「所有任务」选中 1 条点「删除」，列表由 4 条减为 3 条且选态归零；点「完成」退出批量模式并隐藏复选框。
- **「喜欢」歌单页实测结果**：
  1. 原有「播放」「下载」「批量」按钮位置与样式保持不变；点「批量」进入批量模式后立即显示「全选」按钮与表头/每行圆角复选框，此时「下载」「加入歌单」「移除」在 `已选 0` 时保持隐藏；
  2. 点「全选」勾选全部 4 首歌曲（显示「已选 4」「取消全选」），批量「下载」「加入歌单」「移除」同步展示；保存浅色截图 `checks/screenshots/batch-list-light.png` 并目视确认表头与行复选框对齐美观；
  3. 点「取消全选」清空后，在页内搜索框输入「晴天」筛选出 2 首歌曲，再点「全选」仅选中当前可见的 2 首（`已选 2`）；
  4. 点击批量「下载」成功唤起多选下载音质弹窗（「已选择 2 首歌曲」）；取消勾选 1 首后点击「移除」，成功经既有 `userDelete` 链路移除 1 首并清理选态；清除筛选后验证全选/取消全选与再次点击「批量」退出批量模式重置选态均正常。
- **运行卫生与交付核查**：
  - 主窗 `console.error = 0`、`pageerror = 0`；
  - 仅定向终止自启测试 Electron PID（最后一次运行 PID `2216`），隔离临时目录匹配残留进程数 `0`；
  - `启动TuneDesk.bat` 核查保持 `CRLF`（`BAT_CRLF=True`）与 `. -dt`（`BAT_DT=True`）完好；
  - 未执行任何 `git reset` / `revert` / `commit` / `push`。
