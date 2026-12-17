# dsh-ui-tweaks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把隐藏悬停归档按钮与隐藏侧栏“更多”按钮收拢进 `dsh-toolkit` 的内部子包 `dsh-ui-tweaks`，并提供一级侧栏「UI 优化」控制面板。

**Architecture:** 新子包同时提供 Host（两个 `.volatile()` 布尔配置字段）与 Client（控制面板 + 两个功能）。Client 通过 `sidebar.panellist` 与 `main` 注册面板，通过 `configForms` 读写配置；功能由同步配置引用驱动，隐藏归档按钮走 slot 动态注册/注销，隐藏“更多”按钮走根节点属性 + CSS。pinned-sessions 仅移除 `hideMore`，套件根改为依赖新子包。

**Tech Stack:** Node 22+ / ESM、`node:test`、schemastery、Cordis DSH Client 插件（`window.__ModuleLoader__.load`）、React `createElement`、DSH `slots` / `locale` / `configForms`。

**Spec:** `docs/superpowers/specs/2026-12-17-dsh-ui-tweaks.md`

## Global Constraints

- 新子包目录 `packages/dsh-ui-tweaks`，npm 包名 `@leo.zheng/dsh-ui-tweaks`（裸名已被占用），不设置 `dsh.bundle`。
- 行 id `toolkit-ui-tweaks`；面板 id / main key `dsh-ui-tweaks`；显示名「UI 优化」/ "UI tweaks"。
- 默认值：`hideHoverArchive = true`、`hideMore = false`。
- 不在本任务触碰 git push / tag / npm publish。
- 所有新增注释与文档使用英文或项目现有中文 README 风格；代码注释英文。

## Review Focus

- 关闭 `hideHoverArchive` 后内侧归档按钮必须真的回来（不能只让空组件返回非空或保留遮蔽）。
- 配置尚未 `ready` / 只读 / `unavailable` 时点击开关不得写入，且界面给出状态。
- 写入返回 `false` 或抛错时开关不得改变，必须出现 `role="alert"`。
- 关闭/卸载插件后根节点 `data-dsh-ui-tweaks-hide-more` 必须移除，样式标签必须移除。
- `ctx.configForms.get` 的 namespace 必须是 `toolkit-ui-tweaks`，与 toolkit patch 行 id 一致。

---

### Task 1: 新建 `packages/dsh-ui-tweaks` 子包与控制面板

**Files:**
- Create: `packages/dsh-ui-tweaks/{package.json,index.js,config.js,client.js,icon.svg,README.md,LICENSE}`
- Create: `packages/dsh-ui-tweaks/locale/{zh,en}.json`
- Create: `packages/dsh-ui-tweaks/test/client.test.js`
- Delete: `packages/dsh-toolkit-hide-hover-archive/`（用 `git mv` 重命名目录后重写内容）

**Interfaces:**
- Host `config.js`: `DEFAULT_CONFIG = { hideHoverArchive: true, hideMore: false }`，`defineConfig(z)` 返回两个 `.default(...).volatile().description(...)` 布尔字段的 `z.object`。
- Client `factory(require)` 返回 `{ inject: ['slots','locale','configForms'], apply(ctx, config), internals: { NS, PANEL_ID, CONFIG_NAMESPACE, HIDE_MORE_ATTR, FEATURES, featureEnabled, applyHideMore, UiTweaksPanelPage } }`。
- `apply` 注册 locale/style，调用每个 feature 的 `setup(ctx, booleanRef)`，`const form = ctx.configForms.get('toolkit-ui-tweaks')`，注册 `sidebar.panellist`（id `dsh-ui-tweaks`, order 30, label `() => t('panel.title')`, locale `NS`）与 `main`（key `dsh-ui-tweaks`, hooks `{ configForm: form }`, `setFeature(field,value) => form.set(field,value)`）。
- `FEATURES` 两项：`hideHoverArchive`（默认 true，`sidebar.workspaces.session.row.action` 注册 `id:'archive', order:100, priority:-1` 空组件；订阅 ref 动态 dispose/register）、`hideMore`（默认 false，`applyHideMore(document, enabled)` 切换 `data-dsh-ui-tweaks-hide-more` 根属性）。

