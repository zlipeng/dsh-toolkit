# dsh-toolkit

[![npm version](https://img.shields.io/npm/v/@leo.zheng/dsh-toolkit.svg)](https://www.npmjs.com/package/@leo.zheng/dsh-toolkit) [![MIT license](https://img.shields.io/npm/l/@leo.zheng/dsh-toolkit.svg)](https://github.com/zlipeng/dsh-toolkit/blob/main/LICENSE)

中文 | [English](#english)

一个 DeepSeek Harness 插件套件：将跨工作区置顶会话栏、可开关的界面清理与目标全文悬停提示，以及 OpenCode Go 每会话请求头装进一个包。安装一次 `@leo.zheng/dsh-toolkit`，插件页会出现三条可分别启用或停用的功能行。

## 截图

![UI 优化控制面板：三个开关，隐藏悬停归档按钮与目标文本悬停提示开启，隐藏“更多”按钮关闭](https://raw.githubusercontent.com/zlipeng/dsh-toolkit/main/assets/screenshots/ui-tweaks-panel.png)

![置顶会话栏：跨工作区汇总三条置顶会话](https://raw.githubusercontent.com/zlipeng/dsh-toolkit/main/assets/screenshots/pinned-sessions.png)

![目标文本悬停提示：在深色提示卡中显示被截断目标的完整内容](https://raw.githubusercontent.com/zlipeng/dsh-toolkit/main/assets/screenshots/goal-tooltip.png)

## 包含的功能

| 插件行 | 功能 | 文档 |
| --- | --- | --- |
| `toolkit-pinned-sessions` | 全局置顶会话栏：跨工作区汇总、折叠、状态指示，点击时自动展开并定位到所属工作区 | [README](https://github.com/zlipeng/dsh-toolkit/blob/main/packages/dsh-toolkit-pinned-sessions/README.md) |
| `toolkit-ui-tweaks` | **UI 优化**：侧栏控制面板，可切换隐藏悬停归档按钮（默认开启）、隐藏侧栏“更多”按钮（默认关闭）与目标文本悬停提示（默认开启） | [README](https://github.com/zlipeng/dsh-toolkit/blob/main/packages/dsh-ui-tweaks/README.md) |
| `toolkit-opencode-go-header` | 为 OpenCode Go 推理请求补上每会话的 `x-opencode-session` 请求头 | [README](https://github.com/zlipeng/dsh-toolkit/blob/main/packages/dsh-toolkit-opencode-go-header/README.md) |

## 安装

要求 DSH `^0.3.0-rc.2 || ^0.4.0-alpha.1`（支持 0.3.x 与 0.4.x）。

- 在 DSH 的 **插件 → 添加插件**（英文界面为 **Plugins → Add plugin**）中填写 `@leo.zheng/dsh-toolkit`。
- 或者把套件安装到目标 profile：

  ```sh
  dsh plugin --profile desktop add @leo.zheng/dsh-toolkit
  ```

  将 `desktop` 换成实际 profile 名（Web 版常用 `web`）。

安装套件会一并安装三个功能子包，不需要单独安装它们。安装后，在 **插件 → DSH 工具集** 中可以看到三条插件行，各自带启用开关；各项界面调整的开关与后续 UI 功能统一放在侧栏 **UI 优化** 控制面板中。

## 配置与密钥

套件本身不需要填写 API Key，也没有额外的配置文件。具体配置如下：

| 位置 | 配置项 / 键 | 默认值 | 说明 |
| --- | --- | --- | --- |
| 侧栏 **UI 优化** / `toolkit-ui-tweaks` | `hideHoverArchive` | `true` | 隐藏会话行悬停时的归档/取消归档快捷按钮；行的 `...` 菜单仍可用 |
| 侧栏 **UI 优化** / `toolkit-ui-tweaks` | `hideMore` | `false` | 隐藏侧栏“更多”按钮及其菜单项 |
| 侧栏 **UI 优化** / `toolkit-ui-tweaks` | `goalTooltip` | `true` | 目标文本被截断时，悬停或聚焦显示完整目标的深色提示卡 |
| 置顶会话栏 | `localStorage` 键 `dsh.pinned-sessions.collapsed` | 未设置（展开） | 值为 `1` 时收起置顶会话栏；仅保存折叠状态 |
| OpenCode 会话头 | DSH 的 OpenCode Go 路由配置 | 无 | 插件无自身配置；沿用已有路由、模型与密钥，如 `apiKeyEnv: OPENCODE_GO_API_KEY` |

三个 UI 开关会实时保存到当前 profile 的 `toolkit-ui-tweaks` 插件配置，并同步到所有窗口。OpenCode Go 路由与密钥由 DSH 的模型配置管理；插件不读取、不保存密钥，配置示例见[子包 README](https://github.com/zlipeng/dsh-toolkit/blob/main/packages/dsh-toolkit-opencode-go-header/README.md#route-configuration)。

## 数据与外部访问

- 套件不直接读写工作区文件，也不包含遥测或自建网络请求。
- **置顶会话栏**读取 DSH 的会话、工作区、置顶与状态投影数据；折叠状态写入浏览器 `localStorage` 的 `dsh.pinned-sessions.collapsed`。点击行、取消置顶与展开工作区均调用 DSH 的现有接口。
- **UI 优化**通过 DSH 的 `configForms` 服务读写当前 profile 的 `toolkit-ui-tweaks` 配置（通常落盘在 `~/.dsh/profiles/<profile>/cordis.patch.yml`），其余只修改当前页面的 DOM 与样式。
- **OpenCode 会话头**仅挂接 pi-ai 的 `llm-pi-ai/request-headers` waterfall。当解析后的模型 `baseURL` 含 `opencode.ai` 时，它把 `x-opencode-session` 设为当前会话 id；没有会话 id 的辅助调用使用 `dsh-aux-<provider>`。该请求头会随你已配置的推理请求发送给 OpenCode Go；插件不连接其他外部服务。

## 从旧插件迁移

- 旧的 `dsh-global-pinned-sessions` 和 `dsh-opencode-go-header` npm 包已标记 deprecated，请改用 `@leo.zheng/dsh-toolkit`。
- 已发布的 `dsh-toolkit-hide-hover-archive@0.1.0` 已停止更新（下次发布时将其 npm 元数据标记为 deprecated）；它的隐藏悬停归档按钮功能和置顶会话行原有的隐藏“更多”按钮开关合并为套件的 `toolkit-ui-tweaks`（UI 优化）行。
- 请先禁用或卸载旧插件，再安装 `@leo.zheng/dsh-toolkit`，避免同一功能重复注册。
- 如果你之前在置顶会话行的配置页开启过“隐藏‘更多’按钮”，该开关现已移至 `toolkit-ui-tweaks` 的 `hideMore` 字段（默认关闭）；升级后可在侧栏「UI 优化」面板重新开启。

## 开发

仓库包含三个功能子包和套件入口：

```text
assets/screenshots/  # README 与市场目录使用的实机截图
screenshots.json     # 市场自动读取的截图相对路径清单
packages/
  dsh-toolkit-pinned-sessions/
  dsh-ui-tweaks/          # 内部的 UI 优化子包：控制面板与界面调整功能
  dsh-toolkit-opencode-go-header/
cordis.patch.yml     # 套件插入的三条插件行
```

截图放在仓库的 `assets/screenshots/`，并由根目录的 `screenshots.json` 列出（1–8 张，路径相对于仓库根目录）；插件目录会从 GitHub 自动读取，不需要单独提交截图。没有构建步骤。根目录执行 `npm test` 会运行所有子包的测试。发布时从一个 `v*` 标签发布尚未上线的包；套件版本与子包版本独立，并在 root 的 `dependencies` 中精确锁定每个子包的版本。

许可证：MIT

---

<a id="english"></a>
## English

A DeepSeek Harness bundle: a cross-workspace pinned-sessions bar, a switchable UI cleanup panel with full goal-text tooltips, and a per-conversation OpenCode Go request header in one package. Install `@leo.zheng/dsh-toolkit` once and the Plugins page shows three independent feature rows, each with its own enable switch.

### Screenshots

![UI tweaks control panel: three switches, with Hide hover archive and Goal text hover tooltip on and Hide More off](https://raw.githubusercontent.com/zlipeng/dsh-toolkit/main/assets/screenshots/ui-tweaks-panel.png)

![Pinned sessions bar: three pinned sessions gathered above the Workspace section](https://raw.githubusercontent.com/zlipeng/dsh-toolkit/main/assets/screenshots/pinned-sessions.png)

![Goal text hover tooltip: the complete truncated objective shown in a dark card](https://raw.githubusercontent.com/zlipeng/dsh-toolkit/main/assets/screenshots/goal-tooltip.png)

### Included features

| Plugin row | Feature | Docs |
| --- | --- | --- |
| `toolkit-pinned-sessions` | Global pinned sessions bar: cross-workspace collection, collapse, status indicators, and automatic reveal of the owning workspace on row click | [README](https://github.com/zlipeng/dsh-toolkit/blob/main/packages/dsh-toolkit-pinned-sessions/README.md) |
| `toolkit-ui-tweaks` | **UI tweaks**: a sidebar control panel toggling the hidden hover archive button (on by default), the hidden sidebar More button (off by default), and a goal-text hover tooltip (on by default) | [README](https://github.com/zlipeng/dsh-toolkit/blob/main/packages/dsh-ui-tweaks/README.md) |
| `toolkit-opencode-go-header` | Adds the per-conversation `x-opencode-session` header to OpenCode Go inference requests | [README](https://github.com/zlipeng/dsh-toolkit/blob/main/packages/dsh-toolkit-opencode-go-header/README.md) |

### Install

Requires DSH `^0.3.0-rc.2 || ^0.4.0-alpha.1` (supports 0.3.x and 0.4.x).

- In DSH, open **Plugins → Add plugin** and enter `@leo.zheng/dsh-toolkit`.
- Or install the bundle into a target profile:

  ```sh
  dsh plugin --profile desktop add @leo.zheng/dsh-toolkit
  ```

  Replace `desktop` with the actual profile name (the Web profile is commonly `web`).

Installing the bundle also installs the three feature packages; they do not need to be installed separately. After installation, **Plugins → DSH toolkit** lists the three rows with individual enable switches. The switches for the interface adjustments, along with future UI features, live in the sidebar's **UI tweaks** control panel.

### Configuration and secrets

The bundle itself requires no API key or extra configuration file. Its settings are:

| Location | Key | Default | Effect |
| --- | --- | --- | --- |
| Sidebar **UI tweaks** / `toolkit-ui-tweaks` | `hideHoverArchive` | `true` | Hides the archive/unarchive quick buttons shown on hovering a Session row; the row's `...` menu still works |
| Sidebar **UI tweaks** / `toolkit-ui-tweaks` | `hideMore` | `false` | Hides the sidebar More button and the actions in its menu |
| Sidebar **UI tweaks** / `toolkit-ui-tweaks` | `goalTooltip` | `true` | Shows the complete objective in a dark tooltip when the goal text is truncated and hovered or focused |
| Pinned sessions bar | `localStorage` key `dsh.pinned-sessions.collapsed` | unset (expanded) | `1` collapses the bar; only the collapsed state is stored |
| OpenCode session header | DSH's OpenCode Go route configuration | none | No plugin-level config; uses the existing route, models, and key, such as `apiKeyEnv: OPENCODE_GO_API_KEY` |

The three UI switches save automatically to the current profile's `toolkit-ui-tweaks` plugin configuration and sync to every window. OpenCode Go routes and keys are managed by DSH's model configuration; the plugin neither reads nor stores keys. See the [subpackage README](https://github.com/zlipeng/dsh-toolkit/blob/main/packages/dsh-toolkit-opencode-go-header/README.md#route-configuration) for a route example.

### Data access and external services

- The bundle does not directly read or write workspace files and contains no telemetry or network requests of its own.
- **Pinned sessions bar** reads DSH's session, workspace, pin, and status projections. Its collapsed state is stored in browser `localStorage` under `dsh.pinned-sessions.collapsed`. Opening a row, unpinning, and expanding a workspace use DSH's existing APIs.
- **UI tweaks** reads and writes the current profile's `toolkit-ui-tweaks` configuration through DSH's `configForms` service (usually persisted in `~/.dsh/profiles/<profile>/cordis.patch.yml`); everything else only changes the current page's DOM and styles.
- **OpenCode session header** only hooks into pi-ai's `llm-pi-ai/request-headers` waterfall. When the resolved model `baseURL` contains `opencode.ai`, it sets `x-opencode-session` to the current session id; auxiliary calls without a session id use `dsh-aux-<provider>`. That header is sent to OpenCode Go with the inference request you configured. The plugin connects to no other external services.

### Migrating from the old plugins

- The old `dsh-global-pinned-sessions` and `dsh-opencode-go-header` npm packages are deprecated; use `@leo.zheng/dsh-toolkit` instead.
- The published `dsh-toolkit-hide-hover-archive@0.1.0` is superseded (its npm metadata will be deprecated on the next release); its hide-hover-archive feature and the pinned-sessions row's former hide-More switch are merged into the toolkit's `toolkit-ui-tweaks` (UI tweaks) row.
- Disable or uninstall the old plugins before installing `@leo.zheng/dsh-toolkit` to avoid registering the same feature twice.
- If you previously turned on “Hide the More button” in the pinned-sessions row configuration, that switch is now the `hideMore` field of `toolkit-ui-tweaks` (off by default); turn it on again from the sidebar's UI tweaks panel after upgrading.

### Development

The repository contains three feature packages plus the bundle entry:

```text
assets/screenshots/  # Real UI captures used by the README and market catalog
screenshots.json     # Relative screenshot paths read automatically by the catalog
packages/
  dsh-toolkit-pinned-sessions/
  dsh-ui-tweaks/          # internal UI tweaks package: control panel and interface adjustments
  dsh-toolkit-opencode-go-header/
cordis.patch.yml     # The three plugin rows inserted by the bundle
```

Screenshots live in `assets/screenshots/` and are listed by the repository-root `screenshots.json` (1–8 images, paths relative to the repository root). The plugin catalog fetches them from GitHub automatically, so no separate screenshot submission is needed. There is no build step. Run `npm test` in the repository root to run every package's tests. Releases publish any package from one `v*` tag that is not on npm yet. The bundle keeps its own version and pins each feature package's version exactly in its `dependencies`.

License: MIT
