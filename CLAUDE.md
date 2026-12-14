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

## 分层（重要：加新功能也照这个放）

- 原则：表面最简单，细节"恰好的时候"才出现。自动做好的（归类、预计）默默做，不摆出来；说明文字尽量不放。
- 上面一排（`navHTML()`）：今天、说一句、番茄钟、时间轴一直在；第四个位置按当地钟点换（`slotNow()`，时段是用户在"设置 → 页面、时段和货币"里定的 `settings.slots = [{id,n,at,tabs}]`，没设过用 `DEF_SLOTS`：4 点早上星系，11 点白天没有，17 点傍晚打工和做饭，20 点晚上复盘；一个时段最多 `SLOT_MAX` = 2 页，能放的页在 `SLOT_TABS`；改时段用 `slotsW()` 先把默认值写进设置；"全部"按时段分组）；其他页面在"全部"（`S.ui.allOpen`）里；设置是齿轮。不在这一排的当前页会临时出现在第四个位置后面。换时段时 `tick()` 只重写 `#nav`。
- 复盘组 `HUB = review / week / ideas / proj`：这些页顶上是 `vRevTabs()`（今天 · 明天 · 周报 · Idea · 项目），按钮 `data-act="hub"`。
- 今天页：任务详情（`tmeta`）只在 `tkOpenK(src,i)` 为真时渲染（`S.ui.tkOpen = 'must:0'` 之类，或归类面板开着）；行尾的 `TMORE()` 小箭头开关，没归类的带小点。总任务栏用 `S.ui.tkEdit`，平时只显示"已排进明天 / 今天的"小标（`pBadge`）。必做只露出第一个空格（其余 `li.ex` 隐藏，拖动时出现；`tx-c` 写完一件就改 class 露出下一个）。计时条 `vNowBar` 只在计时中出现；分心预案 12 点后没写就不出现；打工那一块 15 点后才出现。
- 番茄钟：`fm-idle / fm-run / fm-brk` 三种。idle 只有"现在做什么？"（`vFTasks`，点一下 `f-task` 直接开始；没归类的设 `S.ui.nsTid`，选小类时顺手 `setTag`）和"别的事"；run 时换事要点"换一件事"（`S.ui.swOpen`）；休息建议只在 brk 渲染。补记表单只在 `S.ui.segPre` 时出现，外观选择在 `S.ui.skinOpen`。
- 复盘：一句话总结 + 时间条 + 一行"今天有 N 段没记"（`vGaps` / `dayGaps`：起床打卡到睡觉打卡或现在之间 ≥ `GAP_MIN` 分钟的空当，"不补"记在那天 `gapSkip`；点开一段一段补，选法同时间轴：`catPick('gap')` → 圆环 `ctx:'gap'` → `gapDo` / `fillSeg`），其余在"更多"里；"离开时做了什么"卡片（`vAway`）除了星系页每页都出现，也走圆环（`ctx:'away'`）；晚上回顾问题每天轮换露一个（写过的一直显示，`S.ui.revMore` 全部展开）；备份卡只在 `bkAgo().red` 时出现。周报的明细在 `data-fold="wdet"` 里。
- 风格"白纸"（`paper`）：卡片无框，只有上方细线；总任务栏是浅色底块；任务行是一行字加细线。

## 手机（窄屏，宽度 ≤ 600px）

- `isPh()`（`PHQ = matchMedia('(max-width:600px)')`），`<html>` 上有 class `ph`；宽度变了会重画。手机专用的 CSS 都写成 `.ph ...`，iPad 排版不动。
- 导航在底部（`navHTML()` 里 `isPh()` 那一支）：今天 · 番茄钟 · 时间轴 · 时段页（或当前页）· 全部；设置在"全部"弹出的卡片里。图标在 `TAB_IC`，新加页面要补一个图标。
- 打字时 `body.kbd`（focusin/focusout）把底部栏和说一句按钮藏起来。
- 说一句：手机上面板从屏幕顶上落下，输入框在最上，回复按一问一答分组、最新的在上（`chDraw` 的 `ph` 分支）。这样输入框不会被键盘挡住，Safari 不会把整页推上去。例句 `chEx3()` 按钟点挑 3 个，其余在"更多说法"（两边都是）。
- 时间轴：手机上默认整天缩进一屏（`tlFitOn()` / `tlPx(h0,h1)`，没记录时从 7 点起），短的段只剩颜色条；`render()` 后 `tlFit()` 量时间轴顶部和底部栏，不对就再画一次。"放大"按钮 `tl-zoom` 切回 `TL_PX`（记在 `S.meta.tlBig`）。点空白补记按 `.tllane` 的 `data-px` 换算时间。手机上不显示"点空白处补记"那句说明。
- 一屏原则：多的东西只露前几件，其余"还有 N 件"（想做 `S.ui.wantAll`、番茄钟 `S.ui.ftAll`）；总任务栏是必做标题旁的按钮 `.pchip`，打开是底部面板（`S.ui.poolSheet`，不存，换页收起）；时间轴的"这一天的时间"是一行 `details`。这些 `S.ui` 在 `route()` 里复位。
- 星系：竖屏时 `GX.Gy`（竖向轨道半径）比 `GX.G` 大，行星乘 `GX.ks`（2.4，至少 17 像素）；`gxPos` 用 `GX.Gy`。画面高度扣掉底部导航。
- 第一次打开（没有 settings 文档）：默认 `theme='paper'`，`S.meta.intro=0` → `introShow(0)` 放 `INTRO` 那几页；看完或跳过记 `S.meta.intro=1`。设置 → 使用说明能再看。
- 测试：Playwright 用 `isMobile/hasTouch`，390×844、375×667、430×932 都不能横向溢出。

