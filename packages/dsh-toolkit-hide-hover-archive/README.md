# dsh-toolkit-hide-hover-archive

`@leo.zheng/dsh-toolkit` 套件中的隐藏悬停归档按钮功能。请安装 `@leo.zheng/dsh-toolkit`；本包随套件作为 `toolkit-hide-hover-archive` 行安装。

让 DSH 的 Session 行悬停操作区不再显示归档按钮，归档与取消归档仍留在该行的 `...` 菜单里。

## 为什么

Session 行悬停时，归档按钮出现在 `...` 菜单与置顶按钮之间，位置靠近置顶按钮，点击又没有确认。这个插件用 DSH 的插槽遮蔽机制移除这个悬停快捷按钮，保留菜单入口。

## 行为

- 在 `sidebar.workspaces.session.row.action` 插槽用相同的 `id: 'archive'` 和更低的 `priority: -1` 注册一个返回 `null` 的组件，遮蔽内置的悬停按钮。
- 置顶按钮不受影响。
- 行 `...` 菜单里的归档与取消归档由独立的 `session.archive` 菜单贡献提供，仍然可用。
- 停用或卸载插件后，内置的悬停按钮自动恢复。

## 安装

在 DSH 的 **Plugins → Add plugin** 中填写 `@leo.zheng/dsh-toolkit`。安装后，可在 **Plugins → DSH 工具集** 中单独启用/停用 `toolkit-hide-hover-archive` 行。

## 兼容性

基于 DSH `0.3.0-rc.2`。遮蔽依赖内置插槽 `sidebar.workspaces.session.row.action`、条目 `id: 'archive'` 以及内置 `priority` 为 `0`。DSH 升级若改动这些，需要同步更新插件。

## 测试

```sh
npm test
```

## 许可证

MIT
