# dsh-ui-tweaks 子包与控制面板设计

日期：2026-12-17
状态：已确认（内部子包形态、名称、默认值）

## 目标

把「隐藏会话行悬停归档按钮」和「隐藏侧栏“更多”按钮」两个界面调整从现有子包中收拢为
`dsh-toolkit` 的一个内部子包，并提供一个类似 `dsh-context` 的完整中央栏控制面板，
作为以后继续添加 UI 优化功能的统一入口。

## 已确认的决策

- 分发形态：`dsh-toolkit` 的内部子包，由 toolkit 的 `cordis.patch.yml` 插入一行，不单独做 bundle。
- 目录：`packages/dsh-ui-tweaks`
- npm 包名：`@leo.zheng/dsh-ui-tweaks`（裸名 `dsh-ui-tweaks` 已被 npm 上其他包占用）
- 行 id：`toolkit-ui-tweaks`；显示名：**UI 优化** / **UI tweaks**
- 默认值：`hideHoverArchive = true`，`hideMore = false`，`goalTooltip = true`（增补功能）
- 控制面板是唯一配置入口，不再为这个子包注册 `plugins.row.config` 配置页

## 包结构

```text
packages/dsh-ui-tweaks/
  index.js          Host 半：声明 Config，apply 为空
  config.js         defineConfig(z) 与 DEFAULT_CONFIG
  client.js         Client 半：面板与各界面调整功能的安装逻辑
  locale/{zh,en}.json   插件页卡片与面板文字的本地化标题
  icon.svg          插件页图标
  test/client.test.js
  README.md
```

替换掉原来的 `packages/dsh-toolkit-hide-hover-archive`。

## Host 配置

`config.js` 导出：

```js
DEFAULT_CONFIG = { hideHoverArchive: true, hideMore: false, goalTooltip: true }
defineConfig(z) => z.object({
  hideHoverArchive: z.boolean().default(true).volatile(),
  hideMore: z.boolean().default(false).volatile(),
  goalTooltip: z.boolean().default(true).volatile(),
})
```

`index.js` 复用 `dsh-toolkit-pinned-sessions` 的 schemastery 解析回退写法，然后
`export const Config = defineConfig(z)`。`.volatile()` 让 `dsh-settings` 暴露这些字段并把值同步到 Client。
插件行 id `toolkit-ui-tweaks` 同时也是 settings namespace。

## Client 结构

### 功能注册表

`FEATURES` 数组是面板与运行逻辑的单一数据源，每项包含：

- `id`：对应 Host Config 的布尔字段名
- `groupKey` / `titleKey` / `descriptionKey`：面板文案 key
- `defaultEnabled`：配置尚未到达时的回退值
- `icon`：面板图标组件
- `setup(ctx, enabledRef)`：按配置值安装/撤销该功能

以后新增功能：加一个 Host 布尔字段、一个 `FEATURES` 项和对应的 `setup`，面板自动渲染。

`booleanRef(source, fallback)` 兼容 `SyncedConfigRef` 的 `get()` 与普通布尔值；`subscribe` 在值变化时刷新。

### 隐藏悬停归档按钮

- `sidebar.workspaces.session.row.action` 中注册 `id: 'archive'`、`order: 100`、`priority: -1` 的
  空组件遮蔽内置按钮。
- 启用时调用 `ctx.slots.inject` + `ctx.slots.register` 拿到 disposer；关闭时调用 disposer 恢复内置按钮。
- 由 `enabledRef` 订阅驱动；插件卸载/停用时最终 disposer 会清理注册与订阅。
- 默认开启。

### 隐藏“更多”按钮

- 不再依赖 pinned 包或它的 DOM 观察器。
- 启用时给 `document.documentElement` 设置 `data-dsh-ui-tweaks-hide-more` 属性，关闭/清理时移除。
- CSS：
  `[data-dsh-ui-tweaks-hide-more] [data-sidebar-scrollport] nav button[aria-haspopup="menu"] { display: none !important; }`
- 侧栏收起时 `data-sidebar-scrollport` 属性不存在，规则自然不生效，保持原有「展开态隐藏」行为。
- 侧栏只有一个 `nav`（面板列表），因此不会误伤工作区视图选项菜单；重渲染后属性仍在根节点，无需 DOM 观察器。
- 默认关闭。

### 控制面板

- 侧栏入口：`sidebar.panellist`，`id: 'dsh-ui-tweaks'`、`order: 30`、`locale: NS`、
  `label: () => t('panel.title')`，组件为自绘滑块图标。
- 主页面：`main`，`key: 'dsh-ui-tweaks'`，与入口 id 相同。
- 注入 `hooks: { configForm: form }` 与 `setFeature(field, value) => form.set(field, value)`；
  `form = ctx.configForms.get('toolkit-ui-tweaks')`。
- 视觉：完整中央栏滚动页，标题 + 副标题 + 状态徽标；三张统计卡（可用功能 / 已启用 / 已关闭）；
  功能卡片网格（图标、标题、分组、说明、状态点 + 文字、开关）；底部说明。
