window.__ModuleLoader__.load({
  id: 'dsh-toolkit-hide-hover-archive',
  factory() {
    function HiddenArchiveRowButton() {
      return null
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('sidebar.workspaces.session.row.action', () =>
          ctx.slots.register({
            name: 'sidebar.workspaces.session.row.action',
            id: 'archive',
            order: 100,
            // Shadow the shipped archive cell (priority 0) with an empty entry.
            priority: -1,
          }, HiddenArchiveRowButton)
        )
      },
    }
  },
})
