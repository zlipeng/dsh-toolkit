window.__ModuleLoader__.load({
  id: 'dsh-toolkit-pinned-sessions',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const h = React.createElement

    const NS = 'dshPinnedSessions'
    const CONFIG_KEY = '@leo.zheng/dsh-toolkit#toolkit-pinned-sessions'
    const STORAGE_KEY = 'dsh.pinned-sessions.collapsed'
    const SCROLL_SELECTOR = '[data-sidebar-scrollport]'
    const WORKSPACE_ANCHOR_SELECTOR = '[data-slot="sidebar.workspaces"]'
    const MORE_SELECTOR = 'nav button[aria-haspopup="menu"]'
    const HIDDEN_MORE_ATTR = 'data-dsh-pinned-hide-more'
    const STYLE_ATTR = 'data-dsh-toolkit-pinned-sessions-style'
    const WORKSPACE_VIEW_STORAGE_KEY = 'dsh.workspace.view.v5'
    const WORKSPACE_GROUP_BY_TREE = 'workspace-tree'

    const zh = {
      'section.title': '置顶会话',
      'section.list': '置顶会话列表',
      'section.expand': '展开置顶会话',
      'section.collapse': '收起置顶会话',
      'untitled': '未命名',
      'unpin': '取消置顶',
      'status.running': '运行中',
      'status.waiting': '等待处理',
      'status.unread': '未读完成',
      'status.failed': '执行失败',
      'time.now': '刚刚',
      'time.minutes': '{n}分钟',
      'time.hours': '{n}小时',
      'time.days': '{n}天',
      'time.months': '{n}个月',
      'time.years': '{n}年',
      'config.summary': '隐藏侧栏的“更多”按钮',
      'config.hideMore.label': '隐藏“更多”按钮',
      'config.hideMore.description': '隐藏侧栏导航中的“更多”按钮；其中的“浏览更多插件”与“创建你的插件”也会一并不可用。',
      'config.saveFailed': '保存失败，请重试。',
    }

    const en = {
      'section.title': 'Pinned sessions',
      'section.list': 'Pinned sessions list',
      'section.expand': 'Expand pinned sessions',
      'section.collapse': 'Collapse pinned sessions',
      'untitled': 'Untitled',
      'unpin': 'Unpin',
      'status.running': 'Running',
      'status.waiting': 'Waiting for you',
      'status.unread': 'Unread completion',
      'status.failed': 'Failed',
      'time.now': 'now',
      'time.minutes': '{n}min',
      'time.hours': '{n}h',
      'time.days': '{n}d',
      'time.months': '{n}mo',
      'time.years': '{n}y',
      'config.summary': 'Hide the sidebar More button',
      'config.hideMore.label': 'Hide the More button',
      'config.hideMore.description': 'Hide the More button in the sidebar navigation. Its “Browse more plugins” and “Create your plugin” actions also become unavailable.',
      'config.saveFailed': 'Could not save. Try again.',
    }

    const STYLE = `
.dsh-toolkit-pinned-sessions-host {
  flex: none;
  min-width: 0;
}
.dsh-ps {
  display: flex;
  flex-direction: column;
  min-width: 0;
  margin: 0 0 4px;
}
.dsh-ps-header {
  display: flex;
  align-items: center;
  gap: var(--dsh-sidebar-label-gap, 6px);
  width: 100%;
  min-height: 28px;
  box-sizing: border-box;
  padding: 4px 6px 4px var(--dsh-sidebar-row-padding, 12px);
  border: 0;
  border-radius: var(--dsw-radius-md, 8px);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  font: inherit;
  font-size: 14px;
  line-height: 20px;
  text-align: left;
  cursor: pointer;
}
.dsh-ps-header:hover {
  background-color: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}
.dsh-ps-header:focus-visible,
.dsh-ps-open:focus-visible,
.dsh-ps-unpin:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}
.dsh-ps-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
}
.dsh-ps-count {
  flex: none;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.dsh-ps-chevron {
  flex: none;
  margin-left: auto;
  color: var(--dsw-alias-label-tertiary);
  transition: transform 150ms var(--ds-ease-in-out, ease);
}
.dsh-ps.is-collapsed .dsh-ps-chevron {
  transform: rotate(-90deg);
}
.dsh-ps-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  margin: 2px 0 0;
  padding: 0;
  list-style: none;
}
.dsh-ps-row {
  display: flex;
  align-items: center;
  min-height: 32px;
  box-sizing: border-box;
  padding: 0 4px 0 var(--dsh-sidebar-row-padding, 12px);
  border-radius: var(--dsw-radius-md, 8px);
}
.dsh-ps-row:hover,
.dsh-ps-row.is-selected {
  background-color: var(--dsw-alias-interactive-bg-hover);
}
.dsh-ps-open {
  display: flex;
  align-items: center;
  flex: 1 1 auto;
  min-width: 0;
  height: 32px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-md, 8px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.dsh-ps-lead {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 16px;
  height: 20px;
}
.dsh-ps-title-text {
  flex: 1 1 auto;
  min-width: 0;
  margin-left: var(--dsh-sidebar-label-gap, 6px);
  margin-right: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  line-height: 20px;
}
.dsh-ps-time {
  flex: none;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 17px;
  white-space: nowrap;
}
.dsh-ps-state {
  position: relative;
  display: inline-block;
  flex: none;
  width: 10px;
  height: 10px;
}
.dsh-ps-state::after {
  content: '';
  position: absolute;
  inset: 20%;
  border-radius: 50%;
  background: currentColor;
}
.dsh-ps-state[data-state="done"] {
  color: var(--dsw-alias-state-success-primary);
}
.dsh-ps-state[data-state="warning"] {
  color: var(--dsw-alias-state-warn-primary);
}
.dsh-ps-state[data-state="error"] {
  color: var(--dsw-alias-state-error-primary);
}
.dsh-ps-spinner {
  position: relative;
  display: inline-block;
  flex: none;
  width: 14px;
  height: 14px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-ps-spinner::before,
.dsh-ps-spinner::after {
  content: '';
  position: absolute;
  inset: 1px;
  box-sizing: border-box;
  border: 1.6px solid currentColor;
  border-radius: 50%;
}
.dsh-ps-spinner::before {
  opacity: 0.25;
}
.dsh-ps-spinner::after {
  border-color: currentColor transparent transparent currentColor;
  animation: dsh-ps-spin 1.5s linear infinite;
}
@keyframes dsh-ps-spin {
  to {
    transform: rotate(360deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-ps-spinner::after {
    animation: none;
  }
}
.dsh-ps-visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
.dsh-ps-unpin {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 24px;
  height: 24px;
  margin-left: 4px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-xs, 4px);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
}
.dsh-ps-unpin:hover {
  color: var(--dsw-alias-label-primary);
}
@media (hover: hover) {
  .dsh-ps-unpin {
    opacity: 0;
    visibility: hidden;
  }
  .dsh-ps-row:hover .dsh-ps-unpin,
  .dsh-ps-row:focus-within .dsh-ps-unpin {
    opacity: 1;
    visibility: visible;
  }
}
${HIDDEN_MORE_ATTR_SELECTOR()} {
  display: none !important;
}
.dsh-ps-config {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  padding: 4px 0 12px;
  color: var(--dsw-alias-label-primary);
}
.dsh-ps-config-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
}
.dsh-ps-config-copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.dsh-ps-config-label {
  font-size: 14px;
  line-height: 20px;
}
.dsh-ps-config-desc {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}
.dsh-ps-switch {
  position: relative;
  flex: none;
  width: 36px;
  height: 20px;
  margin-top: 2px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: var(--dsw-alias-border-l2);
  cursor: pointer;
  transition: background-color 150ms ease;
}
.dsh-ps-switch[aria-checked="true"] {
  background: var(--dsw-alias-state-business-primary);
}
.dsh-ps-switch:disabled {
  opacity: 0.5;
  cursor: default;
}
.dsh-ps-switch::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.2);
  transition: transform 150ms ease;
}
.dsh-ps-switch[aria-checked="true"]::after {
  transform: translateX(16px);
}
.dsh-ps-switch:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}
.dsh-ps-config-error {
  margin: 0;
  color: var(--dsw-alias-state-error-primary);
  font-size: 12px;
  line-height: 18px;
}
`

    function HIDDEN_MORE_ATTR_SELECTOR() {
      return '[' + HIDDEN_MORE_ATTR + ']'
    }

    // ---------------------------------------------------------------------
    // Pure data helpers
    // ---------------------------------------------------------------------

    /** Pending interaction kinds that the built-in Session rows mark as warnings. */
    function isVisiblePendingKind(kind) {
      return kind === 'approval' || kind === 'plan-review' || kind === 'question'
    }

    /** Running direct children, read from the subagent catalog the sidebar already listens to. */
    function runningChildCount(sessionList, parentId, statuses) {
      const catalog = sessionList?.projectionsBySession?.[parentId]?.values?.subagentCatalog
      if (!Array.isArray(catalog)) return 0
      let count = 0
      for (const child of catalog) {
        const childId = child?.id
        if (childId === undefined) continue
        if ((statuses?.get?.(childId)?.running ?? sessionList?.byId?.[childId]?.running) === true) count += 1
      }
      return count
    }

    /**
     * Primary status of one pinned row, in the same precedence as the
     * built-in Session rows: pending interaction, live activity, unread
     * completion, then idle (which leaves the leading cell empty).
     */
    function pinnedRowState(session, status, sessionList, statuses) {
      if (isVisiblePendingKind(status?.pendingInteraction?.kind)) return 'warning'
      if ((status?.running ?? session.running) === true) return 'ongoing'
      if (runningChildCount(sessionList, session.id, statuses) > 0) return 'ongoing'
      if (status?.completionUnread === true) return status.completionFailed === true ? 'error' : 'done'
      return 'idle'
    }

    /**
     * Build the pinned rows in display order.
     * @param {{ pinnedIds?: readonly string[], archivedIds?: readonly string[], sessionsById?: Record<string, any>, sessionList?: any, statuses?: Map<string, any> }} input
     * @returns {{ id: string, title: string, updatedAt: number, state: string }[]}
     */
    function buildPinnedRows({ pinnedIds, archivedIds, sessionsById, sessionList, statuses }) {
      const archived = new Set(archivedIds ?? [])
      const seen = new Set()
      const rows = []
      for (const id of pinnedIds ?? []) {
        if (seen.has(id) || archived.has(id)) continue
        seen.add(id)
        const session = sessionsById?.[id]
        if (!session || session.blank) continue
        if (session.origin === 'subagent' || session.origin === 'side') continue
        rows.push({
          id,
          title: typeof session.title === 'string' ? session.title.trim() : '',
          updatedAt: Number.isFinite(session.updatedAt) ? session.updatedAt : 0,
          state: pinnedRowState(session, statuses?.get?.(id), sessionList, statuses),
        })
      }
      rows.sort((a, b) => (b.updatedAt - a.updatedAt)
        || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
      return rows
    }

    /**
     * Compact relative-time bucket shared with DSH's session rows.
     * @param {number} at - epoch ms.
     * @param {number} now - current epoch ms.
     * @returns {{ unit: 'now'|'minutes'|'hours'|'days'|'months'|'years', n: number }}
     */
    function relativeTime(at, now) {
      const MIN = 60_000
      const HOUR = 3_600_000
      const DAY = 86_400_000
      const diff = Math.max(0, now - at)
      if (diff < MIN) return { unit: 'now', n: 0 }
      if (diff < HOUR) return { unit: 'minutes', n: Math.floor(diff / MIN) }
      if (diff < DAY) return { unit: 'hours', n: Math.floor(diff / HOUR) }
      if (diff < 30 * DAY) return { unit: 'days', n: Math.floor(diff / DAY) }
      if (diff < 365 * DAY) return { unit: 'months', n: Math.floor(diff / (30 * DAY)) }
      return { unit: 'years', n: Math.floor(diff / (365 * DAY)) }
    }

    /**
     * The Session the main view currently shows, following the built-in
     * sidebar rule of climbing subagent/side rows to their listed ancestor.
     * @param {Record<string, any>} byId
     * @returns {string|undefined}
     */
    function mainViewSessionId(byId) {
      let session
      for (const candidate of Object.values(byId ?? {})) {
        if ((candidate.retainedBy?.mainView ?? 0) > 0) {
          session = candidate
          break
        }
      }
      const seen = new Set()
      while (session
        && (session.origin === 'subagent' || session.origin === 'side')
        && session.parentId !== undefined
        && !seen.has(session.id)) {
        seen.add(session.id)
        const parent = byId?.[session.parentId]
        if (parent === undefined) break
        session = parent
      }
      return session?.id
    }

    // ---------------------------------------------------------------------
    // DOM adapter: all selectors live in this small block.
    // ---------------------------------------------------------------------

    /**
     * Put the host immediately before the Workspace browser inside its
     * region, when that anchor exists.
     * @param {Document} doc
     * @param {HTMLElement} host
     * @returns {{ scrollport: Element|null, anchor: Element|null, mounted: boolean }}
     */
    function ensureHost(doc, host) {
      const scrollport = doc.querySelector(SCROLL_SELECTOR)
      if (!scrollport) return { scrollport: null, anchor: null, mounted: false }
      const anchor = scrollport.querySelector(WORKSPACE_ANCHOR_SELECTOR)
      const parent = anchor?.parentElement ?? null
      if (!anchor || !parent) return { scrollport, anchor: null, mounted: false }
      if (host.parentNode !== parent || host.nextSibling !== anchor) parent.insertBefore(host, anchor)
      return { scrollport, anchor, mounted: host.parentNode === parent }
    }

    /**
     * Mark or unmark the sidebar More trigger. Only the top-level sidebar
     * navigation is addressed, never the Workspace view-options menu.
     * @param {Element|null} scrollport
     * @param {boolean} hide
     * @returns {boolean} whether a trigger is marked after the call
     */
    function applyHideMore(scrollport, hide) {
      if (!scrollport) return false
      if (hide) {
        const more = scrollport.querySelector(MORE_SELECTOR)
        if (more === null) return false
        more.setAttribute(HIDDEN_MORE_ATTR, '')
        return true
      }
      for (const marked of scrollport.querySelectorAll('[' + HIDDEN_MORE_ATTR + ']')) {
        marked.removeAttribute(HIDDEN_MORE_ATTR)
      }
      return false
    }

    // ---------------------------------------------------------------------
    // Workspace reveal: locate and expand a workspace group after a topbar click.
    // ---------------------------------------------------------------------

    /**
     * Normalize path separators without interpreting POSIX backslashes as
     * separators. Mirrors the workspace browser's folder matching.
     */
    function folderPath(path) {
      const windows = /^[A-Za-z]:[/\\]/.test(path) || path.startsWith('\\\\')
      return (windows ? path.replaceAll('\\', '/') : path).replace(/\/+$/, '')
    }

    /** The nearest registered ancestor directory, excluding the directory itself. */
    function owningParentFolder(path, parents) {
      const child = folderPath(path)
      let owner
      let length = -1
      for (const parent of parents) {
        const root = folderPath(parent)
        if (root.length > length && child !== root && child.startsWith(root + '/')) {
          owner = parent
          length = root.length
        }
      }
      return owner
    }

    /** The workspace id that accounts for the session, or '' for Ungrouped. */
    function owningGroupKey(workspaces, sessionId) {
      for (const workspace of workspaces ?? []) {
        if (workspace.sessionIds?.includes(sessionId)) return workspace.workspaceId
      }
      return ''
    }

    /** Outer-to-inner workspace ancestors of a target group (tree grouping only). */
    function workspaceAncestorKeys(workspaces, groupKey) {
      if (!groupKey) return []
      const list = workspaces ?? []
      const paths = list.map(workspace => workspace.path)
      const byPath = new Map(list.map(workspace => [workspace.path, workspace.workspaceId]))
      const ancestors = []
      const seen = new Set([groupKey])
      let current = list.find(workspace => workspace.workspaceId === groupKey)
      while (current !== undefined) {
        const parentPath = owningParentFolder(current.path, paths)
        if (parentPath === undefined) break
        const parentKey = byPath.get(parentPath)
        if (parentKey === undefined || seen.has(parentKey)) break
        seen.add(parentKey)
        ancestors.unshift(parentKey)
        current = list.find(workspace => workspace.workspaceId === parentKey)
      }
      return ancestors
    }

    /** The group key currently chosen in the persisted workspace view store. */
    function readWorkspaceGroupBy(win) {
      try {
        const raw = win?.localStorage?.getItem(WORKSPACE_VIEW_STORAGE_KEY)
        if (raw == null) return undefined
        const state = JSON.parse(raw)
        return state?.groupBy ?? state?.state?.groupBy
      } catch {
        return undefined
      }
    }

    /** A workspace group heading (`data-row-key="workspace:<key>"`) inside the list area. */
    function findWorkspaceGroupRow(listArea, groupKey) {
      if (!listArea) return null
      const wanted = 'workspace:' + groupKey
      for (const row of listArea.querySelectorAll('[data-row-key]')) {
        if (row.getAttribute('data-row-key') === wanted) return row
      }
      return null
    }

    /** A Session row (`data-row-key="session:<id>"`) inside the list area. */
    function findSessionRow(listArea, sessionId) {
      if (!listArea || sessionId === undefined) return null
      const wanted = 'session:' + sessionId
      for (const row of listArea.querySelectorAll('[data-row-key]')) {
        if (row.getAttribute('data-row-key') === wanted) return row
      }
      return null
    }

    /** The "Show N more sessions" control belonging to one workspace group. */
    function findWorkspaceOverflowRow(listArea, groupKey) {
      if (!listArea) return null
      const wanted = 'overflow:' + groupKey
      for (const row of listArea.querySelectorAll('[data-row-key]')) {
        if (row.getAttribute('data-row-key') === wanted) return row
      }
      return null
    }

    /** Expand a collapsed workspace heading through its own click handler. */
    function expandWorkspaceGroupRow(row) {
      if (!row || row.getAttribute('aria-expanded') !== 'false') return false
      if (typeof row.click !== 'function') return false
      row.click()
      return true
    }

    async function waitForValue(getter, nextFrame, isCurrent, attempts = 12) {
      let value = getter()
      for (let i = 0; value == null && i < attempts; i++) {
        await nextFrame()
        if (!isCurrent()) return null
        value = getter()
      }
      return value ?? null
    }

    const MAX_OVERFLOW_CLICKS = 200

    /** Scroll a row into view smoothly unless the user prefers reduced motion. */
    function scrollRowIntoView(row, win) {
      if (!row || typeof row.scrollIntoView !== 'function') return
      let reduce = false
      try {
        reduce = win?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true
      } catch {
        reduce = false
      }
      row.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' })
    }

    /**
     * The target Session can be hidden behind its group's "Show N more"
     * control. Raise the watermark by clicking that control while it reports
     * a collapsed state, then return the target row once it is rendered.
     */
    async function revealSessionRow(listArea, groupKey, sessionId, nextFrame, isCurrent) {
      let sessionRow = findSessionRow(listArea, sessionId)
      if (sessionRow !== null) return sessionRow
      for (let i = 0; i < MAX_OVERFLOW_CLICKS; i++) {
        if (!isCurrent()) return null
        const overflow = findWorkspaceOverflowRow(listArea, groupKey)
        if (overflow === null || overflow.getAttribute('aria-expanded') !== 'false') break
        const before = overflow.textContent ?? ''
        overflow.click()
        const changed = await waitForValue(() => {
          if (findSessionRow(listArea, sessionId) !== null) return true
          const after = findWorkspaceOverflowRow(listArea, groupKey)
          if (after === null) return true
          if (after.getAttribute('aria-expanded') !== 'false') return true
          return (after.textContent ?? '') !== before ? true : null
        }, nextFrame, isCurrent)
        if (changed === null) break
        sessionRow = findSessionRow(listArea, sessionId)
        if (sessionRow !== null) return sessionRow
      }
      return findSessionRow(listArea, sessionId)
    }

    /**
     * After a topbar click, expand the session's workspace and bring its
     * heading and Session row into view. Only groupBy workspace-tree gets ancestor
     * expansion; flat/search/archived views simply have no matching group row.
     * @returns {Promise<boolean>} whether a workspace heading was scrolled into view
     */
    async function revealWorkspaceInSidebar({
      doc, win, groupKey, sessionId, ancestors = [], isCurrent = () => true, waitForFrame,
    }) {
      if (!doc) return false
      const nextFrame = () => new Promise((resolve) => {
        if (typeof waitForFrame === 'function') {
          waitForFrame(resolve)
          return
        }
        if (typeof win?.requestAnimationFrame === 'function') {
          win.requestAnimationFrame(resolve)
          return
        }
        setTimeout(resolve, 0)
      })
      await nextFrame()
      if (!isCurrent()) return false
      const listArea = doc.querySelector('[data-sidebar-list-area]')
      if (!listArea) return false
      const find = key => findWorkspaceGroupRow(listArea, key)
      let row = find(groupKey)
      if (row === null) {
        if (readWorkspaceGroupBy(win) !== WORKSPACE_GROUP_BY_TREE) return false
        for (const key of ancestors) {
          const ancestorRow = find(key)
          if (ancestorRow === null) return false
          if (!expandWorkspaceGroupRow(ancestorRow)) continue
          const expanded = await waitForValue(() => {
            const current = find(key)
            return current !== null && current.getAttribute('aria-expanded') === 'true' ? current : null
          }, nextFrame, isCurrent)
          if (expanded === null) return false
        }
        row = find(groupKey)
      }
      if (row === null) return false
      if (expandWorkspaceGroupRow(row)) {
        row = await waitForValue(() => {
          const current = find(groupKey)
          return current !== null && current.getAttribute('aria-expanded') === 'true' ? current : null
        }, nextFrame, isCurrent)
        if (row === null) return false
      }
      if (row.getAttribute('aria-expanded') !== 'true') return false
      const sessionRow = sessionId === undefined
        ? null
        : await revealSessionRow(listArea, groupKey, sessionId, nextFrame, isCurrent)
      scrollRowIntoView(sessionRow ?? row, win)
      return true
    }

    function readCollapsed() {
      try {
        return window.localStorage.getItem(STORAGE_KEY) === '1'
      } catch {
        return false
      }
    }

    function writeCollapsed(collapsed) {
      try {
        window.localStorage.setItem(STORAGE_KEY, collapsed ? '1' : '0')
      } catch {
        // Storage can be unavailable in private or embedded contexts.
      }
    }

    // ---------------------------------------------------------------------
    // Icons
    // ---------------------------------------------------------------------

    function Icon({ size = 14, children }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.7,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      }, children)
    }

    function PinIcon({ size = 14 }) {
      return h(Icon, { size },
        h('path', { d: 'M9 3h6l.8 6 2.7 2.4v1.2H5.5v-1.2L8.2 9 9 3Z' }),
        h('path', { d: 'M12 12.6V21' }))
    }

    function UnpinIcon({ size = 14 }) {
      return h(Icon, { size },
        h('path', { d: 'M9 3h6l.8 6 2.7 2.4v1.2H5.5v-1.2L8.2 9 9 3Z' }),
        h('path', { d: 'M12 12.6V21' }),
        h('path', { d: 'M4 4l16 16' }))
    }

    function ChevronIcon({ size = 12 }) {
      return h(Icon, { size }, h('path', { d: 'M6 9l6 6 6-6' }))
    }

    // ---------------------------------------------------------------------
    // Components
    // ---------------------------------------------------------------------

    function timeText(updatedAt, now, t) {
      const { unit, n } = relativeTime(updatedAt, now)
      return unit === 'now' ? t('time.now') : t('time.' + unit, { n })
    }

    function StatusMark({ state, t }) {
      if (state === 'ongoing') {
        return h('span', {
          className: 'dsh-ps-spinner',
          role: 'img',
          'aria-label': t('status.running'),
          title: t('status.running'),
        })
      }
      if (state === undefined || state === 'idle') return null
      const key = state === 'error' ? 'status.failed' : state === 'done' ? 'status.unread' : 'status.waiting'
      return h('span', {
        className: 'dsh-ps-state',
        'data-state': state,
        role: 'img',
        'aria-label': t(key),
        title: t(key),
      })
    }

    function PinnedRow({ row, now, selected, t, useSessionAccess, openSession, unpinSession }) {
      const canUnpin = useSessionAccess(row.id, 'workspace/unpinSession')
      const title = row.title || t('untitled')
      return h('li', { className: 'dsh-ps-row' + (selected ? ' is-selected' : '') },
        h('button', {
          type: 'button',
          className: 'dsh-ps-open',
          title,
          'aria-current': selected ? 'page' : undefined,
          onClick: () => { openSession(row.id) },
        },
        h('span', { className: 'dsh-ps-lead' }, h(StatusMark, { state: row.state, t })),
        h('span', { className: 'dsh-ps-title-text' }, title),
        h('span', { className: 'dsh-ps-time' }, timeText(row.updatedAt, now, t))),
        canUnpin ? h('button', {
          type: 'button',
          className: 'dsh-ps-unpin',
          'aria-label': t('unpin'),
          title: t('unpin'),
          onClick: () => { unpinSession(row.id) },
        }, h(UnpinIcon, { size: 14 })) : null)
    }

    function PinnedSessionsBar({
      rows, now, collapsed, selectedId, t, useSessionAccess, openSession, unpinSession, onToggle,
    }) {
      if (rows.length === 0) return null
      return h('section', {
        className: 'dsh-ps' + (collapsed ? ' is-collapsed' : ''),
        'aria-label': t('section.title'),
      },
      h('button', {
        type: 'button',
        className: 'dsh-ps-header',
        'aria-expanded': !collapsed,
        'aria-controls': 'dsh-toolkit-pinned-sessions-list',
        title: t(collapsed ? 'section.expand' : 'section.collapse'),
        onClick: onToggle,
      },
      h(PinIcon, { size: 14 }),
      h('span', { className: 'dsh-ps-title' }, t('section.title')),
      h('span', { className: 'dsh-ps-count' }, String(rows.length)),
      h('span', { className: 'dsh-ps-chevron' }, h(ChevronIcon, { size: 12 }))),
      collapsed ? null : h('ul', {
        id: 'dsh-toolkit-pinned-sessions-list',
        className: 'dsh-ps-list',
        'aria-label': t('section.list'),
      }, rows.map(row => h(PinnedRow, {
        key: row.id,
        row,
        now,
        t,
        selected: row.id === selectedId,
        useSessionAccess,
        openSession,
        unpinSession,
      }))))
    }

    function PinnedSessionsController({
      t, wide, useWorkspaces, useSessions, useSessionStatus, useSessionAccess, useHideMore,
      openSession, unpinSession,
    }) {
      const pinnedIds = useWorkspaces(snapshot => snapshot.pinnedSessionIds)
      const archivedIds = useWorkspaces(snapshot => snapshot.archivedSessionIds)
      const workspaceItems = useWorkspaces(snapshot => snapshot.items)
      const sessionList = useSessions(snapshot => snapshot)
      const statuses = useSessionStatus(snapshot => snapshot)
      const hideMore = useHideMore(value => value === true)
      const [collapsed, setCollapsed] = React.useState(readCollapsed)
      const [host, setHost] = React.useState(null)
      const [now, setNow] = React.useState(() => Date.now())
      const revealSeq = React.useRef(0)

      const rows = React.useMemo(
        () => buildPinnedRows({
          pinnedIds,
          archivedIds,
          sessionsById: sessionList.byId,
          sessionList,
          statuses,
        }),
        [pinnedIds, archivedIds, sessionList, statuses],
      )
      const selectedId = React.useMemo(() => mainViewSessionId(sessionList.byId), [sessionList])

      React.useEffect(() => () => { revealSeq.current += 1 }, [])

      const openPinnedSession = React.useCallback((sessionId) => {
        openSession(sessionId)
        const seq = ++revealSeq.current
        const groupKey = owningGroupKey(workspaceItems, sessionId)
        const ancestors = workspaceAncestorKeys(workspaceItems, groupKey)
        void revealWorkspaceInSidebar({
          doc: document,
          win: window,
          groupKey,
          sessionId,
          ancestors,
          isCurrent: () => revealSeq.current === seq,
        }).catch((error) => {
          console.warn('[dsh-toolkit-pinned-sessions] workspace reveal failed:', error)
        })
      }, [openSession, workspaceItems])

      const toggle = React.useCallback(() => {
        setCollapsed((previous) => {
          const next = !previous
          writeCollapsed(next)
          return next
        })
      }, [])

      React.useEffect(() => {
        if (rows.length === 0) return undefined
        const timer = window.setInterval(() => { setNow(Date.now()) }, 60_000)
        return () => { window.clearInterval(timer) }
      }, [rows.length])

      React.useLayoutEffect(() => {
        if (!wide) return undefined
        const el = document.createElement('div')
        el.className = 'dsh-toolkit-pinned-sessions-host'
        el.setAttribute('data-dsh-toolkit-pinned-sessions', '')
        setHost(el)
        return () => {
          el.remove()
          setHost(current => (current === el ? null : current))
        }
      }, [wide])

      React.useLayoutEffect(() => {
        if (!host || !wide) return undefined
        const doc = host.ownerDocument || document
        let disposed = false
        let scrollport = null
        let frame = 0
        let portObserver = null
        let bodyObserver = null

        const schedule = () => {
          if (disposed || frame !== 0) return
          frame = window.requestAnimationFrame(() => {
            frame = 0
            if (!disposed) ensure()
          })
        }

        const watchScrollport = (port) => {
          scrollport = port
          if (bodyObserver !== null) {
            bodyObserver.disconnect()
            bodyObserver = null
          }
          if (portObserver === null) portObserver = new MutationObserver(schedule)
          portObserver.disconnect()
          portObserver.observe(port, { childList: true, subtree: true })
        }

        const ensure = () => {
          if (disposed) return
          const result = ensureHost(doc, host)
          if (result.scrollport && result.scrollport !== scrollport) watchScrollport(result.scrollport)
          if (result.scrollport === null) {
            if (bodyObserver === null) {
              bodyObserver = new MutationObserver(schedule)
              bodyObserver.observe(doc.body, { childList: true, subtree: true })
            }
            return
          }
          applyHideMore(result.scrollport, hideMore)
        }

        ensure()
        return () => {
          disposed = true
          if (frame !== 0) window.cancelAnimationFrame(frame)
          portObserver?.disconnect()
          bodyObserver?.disconnect()
          if (scrollport !== null && scrollport.isConnected) applyHideMore(scrollport, false)
        }
      }, [host, wide, hideMore])

      if (host === null) return null
      return ReactDOM.createPortal(h(PinnedSessionsBar, {
        rows,
        now,
        collapsed,
        selectedId,
        t,
        useSessionAccess,
        openSession: openPinnedSession,
        unpinSession,
        onToggle: toggle,
      }), host)
    }

    function PluginConfigPage({ view, form, t }) {
      const [write, setWrite] = React.useState('idle')
      const [error, setError] = React.useState('')

      if (view === 'summary') return t('config.summary')

      const state = form?.state
      const checked = state?.value?.hideMore === true
      const ready = state?.status === 'ready' && state?.writable === true && state?.revision !== undefined

      const toggle = () => {
        if (!ready || write === 'pending') return
        setWrite('pending')
        setError('')
        Promise.resolve()
          .then(() => form.mutate(
            [{ op: 'set', path: ['hideMore'], value: !checked }],
            state.revision,
          ))
          .then((accepted) => {
            setWrite('idle')
            if (!accepted) setError(t('config.saveFailed'))
          }, () => {
            setWrite('idle')
            setError(t('config.saveFailed'))
          })
      }

      return h('div', { className: 'dsh-ps-config' },
        h('div', { className: 'dsh-ps-config-row' },
          h('div', { className: 'dsh-ps-config-copy' },
            h('div', { className: 'dsh-ps-config-label' }, t('config.hideMore.label')),
            h('div', { className: 'dsh-ps-config-desc' }, t('config.hideMore.description'))),
          h('button', {
            type: 'button',
            role: 'switch',
            className: 'dsh-ps-switch',
            'aria-checked': checked,
            'aria-label': t('config.hideMore.label'),
            disabled: !ready || write === 'pending',
            onClick: toggle,
          })),
        error === '' ? null : h('p', { className: 'dsh-ps-config-error', role: 'alert' }, error))
    }

    // ---------------------------------------------------------------------
    // Plugin entry
    // ---------------------------------------------------------------------

    function apply(ctx, config) {
      const hideMoreRef = config?.hideMore ?? {
        get: () => false,
        getSnapshot: () => false,
        subscribe: () => () => {},
      }

      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-toolkit-pinned-sessions: dictionaries')

      ctx.effect(() => {
        const style = document.createElement('style')
        style.setAttribute(STYLE_ATTR, '')
        style.textContent = STYLE
        for (const previous of document.querySelectorAll('style[' + STYLE_ATTR + ']')) previous.remove()
        document.head.appendChild(style)
        return () => { style.remove() }
      }, 'dsh-toolkit-pinned-sessions: styles')

      ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
        name: 'sidebar.footer.action',
        id: 'pinned-sessions-controller',
        locale: NS,
        inject: () => ({
          hooks: { hideMore: hideMoreRef },
          openSession: (sessionId) => { ctx.uiWorkspace.openSession(sessionId) },
          unpinSession: (sessionId) => {
            Promise.resolve(ctx.uiWorkspace.unpinSession(sessionId)).catch((error) => {
              console.warn('[dsh-toolkit-pinned-sessions] unpin failed:', error)
            })
          },
        }),
      }, PinnedSessionsController))

      ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
        name: 'plugins.row.config',
        key: CONFIG_KEY,
        locale: NS,
      }, PluginConfigPage))
    }

    return {
      inject: ['slots', 'locale', 'uiWorkspace'],
      apply,
      internals: {
        NS,
        CONFIG_KEY,
        HIDDEN_MORE_ATTR,
        buildPinnedRows,
        relativeTime,
        timeText,
        mainViewSessionId,
        ensureHost,
        applyHideMore,
        owningGroupKey,
        workspaceAncestorKeys,
        findWorkspaceGroupRow,
        findSessionRow,
        findWorkspaceOverflowRow,
        expandWorkspaceGroupRow,
        revealWorkspaceInSidebar,
        readWorkspaceGroupBy,
        PluginConfigPage,
      },
    }
  },
})