## 工厂与归类（星系的数据层）

- 层级：大类（`CATS`）→ 小类（`settings.acts`，用名字 `n` 认）→ 工厂（`settings.facs = [{id,n,a,u,done,ct,alias}]`，`a` 是所属小类的名字，`u` 是量的单位，`done` 是完工日期）。小类改名时要同步改 `facs[].a` 和 `tasks.items[].sub`（`actn` 里做了）。
- 任务字段：`sub` 小类，`fac` 工厂，`q` 这次的量，`man` = 归类是手动定的（不再自动改），`estMan` = 预计是手动选的，`estA` = 预计是按历史自动估的。日子里的格子 `{t,est,sub,done,tid}` 只是副本，以任务为准（`tkSub`、`slotTask`、`syncSlots`）。
- 自动归类 `guessTag`：工厂名/别名（最长的赢）→ 以前同"词干"（`stem` 去掉数字、章节页等）的任务 → 小类名。手动改归类会把词干记成工厂别名（`learnAlias`，最多 8 个）。旧任务在迁移 `mig.fac` 时凡有小类的都标 `man`。
- 推算 `facInfer`：最近 6 件做完且有用时的；有量按每单位分钟数，否则平均；`bias` 是实际÷预计的中位数。
- 番茄钟和时间轴的段带 `fac`（`P.cur.fac`、`seg.fac`），`calcStats` 出 `stats.days[k].fk = {工厂id: 分钟}`。圆环（`showRing`）底下有一排"只记工厂"。

## 语言（中文 / English）

- 代码里的界面文字照旧写中文。英文靠 `en.js`（`window.BELAY_EN`，在 index.html 主脚本前面用 `<script src="en.js">` 载入，sw.js 的 SHELL 里也有它）：`x` 是整段对照，`p` 是带 `{}` 的句型（英文里 `{}` 按顺序填，`{0}` `{1}` 指定第几个，填进去的那段也会再翻一遍）。
- 英文时（`EN`），页面画好以后 MutationObserver 调 `lxNode`，把文字节点和 placeholder / aria-label / title 里认得的中文换成英文；认不得的（多半是自己输入的内容）按标点和空格拆开一段段再试，还不认得就原样留着。`data-nolx` 的元素和 textarea 里面不翻。canvas 上画的字、标签页标题、`durTxt` / `fmtMin` 这些用 `tr()` 或 `EN` 分支自己处理。
- 中文和英文拼在一起很乱的句子（比如复盘第一行、番茄钟下面"从几点开始"），直接写 `EN?英文:中文` 两份，英文那份包 `data-nolx`。
- 语言存在 `settings.lang`；没有的老用户是中文；新用户按 `navigator.language`（zh 开头才中文），英文新用户的默认类别、小类、固定流程、记账类别、打工项目在创建时就用英文名字。设置 → 语言，换了会重新载入。
- 说一句的英文：`chEn` 先把英文句子改写成中文规则听得懂的说法（3pm → 下午3:00、every Tue, Thu → 每周二、四、40 min → 40分钟、subway 40 min → 坐地铁40分钟、Dec 20 → 12月20号、start X → 开始 X、spent 25 on lunch → 记一笔 25 lunch……），自己的名字原样留着，再交给 `chRun`。`chMatch` 不分大小写；固定流程用 `enHit`（按单词词根）认英文名字；记账类别、日程小类的猜测里也加了英文词。英文时例句 `CH_EX` / `chEx3` 是英文的。几句拼起来的回复（记账、日程、放进必做）直接写了英文版。
- **加新的界面文字时**：在 en.js 里加一行对照（带变量的加进 `p`）。日期英文写 月/日。判断固定流程里的"起床""睡觉"用 `isWakeN` / `isSleepN`（中英文都认）。