- [x] **Step 1: 重命名目录并写清单/配置/Host 文件**
  - `git mv packages/dsh-toolkit-hide-hover-archive packages/dsh-ui-tweaks`
  - `package.json`：name `@leo.zheng/dsh-ui-tweaks`、version `0.1.0`、type module、exports `.`→index.js / `./client`→client.js / locale / icon、files 含 `index.js, config.js, client.js, locale/*.json, icon.svg, README.md, LICENSE`、`dsh.client = { platform:'web', immediately:true, inject:['@deepseek-ai/dsh-client-locale','@deepseek-ai/dsh-client-ui-layout','@deepseek-ai/dsh-client-ui-sidebar','@deepseek-ai/dsh-client-ui-settings','@deepseek-ai/dsh-client-ui-workspace'] }`、无 `dsh.bundle`。
  - `config.js` 实现 `DEFAULT_CONFIG` 与 `defineConfig(z)`；`index.js` 仿 pinned 的 schemastery 解析回退，`export const Config = defineConfig(z)`，空 `apply`。
  - `locale/zh.json` title `UI 优化`，`locale/en.json` title `UI tweaks`，description 说明两个功能和侧栏控制面板。
  - `icon.svg` 36×36 圆角底 + 三组滑块线条（沿用 `#EEF2F7` / `#4F7EA8` / `#8CA8C0` 色板）。

- [x] **Step 2: 写失败测试 `test/client.test.js`（先建骨架后跑 npm test 确认红）**
  - 用 vm + 假 `window.__ModuleLoader__`、假 `document`（含 `documentElement` 属性表、`head`、`createElement` 样式节点）加载模块。
  - 测试清单断言与 Host 默认值测试（fake `z` 捕获 `default/volatile/description`）。
  - 测试 `apply` 的注入集合、namespace `toolkit-ui-tweaks`、`panellist`/`main` 选项、locale 中英 key 集合相同、style 含 `[data-dsh-ui-tweaks-hide-more] [data-sidebar-scrollport] nav button[aria-haspopup="menu"]` 规则。
  - 用可变 ref mock（`get/getSnapshot/subscribe` + 手动 notify）测试：`hideHoverArchive` 默认注册阴影；置 false 调用 disposer 并停用；再置 true 重新注册；`hideMore` 初始无根属性、置 true 有属性、置 false 移除、清理后移除。
  - 直接调用 `UiTweaksPanelPage`（fake React `useState/createElement`，fake `useConfigForm` 返回 state）测试：ready 状态渲染 3 个统计值（2 / 1 / 1）、2 个 switch 的 `aria-checked` 对应 `true/false`；click 触发 `setFeature('hideMore', true)`，接受后新快照下 switch 变 true；loading/unavailable/readonly 时 switch disabled 且不调用；`setFeature` resolve false 和 reject 时显示 `role=alert` 且原值保持。

- [x] **Step 3: 实现 `client.js` 使测试转绿**
  - 字典 zh/en 覆盖 `panel.title/subtitle`、`overview.available/enabled/disabled`、`section.features/count`、`group.sessions/sidebar`、`status.loading/readonly/unavailable/synced/enabled/disabled`、`toggle.aria`、`save.failed`、`footer.note`、两个功能的 title/description。
  - 组件：`UiTweaksPanelIcon({size})`（滑块 svg）、`HideHoverArchiveIcon`、`HideMoreIcon`、`UiTweaksPanelPage({t,useConfigForm,setFeature})`；状态徽标用 `data-state`（loading/unavailable/readonly/ready），错误 `role=alert`，开关 `role=switch` + `aria-checked` + `aria-label`。
  - `booleanRef(source, fallback)` 兼容 SyncedConfigRef/布尔/缺失；`featureEnabled(feature,state)` 在 ready 且布尔值时用配置值，否则回退 `defaultEnabled`。
  - `apply` 顺序：`ctx.locale.register` effect → 计算 `t` → style effect（移除旧同名 style）→ 遍历 `FEATURES` 安装 effect → `form = ctx.configForms.get(CONFIG_NAMESPACE)` → `sidebar.panellist` 与 `main` 注入注册。main 的 `inject` 使用 `hooks: { configForm: form }`。

- [x] **Step 4: 写双语 README（说明内部子包、安装 `@leo.zheng/dsh-toolkit`、控制面板、两个开关及默认值、后续扩展点）**
- [x] **Step 5: 运行 `node --check packages/dsh-ui-tweaks/client.js && npm test`，期望全部通过**
- [x] **Step 6: Commit** `feat: add dsh-ui-tweaks panel and feature toggles`

### Task 2: 从 pinned-sessions 移除 `hideMore`

**Files:**
- Modify: `packages/dsh-toolkit-pinned-sessions/{index.js,client.js,package.json,README.md,locale/en.json,locale/zh.json}`
- Modify: `packages/dsh-toolkit-pinned-sessions/test/client.test.js`

**Interfaces:**
- pinned `index.js` 不再导出 `Config`，只导出空 `apply()`。
- pinned `client.js` 的 `apply(ctx)` 仅注入 `sidebar.footer.action`，`PinnedSessionsController` 不再接收 `useHideMore`。

