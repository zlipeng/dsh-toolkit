window.__ModuleLoader__.load({
  id: '@leo.zheng/dsh-ui-tweaks',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'dshUiTweaks'
    const PANEL_ID = 'dsh-ui-tweaks'
    // Settings namespace equals the profile entry id declared by the toolkit bundle patch.
    const CONFIG_NAMESPACE = 'toolkit-ui-tweaks'
    const ARCHIVE_SLOT = 'sidebar.workspaces.session.row.action'
    const STYLE_ATTR = 'data-dsh-ui-tweaks-style'
    const HIDE_MORE_ATTR = 'data-dsh-ui-tweaks-hide-more'
    const GOAL_BAR_SELECTOR = '[data-goal-bar]'
    const GOAL_TIP_ATTR = 'data-dsh-ui-tweaks-goal-tip'
    const GOAL_FOCUS_ATTR = 'data-dsh-ui-tweaks-goal-focusable'
    const GOAL_TIP_ID = 'dsh-ui-tweaks-goal-tip'
    const GOAL_SHOW_DELAY_MS = 500
    const GOAL_HIDE_DELAY_MS = 500

    const zh = {
      'panel.title': 'UI 优化',
      'panel.subtitle': '按需调整界面细节，让 DeepSeek Harness 更合你的习惯。',
      'overview.label': '功能概览',
      'overview.available': '可用功能',
      'overview.enabled': '已启用',
      'overview.disabled': '已关闭',
      'section.features': '功能',
      'section.count': '共 {n} 项',
      'group.sessions': '会话列表',
      'group.sidebar': '侧栏',
      'group.goal': '目标栏',
      'status.synced': '已同步',
      'status.loading': '正在加载配置…',
      'status.readonly': '配置只读',
      'status.unavailable': '配置不可用',
      'status.enabled': '已启用',
      'status.disabled': '已关闭',
      'toggle.aria': '切换“{name}”',
      'save.failed': '保存失败，请重试。',
      'footer.note': '更改会保存到当前 profile，并同步到所有窗口。',
      'feature.hideHoverArchive.title': '隐藏悬停归档按钮',
      'feature.hideHoverArchive.description': '移除 Session 行悬停时显示的归档与取消归档快捷按钮，归档操作仍保留在行的 ... 菜单中。',
      'feature.hideMore.title': '隐藏“更多”按钮',
      'feature.hideMore.description': '隐藏侧栏导航中的“更多”按钮；其中的“浏览更多插件”与“创建你的插件”也会一并不可用。',
      'feature.goalTooltip.title': '目标文本悬停提示',
      'feature.goalTooltip.description': '当目标栏中的目标文本被截断时，悬停或聚焦即可在深色提示卡中查看完整内容。',
    }

    const en = {
      'panel.title': 'UI tweaks',
      'panel.subtitle': 'Fine-tune the interface so DeepSeek Harness fits how you work.',
      'overview.label': 'Feature overview',
      'overview.available': 'Features',
      'overview.enabled': 'Enabled',
      'overview.disabled': 'Disabled',
      'section.features': 'Features',
      'section.count': '{n} available',
      'group.sessions': 'Session list',
      'group.sidebar': 'Sidebar',
      'group.goal': 'Goal bar',
      'status.synced': 'Synced',
      'status.loading': 'Loading configuration…',
      'status.readonly': 'Configuration is read-only',
      'status.unavailable': 'Configuration unavailable',
      'status.enabled': 'Enabled',
      'status.disabled': 'Off',
      'toggle.aria': 'Toggle "{name}"',
      'save.failed': 'Could not save. Try again.',
      'footer.note': 'Changes are saved to this profile and synced to every window.',
      'feature.hideHoverArchive.title': 'Hide hover archive button',
      'feature.hideHoverArchive.description': 'Removes the archive and unarchive quick buttons shown when hovering a Session row; archiving stays available in the row’s ... menu.',
      'feature.hideMore.title': 'Hide More button',
      'feature.hideMore.description': 'Hides the More button in the sidebar navigation. Its “Browse more plugins” and “Create your plugin” actions also become unavailable.',
      'feature.goalTooltip.title': 'Goal text hover tooltip',
      'feature.goalTooltip.description': 'When the goal bar truncates the objective, hover or focus it to read the full text in a dark tooltip card.',
    }

    const STYLE = `
[data-dsh-ui-tweaks-hide-more] [data-sidebar-scrollport] nav button[aria-haspopup="menu"] {
  display: none !important;
}
.dsh-uit-goal-tip {
  position: fixed;
  z-index: 1100;
  box-sizing: border-box;
  width: max-content;
  max-width: min(420px, calc(100vw - 24px));
  max-height: calc(100vh - 24px);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 12px 16px;
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-alias-hovercard-bg, #2b3038);
  color: var(--dsw-alias-hovercard-label-primary, #ffffff);
  box-shadow: var(--dsw-shadow-lv3, 0 8px 24px rgb(0 0 0 / 0.28));
  font-size: 14px;
  line-height: 20px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  pointer-events: auto;
  -webkit-app-region: no-drag;
  animation: dsh-uit-goal-tip-in 150ms var(--ds-ease-in-out, ease-out);
}
.dsh-uit-goal-tip[hidden] { display: none; }
@keyframes dsh-uit-goal-tip-in {
  from { opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-uit-goal-tip { animation: none; }
}
.dsh-uit-page {
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  overflow-y: auto;
  padding: 28px 32px 48px;
  color: var(--dsw-alias-label-primary, #1f2328);
  background: transparent;
  font-family: inherit;
  font-size: 14px;
  line-height: 20px;
}
.dsh-uit-page *, .dsh-uit-page *::before, .dsh-uit-page *::after { box-sizing: border-box; }
.dsh-uit-inner { max-width: 1120px; margin: 0 auto; }
.dsh-uit-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin: 0 0 22px; }
.dsh-uit-heading { min-width: 0; }
.dsh-uit-title { margin: 0; font-size: 24px; line-height: 32px; font-weight: 600; letter-spacing: -0.01em; color: var(--dsw-alias-label-primary, #1f2328); }
.dsh-uit-subtitle { margin: 6px 0 0; max-width: 640px; color: var(--dsw-alias-label-secondary, #59636e); font-size: 13px; line-height: 20px; }
.dsh-uit-badge { display: inline-flex; align-items: center; gap: 6px; flex: none; margin-top: 4px; padding: 4px 10px; border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: 999px; background: var(--dsw-alias-card-fill, #ffffff); color: var(--dsw-alias-label-secondary, #59636e); font-size: 12px; line-height: 18px; white-space: nowrap; }
.dsh-uit-badge::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-label-tertiary, #8a8f98); }
.dsh-uit-badge[data-state="ready"]::before { background: var(--dsw-alias-state-success-primary, #1f9d6b); }
.dsh-uit-badge[data-state="loading"]::before { background: var(--dsw-alias-state-business-primary, #4f7ea8); }
.dsh-uit-badge[data-state="readonly"]::before, .dsh-uit-badge[data-state="unavailable"]::before { background: var(--dsw-alias-state-warn-primary, #d97706); }
.dsh-uit-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin: 0 0 24px; }
.dsh-uit-stat { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; min-height: 92px; padding: 12px 16px; border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: var(--dsw-radius-md, 12px); background: var(--dsw-alias-card-fill, #ffffff); text-align: center; }
.dsh-uit-stat-label { color: var(--dsw-alias-label-secondary, #59636e); font-size: 12px; line-height: 18px; }
.dsh-uit-stat-value { color: var(--dsw-alias-label-primary, #1f2328); font-size: 24px; font-weight: 600; line-height: 32px; font-variant-numeric: tabular-nums; }
.dsh-uit-error { margin: 0 0 16px; padding: 10px 12px; border-radius: 8px; background: var(--dsw-alias-state-error-secondary, rgba(217, 45, 32, 0.08)); color: var(--dsw-alias-state-error-primary, #d92d20); font-size: 12px; line-height: 18px; }
.dsh-uit-section-head { display: flex; align-items: baseline; gap: 8px; margin: 0 0 12px; }
.dsh-uit-section-title { margin: 0; color: var(--dsw-alias-label-primary, #1f2328); font-size: 15px; line-height: 22px; font-weight: 600; }
.dsh-uit-count { color: var(--dsw-alias-label-tertiary, #8a8f98); font-size: 12px; line-height: 18px; }
.dsh-uit-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 12px; margin: 0; padding: 0; list-style: none; }
.dsh-uit-card { display: flex; flex-direction: column; min-width: 0; min-height: 176px; padding: 18px; border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: var(--dsw-radius-md, 12px); background: var(--dsw-alias-card-fill, #ffffff); }
.dsh-uit-card-head { display: flex; align-items: center; gap: 12px; min-width: 0; }
.dsh-uit-icon { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 40px; height: 40px; border-radius: 10px; color: var(--dsw-alias-state-business-primary, #4f7ea8); background: var(--dsw-alias-state-business-tertiary, rgba(79, 126, 168, 0.12)); }
.dsh-uit-card-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.dsh-uit-card-title { margin: 0; color: var(--dsw-alias-label-primary, #1f2328); font-size: 15px; line-height: 22px; font-weight: 600; overflow-wrap: anywhere; }
.dsh-uit-tag { color: var(--dsw-alias-label-tertiary, #8a8f98); font-size: 11px; line-height: 16px; }
.dsh-uit-desc { margin: 12px 0 0; color: var(--dsw-alias-label-secondary, #59636e); font-size: 13px; line-height: 20px; overflow-wrap: anywhere; }
.dsh-uit-card-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: auto; padding-top: 16px; }
.dsh-uit-state { display: inline-flex; align-items: center; gap: 6px; color: var(--dsw-alias-label-secondary, #59636e); font-size: 12px; line-height: 18px; }
.dsh-uit-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-label-tertiary, #8a8f98); }
.dsh-uit-state[data-enabled="true"] .dsh-uit-dot { background: var(--dsw-alias-state-success-primary, #1f9d6b); }
.dsh-uit-switch { position: relative; flex: none; width: 36px; height: 20px; padding: 0; border: 0; border-radius: 999px; background: var(--dsw-alias-border-l2, #c8ccd2); cursor: pointer; transition: background-color 150ms ease; }
.dsh-uit-switch[aria-checked="true"] { background: var(--dsw-alias-state-business-primary, #4f7ea8); }
.dsh-uit-switch::after { content: ''; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: #fff; box-shadow: 0 1px 2px rgb(0 0 0 / 0.2); transition: transform 150ms ease; }
.dsh-uit-switch[aria-checked="true"]::after { transform: translateX(16px); }
.dsh-uit-switch:disabled { opacity: 0.5; cursor: default; }
.dsh-uit-switch:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, #4f7ea8)); outline-offset: 2px; }
.dsh-uit-note { margin: 16px 0 0; color: var(--dsw-alias-label-tertiary, #8a8f98); font-size: 12px; line-height: 18px; }
@media (max-width: 720px) {
  .dsh-uit-page { padding: 20px 16px 32px; }
  .dsh-uit-header { flex-wrap: wrap; margin-bottom: 18px; }
  .dsh-uit-stats { gap: 8px; }
  .dsh-uit-stat { min-height: 78px; padding: 10px 6px; }
  .dsh-uit-grid { grid-template-columns: minmax(0, 1fr); }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-uit-switch, .dsh-uit-switch::after { transition: none; }
}
`

    // ---------------------------------------------------------------------
    // Icons
    // ---------------------------------------------------------------------

    function UiTweaksPanelIcon({ size = 18 }) {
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
      },
      h('path', { d: 'M4 7h8M18 7h2M4 12h2M12 12h8M4 17h9M19 17h1' }),
      h('circle', { cx: '15', cy: '7', r: '2.2' }),
      h('circle', { cx: '9', cy: '12', r: '2.2' }),
      h('circle', { cx: '16', cy: '17', r: '2.2' }))
    }

    function HideHoverArchiveIcon({ size = 20 }) {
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
      },
      h('path', { d: 'M4.5 7.5h15v12a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5v-12Z' }),
      h('path', { d: 'M3 3.5h18v4H3z' }),
      h('path', { d: 'M9.5 12.5h5' }))
    }

    function HideMoreIcon({ size = 20 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'currentColor',
        'aria-hidden': 'true',
        focusable: 'false',
      },
      h('circle', { cx: '5', cy: '12', r: '1.7' }),
      h('circle', { cx: '12', cy: '12', r: '1.7' }),
      h('circle', { cx: '19', cy: '12', r: '1.7' }))
    }

    function GoalTooltipIcon({ size = 20 }) {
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
      },
      h('path', { d: 'M4.5 5.5h15v10.5h-9L6 19.5V16H4.5V5.5Z' }),
      h('path', { d: 'M8 9h8M8 12.4h5' }))
    }

    // ---------------------------------------------------------------------
    // Feature installation
    // ---------------------------------------------------------------------

    function booleanRef(source, fallback) {
      if (source !== null && typeof source === 'object' && typeof source.subscribe === 'function') {
        const read = () => {
          let value = source
          if (typeof source.get === 'function') value = source.get()
          else if (typeof source.getSnapshot === 'function') value = source.getSnapshot()
          return value === undefined ? fallback : value === true
        }
        return { get: read, getSnapshot: read, subscribe: listener => source.subscribe(listener) }
      }
      const value = typeof source === 'boolean' ? source : fallback
      return { get: () => value, getSnapshot: () => value, subscribe: () => () => {} }
    }

    function applyHideMore(doc, hide) {
      const root = doc?.documentElement
      if (!root || typeof root.setAttribute !== 'function') return false
      if (hide) {
        root.setAttribute(HIDE_MORE_ATTR, '')
        return true
      }
      root.removeAttribute(HIDE_MORE_ATTR)
      return false
    }

    function HiddenArchiveRowButton() {
      return null
    }

    /**
     * Locate the objective cell inside a GoalBar without relying on CSS-module
     * class names. The normal bar renders the glyph, label, objective, and an
     * optional error span; the glyph contains the only SVG.
     */
    function findGoalObjective(bar) {
      if (bar === null || typeof bar !== 'object') return null
      const row = bar.firstElementChild
      if (!row || !row.children) return null
      const candidates = []
      for (const child of row.children) {
        if (child.tagName !== 'SPAN') continue
        if (child.getAttribute?.('role') === 'alert') continue
        if (typeof child.querySelector === 'function' && child.querySelector('svg') !== null) continue
        candidates.push(child)
      }
      return candidates.length >= 2 ? candidates[1] : null
    }

    function isGoalObjectiveTruncated(goal) {
      return Boolean(goal) && goal.clientWidth > 0 && goal.scrollWidth > goal.clientWidth + 1
    }

    function goalObjectiveForTarget(target) {
      if (target === null || typeof target !== 'object' || typeof target.closest !== 'function') return null
      const bar = target.closest(GOAL_BAR_SELECTOR)
      if (!bar) return null
      const objective = findGoalObjective(bar)
      if (objective === null) return null
      if (objective === target) return objective
      return typeof objective.contains === 'function' && objective.contains(target) ? objective : null
    }

    /** Keep the card within the viewport, preferring below the objective, then above. */
    function placeGoalTooltip({ anchor, width, height, viewportWidth, viewportHeight }) {
      const margin = 12
      const gap = 8
      const cardWidth = Math.min(width, Math.max(0, viewportWidth - margin * 2))
      const cardHeight = Math.min(height, Math.max(0, viewportHeight - margin * 2))
      const belowTop = anchor.bottom + gap
      const aboveTop = anchor.top - gap - cardHeight
      const fitsBelow = belowTop + cardHeight <= viewportHeight - margin
      const fitsAbove = aboveTop >= margin
      const side = !fitsBelow && fitsAbove ? 'top' : 'bottom'
      const preferredTop = side === 'top' ? aboveTop : belowTop
      const maxLeft = Math.max(margin, viewportWidth - margin - cardWidth)
      const maxTop = Math.max(margin, viewportHeight - margin - cardHeight)
      return {
        side,
        left: Math.min(Math.max(anchor.left, margin), maxLeft),
        top: Math.min(Math.max(preferredTop, margin), maxTop),
        width: cardWidth,
        height: cardHeight,
      }
    }

    /**
     * Attach a hover/focus tooltip to the shipped GoalBar objective. The goal bar
     * is not slot-addressable, so this decorates its DOM through delegated events
     * and a body portal, without touching the React tree.
     */
    function createGoalTooltip(doc) {
      const inert = { scan() {}, dispose() {} }
      if (!doc || typeof doc.addEventListener !== 'function' || typeof doc.createElement !== 'function' || !doc.body) return inert
      const win = doc.defaultView
      if (!win || typeof win.addEventListener !== 'function') return inert

      const listeners = []
      const listen = (target, type, handler, capture = false) => {
        if (!target || typeof target.addEventListener !== 'function') return
        target.addEventListener(type, handler, capture)
        listeners.push(() => target.removeEventListener(type, handler, capture))
      }
      const schedule = (fn, ms) => typeof win.setTimeout === 'function' ? win.setTimeout(fn, ms) : setTimeout(fn, ms)
      const cancel = id => {
        if (typeof win.clearTimeout === 'function') win.clearTimeout(id)
        else clearTimeout(id)
      }

      const tip = doc.createElement('div')
      tip.setAttribute('class', 'dsh-uit-goal-tip')
      tip.setAttribute(GOAL_TIP_ATTR, '')
      tip.setAttribute('id', GOAL_TIP_ID)
      tip.setAttribute('role', 'tooltip')
      tip.setAttribute('hidden', '')
      doc.body.appendChild(tip)

      let disposed = false
      let observer = null
      let showTimer = null
      let hideTimer = null
      let shownAnchor = null
      let hoverAnchor = null
      let focusedAnchor = null
      let pointerInTip = false

      const cancelShow = () => {
        if (showTimer !== null) {
          cancel(showTimer)
          showTimer = null
        }
      }
      const cancelHide = () => {
        if (hideTimer !== null) {
          cancel(hideTimer)
          hideTimer = null
        }
      }
      const hideNow = () => {
        cancelShow()
        cancelHide()
        shownAnchor = null
        pointerInTip = false
        tip.setAttribute('hidden', '')
        tip.removeAttribute('data-side')
        tip.style.visibility = ''
      }
      const maybeHide = () => {
        if (disposed) return
        if (hoverAnchor !== null || focusedAnchor !== null || pointerInTip) return
        hideNow()
      }
      const scheduleHide = (delay) => {
        cancelHide()
        if (delay <= 0) {
          maybeHide()
          return
        }
        hideTimer = schedule(() => {
          hideTimer = null
          maybeHide()
        }, delay)
      }
      const showTooltip = (anchor) => {
        if (disposed || !anchor || anchor.isConnected === false || !isGoalObjectiveTruncated(anchor)) return false
        const text = anchor.textContent ?? ''
        if (typeof text !== 'string' || text.trim() === '') return false
        tip.textContent = text
        tip.style.visibility = 'hidden'
        tip.removeAttribute('hidden')
        const anchorRect = anchor.getBoundingClientRect()
        const tipRect = tip.getBoundingClientRect()
        const position = placeGoalTooltip({
          anchor: anchorRect,
          width: tipRect.width,
          height: tipRect.height,
          viewportWidth: win.innerWidth || 1024,
          viewportHeight: win.innerHeight || 768,
        })
        tip.style.left = position.left + 'px'
        tip.style.top = position.top + 'px'
        tip.style.visibility = ''
        tip.setAttribute('data-side', position.side)
        shownAnchor = anchor
        return true
      }
      const scheduleShow = (anchor, delay) => {
        cancelShow()
        if (delay <= 0) {
          if (shownAnchor !== null && shownAnchor !== anchor) hideNow()
          showTooltip(anchor)
          return
        }
        showTimer = schedule(() => {
          showTimer = null
          if (disposed) return
          if (hoverAnchor !== anchor && focusedAnchor !== anchor) return
          if (shownAnchor !== null && shownAnchor !== anchor) hideNow()
          showTooltip(anchor)
        }, delay)
      }

      const onPointerOver = (event) => {
        if (event.pointerType === 'touch') return
        const anchor = goalObjectiveForTarget(event.target)
        if (anchor === null || hoverAnchor === anchor) return
        hoverAnchor = anchor
        pointerInTip = false
        cancelHide()
        if (shownAnchor !== null && shownAnchor !== anchor) hideNow()
        if (shownAnchor === anchor) return
        scheduleShow(anchor, GOAL_SHOW_DELAY_MS)
      }
      const onPointerOut = (event) => {
        const anchor = goalObjectiveForTarget(event.target)
        if (anchor === null || hoverAnchor !== anchor) return
        hoverAnchor = null
        if (focusedAnchor === anchor) return
        if (showTimer !== null) {
          cancelShow()
          return
        }
        if (shownAnchor === anchor) scheduleHide(GOAL_HIDE_DELAY_MS)
      }
      const onPointerMove = (event) => {
        if (shownAnchor === null || hoverAnchor !== null) return
        if (typeof event.clientX !== 'number' || typeof event.clientY !== 'number') return
        const rect = tip.getBoundingClientRect()
        const inside = event.clientX >= rect.left && event.clientX <= rect.right
          && event.clientY >= rect.top && event.clientY <= rect.bottom
        if (inside) {
          pointerInTip = true
          cancelHide()
        } else if (pointerInTip) {
          pointerInTip = false
          maybeHide()
        }
      }
      const onFocusIn = (event) => {
        const anchor = goalObjectiveForTarget(event.target)
        if (anchor === null || anchor !== event.target) return
        if (typeof anchor.matches === 'function') {
          try {
            if (!anchor.matches(':focus-visible')) return
          } catch {}
        }
        focusedAnchor = anchor
        cancelHide()
        if (shownAnchor !== null && shownAnchor !== anchor) hideNow()
        if (shownAnchor === anchor) return
        scheduleShow(anchor, 0)
      }
      const onFocusOut = (event) => {
        const anchor = goalObjectiveForTarget(event.target)
        if (anchor === null || focusedAnchor !== anchor) return
        focusedAnchor = null
        if (hoverAnchor === anchor) return
        if (showTimer !== null) cancelShow()
        if (shownAnchor === anchor) scheduleHide(0)
      }
      const onKeyDown = (event) => {
        if (event.key !== 'Escape') return
        if (showTimer !== null || shownAnchor !== null) hideNow()
      }
      const onScroll = (event) => {
        if (event && event.target && typeof tip.contains === 'function' && tip.contains(event.target)) return
        if (showTimer !== null || shownAnchor !== null) hideNow()
      }
      const onResize = () => {
        if (shownAnchor !== null) hideNow()
        scan()
      }
      const onWindowBlur = () => {
        hoverAnchor = null
        focusedAnchor = null
        hideNow()
      }
      const onTipPointerOver = () => {
        pointerInTip = true
        cancelHide()
      }
      const onTipPointerOut = () => {
        pointerInTip = false
        maybeHide()
      }

      const nodeContainsGoalBar = (node) => {
        if (!node || node.nodeType !== 1) return false
        if (typeof node.matches === 'function' && node.matches(GOAL_BAR_SELECTOR)) return true
        return typeof node.querySelector === 'function' && node.querySelector(GOAL_BAR_SELECTOR) !== null
      }
      const targetInsideGoalBar = (target) => {
        if (!target) return false
        const element = target.nodeType === 1 ? target : target.parentElement
        return Boolean(element && typeof element.closest === 'function' && element.closest(GOAL_BAR_SELECTOR) !== null)
      }
      const mutationIsRelevant = (record) => {
        if (targetInsideGoalBar(record.target)) return true
        for (const node of [...(record.addedNodes ?? []), ...(record.removedNodes ?? [])]) {
          if (nodeContainsGoalBar(node)) return true
        }
        return false
      }
      const onMutations = (records) => {
        if (disposed) return
        for (const record of records ?? []) {
          if (mutationIsRelevant(record)) {
            scan()
            return
          }
        }
      }

      function scan() {
        if (disposed) return
        const objectives = new Set()
        const bars = typeof doc.querySelectorAll === 'function' ? doc.querySelectorAll(GOAL_BAR_SELECTOR) : []
        for (const bar of bars) {
          const objective = findGoalObjective(bar)
          if (objective === null) continue
          objectives.add(objective)
          if (isGoalObjectiveTruncated(objective)) {
            if (!objective.hasAttribute(GOAL_FOCUS_ATTR) && !objective.hasAttribute('tabindex')) {
              objective.setAttribute('tabindex', '0')
              objective.setAttribute(GOAL_FOCUS_ATTR, '')
            }
          } else if (objective.hasAttribute(GOAL_FOCUS_ATTR)) {
            if (objective.getAttribute('tabindex') === '0') objective.removeAttribute('tabindex')
            objective.removeAttribute(GOAL_FOCUS_ATTR)
          }
        }
        for (const marked of typeof doc.querySelectorAll === 'function' ? doc.querySelectorAll('[' + GOAL_FOCUS_ATTR + ']') : []) {
          if (objectives.has(marked)) continue
          if (marked.getAttribute('tabindex') === '0') marked.removeAttribute('tabindex')
          marked.removeAttribute(GOAL_FOCUS_ATTR)
        }
        if (shownAnchor !== null) {
          if (!objectives.has(shownAnchor) || !isGoalObjectiveTruncated(shownAnchor)) hideNow()
          else if (tip.textContent !== (shownAnchor.textContent ?? '')) showTooltip(shownAnchor)
        }
      }

      listen(doc, 'pointerover', onPointerOver, true)
      listen(doc, 'pointerout', onPointerOut, true)
      listen(doc, 'pointermove', onPointerMove, true)
      listen(doc, 'focusin', onFocusIn, true)
      listen(doc, 'focusout', onFocusOut, true)
      listen(doc, 'keydown', onKeyDown, true)
      listen(doc, 'scroll', onScroll, true)
      listen(win, 'resize', onResize, false)
      listen(win, 'blur', onWindowBlur, false)
      listen(tip, 'pointerover', onTipPointerOver)
      listen(tip, 'pointerout', onTipPointerOut)

      const Observer = win.MutationObserver ?? (typeof MutationObserver === 'function' ? MutationObserver : null)
      if (Observer) {
        observer = new Observer(onMutations)
        observer.observe(doc.body, { childList: true, subtree: true })
      }

      scan()

      return {
        scan,
        dispose() {
          if (disposed) return
          disposed = true
          cancelShow()
          cancelHide()
          for (const remove of listeners.splice(0)) remove()
          observer?.disconnect()
          observer = null
          for (const marked of typeof doc.querySelectorAll === 'function' ? doc.querySelectorAll('[' + GOAL_FOCUS_ATTR + ']') : []) {
            if (marked.getAttribute('tabindex') === '0') marked.removeAttribute('tabindex')
            marked.removeAttribute(GOAL_FOCUS_ATTR)
          }
          hoverAnchor = null
          focusedAnchor = null
          shownAnchor = null
          pointerInTip = false
          if (tip.parentNode) tip.parentNode.removeChild(tip)
          else tip.remove?.()
        },
      }
    }

    const FEATURES = [
      {
        id: 'hideHoverArchive',
        groupKey: 'group.sessions',
        titleKey: 'feature.hideHoverArchive.title',
        descriptionKey: 'feature.hideHoverArchive.description',
        defaultEnabled: true,
        icon: HideHoverArchiveIcon,
        setup(ctx, enabled) {
          ctx.effect(() => {
            let disposeShadow
            const sync = () => {
              const active = enabled.get() === true
              if (active && disposeShadow === undefined) {
                disposeShadow = ctx.slots.inject(ARCHIVE_SLOT, () => ctx.slots.register({
                  name: ARCHIVE_SLOT,
                  id: 'archive',
                  order: 100,
                  // Shadow the shipped archive cell (priority 0) with an empty entry.
                  priority: -1,
                }, HiddenArchiveRowButton))
              } else if (!active && disposeShadow !== undefined) {
                const dispose = disposeShadow
                disposeShadow = undefined
                dispose()
              }
            }
            sync()
            const unsubscribe = enabled.subscribe(sync)
            return () => {
              unsubscribe()
              if (disposeShadow !== undefined) {
                const dispose = disposeShadow
                disposeShadow = undefined
                dispose()
              }
            }
          }, 'dsh-ui-tweaks: hideHoverArchive')
        },
      },
      {
        id: 'hideMore',
        groupKey: 'group.sidebar',
        titleKey: 'feature.hideMore.title',
        descriptionKey: 'feature.hideMore.description',
        defaultEnabled: false,
        icon: HideMoreIcon,
        setup(ctx, enabled) {
          ctx.effect(() => {
            const sync = () => { applyHideMore(document, enabled.get() === true) }
            sync()
            const unsubscribe = enabled.subscribe(sync)
            return () => {
              unsubscribe()
              applyHideMore(document, false)
            }
          }, 'dsh-ui-tweaks: hideMore')
        },
      },
      {
        id: 'goalTooltip',
        groupKey: 'group.goal',
        titleKey: 'feature.goalTooltip.title',
        descriptionKey: 'feature.goalTooltip.description',
        defaultEnabled: true,
        icon: GoalTooltipIcon,
        setup(ctx, enabled) {
          ctx.effect(() => {
            let controller = null
            const sync = () => {
              const active = enabled.get() === true
              if (active && controller === null) {
                controller = createGoalTooltip(document)
              } else if (!active && controller !== null) {
                controller.dispose()
                controller = null
              }
            }
            sync()
            const unsubscribe = enabled.subscribe(sync)
            return () => {
              unsubscribe()
              if (controller !== null) {
                controller.dispose()
                controller = null
              }
            }
          }, 'dsh-ui-tweaks: goalTooltip')
        },
      },
    ]

    // ---------------------------------------------------------------------
    // Control panel
    // ---------------------------------------------------------------------

    function featureEnabled(feature, state) {
      if (state?.status === 'ready' && state.value !== null && typeof state.value === 'object') {
        const value = state.value[feature.id]
        if (typeof value === 'boolean') return value
      }
      return feature.defaultEnabled === true
    }

    function configState(state) {
      if (state?.status === 'ready') return state.writable === true ? 'ready' : 'readonly'
      if (state?.status === 'unavailable') return 'unavailable'
      return 'loading'
    }

    function configStatus(t, state) {
      switch (configState(state)) {
        case 'ready': return t('status.synced')
        case 'readonly': return t('status.readonly')
        case 'unavailable': return t('status.unavailable')
        default: return t('status.loading')
      }
    }

    function renderStat(label, value) {
      return h('div', { className: 'dsh-uit-stat' },
        h('span', { className: 'dsh-uit-stat-label' }, label),
        h('span', { className: 'dsh-uit-stat-value' }, String(value)))
    }

    function renderFeatureCard(feature, t, enabled, pending, disabled, toggle) {
      const title = t(feature.titleKey)
      return h('li', {
        key: feature.id,
        className: 'dsh-uit-card',
        'data-feature': feature.id,
        'data-enabled': enabled ? 'true' : 'false',
      },
      h('div', { className: 'dsh-uit-card-head' },
        h('span', { className: 'dsh-uit-icon', 'aria-hidden': 'true' }, h(feature.icon, { size: 20 })),
        h('div', { className: 'dsh-uit-card-copy' },
          h('h3', { className: 'dsh-uit-card-title' }, title),
          h('span', { className: 'dsh-uit-tag' }, t(feature.groupKey)))),
      h('p', { className: 'dsh-uit-desc' }, t(feature.descriptionKey)),
      h('div', { className: 'dsh-uit-card-foot' },
        h('span', { className: 'dsh-uit-state', 'data-enabled': enabled ? 'true' : 'false' },
          h('span', { className: 'dsh-uit-dot', 'aria-hidden': 'true' }),
          t(enabled ? 'status.enabled' : 'status.disabled')),
        h('button', {
          type: 'button',
          role: 'switch',
          className: 'dsh-uit-switch',
          'aria-checked': enabled,
          'aria-label': t('toggle.aria', { name: title }),
          'aria-busy': pending ? 'true' : undefined,
          disabled,
          onClick: () => { toggle(feature) },
        })))
    }

    function UiTweaksPanelPage({ t, useConfigForm, setFeature }) {
      const state = useConfigForm(snapshot => snapshot)
      const [pendingId, setPendingId] = React.useState(null)
      const [error, setError] = React.useState('')
      const ready = state?.status === 'ready' && state?.writable === true && state?.value !== undefined
      const disabled = !ready || pendingId !== null
      const enabledCount = FEATURES.reduce((count, feature) => count + (featureEnabled(feature, state) ? 1 : 0), 0)

      const toggle = (feature) => {
        if (disabled) return
        const next = !featureEnabled(feature, state)
        setPendingId(feature.id)
        setError('')
        Promise.resolve()
          .then(() => setFeature(feature.id, next))
          .then((accepted) => {
            setPendingId(null)
            if (!accepted) setError(t('save.failed'))
          }, () => {
            setPendingId(null)
            setError(t('save.failed'))
          })
      }

      return h('div', { className: 'dsh-uit-page', 'data-dsh-ui-tweaks-panel': '' },
        h('div', { className: 'dsh-uit-inner' },
          h('header', { className: 'dsh-uit-header' },
            h('div', { className: 'dsh-uit-heading' },
              h('h1', { className: 'dsh-uit-title' }, t('panel.title')),
              h('p', { className: 'dsh-uit-subtitle' }, t('panel.subtitle'))),
            h('span', {
              className: 'dsh-uit-badge',
              'data-state': configState(state),
              role: 'status',
            }, configStatus(t, state))),
          error === '' ? null : h('p', { className: 'dsh-uit-error', role: 'alert' }, error),
          h('div', { className: 'dsh-uit-stats', role: 'group', 'aria-label': t('overview.label') },
            renderStat(t('overview.available'), FEATURES.length),
            renderStat(t('overview.enabled'), enabledCount),
            renderStat(t('overview.disabled'), FEATURES.length - enabledCount)),
          h('section', { className: 'dsh-uit-section', 'aria-labelledby': 'dsh-uit-features-title' },
            h('div', { className: 'dsh-uit-section-head' },
              h('h2', { className: 'dsh-uit-section-title', id: 'dsh-uit-features-title' }, t('section.features')),
              h('span', { className: 'dsh-uit-count' }, t('section.count', { n: FEATURES.length }))),
            h('ul', { className: 'dsh-uit-grid' }, FEATURES.map(feature => renderFeatureCard(
              feature,
              t,
              featureEnabled(feature, state),
              pendingId === feature.id,
              disabled,
              toggle)))),
          h('p', { className: 'dsh-uit-note' }, t('footer.note'))))
    }

    // ---------------------------------------------------------------------
    // Plugin entry
    // ---------------------------------------------------------------------

    function apply(ctx, config) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-ui-tweaks: dictionaries')
      const t = ctx.locale.bind(NS)

      ctx.effect(() => {
        const style = document.createElement('style')
        style.setAttribute(STYLE_ATTR, '')
        style.textContent = STYLE
        for (const previous of document.querySelectorAll('style[' + STYLE_ATTR + ']')) previous.remove()
        document.head.appendChild(style)
        return () => { style.remove() }
      }, 'dsh-ui-tweaks: styles')

      for (const feature of FEATURES) {
        const enabled = booleanRef(config?.[feature.id], feature.defaultEnabled)
        feature.setup(ctx, enabled)
      }

      const form = ctx.configForms.get(CONFIG_NAMESPACE)

      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: 30,
        label: () => t('panel.title'),
        locale: NS,
      }, UiTweaksPanelIcon))

      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: PANEL_ID,
        locale: NS,
        inject: () => ({
          hooks: { configForm: form },
          setFeature: (field, value) => form.set(field, value),
        }),
      }, UiTweaksPanelPage))
    }

    return {
      inject: ['slots', 'locale', 'configForms'],
      apply,
      internals: {
        NS,
        PANEL_ID,
        CONFIG_NAMESPACE,
        ARCHIVE_SLOT,
        STYLE_ATTR,
        HIDE_MORE_ATTR,
        GOAL_BAR_SELECTOR,
        GOAL_TIP_ATTR,
        GOAL_FOCUS_ATTR,
        GOAL_TIP_ID,
        GOAL_SHOW_DELAY_MS,
        GOAL_HIDE_DELAY_MS,
        FEATURES,
        booleanRef,
        applyHideMore,
        findGoalObjective,
        isGoalObjectiveTruncated,
        goalObjectiveForTarget,
        placeGoalTooltip,
        createGoalTooltip,
        featureEnabled,
        configState,
        configStatus,
        UiTweaksPanelPage,
        HiddenArchiveRowButton,
      },
    }
  },
})