## 日程

- 代码在 index.html"日程"一段（`sch*` / `SCH` / `gapSugs` / `tlSchCol`），数据结构写在那段开头的注释里：日程在 `settings.sched`，请假 / 没去在 `settings.schOff`（`id|日期`），那天的状态在 `d.sch`、提醒在 `d.schR`、不要的推荐在 `d.sugNo`。
- 只有日程本身自动计时：`tick()` 每 5 秒 `schTick()`。没在计时就到点自动开始（`schStart`，`P.cur.sch`，target 0 不响铃）；正在计别的就问（`vSchAsk` 卡片，每页都有，除了星系）；到结束时间 `schStop`；App 关着错过的，回来按日程补上（`schRec`，那段已经有别的记录就不补）。`endSeg` / 休息 / 继续都带着 `sch`。
- 准备和路上不自动记：快到时提醒（`schNote` = 提示条 + 两声"叮"，iPad 要先点过页面才有声音）；日程前 90 分钟内最后一个空档 / 结束后 60 分钟内第一个空档出推荐（`gapSugs`），点"是"补一段小类"路上"（`trvAct()`，没有就在生活里建一个），段带 `trv`，以后推荐时长用最近几次的中间值（`schTrv`）。
- 时间轴：有日程的那天 `.tlwrap.wsch`，记录占左边 68%，日程在右边一列（细线样式：右边一根类别色竖线 + 名字、时间、每周几），还没到的画准备 / 出发的小点；推荐是空档里的小胶囊（`tlSugs`）。时间轴顶上"日程"按钮开管理面板（`vSchMgr` / `vSchForm`，草稿在 `S.ui.schF`）。自动记的段点开有"没去"（删掉这段 + 记请假）。
- 今天页顶上一行 `vSchLine`，明天计划里一行明天的日程，复盘"没记的几段"里也显示推荐。说一句：`chSch`（要有钟点 + 每周X 或一个日子；看不出小类就给按钮选）。

## 历史卡

- 代码在 index.html"历史卡"一段（`hg*` / `hist*` / `HIST`）。点一件事 → `histOpen(g)`，卡片是 body 上的 `#hov`（不在 `#app` 里）。
- 组 `g`：工厂 `{k:'fac',id}`；没工厂的任务按词干 `{k:'stem',st,sub,n}`；小类 `{k:'sub',n}`；大类 `{k:'cat',c}`。任务 → `hgOfTask`，段 → `hgOfSeg`；顶上的路径（`hgPath`）能往上一层看。
- "一次" = 同一天同一组、断开不超过 `HIST_JOIN`（15）分钟的段合起来（`hgSits`）。最显眼的是平均每次；趋势是每周平均每次（点）+ 每周一共（柱）；格子是星期 × 6–24 点。范围 4 周 / 3 个月 / 全部，按 `stats.days` 有记录的天 `loadDay`。
- 入口：复盘和时间轴的类别合计（`.ctb`）、时间条上的段、"每一段的明细"、任务详情（`tmeta`）、时间轴"改这一段"、星系工厂卡。按钮统一 `data-act="hist"`，带 `data-tid` / `data-k`+`data-seg` / `data-fac` / `data-sub` / `data-cat`。
- 同一类任务可以"建成工厂"（`histMkFac`）：新工厂挂在小类下，这类任务和它们记过的段都改成这个工厂。

## 任务进度（做了一部分）

- 代码在 index.html"任务进度"一段（`prog*` / `pg*` / `tprog` / `vProgDay`），数据结构写在那段开头的注释里：`task.prog = [{d,at,did,dq,left,n,fin}]`，`task.left` = 现在还剩（文字，可以自己改，`pg-left`）。
- 任务名不变。"还剩"按 `progBase(t)`（`left` → 量 `q` + 工厂单位 → 名字）用 `progParse` 认：计数（3 页、两章、50 个单词）、一章一章点（第 3–5 章、第 3、4、5 章，少于 12 个）、读到第几页（12–30 页、第 1–20 题）；认不出就自己写。`progCalc` 算"做了 / 还剩"，还剩 `'0'` = 做完 → 自动打勾。
- 只有打勾才算完成（必做完成率、夜攀不变）。打勾时还有 `left` 的，`setTaskDone` 补一条 `fin`（今天把剩下的做完）；取消打勾删掉今天的 `fin`。
- 出现的地方：任务详情（`tmeta` 里"做了一部分"按钮 + `progBlock`：表单、还剩、每天的记录 `progHist`）；任务行下面一行 `tprog`（详情开着时不显示）；复盘"今天推进的"（`vProgDay(k,true)`，今天计了 ≥5 分钟、没打勾、没记的问"做了多少？"）；时间轴这一天的时间卡片（`vProgDay(k,false)`）。表单状态 `S.ui.prog`（`route()` 复位）。

