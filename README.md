# dsh-toolkit

中文 | [English](#english)

一个 DeepSeek Harness 插件套件：安装一次 `@leo.zheng/dsh-toolkit`，插件页会出现三条独立功能行，每行可单独启用/停用。

## 包含的功能

| 插件行 | 功能 | 文档 |
| --- | --- | --- |
| `toolkit-pinned-sessions` | 全局置顶会话栏：跨工作区汇总、折叠、状态指示，点击时自动展开并定位到所属工作区 | [README](https://github.com/zlipeng/dsh-toolkit/blob/main/packages/dsh-toolkit-pinned-sessions/README.md) |
| `toolkit-hide-hover-archive` | 隐藏 Session 行悬停时的归档按钮，保留行菜单里的归档操作 | [README](https://github.com/zlipeng/dsh-toolkit/blob/main/packages/dsh-toolkit-hide-hover-archive/README.md) |
| `toolkit-opencode-go-header` | 为 OpenCode Go 推理请求补上每会话的 `x-opencode-session` 请求头 | [README](https://github.com/zlipeng/dsh-toolkit/blob/main/packages/dsh-toolkit-opencode-go-header/README.md) |

## 安装

在 DSH 的 **Plugins → Add plugin** 中填写 `@leo.zheng/dsh-toolkit`。安装套件会一并安装三个功能子包，不需要单独安装它们。

安装后，在 **Plugins → DSH 工具集** 中可以看到三条插件行，各自带启用开关；置顶会话行的配置里还有“隐藏‘更多’按钮”开关。

## 从旧插件迁移

- 旧的 `dsh-global-pinned-sessions` 和 `dsh-opencode-go-header` npm 包已标记 deprecated，请改用 `@leo.zheng/dsh-toolkit`。
- `dsh-hide-hover-archive` 没有发布到 npm；它现在也作为套件的 `toolkit-hide-hover-archive` 行提供。
- 请先禁用或卸载旧插件，再安装 `@leo.zheng/dsh-toolkit`，避免同一功能重复注册。

## 开发

仓库包含三个功能子包和套件入口：

```text
packages/
  dsh-toolkit-pinned-sessions/
  dsh-toolkit-hide-hover-archive/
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
| `toolkit-hide-hover-archive` | Hides the Session row hover archive button while keeping archive actions in the row menu | [README](https://github.com/zlipeng/dsh-toolkit/blob/main/packages/dsh-toolkit-hide-hover-archive/README.md) |
| `toolkit-opencode-go-header` | Adds the per-conversation `x-opencode-session` header to OpenCode Go inference requests | [README](https://github.com/zlipeng/dsh-toolkit/blob/main/packages/dsh-toolkit-opencode-go-header/README.md) |

### Install

In DSH, open **Plugins → Add plugin** and enter `@leo.zheng/dsh-toolkit`. Installing the bundle also installs the three feature packages; they do not need to be installed separately.

After installation, **Plugins → DSH toolkit** lists the three rows with individual enable switches. The pinned-sessions row's configuration also contains the “Hide the More button” switch.

### Migrating from the old plugins

- The old `dsh-global-pinned-sessions` and `dsh-opencode-go-header` npm packages are deprecated; use `@leo.zheng/dsh-toolkit` instead.
- `dsh-hide-hover-archive` was never published to npm. It is now available as the bundle's `toolkit-hide-hover-archive` row.
- Disable or uninstall the old plugins before installing `@leo.zheng/dsh-toolkit` to avoid registering the same feature twice.

### Development

The repository contains three feature packages plus the bundle entry:

```text
packages/
  dsh-toolkit-pinned-sessions/
  dsh-toolkit-hide-hover-archive/
  dsh-toolkit-opencode-go-header/
cordis.patch.yml     # The three plugin rows inserted by the bundle
```

There is no build step. Run `npm test` in the repository root to run every package's tests. Releases publish any package from one `v*` tag that is not on npm yet. The bundle keeps its own version and pins each feature package's version exactly in its `dependencies`.

License: MIT