- [x] **Step 1: 改测试（先删 hideMore 相关期望）**
  - 将“apply registers the controller and row config page...”改为只断言 `injections=['sidebar.footer.action']`、1 个 registration、footer id/locale、`injected.openSession/unpinSession`、locale key 对称。
  - deferred 测试改为只延迟 1 个 callback。
  - 删除：fallback hideMore ref、`applyHideMore`、`ensureHost` 不变仍保留测试、hideMore 配置页 summary/switch/disabled/refused 测试。删除因此不再使用的 `makeHookReact/findNode`（若无其他引用）。
- [x] **Step 2: 运行 `node --test packages/dsh-toolkit-pinned-sessions/test/client.test.js` 观察相关失败**
- [x] **Step 3: 修改 `client.js`**
  - 删除常量 `CONFIG_KEY`、`MORE_SELECTOR`、`HIDDEN_MORE_ATTR`；删除字典 `config.*` 四项；删除 STYLE 中 `${HIDDEN_MORE_ATTR_SELECTOR()}` 到 `.dsh-ps-config-error` 的整块；删除 `HIDDEN_MORE_ATTR_SELECTOR`、`applyHideMore`、`PluginConfigPage`。
  - `PinnedSessionsController` 去掉 `useHideMore` 形参与 `hideMore`；保留 host 挂载 effect 但只调用 `ensureHost` 和观察器，移除 `applyHideMore` 两处调用；依赖数组去掉 `hideMore`（保留 `[host, wide]`？— no, still included from creation, replace with `[host, wide]`）。
  - `apply(ctx)` 去掉 `hideMoreRef`、footer inject 的 `hooks` 字段、`plugins.row.config` 注册；返回的 `internals` 去掉对应导出。
- [x] **Step 4: 修改 `index.js` 为仅注释 + 空 `apply()`；`package.json` version `0.1.2`；locale meta 描述与 README 去掉隐藏“更多”配置说明（可在 README 顶部或功能列表说明该能力已移至 {@link dsh-ui-tweaks}）**
- [x] **Step 5: `node --check ... && npm test` 全部通过；错误用例检查没有残留 `hideMore/applyHideMore/CONFIG_KEY` 引用**
- [x] **Step 6: Commit** `refactor: move hide-more setting out of pinned sessions`

### Task 3: 套件根、CI/文档同步

**Files:**
- Modify: `package.json`, `cordis.patch.yml`, `README.md`, `test/toolkit.test.js`, `scripts/validate-release.mjs`, `.github/workflows/publish.yml`

- [x] **Step 1: 根 `package.json` version → `0.2.0`，description 改为三个功能（pinned / UI tweaks / opencode）；dependencies 改为 `dsh-toolkit-pinned-sessions:"0.1.2"`、`@leo.zheng/dsh-ui-tweaks:"0.1.0"`、`dsh-toolkit-opencode-go-header:"0.1.0"`；`cordis.patch.yml` 第二行改 `id: toolkit-ui-tweaks` / `name: '@leo.zheng/dsh-ui-tweaks'`。**
- [x] **Step 2: 更新 `test/toolkit.test.js` FEATURES 列表（pkg `@leo.zheng/dsh-ui-tweaks`、dir `packages/dsh-ui-tweaks`、row `toolkit-ui-tweaks`），保留版本锁定与 patch 行数断言；`scripts/validate-release.mjs` 用 `{dir,name}` 数组并校验依赖精确版本；workflow 目录列表换新目录；deprecate 步骤追加 `dsh-toolkit-hide-hover-archive`。**
- [x] **Step 3: 更新根 README 中英表格、迁移说明、目录结构与开发发布说明（新子包与面板、移除旧的独立 hide-hover 包、依赖 pinned 0.1.2 不再有 hideMore）。**
- [x] **Step 4: `node scripts/validate-release.mjs v0.2.0` 与 `npm test` 通过；`git status` 检查。**
- [x] **Step 5: Commit** `docs: document UI tweaks and prepare toolkit 0.2.0`

### Task 4: 本地 DSH 验收

- [x] 备份 `~/.dsh/profiles/desktop/{package.json,pnpm-workspace.yaml,pnpm-lock.yaml}` 到 `/tmp`。
- [x] 用 `npm pack` 打包根与子包，临时安装到 desktop profile（必要时用 pnpm overrides 把新版本子包指向本地目录），让 `@leo.zheng/dsh-toolkit@0.2.0` 生效。
- [x] 插件页应出现 `UI 优化` 组件行（`toolkit-ui-tweaks`）、三条功能运行中；侧栏出现「UI 优化」入口（order 30 在上下文洞察之后、更多之前）。
- [x] 打开面板：2 个统计正确；切换 `hideMore` 后 More 按钮消失、刷新/重新打开保持；切换 `hideHoverArchive` 后悬停归档按钮消失/恢复；关闭再开启行能恢复全部。
- [x] 验证后把 profile 还原（删除临时 overrides/file 依赖，恢复 npm `@leo.zheng/dsh-toolkit@0.1.1` 或按用户决定保留），记录验证限制。