## 日报

- `dayText(k)`：把这一天写成一段纯文字，给人复制去问 AI：固定流程、学习和时间分配、分心、必做/想做（带进度）、其他推进、排的事、日程、打工、记账、时间线、没记录的时间、自评和复盘回答、分心预案、明天必做。复盘页最下面"复制今天的日报"，说一句说"日报"。
- 中英两版写在一起（`H(中,英)`），因为复制出去的字不会经过页面翻译。

## 复盘 → 明天计划

- 复盘页顶上两个按钮：今天复盘 / 明天计划（`S.ui.revTab==='tm'`，离开复盘页就复位）。明天计划复用 `vMust` / `vWant` / `vPool`，没有固定流程和分心预案。
- 任务格子相关的函数用 `PK()`（明天计划时是明天，否则是今天）和 `planDay()`：`slotOf`、`tkMenu`、`moveTask`、`three-*`、`want-*`、`tk-done`、`ts-est`、`tg-open`。**番茄钟、分心、复盘这些仍然用 `curDay()` / `today()`，不要换。**
- 总任务栏里，今天页会给已经排进明天的任务标"已排进明天"，明天计划页给今天格子里的任务标"今天的"。

## 星系页（`gal`）

- 代码在 index.html 的"星系页"一段，函数和常量都以 `gx`/`GX` 开头，CSS 类以 `gl-` 开头（`.gx` 已被夜攀占用）。最外层是 `.gal3`。
- 映射：大类 = 星系（恒星 = 大类本身，本周分钟越多越亮）；小类 = 行星（本周分钟决定大小）；工厂 = 行星表面的建筑（`done` 的画成纪念碑）；今天没做完的必做/想做 = 小飞船（有工厂就停在工厂上，没有就绕行星飞；番茄钟正在计的那件有光束和烟）；项目 = 战舰（绕着它的工厂所在的行星）。
- `GX.el` 常驻，`render()` 里 `vGal()` 只放一个 `#gxslot`，`gxMount()` 把 `GX.el` 换回去并 `gxRefresh()`（从真实数据重建）。动画只在 `S.tab==='gal'`、元素在页面上、页面可见时跑；每 20 秒重建一次数据。
- 行星对象按小类名缓存在 `GX.cache`（贴图、角度、自转留着）；贴图一帧只算一张。`route()` 进这个页时会读本周和最近 14 天（时段格子要用）。
- 工厂卡片：历史（`facHist`）、推算（`facInfer`）、14 天 × 6–24 点的时段格子（按 `seg.fac`，时间用 `dayStart`）、派飞船（建任务放进必做/想做/总任务栏，名字按上一件的数字 +1）、开工、改名/单位/完工/拆掉。

## 夜攀（游戏层）

