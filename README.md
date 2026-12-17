# dsh-toolkit

中文 | [English](#english)

一个 DeepSeek Harness 插件套件：安装一次 `@leo.zheng/dsh-toolkit`，插件页会出现三条独立功能行，每行可单独启用/停用。

## 包含的功能

| 插件行 | 功能 | 文档 |
| --- | --- | --- |
| `toolkit-pinned-sessions` | 全局置顶会话栏：跨工作区汇总、折叠、状态指示，点击时自动展开并定位到所属工作区 | [README](https://github.com/zlipeng/dsh-toolkit/blob/main/packages/dsh-toolkit-pinned-sessions/README.md) |
| `toolkit-ui-tweaks` | **UI 优化**：侧栏控制面板，可切换隐藏悬停归档按钮（默认开启）、隐藏侧栏“更多”按钮（默认关闭）与目标文本悬停提示（默认开启） | [README](https://github.com/zlipeng/dsh-toolkit/blob/main/packages/dsh-ui-tweaks/README.md) |
| `toolkit-opencode-go-header` | 为 OpenCode Go 推理请求补上每会话的 `x-opencode-session` 请求头 | [README](https://github.com/zlipeng/dsh-toolkit/blob/main/packages/dsh-toolkit-opencode-go-header/README.md) |

## 安装

在 DSH 的 **Plugins → Add plugin** 中填写 `@leo.zheng/dsh-toolkit`。安装套件会一并安装三个功能子包，不需要单独安装它们。

安装后，在 **Plugins → DSH 工具集** 中可以看到三条插件行，各自带启用开关；各项界面调整的开关与后续 UI 功能统一放在侧栏 **UI 优化** 控制面板中。

## 从旧插件迁移

- 旧的 `dsh-global-pinned-sessions` 和 `dsh-opencode-go-header` npm 包已标记 deprecated，请改用 `@leo.zheng/dsh-toolkit`。
- 已发布的 `dsh-toolkit-hide-hover-archive@0.1.0` 已停止更新（下次发布时将其 npm 元数据标记为 deprecated）；它的隐藏悬停归档按钮功能和置顶会话行原有的隐藏“更多”按钮开关合并为套件的 `toolkit-ui-tweaks`（UI 优化）行。
- 请先禁用或卸载旧插件，再安装 `@leo.zheng/dsh-toolkit`，避免同一功能重复注册。
- 如果你之前在置顶会话行的配置页开启过“隐藏‘更多’按钮”，该开关现已移至 `toolkit-ui-tweaks` 的 `hideMore` 字段（默认关闭）；升级后可在侧栏「UI 优化」面板重新开启。

## 开发

仓库包含三个功能子包和套件入口：

```text
packages/
  dsh-toolkit-pinned-sessions/
  dsh-ui-tweaks/          # 内部的 UI 优化子包：控制面板与界面调整功能
  dsh-toolkit-opencode-go-header/
cordis.patch.yml     # 套件插入的三条插件行
```

没有构建步骤。根目录执行 `npm test` 会运行所有子包的测试。发布时从一个 `v*` 标签发布尚未上线的包；套件版本与子包版本独立，并在 root 的 `dependencies` 中精确锁定每个子包的版本。

许可证：MIT

---

<a id="english"></a>
## English

A bundle of DeepSeek Harness enhancements. Install `@leo.zheng/dsh-toolkit` once and the Plugins page shows three independent feature rows, each with its own enable switch.

### Included features

| Plugin row | Feature | Docs |
| --- | --- | --- |
| `toolkit-pinned-sessions` | Global pinned sessions bar: cross-workspace collection, collapse, status indicators, and automatic reveal of the owning workspace on row click | [README](https://github.com/zlipeng/dsh-toolkit/blob/main/packages/dsh-toolkit-pinned-sessions/README.md) |
| `toolkit-ui-tweaks` | **UI tweaks**: a sidebar control panel toggling the hidden hover archive button (on by default), the hidden sidebar More button (off by default), and a goal-text hover tooltip (on by default) | [README](https://github.com/zlipeng/dsh-toolkit/blob/main/packages/dsh-ui-tweaks/README.md) |
| `toolkit-opencode-go-header` | Adds the per-conversation `x-opencode-session` header to OpenCode Go inference requests | [README](https://github.com/zlipeng/dsh-toolkit/blob/main/packages/dsh-toolkit-opencode-go-header/README.md) |

### Install

In DSH, open **Plugins → Add plugin** and enter `@leo.zheng/dsh-toolkit`. Installing the bundle also installs the three feature packages; they do not need to be installed separately.

After installation, **Plugins → DSH toolkit** lists the three rows with individual enable switches. The switches for the interface adjustments, along with future UI features, live in the sidebar's **UI tweaks** control panel.

### Migrating from the old plugins

- The old `dsh-global-pinned-sessions` and `dsh-opencode-go-header` npm packages are deprecated; use `@leo.zheng/dsh-toolkit` instead.
- The published `dsh-toolkit-hide-hover-archive@0.1.0` is superseded (its npm metadata will be deprecated on the next release); its hide-hover-archive feature and the pinned-sessions row's former hide-More switch are merged into the toolkit's `toolkit-ui-tweaks` (UI tweaks) row.
- Disable or uninstall the old plugins before installing `@leo.zheng/dsh-toolkit` to avoid registering the same feature twice.
- If you previously turned on “Hide the More button” in the pinned-sessions row configuration, that switch is now the `hideMore` field of `toolkit-ui-tweaks` (off by default); turn it on again from the sidebar's UI tweaks panel after upgrading.

### Development

The repository contains three feature packages plus the bundle entry:

```text
packages/
  dsh-toolkit-pinned-sessions/
  dsh-ui-tweaks/          # internal UI tweaks package: control panel and interface adjustments
  dsh-toolkit-opencode-go-header/
cordis.patch.yml     # The three plugin rows inserted by the bundle
```

There is no build step. Run `npm test` in the repository root to run every package's tests. Releases publish any package from one `v*` tag that is not on npm yet. The bundle keeps its own version and pins each feature package's version exactly in its `dependencies`.

License: MIT
