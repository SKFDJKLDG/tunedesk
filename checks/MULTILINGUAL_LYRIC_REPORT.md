# TuneDesk 多语言歌词验证

## 实现

- 复用已有设置 IPC：player.isShowLyricTranslation 为总开关，player.lyricLanguage 为空且已开启时兼容原平台译文。Aa、沉浸底部快捷选择、桌面悬浮条和桌面歌词设置共享七档选择。罗马音独立，原 tlyric、rlyric 和 LX 表不修改。
- 主窗监听曲目、原词、平台译文及语言；主进程按代取消，全局仅一个当前播放翻译任务，主窗再次检查代号、语言和曲目。主窗通过既有 MessagePort 向桌面下发译文和状态，不发起第二份请求。
- src/main/lyricTranslate.ts：简中按时间匹配含汉字且无假名/韩文的原平台行，缺行补译；同一多时间戳行要求全部匹配且一致。其余在线语言逐行翻译。按唯一纯文本去重，4 路一批，每请求一行、按原文本键回填，不依赖返回次序。校验结构、非空与换行，失败保留原词。保留时间前缀、空行、元数据、换行形式；共享播放器按毫秒解析混合精度。
- 免 Key 主 translate.googleapis.com/translate_a/single，备 clients5.google.com/translate_a/t。均属 Google 公开非承诺接口，不是两个独立供应商；单次 6.5 秒超时。外部查询只含通道参数、语言、歌词正文，不附加曲目 ID、文件路径、标签或缓存键。在线提示见 Aa、设置和选择器标题。关闭及原平台不调用外部翻译。
- userData/lyric-translations 下 JSON，键为歌曲标识、原文 SHA-256、目标语言、简中平台内容的组合摘要；先查磁盘，成功完整结果临时文件改名写入。无自动淘汰。

## 自动检查

npm run build 四目标、npm run lint、node_modules/.bin/tsc --noEmit -p src/main、src/renderer、src/renderer-lyric 均 exit 0。node --test checks/*.test.mjs 47/47（原 39 + lyricTranslate.test.mjs 8）。含时间精度、回填、乱序、平台复用、缓存失效、禁用、失败与取消；IPC 单测是静态接线检查，真实同步另在下文验证。

## 隔离生产 Electron

Playwright 控制本地生产 dist，独立 --user-data-dir。临时隐藏首次运行遮罩，不操作用户设置。内存注入自制 First Light 三行（0/5/10 秒）、一行中文及三行罗马音，发出正常切歌和歌词事件，播放器加载自制 30 秒静音 WAV。主进程拦截翻译 fetch，主路强制失败、备路模拟返回；断网是让两个翻译端点都失败，不是禁用系统网络。未验证真实公网可达性、限流、译文质量或扬声器。

- 通过真实控件 click/selectOption 交替选七档，双窗读值逐项一致。首次从关闭开始的请求累计：关闭 0、平台 0、简中 4（复用晨光，仅 Dawn 2/3 各主备一次）、繁中 10、英文 16、断网韩文 22、断网切回英文 22、日文 28。
- 最终播放复测：启动时恢复旧 ja，注入新曲时先产生 6 次，随后关闭和平台不增加；简中 10、繁中 16、英文 22、韩文失败 28、离线英文命中仍 28、日文 34。设置页再切英文，桌面即时 en，仍 34。播放时间 1.622→6.432 秒，采样 paused 均 false；失败时 5.476 秒已高亮 Dawn 2 / hikari，显示翻译暂不可用，日文恢复后三行并存。
- 再重启恢复 en/en，同曲模拟断网显示 Morning1，请求 0。桌面切 ko，主窗约 40ms 读到翻译中，恢复后双窗 ko，6 次主备调用，显示 새벽1。
- 最终播放与重启两轮，监听期间主窗及桌面各 console.error 0、pageerror 0。早期探测中，已开桌面时只改模拟歌曲对象、漏发 musicToggled，桌面未获 id，出现 null.length 控制台错误；补齐正常事件后未复现。首次遮罩和未选中桌面设置标签也曾导致脚本超时。
- checks/screenshots/multi-*.png 共 8 张已查看：aa、settings-light、settings（暗）、zh-CN-main/desk（浅）、ja-main/desk（暗）、ko-desk。当前行、译文和罗马音分行；沉浸背景均偏深。未覆盖竖排、极窄窗口、长句及全部缩放组合。语言识别为字符启发式，纯汉字日文可能误判；仅翻译带时间的 LRC，非同步行保留不翻译。

## 残留

仅退出自建 Electron，按 td9758 检查关联 Electron 为 0。环境策略拒绝递归清理，C:\Users\QX\AppData\Local\Temp\td9758 仍有测试 profile、脚本、WAV、日志及改前备份。保留构建输出和上述截图。未提交或推送。