- 设计在 `docs/game-design.md`，分四个阶段做；代码在 index.html 的"夜攀（游戏层）"一段，数值都在 `GAME_CFG`。
- 海拔（HUD 上的米数）不存，用 `gAlt()` 现算：从 `game.start` 那天起每天的 `stats.days[k].min`（学习分钟），加上正在跑的学习计时。
- 画面不按海拔比例，按"绳距"画（`gRoute()` / `gNow()`）：一件必做 = 一段绳距，约一个小窗高。学习时往下一个锚点爬，最多到 `GAME_CFG.reach`（60%）；点完成才冲上去（`G.queue` → `G.spr`，1 秒），到了才放 `gClipFx`。锚点里的 `m` 是挂上时当天学了几分钟，用来算这段爬了多少。
- 游戏自己的数据在文档 `game`（`belay:game`）：开关、声音、`days[k].anc`（挂上的锚点和高度）、`days[k].rest`（休息处）。`player` / `team` 给以后的组队留着。
- 页面每次重画后 `gMount()` 把同一个小窗挪进 `#gslot`（今天页、番茄钟页），动画不会断；`gSync()` 对比必做的打勾，新打勾的才放动画。
- 阶段 2（生命、结算、山）：`gSettle()` 一天一天补结算到 `gSettleUntil()`（今天记了起床或过了中午 → 结算到昨天），结果存 `res[k]`（rest / hang / shield / sick / off / flight），`settled` 是结算到哪天。规则顺序：必做全清 → 休息处；否则飞行日 → 病假 → 保护点 → 目标为 0 的休息日 → 挂壁（−1 生命）。完美天 +1，满了就记 `box:'perfect'`（阶段 3 开箱用）。
- 生命扣到 0：`dead` 记下来、死亡次数 +1、生命回满、`from` 改成第二天（海拔和画面都从零开始），`relic` 里的历史最高海拔等保留。
- 山：`mtn`（名字、期限、为什么、`from`、`height` = `gMtnHeight`）；到期在结算里 `gMtnEnd('deadline')`，登顶在 `gSync` 里 `gMtnEnd('summit')`，归档到 `mtns`。保护点按周记在 `shield[周一日期]`，当天的打算记在 `days[k].plan`（`shield` / `sick`，病假原因在 `why`）。
- 晨间总览 `gMorning()` 每天一次（`seen`），营地 `gCamp()`，周报里的"夜攀这一周"是 `gWeekCard()`。
- 阶段 3（补给箱、奖励）：数值在 `game.rw`（`RW_DEF()`：每件东西的面额 `v`、普通箱 / 完美天箱概率 `pN` / `pP`、月上限 `cap`、`starPer`、`quoteP`、`redoStar`）。没开的箱子在 `boxes`，开过的在 `opened`（月上限按 `opened` 里这个月的面额算），奖励券在 `inv`（`used` 记用掉的时间和备注），星尘 `star` / `starLog`，商店 `shop`，兑换记录 `redeem`，名言卡 `cards`（内置的在 `QUOTES`，自己加的在 `myQ`）。普通箱一天最多一个（`days[k].boxed`）；补做的"可做"带 `redo`，做完给星尘后记 `redoPaid`。开箱随机数用 `crypto.getRandomValues`。
- 阶段 4：称号按总海拔 `gLife()`（从 `start` 起，不受换山 / 掉下去影响），档位在 `GAME_CFG.titles`，升级时记 `titleI`。徽章定义在 `BADGES`，拿到的存 `badges[id]=时间`，`gBadgeCheck()` 在对必做、结算、开箱后跑。装备在 `look`（颜色和吊帐装饰，`GEAR` 里第三项是解锁要的徽章），`gApplyLook()` 把颜色写进画小人的 `CL`。天气 `gWx(日期)` 按日期算，同一天不变；流星雨点流星许愿记在 `wish[日期]`。今日攀登卡 `gCardMake()` 画成 1080×1350 的图，用 `saveFile` 分享（要先画好再点分享，Safari 才让弹分享菜单）。

- 模式 `G.st.mode`：`chal` 挑战（默认）/ `acc` 累计。`gChal(k)` 决定那天结算扣不扣血（累计时挂壁不扣、怪物只算逼近不咬、截止和放弃也不扣）；从累计换到挑战时 `modeFrom` = 明天，生命回满。累计时 `gHearts()` 返回空，营地、晨间总览、攀登卡都不显示生命。

## 记账（从"四季钱树"并进来）

- 代码在 index.html 的"记账"一段。页面 id 是 `money`，在 `OPT_TABS` 里，可以隐藏。
- 文档 `ledger`：`cats.out` / `cats.in`（`{id,n,c}`）、`accts`（`{id,n,init}`，init 是初始资金）、`budget`、`goals` + `deps`（存钱果，存取记录 amt 正负）、`fixed`（固定账）、`setup`（第一次填完初始资金）。
- 流水按年存：`lt-YYYY` = `{tx:[{id,dir,amt,cat,acct,date,note,ts,fx?}]}`。`tx.cat` / `tx.acct` 存 id；类别和账户删掉只打 `del`，旧记录还能显示。`allTx()` 是所有年份合在一起。
- 固定账 `{id,n,dir,amt,cat,acct,every:'m'|'y',day,mon,start,upto,off}`：`lRunFixed()` 在打开时和换天时跑，把 `upto` 之后到今天该记的补上（`fx` 指回固定账）。暂停期间 `upto` 也往前走，恢复后不补。
- 树：`lTree(月份)` 画 SVG，叶子 = 预算还剩多少（没预算按收入），落叶按类别颜色。小森林是一年 12 棵 `lTree`。
- 打工收入不另外存：`jobTx()` 每次从 `stats.days[k].earn`（一天一笔）和 `job.wk`（周结，记在那周周日）算出来，混进 `allTx()`，带 `virt`；点它跳到打工页那天。账户是 `ledger.jobAcct`。打工页关掉时不算。缓存在 `S._jtx`，`save()` 存 stats / job / settings / ledger 时清掉。
- 周日结账：打工项目 `wk:true`（`wkFrom` 是打开那周的周一）。平时打勾价格是 0、只记次数；`S.job.wk[周一][项目id] = {ok, amt, n, at}`，周日起能结，前两周没结的也能补。`wkPay()` 已经算进 `earnIn` / `jobAgg` / 周报。
- 猜活、开工时间、提醒、鼓励：代码在"打工：猜今天的活"一段（`jobGuess` / `jobStart` / `jobTick` / `jobCheer` / `vJobLine` / `vJobGuess` / `vJobStart` / `vJobAlarm`），字段写在那段开头的注释里（`S.job.start`、`S.job.alarm`、`S.job.skip`、那天的 `d.jobR`）。猜的活只列出来（"今天可能要做"），点了才加。提醒只在 Belay 开着时响（`schNote`），关着时靠用户自己在 iPad / 手机"时钟"里设的闹钟（`vJobAlarm` 提醒去设、开工时间改了提醒去改）。鼓励的话口吻是温柔的，带真实数字；英文版在 en.js 的 `p` 里一句一句对应，改中文句子时英文也要改。今天页打工那一块从开工前一小时（或 15 点）出现（`jobFoldOn`），顶上一行 `vJobLine`。`route()` 进今天 / 打工页时读最近 21 天（猜开工时间要用）。
- 补记：打工"今天"页用 `jDay()`（`S.ui.jobDay`，最多往回 14 天），打勾、加、删都作用在那天。

