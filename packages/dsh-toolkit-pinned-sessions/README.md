# dsh-toolkit-pinned-sessions

中文 | [English](#english)

`@leo.zheng/dsh-toolkit` 套件中的置顶会话功能。请安装 `@leo.zheng/dsh-toolkit`；本包作为套件的 `toolkit-pinned-sessions` 行随套件安装。

## 功能

- 汇总所有工作区的置顶会话；工作区折叠后仍然可见。
- 标题行可折叠、展开，状态保存在 `localStorage`，默认展开；没有置顶会话时不显示。
- 按 `updatedAt` 降序排列，即最近一次用户提示或 steer 的时间（与侧栏“最近更新”一致），不受视图“手动排序”的影响。
- 行首缩进与工作区会话行一致（16px 单元 + 6px 间距），并显示会话主状态：运行中（含子代理运行中）为 loading 环，等待处理为警告点，未读完成为成功点，失败为错误点；空闲时留空。
- 点击行打开会话；悬停或聚焦行时出现取消置顶按钮；当前会话高亮。置顶会话仍保留在原工作区分组中。
- 从置顶栏点击会话时，若所属工作区处于折叠状态，会自动展开该工作区并平滑滚动到该会话行（开启“减少动态效果”时改为即时定位）。按工作区树分组时会先展开祖先工作区；若会话行还被工作区的“展开其余 N 个会话”折叠，会自动点开它直到会话行出现。平铺、搜索、仅显示已归档等没有工作区标题的场景会跳过。
- 按工作区、按工作区树和平铺视图都会显示；搜索时也保留。

## 配置：隐藏“更多”

在 **Plugins → 置顶会话栏 → 配置** 中打开“隐藏‘更多’按钮”（默认关闭）。

打开后隐藏侧栏导航的“更多”按钮，其菜单里的“浏览更多插件”和“创建你的插件”也会一并不可用。配置保存在 profile 的插件行 `config.hideMore`，浏览器即时同步。

## 安装

- 在 DSH 的 **Plugins → Add plugin** 中填写 `@leo.zheng/dsh-toolkit`；
- 安装后，在 **Plugins → DSH 工具集** 中可单独启用/停用 `toolkit-pinned-sessions` 行。

## 兼容性

针对 DSH 0.3.0-rc.2 Desktop。当前 DSH 在面板导航与工作区之间没有可注册的 slot，所以插件把顶栏渲染到侧栏滚动区的工作区浏览器锚点之前，并隐藏“更多”触发按钮；这些依赖内部 DOM 结构，DSH 升级后可能需要同步调整。卸载或禁用插件会恢复原侧栏。

许可证：MIT

---

<a id="english"></a>
## English

The pinned-sessions feature of `@leo.zheng/dsh-toolkit`. Install `@leo.zheng/dsh-toolkit`; this module ships as the bundle's `toolkit-pinned-sessions` row.

### Features

- Gathers pinned sessions from all workspaces and keeps them visible when their workspace is collapsed.
- The header row collapses and expands the bar; the state is saved in `localStorage` and defaults to expanded. The bar is hidden when there are no pinned sessions.
- Rows are ordered by `updatedAt` descending — the time of the latest user prompt or steer, the same time the sidebar's “Last updated” ordering uses. The view's “Manual” ordering does not affect the bar.
- Rows use the same leading indent as workspace session rows (a 16px cell plus a 6px gap) and show the session's primary status: a loading ring while running (including a running subagent), a warning dot while waiting for interaction, a success dot for an unread completion, an error dot for a failure, and an empty cell while idle.
- Click a row to open the session. Hover or focus a row to reveal its unpin button. The current session is highlighted. Pinned sessions remain in their original workspace groups.
- Clicking a topbar row also expands its workspace in the list below when that workspace is collapsed, then smoothly scrolls the session row into view (instant when reduced motion is requested). In Workspace tree grouping, collapsed ancestor workspaces are expanded first. If the session is still folded behind the group's “Show more” control, that control is clicked until the session row appears. Flat, search, and archived-only views without a matching workspace heading are skipped.
- The bar appears in the Workspace, Workspace tree, and In one list grouping modes and stays visible while searching.

### Configuration: hide “More”

Open **Plugins → Pinned sessions bar → Configure** and turn on **Hide the “More” button** (off by default).

This hides the sidebar's “More” button; its “Browse more plugins” and “Create your plugin” actions also become unavailable. The value is saved as `config.hideMore` on the plugin row in the profile and synced to the browser immediately.

### Install

- In DSH, open **Plugins → Add plugin** and enter `@leo.zheng/dsh-toolkit`.
- After installation, enable or disable the `toolkit-pinned-sessions` row in **Plugins → DSH toolkit**.

### Compatibility

Built for DSH 0.3.0-rc.2 Desktop. DSH currently exposes no slot between the panel navigation and the Workspace section, so the plugin renders the bar inside the sidebar scroll area before the Workspace browser anchor and hides the “More” trigger button. Those depend on internal DOM structure and may need adjustment after a DSH upgrade. Disabling or uninstalling the plugin restores the original sidebar.

License: MIT
