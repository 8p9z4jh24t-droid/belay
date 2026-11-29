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

## 测试

- 抽出 `<script>` 跑 `node --check`。
- Playwright（Windows 上用 Edge，channel `msedge`）：iPad 竖屏 820 宽、横屏 1180 宽都不能横向溢出，控制台没有报错。
- service worker 只在 http(s) 下工作，测离线和更新要用本地服务器。

## 和用户合作

用户是编程初学者：先问再做（给选项），第一次遇到新概念时解释，改完说清楚改了什么。