## 项目追踪（怪物）

- 页面 id 是 `proj`（在 `OPT_TABS` 里，隐藏时暂停：不画怪物、不结算）。代码在 index.html 的"项目追踪"一段，同时最多 `PJ_MAX` = 3 个。
- 文档 `proj` = `{items, settled}`。项目字段见那段开头的注释；`tids` 是项目的任务（建在总任务栏里，任务带 `proj`）。
- 项目可以针对一个或多个工厂（`p.facs`）。项目的任务 = `tids` ∪ 归到这些工厂的任务（`pjHas`）。
- 推进了 = 手动 `tick[日期]`，或番茄钟计满 `min` 分钟（`pjMin` = 工厂分钟 `fk` + 不属于这些工厂的项目任务分钟 `tk`，不重复算），或那天勾掉了一件项目任务（`doneAt`）。
- 结算 `pjSettleDay(k)`：没推进 `miss++`，从 2 起每天咬一口（−1），推进了才归零；放弃项目算失败，`pend` 留到下次结算扣 1；病假、飞行不算；截止前一天 `pct<90` −1；`k>=deadline` 还没完成 −1 并失败。夜攀开着时在 `gSettleDay` 里调用，扣的是同一份 `G.st.hp`（结果在 `res[k].pj` / `pjDmg`，晨间总览用 `pjMorning`）；夜攀关着时 `pjSettle()` 自己跑，只记不扣。
- 画面：`gMonsters()` 在 `gScene` 最后画（只在正常视角，缩小看全程时不画），位置跟 `miss`、今天推进没有、离截止几天走。完成时 `G.kill` 播打怪动画（`gKillFx`，武器 `wpn` 建项目时随机）；提前 `early` 天以上完成 `gGiveBox('perfect')`。
- 演示 `pjDemo()`：用假怪物演一遍（逼近 → 咬 → 退回 → 打倒），不动真实数据；说明条是 `.gcap`。
- 自定义怪物贴图缩成 48×48 PNG 存在项目里（会进备份，很小）。

## 周项目

- 存在文档 `proj` 的 `weekly`（见 index.html"周项目"一段开头的注释）。进度不存，`wkVal(w,周一)` 每次现算：时间看那周每天 `segs`（没读进来的天只能用 `fk`），次数和量看那周勾掉的任务（`doneAt`），手动看 `done[周一]`。`route` 在今天 / 项目 / 复盘 / 星系页会 `loadWeek` 本周。
- 设置里的每周学习目标显示成虚拟的一条 `__study`（不能删，进度用 `stats.min`）。
- 出现的地方：项目页最上面"本周项目"（`vWkCard`，含添加表单、上周没做完的"挪到这周"），今天页顶上一行（`vWkLine`），明天计划的"还差多少"（`vWkSugg`，`wk-plan` 建任务放进想做），周报（`vWkReport`），星系（没连项目的周项目也是一艘战舰，id 以 `wk:` 开头；行星外圈的进度环 `gxWkRing` = 挂在这颗行星或它工厂上的周项目平均进度），晨间总览（`wkMorning`：周一列出本周项目 + 上周没做完的"挪到这周"，其他日子一行进度）。不扣生命。

## 说一句（聊天框）

