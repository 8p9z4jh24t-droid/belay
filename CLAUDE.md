# Belay

单文件网页应用（`index.html`），作为 PWA 部署在 GitHub Pages，用户在 iPad 主屏幕上使用。数据只存在设备的 localStorage（键 `belay:<文档名>`），不连任何云服务，日常使用不调用 AI。

## 发布规则

- **每次改了要发布的文件（index.html、图标、manifest），都要把 `sw.js` 里的 `VERSION` 改成新值**，否则 iPad 会一直用旧缓存。用户点"有新版本，点一下刷新"才会切换。
- `sw.js` 的 `SHELL` 列表要包含所有需要离线可用的文件。
- 图标源文件是 `icons/icon.svg`，PNG 由它渲染（180 / 192 / 512）。

## 数据

- 不要破坏已有数据：旧数据缺字段时在 `loadCore` 里补默认值，用 `settings.mig` 标记只跑一次。
- 每个文档保存时带 `_u`（更新时间），合并导入时用它判断哪份较新。
- 备份格式：`{app:'belay', format:1, exportedAt, docs:{<id>:{updatedAt, data}}}`。
- 自动快照存在 IndexedDB `belay-snap`（meta / data 两个表，id 是日期或 `undo`），留 14 天。

## 夜攀（游戏层）

- 设计在 `docs/game-design.md`，分四个阶段做；代码在 index.html 的"夜攀（游戏层）"一段，数值都在 `GAME_CFG`。
- 海拔（HUD 上的米数）不存，用 `gAlt()` 现算：从 `game.start` 那天起每天的 `stats.days[k].min`（学习分钟），加上正在跑的学习计时。
- 画面不按海拔比例，按"绳距"画（`gRoute()` / `gNow()`）：一件必做 = 一段绳距，约一个小窗高。学习时往下一个锚点爬，最多到 `GAME_CFG.reach`（60%）；点完成才冲上去（`G.queue` → `G.spr`，1 秒），到了才放 `gClipFx`。锚点里的 `m` 是挂上时当天学了几分钟，用来算这段爬了多少。
- 游戏自己的数据在文档 `game`（`belay:game`）：开关、声音、`days[k].anc`（挂上的锚点和高度）、`days[k].rest`（休息处）。`player` / `team` 给以后的组队留着。
- 页面每次重画后 `gMount()` 把同一个小窗挪进 `#gslot`（今天页、番茄钟页），动画不会断；`gSync()` 对比必做的打勾，新打勾的才放动画。

## 时区（重要）

- 时间一律存绝对毫秒。**显示钟点、判断属于哪一天，只能用 `hhmm` / `hm` / `LD(t)` / `dayOf(t)` / `today()`；把"某天几点"变成毫秒用 `atDay` / `wallAt`；一天的开始用 `dayStart(k)`。** 不要直接 `new Date(t).getHours()` 或 `parseD(k).getTime()`，否则旅行后时间会错位。
- 时区变化记在 `settings.tzh`（`{at, tz, trip?, dev?}`），行程在 `settings.trips`，改了行程要调 `rebuildTzh()`。
- 换时区的那天可能不是 24 小时（`dayLenH(k)`）。

## 测试

- 抽出 `<script>` 跑 `node --check`。
- Playwright（Windows 上用 Edge，channel `msedge`）：iPad 竖屏 820 宽、横屏 1180 宽都不能横向溢出，控制台没有报错。
- service worker 只在 http(s) 下工作，测离线和更新要用本地服务器。

## 和用户合作

用户是编程初学者：先问再做（给选项），第一次遇到新概念时解释，改完说清楚改了什么。
