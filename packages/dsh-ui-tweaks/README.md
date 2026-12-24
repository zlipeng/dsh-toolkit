# dsh-ui-tweaks

中文 | [English](#english)

`@leo.zheng/dsh-toolkit` 套件中的 UI 优化子包：把若干界面调整收拢到一个带控制面板的功能包里，后续界面优化功能也放在这里。

请安装 `@leo.zheng/dsh-toolkit`；本包作为套件的 `toolkit-ui-tweaks` 行随套件安装，不作为独立 bundle 发布。

## 功能

在侧栏一级导航（与「插件」「自动化任务」「上下文洞察」同级）增加 **UI 优化** 入口，点击打开完整的中央栏控制面板。

| 开关 | 默认值 | 作用 |
| --- | --- | --- |
| 隐藏悬停归档按钮 | 开启 | 移除 Session 行悬停时显示的归档与取消归档快捷按钮；归档操作仍保留在行的 `...` 菜单中 |
| 隐藏“更多”按钮 | 关闭 | 隐藏侧栏导航中的“更多”按钮；其中的“浏览更多插件”和“创建你的插件”也会一并不可用 |
| 目标文本悬停提示 | 开启 | 当目标栏的目标文本被截断时，悬停或聚焦以深色悬浮卡片显示完整目标；短文本不触发 |

- 三个开关实时保存到当前 profile 的插件配置（`@leo.zheng/dsh-toolkit` 的 `toolkit-ui-tweaks` 行），并同步到所有窗口。
- 禁用「UI 优化」组件行或卸载套件会撤销全部调整：内置的悬停归档按钮恢复，侧栏的“更多”按钮恢复，目标文本提示浮层与键盘焦点标记被清理。
- 面板顶部显示配置同步状态，关闭或切换开关失败时给出提示并保持原值。
- 目标文本提示仅作用于非编辑状态下的目标栏，悬停 500ms 后显示；离开目标或浮层、失焦、按 Esc、滚动页面或窗口失焦时收起；极长目标在浮层内滚动查看。

## 控制面板

面板结构与 `dsh-context` 的上下文洞察页类似：标题栏 + 概览卡片（可用功能 / 已启用 / 已关闭）+ 功能卡片网格，每张卡片有图标、说明、状态和开关。

- 侧栏入口：`sidebar.panellist`，`id: 'dsh-ui-tweaks'`，`order: 30`
- 主页面：`main`，`key: 'dsh-ui-tweaks'`
- 配置读取/写入：`ctx.configForms.get('toolkit-ui-tweaks')`；运行时开关效果订阅同步过来的 Config 引用
- 配置字段：`hideHoverArchive`（默认 `true`）、`hideMore`（默认 `false`）、`goalTooltip`（默认 `true`），由 Host `Config` 的 `.volatile()` 字段声明

## 实现说明

- **隐藏悬停归档按钮**：启用时向 `sidebar.workspaces.session.row.action` 注册 `id: 'archive'`、`priority: -1` 的空组件遮蔽内置按钮；关闭时 dispose 该注册让内置按钮恢复。
- **隐藏“更多”按钮**：启用时在 `document.documentElement` 设置 `data-dsh-ui-tweaks-hide-more`，配合 CSS 隐藏 `[data-sidebar-scrollport] nav button[aria-haspopup="menu"]`；关闭时移除属性。不依赖 DOM 观察器，侧栏重渲染后依然生效。
- **目标文本悬停提示**：`GoalBar` 没有可注入的 slot，因此通过 `document` 事件委托定位 `[data-goal-bar]` 内的目标 span，不依赖 CSS 模块类名。仅当 `scrollWidth > clientWidth` 时，在目标下方或上方定位一个 body 级深色卡片（`--dsw-alias-hovercard-bg`、`--dsw-alias-hovercard-label-primary`、圆角与阴影）；截断时给目标 span 添加 `tabindex="0"` 支持键盘聚焦。关闭功能或卸载时移除监听、观察器、焦点标记与浮层。

## 后续增加功能

Client 的 `FEATURES` 数组同时驱动面板展示与运行时安装。新增一项界面调整时：

1. 在 Host `config.js` 的 `DEFAULT_CONFIG` 与 `defineConfig` 中加一个布尔字段与默认值；
2. 在 Client `FEATURES` 中加对应项（多语言标题/说明、图标、默认值、`setup(ctx, enabledRef)` 安装与清理逻辑）；
3. 补充测试并更新本文件的表格。

面板的统计、开关与保存状态会随 `FEATURES` 自动更新。

## 兼容性

针对 DSH 0.3.x 与 0.4.x Desktop。依赖：

- `dsh-client-ui-sidebar` 的 `sidebar.panellist` 与 `main` 插槽
- `dsh-client-ui-workspace` 的 `sidebar.workspaces.session.row.action` 插槽中内置的 `archive` 条目（`priority: 0`）
- 侧栏“更多”按钮位于 `[data-sidebar-scrollport] nav button[aria-haspopup="menu"]`
- `dsh-client-ui-goal` 的目标栏 DOM 结构（`[data-goal-bar]` 与内部 span 排列）；它属于 DSH 内部 DOM 约定，不是公开 slot
- `configForms` 服务读写插件配置（随 `dsh-client-ui-settings` 提供）

DSH 升级若改动这些内部结构，需要同步调整。

## 测试

```sh
npm test
```

许可证：MIT

---

<a id="english"></a>
## English

The UI tweaks subpackage of `@leo.zheng/dsh-toolkit`: it gathers interface adjustments into one feature package with a control panel, ready for future UI tweaks.

Install `@leo.zheng/dsh-toolkit`; this package ships as the toolkit's `toolkit-ui-tweaks` row and is not published as a standalone bundle.

### Features

A **UI tweaks** entry sits in the primary sidebar navigation beside Plugins, Automation tasks, and Context insights. It opens a full central-column control panel.

| Switch | Default | Effect |
| --- | --- | --- |
| Hide hover archive button | On | Removes the archive and unarchive quick buttons shown when hovering a Session row; archive actions stay in the row’s `...` menu |
| Hide More button | Off | Hides the sidebar navigation’s More button; its “Browse more plugins” and “Create your plugin” actions become unavailable as well |
| Goal text hover tooltip | On | When the goal bar truncates its objective, hover or focus it to read the full text in a dark tooltip card; short text does not trigger |

- All three switches save automatically to the current profile’s plugin configuration (the `toolkit-ui-tweaks` row of `@leo.zheng/dsh-toolkit`) and sync to every window.
- Disabling the UI tweaks component row or uninstalling the toolkit reverts every adjustment: the built-in hover archive button and the sidebar More button come back, and the goal tooltip portal and keyboard-focus markers are removed.
- The panel header shows the configuration sync status; a refused or failed write shows an alert and keeps the previous value.
- The goal tooltip only applies to the non-editing goal bar. It appears 500ms after hover, closes when leaving the objective or tooltip, on blur, Escape, page scroll, or window blur, and scrolls inside itself for very long objectives.

### Control panel

The layout mirrors the dsh-context Context insights page: a title bar, overview cards (Features / Enabled / Disabled), and a feature-card grid where each card carries an icon, description, status, and switch.

- Sidebar entry: `sidebar.panellist`, `id: 'dsh-ui-tweaks'`, `order: 30`
- Main page: `main`, `key: 'dsh-ui-tweaks'`
- Configuration reads/writes: `ctx.configForms.get('toolkit-ui-tweaks')`; runtime effects subscribe to the synced Config references
- Config fields: `hideHoverArchive` (default `true`), `hideMore` (default `false`), and `goalTooltip` (default `true`), declared as `.volatile()` fields in the Host `Config`

### How it works

- **Hide hover archive button**: while enabled, an empty component registered on `sidebar.workspaces.session.row.action` with `id: 'archive'` and `priority: -1` shadows the shipped button; disabling disposes that registration so the built-in button returns.
- **Hide More button**: while enabled, `data-dsh-ui-tweaks-hide-more` is set on `document.documentElement`; CSS hides `[data-sidebar-scrollport] nav button[aria-haspopup="menu"]`. Disabling removes the attribute. No DOM observer is needed, so sidebar re-renders keep the effect.
- **Goal text hover tooltip**: `GoalBar` exposes no injectable slot, so this decorates `[data-goal-bar]` through delegated `document` events and a body-portaled dark card (`--dsw-alias-hovercard-bg` / `--dsw-alias-hovercard-label-primary`, radius, shadow) without relying on CSS-module class names. It appears only when `scrollWidth > clientWidth`, marks truncated objectives with `tabindex="0"` for keyboard focus, and removes listeners, observer, focus markers, and portal when disabled or unloaded.

### Adding features later

The client `FEATURES` array drives both the panel and runtime installation. To add an interface adjustment:

1. Add a boolean field and default in the Host `config.js` (`DEFAULT_CONFIG` and `defineConfig`).
2. Add a `FEATURES` item in the client (localized title/description, icon, default, `setup(ctx, enabledRef)` install/cleanup).
3. Extend the tests and the table above.

The panel’s counts, switches, and save states update automatically from `FEATURES`.

### Compatibility

Built for DSH 0.3.x and 0.4.x Desktop. It relies on:

- the `sidebar.panellist` and `main` slots of `dsh-client-ui-sidebar`
- the shipped `archive` entry (`priority: 0`) in `sidebar.workspaces.session.row.action` from `dsh-client-ui-workspace`
- the sidebar More button at `[data-sidebar-scrollport] nav button[aria-haspopup="menu"]`
- the `dsh-client-ui-goal` goal-bar DOM (`[data-goal-bar]` and its inner span layout), which is an internal DOM contract rather than a public slot
- the `configForms` service (from `dsh-client-ui-settings`) for reading and writing plugin configuration

These internal structures may need adjustment after a DSH upgrade.

### Test

```sh
npm test
```

License: MIT