- 右下角圆按钮 `#chfab` + 面板 `#chpanel` 是写死在 body 里的（不在 `#app` 里，所以 render() 不会冲掉输入框）。状态在 `CHT`（不能叫 `CH`，`CH` 是 data-ch 的处理表）。
- 也是一页（tab `chat`，固定在导航第二个；手机底栏因此只放 1 个按时段出现的页）。这一页只画一个占位 `#chdock`，`render()` 最后调 `chDock()`：面板加 `.dock`、按占位的位置用 fixed 定位（`chPos`，键盘弹出时也跟着挪），节点不搬，所以打字不会被 render 打断。这一页不自动弹键盘、没有"关上"，右下角按钮藏起来。
- 一天一段对话：`CHT.msgs` 存进那天的 `d.chat`（`chPersist`，最多 80 条，只存字；按钮、撤销不存）。`chDayLoad` 换天时换成那天的。浮动面板和这一页是同一段。
- Belay 只在两个时候先开口（设置 → 页面里"早上和晚上主动说话"，`S.settings.chTalk`，默认开）：4–12 点没说过（`d.chatAm`）→ 早上流程；20 点后没说过、也没复盘完（`d.chatPm`、`d.rev.done`）→ 晚上流程。只在打开说一句时说（`chProact`），今天页有一行 `vChatLine`，圆按钮上一个小黄点（`syncChDot`）。也可以说"排今天 / 早上好"和"复盘"。设置里还有"打开 Belay 先到说一句"（`chHome`，默认关）。
- 流程 = `CHT.flow = {kind, steps, i}`，`flowNext(pre)` 往下走、跳过返回 null 的步。问题用 `fAsk(txt, fn, opts)`：带"跳过"按钮，下一句话交给 `fn`（"跳过 / 下一个"跳过，"先这样 / 结束"停，和按钮名字一样就等于点按钮）；按钮用 `fOpt` 包一层，过时的按钮点了只回"这一步已经过去了"。答完用 `fAck(结果)` 把"✓ …"和下一问拼成一条。
  - 早上 `chAmSteps`：今天的日程、排好的事、打工 → 昨天没做完的必做（挪到今天）→ 可能要做的打工（都加上 / 只加某个）→ 今天必做（空的就问，说几件用逗号隔开）→ 一句怎么排、怎么开始。
  - 晚上 `chPmSteps`：今天学了多久、必做完成几件、打工赚了多少 → 没做完的任务（最多 3 件：做完了 / 做了一部分 → 问做了多少，`chProgApply` / 没做）→ 没记录的时间（≥20 分钟，最长的 3 段：说在做什么，认不出就选类别）→ 精力心情专注打分（"4 3 5"）→ 轮换的一个问题（学到 / 开心 / 分心时刻 / 明天改一件事，答过的不问）→ 明天必做（可以把没做完的挪过去）→ 标成复盘完了，给日报和复制按钮。
- 纯规则、不联网。`chRun` 按顺序试：撤销 → "要做…其中…" → 必做/想做 → 任务 → 新项目 → 这周/每周 → 记账 → 时间段补记 → 固定流程（起床/洗漱/睡觉，睡觉会停番茄钟）→ 休息/停 → 开始番茄钟。看不准就回一排按钮（`opts`），不猜。
- 每次执行前 `chSnap` 存快照（天、任务、项目、设置、账本、计时），"撤销"就整份放回去；"改" = 撤销 + 把原句放回输入框。
- `chMatch` 找名字：完全一样 > 句子里有 > 名字里有 > 按顺序缩写（数分 → 数学分析）；都没有再看 `CH_SYN`（午饭 → 吃饭、跑步 → 运动）。
- 番茄钟控制在 `chTimer`：停 = 和番茄钟页的"停止"（`tr-stop`）一样用 `stopAll(true)`（记下时长，回来问中间做了什么）；"继续 / 休息好了" = `resumePrev`，没在计时就接着今天最后一段；"知道了" = 关铃；"换成 X" = 开始 X。睡觉打卡停番茄钟用 `stopAll()`（不问）。
- 加新句式：在 `chRun` 里按顺序插一条，返回 `{txt, undo, link, opts}`；记得先 `chSnap` 再改数据。
- 口语和听写错字：`chClean` 先去掉嗯、额、那个、就是说这类口头语和"我我我"这种重复（不用正则后看断言，旧 iPad Safari 不认），再按 `S.settings.chFix`（{听错的说法: 对的名字}）改字。认不出的名字 `chAskName` 列几个像的（打工项目、今天的任务、小类）让人点一次，点了就记进 `chFix`，下次不问。没装拼音库（同音字表），靠这个学。
- 一串事（`chItemParse` → `chItems`）："10分钟洗碗，30分钟打扫房间，10分钟洗车"，按逗号、然后、还有、再…分开，至少一项有时长才算。名字按 `chResolve` 认：打工项目 `chJobOf`（字都在也算，"碗洗好了"）> 没做完的任务 `chTaskOf` > 工厂 / 小类。有"做了 / 刚才 / 洗好了"（`CH_PAST`）= 补记 `chFill`：从现在（或正在计时那段的开头）往前填今天没记的空档，打工项目顺便打勾；说了几点开始就从那儿接着放。有"要 / 待会 / 先"（`CH_FUT`）或什么都没说 = 往后排 `chPlan`。两种都有就问。只有一项又什么都没说，问"现在开始 / 排到后面 / 补记刚做的"。
- 排的事存在那天 `d.plan = [{id,n,s,e,a,lab,tid,fac,iid,st,r}]`（`st`：'' / 'on' 开始了 / 'skip' 不做了 / 'done' 到点前已经做完）。从下一个整 5 分钟（或开工时间，如果全是打工项目）开始排，绕开日程和别的排的事。`planTick`（跟 `jobTick` 一起每 5 秒）到点 `schNote` + 说一句里一条带按钮的消息 + 今天页顶上卡片 `vPlanAsk`（开始计时 / 推迟 10 分钟 / 不做了，不自动计时）。今天页一行"接下来"`vPlanLine`；时间轴右边日程那一栏画虚线块 `tlPlanCol`。
- 打工打勾 `chJobDone`（"洗碗做完了""倒垃圾和洗车都做完了"）和任务进度 `chProg`（"读书读了1页""数分第三章做完了""写论文写完了引言"，"读书读完了" = 打勾）放在番茄钟控制前面，不然"做完了"会被当成停止。"今天打工有什么" = `chJobList`（带猜的项目的按钮）。"开始洗碗"认得打工项目（小类用打工那一类，名字当标签）。
- "日报" = `chReport`（文字 + 复制按钮），和复盘页的"复制今天的日报"一样用 `dayText(k)`（中英两版）+ `copyOut`（复制不了就弹出一个框让长按全选）。