- 主题：使用 `--dsw-alias-*`、`--dsw-radius-*`、`--dsw-focus-ring-*` 等现有变量并提供回退色；
  支持 reduce-motion；窄宽度下单列。
- 交互：
  - `button role="switch" aria-checked`，`aria-label` 为本地化切换名称；键盘可操作。
  - 配置未就绪、只读或写入中时禁用开关；状态徽标显示加载/不可用/只读/已同步。
  - 写入使用 `ConfigForm.set`，接受后 form 快照更新驱动界面；失败显示 `role="alert"` 并保持原值。
- i18n：`ctx.locale.register(NS, { zh, en })`，`const t = ctx.locale.bind(NS)`；中英字典 key 集合一致。

## 增补：目标文本悬停提示（`goalTooltip`）

- Host `goalTooltip` 布尔字段默认开启；Client `FEATURES` 新增同 id 项，分组 `group.goal`，面板自动出现卡片与开关。
- 目标来自 DSH 内置 `dsh-client-ui-goal` 的 `GoalBar`：根节点 `data-goal-bar`，目标文本是 row 内第二个
  非 SVG、非 `role="alert"` 的直接子 `span`。该组件没有可供目标文本使用的 slot，因此在 `dsh-ui-tweaks` 中
  用 DOM 增强实现，不修改 React 树，也不依赖 CSS 模块类名。
- 截断判定：`objective.clientWidth > 0 && objective.scrollWidth > objective.clientWidth + 1`。
  只有截断时才给目标 `tabindex="0"` 并在悬停 500ms 后显示完整内容；短文本不触发。
- 浮层：body 级 portal `.dsh-uit-goal-tip`，使用 `--dsw-alias-hovercard-bg` / `--dsw-alias-hovercard-label-primary`
  / `--dsw-radius-lg` / `--dsw-shadow-lv3` 的深色卡片样式，宽度上限 `min(420px, 100vw - 24px)`，
  `pre-wrap` 换行，最高 `calc(100vh - 24px)` 并可在浮层内滚动；优先放在目标下方，下方空间不足翻到上方，
  左右与上下边距各 12px，间距 8px。
- 交互：`document` 事件委托处理 `pointerover` / `pointerout` / `pointermove` / `focusin` / `focusout` /
  `keydown` / `scroll`，`window` 处理 `resize` 与 `blur`；离开目标有 500ms 宽限，且浮层显示期间用指针坐标
  判断是否已移入卡片，从而允许指针移入浮层查看滚动内容；移出浮层收起；Esc、页面滚动、窗口失焦收起。
  编辑状态没有完整目标 span，不触发。
- 生命周期：初始扫描，`MutationObserver` 监听 body 的 `childList` 子树以发现新增目标栏，窗口 resize 重扫；
  变化时同步截断状态对应的 `tabindex` 和标记 `data-dsh-ui-tweaks-goal-focusable`。
  功能关闭或卸载时移除全部监听、observer、焦点标记与浮层；重新开启重新安装。

## pinned-sessions 清理

- `index.js` 去掉 `Config`、schemastery 导入，只保留空的 `apply()`。
- `client.js` 去掉 `hideMore` 相关：`CONFIG_KEY`、`MORE_SELECTOR`、`HIDDEN_MORE_ATTR`、
  `applyHideMore`、`PluginConfigPage`、相关 CSS 与文案、`plugins.row.config` 注册、
  `apply(ctx, config)` 中的 `hideMoreRef` 与 controller 的 `useHideMore` 接入。
- 保留 `ensureHost` 及 host 挂载的 MutationObserver；原 effect 中仅删去 `applyHideMore` 调用。
- 更新测试、README、locale 元数据；版本升到 `0.1.2`。

## toolkit 根、文档与发布

- 根 `package.json` 版本升到 `0.2.0`；依赖改为 pinned `0.1.2`、`@leo.zheng/dsh-ui-tweaks` `0.1.0`、
  opencode `0.1.0`。
- `cordis.patch.yml` 行从 `toolkit-hide-hover-archive` 换成 `toolkit-ui-tweaks`。
- 根 README、测试、`scripts/validate-release.mjs`、`.github/workflows/publish.yml` 同步；
  发布流程对 `dsh-toolkit-hide-hover-archive` 追加 `npm deprecate`。
- 本次不创建 tag、不推送、不发布 npm，等待用户决定发布时机。

## 验证

- 根目录 `npm test` 全部通过（新增子包测试覆盖：清单/Config 默认值、slot 动态注册注销、hideMore 根属性、
  面板概览与开关、写入成功/失败/禁用态、清理恢复默认）。
- 本地 DSH profile 临时安装本次改动后验证：插件页出现 `UI 优化` 行，侧栏出现 `UI 优化` 入口并打开面板；
  两个开关切换即时生效且可持久化；禁用该行后悬停归档按钮和“更多”菜单恢复；验证后恢复 npm 版本或留待发布后更新。
- 增补 `goalTooltip` 后新增控制器测试：配置默认值、词典 key、目标定位与浮层定位、截断焦点同步、动态目标栏发现、
  500ms 悬停延迟与短文本不显示、离开收起、键盘聚焦、Esc、scroll 与切换清理；全量 `npm test` 通过。
