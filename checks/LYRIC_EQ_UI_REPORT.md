# TuneDesk 步骤二：歌词、音效与界面回归

## 复现及改动

- 已核对用户实拍、浅暗参考图、docs/QQMUSIC_UI_SPEC.md 与本机 QQMusic 安装目录的歌词模块和资源容器文件名。没有提取原客户端素材。截图采用测试生成的日落图案、自写歌词与虚构歌曲。保留现有未提交改动，未改依赖锁文件、启动脚本或用户库。
- 改前生产窗口：测试 28 行歌词，歌词框 y = −433.72、clientHeight = scrollHeight = 1536，滚轮 230 后 scrollTop 仍为 0。父层居中且子层未拉伸，内容高度把滚动框撑开。现在约束右栏高度，首末各留半屏；按实际行中心二分定位，取代 elementFromPoint。滚轮累积距离，小增量直接跟手；指针捕获并区分点击和拖动，松手或滚轮停止后 2700 ms 恢复跟随，暂停也回位。定位减去内嵌和手动偏移、限制到时长，屏显取最近秒。见 src/renderer/core/lyricPosition.ts:1、src/renderer/utils/compositions/useLyric.js:20。
- 沉浸底栏左侧喜欢、添加、模式和倍速；中间播放，右侧音质、音效、歌词设置、桌面词、选词、评论、音量和队列。去掉详情频谱。字号、对齐、译文、罗马音、背景、桌面词沿用设置存储，另存全局时间校准；纯深色或封面模糊柔光。逐行模式保持播放器 60 ms 补偿。
- 播放条和详情共用面板与响应式状态。原声关闭、11 个风格及自定义；拖动复制当前曲线再编辑。localStorage 键 tunedesk.eq，读取校验档名、布尔值、十段长度和 ±12 dB。保留卷积、声像、变调的高级入口。重置只重置新面板参数，不擦除既有高级配置。
- 扫描 renderer Vue 模板无原生 select。并发与超时接入 base-selection；修正下拉被源区 overflow 截断的问题。统一源勾选、单选圆点、输入焦点、滚动条、菜单键盘操作、音量多入口标识、模式提示、搜索历史及过期联想、加载与空态。已有列表五项操作和导入、详情、快捷键表单沿用共享组件，并非重新实现所有业务页。

## 防静音

src/renderer/plugins/player/equalizer.ts:1、src/renderer/plugins/player/index.ts:144、src/renderer/plugins/player/index.ts:437：只绑定本机无主机名 file（应用本身为 file 页面）及可核对非空同源的 blob。所有 HTTP(S)、不确定、远程共享、opaque blob 均保守原生播放，含实际可能允许 CORS 的远程流，面板解释旁路；不靠 HEAD 或后缀猜测，不设置 crossOrigin。普通 setResource 与多源播放入口均分流。两个独立 Audio，切换时暂停并卸载旧资源，同步音量、静音、循环、速率、保音调，播放器监听只处理当前元素，设备设置同步两边。已绑定元素关闭音效时在图内走干声，绝不当作跨域原生旁路。十个 peaking Biquad、140 Hz 低架、19 ms 侧向延时，增益平滑过渡。环绕为立体声空间化，并非多声道解码。

## 生产验证与证据

Windows，项目 Electron，生产 dist/main.js -dt。项目外临时 Playwright，独立 --user-data-dir、APPDATA、LOCALAPPDATA，重启时复用同一测试配置；只在测试页面隐藏首启协议遮罩，未签署。通过生产包模块注入模拟曲目、列表、歌词及资源 URL，不调用真实音乐服务；播放走真实播放器、歌词解析和浏览器音频管线，操作走鼠标点击、悬停、滚轮与拖动。非从公网检索到播放的全链路。

- npm run build（四目标）、npm run lint、node_modules/.bin/tsc --noEmit -p src/main 和 -p src/renderer 最终均 exit 0；node --test checks/*.test.mjs 为 39/39（原 34 + checks/lyricEQ.test.mjs:1 新增 5）。Node 加载无 type 声明的 TS 模块有 MODULE_TYPELESS_PACKAGE_JSON 提示，未改项目模块制式。
- 150% 字号、左对齐时框高 555、内容 2201。滚轮 441→671，参考线 00:21，点按钮 0.5 s 后 21.987 s，点另一行 0.42 s 后 25.860 s。拖动到 1009，松手 3.42 秒（含平滑过渡）后 852，参考线已隐藏，播放至第 14 索引。实点 A+、+0.5、左对齐、译文，重启读回 150、500、left、true；另测纯净深色/柔光、罗马音、偏移归零及正负步进。未开启系统桌面歌词窗口。
- 播放条点击重置后原声关闭、十段全零；摇滚、关开、低音、环绕、拖 500 Hz 到 +7 后自动自定义，重启和详情入口读回 [5,4,3,1,7,-2,1,3,4,5]、低音及环绕开。实测节点频率 31/62/125/250/500/1000/2000/4000/8000/16000 Hz 和增益匹配，详情开关也能实时切换。
- 自制 60 s、440 Hz、8 kHz 单声道 PCM WAV。生产测试页临时在接入 destination 的节点并联 AnalyserNode，2048 点浮点时域 RMS，另采 Electron webContents.isCurrentlyAudible()。下面三次播放观测均 paused=false、readyState=4、crossOrigin=null，未强制静音或更改系统音量。

|路径|currentTime (s)|独立于进度的证据|
|---|---|---|
|本机 file|0.603→1.396|audible=true；开时干/处理/环绕 RMS 0 / 0.16979 / 0.04404；关后 0.05608 / 0 / 0|
|暂停对照|18.432|暂停 2.6 s 后 audible=false，排除上一段残响|
|127.0.0.1 HTTP 无 ACAO|0.567→1.351→3.172|换独立元素，audible=true；旧图 RMS 小于 1e-30，旁路提示可见|
|切回 file|0.589→1.383|重新使用原本地元素，audible=true；处理/环绕 RMS 0.16947 / 0.04412|

原生旁路不为测量重新接 Web Audio；其非静音证据为 Chromium 输出活动检测与暂停对照，不是声卡回录、扬声器试听或麦克风录音。未测实体触摸板、多个声卡、网络重定向、真实下载及全部高级插件组合。

## 截图核查与残留

checks/screenshots/step2-{light,dark}-*.png 共 16 张，逐张查看缩略图。detail：封面和歌词分栏、底栏无频谱；guide：参考线与右侧时间/按钮可见；lyrics：五组设置可读；eq：十段、预设和开关可见；list：列表及五项悬停操作可见；settings：主题与基本设置；sources：源管理及底部导入操作；lanes：完整七档下拉。沉浸背景两主题均采用深色柔光，EQ 跟随应用主题。列表测试仅在临时内存提供模拟源并启用下载显示，悬停五按钮 opacity=1，右键菜单展开，未执行下载；音量和模式浮层悬停可见。两套主题均在源管理弹窗中点击选项，读回 6 路/8 秒、4 路/5 秒。未遍历实点全部导入、歌曲详情、快捷键、搜索联想结果及所有窗口尺寸。

测试主窗口监听期间 console.error 0，pageerror 0；不涵盖挂监听前或其他进程。调试时曾遇遮罩、重复选择器与截图超时，改为限定当前面板、Electron capturePage 后完成复验。仅退出自己启动的 Electron；按测试目录标识检查无残留 Electron，临时目录与探测截图已清理。未提交、未推送。