## 做饭

- 独立一栏，页面 id 是 `cook`（在 `OPT_TABS` 里）。以前在打工页的"做饭"小页已经删掉，打工的"做晚饭"链接用 `go-cook` 跳过来。
- 文档 `kitchen`：`dishes = [{id,name,flav:[{id,n,ing:[],how,note}],log:[{d,f}],made0,t}]`、`shop`。旧格式（`ing`、`made`）在 `normKitchen()` 里升级成一个默认口味。做过几次 = `made0 + log.length`。
- 每天想做的菜在 `d-日期.dishes = [{id,name,f,m,done}]`，`m` 是哪一顿（b 早饭 / l 中饭 / d 晚饭，旧的没有 m 算晚饭）。打勾"做好了"往 `log` 里加一条。
- 打工项目的 `meal` 关联做饭页的哪一顿（空字符串 = 不关联；没设过就按名字猜，见 `jobMeal()`），打工页上显示那一顿要做什么。
- "对一下冰箱"只是这一次的确认（`S.ui.fc`），不记库存；缺的进购物清单，现场加的食材会记进菜谱。不存照片（备份不方便）。

## iPad 上的输入框（重要）

- 金额这类输入用 `type="text" inputmode="decimal"`，不用 `type="number"`。
- 会保存的文字框用 `data-ch`（离开时才存），不要每敲一个字就存：iPad 开着键盘时页面上一有变动（比如右上角"保存中…"），Safari 会把页面滚到最底。
- **定时运行的代码（`ptick` 每 0.25 秒、`tick` 每秒）只在值变了时才写页面**（body 的 data-*、标题）。以前每秒改写 24 次，iPad 开着键盘时所有输入框打字都会让页面跳到底。`body` 上不要放 `overflow-x`（放在 `.wrap` 上）。
- **iPad Safari 没有滚动锚定**：屏幕上面的东西变高变矮，页面不会自己拉回来。所以 `render()` 包了一层：重画前 `ancGrab()` 记住屏幕顶上第一块认得出来的东西（有 id / data-act / data-ch / 标题），重画完 `ancPut()` 把它放回原位（滚到最顶、换页、星系页不管）。真正的重画在 `render0()`，别直接调它。要在 render 以外大改页面高度时，也用 `ancGrab/ancPut` 包起来。
- 提示条 `.flash` 是浮在页面上面的（position:fixed），不占位置；别把它改回放在页面里，出现和消失都会推动整页。
- 输入框字号不能小于 16px（否则 iPad 点进去会自动放大）；viewport 也加了 `maximum-scale=1` 兜底。
- 测试：用 Edge 测时要加 `*{overflow-anchor:none!important}` 才像 iPad；会话 scratchpad 里的 `pw/jump.js` 会在每页顶部、中间、底部把看得到的按钮都点一遍，量按钮和屏幕中间内容移动了多少。
- `change` 处理里不要 `render()`：点按钮时先触发 change，重画会把按钮换掉，那一下点击就丢了。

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
