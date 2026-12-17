import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const PACKAGE = 'dsh-toolkit-pinned-sessions'

/** Normalize VM-realm values before deep equality checks. */
const plain = value => JSON.parse(JSON.stringify(value))

/** Load the browser module with a recording module loader and a stub module table. */
function loadPlugin(react) {
  const source = fs.readFileSync(path.join(ROOT, 'client.js'), 'utf8')
  let record
  const styleNodes = []
  vm.runInNewContext(source, {
    window: { __ModuleLoader__: { load(value) { record = value } } },
    document: {
      createElement(tag) {
        return {
          tag,
          textContent: '',
          setAttribute() {},
          remove() { styleNodes.splice(styleNodes.indexOf(this), 1) },
        }
      },
      querySelectorAll() { return [] },
      head: { appendChild(node) { styleNodes.push(node) } },
    },
  })
  assert.ok(record, 'the client module loads through __ModuleLoader__')
  assert.equal(record.id, PACKAGE)
  const required = []
  const plugin = record.factory((id) => {
    required.push(id)
    if (react !== undefined) return id === 'react' ? react : { createPortal: (node, host) => ({ node, host }) }
    return {
      createElement() { return null },
      useState() { throw new Error('not rendered in unit tests') },
      useEffect() {},
      useLayoutEffect() {},
      useMemo() {},
      useCallback() {},
    }
  })
  return { plugin, required }
}

/** Minimal hooks runtime for calling a function component directly. */
function makeHookReact() {
  const state = []
  let cursor = 0
  return {
    reset() { cursor = 0 },
    useState(initial) {
      const index = cursor++
      if (!(index in state)) state[index] = typeof initial === 'function' ? initial() : initial
      const set = (value) => {
        state[index] = typeof value === 'function' ? value(state[index]) : value
      }
      return [state[index], set]
    },
    createElement(type, props, ...children) {
      return { type, props: props ?? {}, children: children.flat() }
    },
  }
}

function findNode(node, predicate) {
  if (node === null || node === undefined || typeof node !== 'object') return undefined
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findNode(child, predicate)
      if (found !== undefined) return found
    }
    return undefined
  }
  if (predicate(node)) return node
  return findNode(node.children, predicate)
}

function applyPlugin(plugin, ctx, config) {
  plugin.apply(ctx, config)
}

function makeContext({ deferInject = false } = {}) {
  const calls = { open: [], unpin: [], locale: [], effects: [], injections: [] }
  const registrations = []
  const deferred = []
  const ctx = {
    effect(fn, label) {
      calls.effects.push(label)
      const dispose = fn()
      assert.equal(typeof dispose, 'function', `effect ${label} returns a disposer`)
      return dispose
    },
    locale: {
      register(ns, dictionaries) {
        calls.locale.push({ ns, dictionaries })
        return () => {}
      },
    },
    slots: {
      inject(name, callback) {
        calls.injections.push(name)
        if (deferInject) {
          deferred.push(callback)
          return () => {}
        }
        return callback()
      },
      register(options, component) {
        registrations.push({ options, component })
        return () => {}
      },
    },
    uiWorkspace: {
      openSession(id) { calls.open.push(id) },
      unpinSession(id) { calls.unpin.push(id); return Promise.resolve() },
    },
  }
  return { ctx, calls, registrations, deferred }
}

test('manifest exports the browser module and display metadata', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'))
  assert.equal(pkg.name, PACKAGE)
  assert.equal(pkg.exports['.'], './index.js')
  assert.equal(pkg.exports['./client'], './client.js')
  assert.equal(pkg.dsh.bundle, undefined)
  assert.equal(pkg.dsh.client.platform, 'web')
  for (const file of ['index.js', 'client.js', 'icon.svg', 'README.md']) {
    assert.ok(pkg.files.includes(file), `files includes ${file}`)
  }
  for (const locale of ['en', 'zh']) {
    const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'locale', `${locale}.json`), 'utf8')).meta
    assert.ok(meta.title.length > 0)
    assert.ok(meta.description.length > 0)
  }
})

test('pinned rows exclude archived, blank, hidden-origin and missing sessions', () => {
  const { plugin } = loadPlugin()
  const { buildPinnedRows } = plugin.internals
  const rows = buildPinnedRows({
    pinnedIds: ['archived', 'blank', 'subagent', 'side', 'missing', 'older', 'newer', 'tie-a', 'tie-b'],
    archivedIds: ['archived'],
    sessionsById: {
      archived: { id: 'archived', title: 'Archived', updatedAt: 999 },
      blank: { id: 'blank', title: '', updatedAt: 999, blank: true },
      subagent: { id: 'subagent', title: 'Subagent', updatedAt: 999, origin: 'subagent' },
      side: { id: 'side', title: 'Side', updatedAt: 999, origin: 'side' },
      older: { id: 'older', title: '  Older  ', updatedAt: 100 },
      newer: { id: 'newer', title: 'Newer', updatedAt: 300 },
      'tie-a': { id: 'tie-a', title: 'Tie A', updatedAt: 200 },
      'tie-b': { id: 'tie-b', title: 'Tie B', updatedAt: 200 },
    },
  })
  assert.deepEqual(plain(rows.map(row => row.id)), ['newer', 'tie-a', 'tie-b', 'older'])
  assert.equal(rows[3].title, 'Older')
})

test('pinned rows are stable for duplicate ids and fall back to an empty title', () => {
  const { plugin } = loadPlugin()
  const { buildPinnedRows } = plugin.internals
  const rows = buildPinnedRows({
    pinnedIds: ['a', 'a'],
    sessionsById: { a: { id: 'a', updatedAt: 'not-a-number' } },
  })
  assert.equal(rows.length, 1)
  assert.equal(rows[0].title, '')
  assert.equal(rows[0].updatedAt, 0)
})

test('pinned rows derive the primary status used by the sidebar leading cell', () => {
  const { plugin } = loadPlugin()
  const { buildPinnedRows } = plugin.internals
  const status = (overrides = {}) => ({
    running: false,
    pendingInteraction: undefined,
    completionUnread: false,
    completionFailed: false,
    ...overrides,
  })
  const sessionsById = {
    running: { id: 'running', title: 'Running', updatedAt: 5 },
    pending: { id: 'pending', title: 'Pending', updatedAt: 4 },
    unread: { id: 'unread', title: 'Unread', updatedAt: 3 },
    failed: { id: 'failed', title: 'Failed', updatedAt: 2 },
    idle: { id: 'idle', title: 'Idle', updatedAt: 1 },
    fallback: { id: 'fallback', title: 'Fallback', updatedAt: 0, running: true },
  }
  const statuses = new Map([
    ['running', status({ running: true })],
    ['pending', status({ running: true, pendingInteraction: { kind: 'plan-review' }, completionUnread: true })],
    ['unread', status({ completionUnread: true })],
    ['failed', status({ completionUnread: true, completionFailed: true })],
    ['idle', status()],
  ])
  const rows = buildPinnedRows({
    pinnedIds: ['running', 'pending', 'unread', 'failed', 'idle', 'fallback'],
    archivedIds: [],
    sessionsById,
    statuses,
  })
  const byId = Object.fromEntries(rows.map(row => [row.id, row.state]))
  assert.equal(byId.running, 'ongoing')
  assert.equal(byId.pending, 'warning')
  assert.equal(byId.unread, 'done')
  assert.equal(byId.failed, 'error')
  assert.equal(byId.idle, 'idle')
  assert.equal(byId.fallback, 'ongoing', 'falls back to the summary running flag without a status entry')
})

test('a running subagent catalog entry gives its pinned parent the ongoing loader', () => {
  const { plugin } = loadPlugin()
  const { buildPinnedRows } = plugin.internals
  const sessionList = {
    byId: {
      parent: { id: 'parent', title: 'Parent', updatedAt: 2, running: false },
      child: { id: 'child', parentId: 'parent', title: 'Child', updatedAt: 1, running: true, origin: 'subagent' },
    },
    projectionsBySession: {
      parent: { values: { subagentCatalog: [{ id: 'child' }] } },
    },
  }
  const rows = buildPinnedRows({
    pinnedIds: ['parent'],
    archivedIds: [],
    sessionsById: sessionList.byId,
    sessionList,
    statuses: new Map([['parent', {
      running: false,
      pendingInteraction: undefined,
      completionUnread: false,
      completionFailed: false,
    }]]),
  })
  assert.equal(rows.length, 1)
  assert.equal(rows[0].state, 'ongoing')
})

test('relativeTime matches the built-in sidebar buckets', () => {
  const { plugin } = loadPlugin()
  const { relativeTime } = plugin.internals
  const now = 10_000_000_000
  assert.deepEqual(plain(relativeTime(now - 1, now)), { unit: 'now', n: 0 })
  assert.deepEqual(plain(relativeTime(now - 60_000, now)), { unit: 'minutes', n: 1 })
  assert.deepEqual(plain(relativeTime(now - 3_600_000, now)), { unit: 'hours', n: 1 })
  assert.deepEqual(plain(relativeTime(now - 86_400_000, now)), { unit: 'days', n: 1 })
  assert.deepEqual(plain(relativeTime(now - 30 * 86_400_000, now)), { unit: 'months', n: 1 })
  assert.deepEqual(plain(relativeTime(now - 365 * 86_400_000, now)), { unit: 'years', n: 1 })
  assert.deepEqual(plain(relativeTime(now + 5_000, now)), { unit: 'now', n: 0 })
})

test('mainViewSessionId climbs from a subagent to its listed ancestor', () => {
  const { plugin } = loadPlugin()
  const { mainViewSessionId } = plugin.internals
  const byId = {
    root: { id: 'root', origin: 'user', retainedBy: { mainView: 0 } },
    parent: { id: 'parent', parentId: 'root', origin: 'side', retainedBy: { mainView: 1 } },
    child: { id: 'child', parentId: 'parent', origin: 'subagent', retainedBy: { mainView: 0 } },
  }
  assert.equal(mainViewSessionId(byId), 'root')
  assert.equal(mainViewSessionId({ x: { id: 'x', retainedBy: { mainView: 1 } } }), 'x')
  assert.equal(mainViewSessionId({}), undefined)
})

test('apply registers the controller and row config page under declared slots', () => {
  const { plugin } = loadPlugin()
  const { ctx, calls, registrations } = makeContext()
  const hideMore = { get: () => false, subscribe: () => () => {} }
  applyPlugin(plugin, ctx, { hideMore: hideMore })

  assert.deepEqual(plain(plugin.inject), ['slots', 'locale', 'uiWorkspace'])
  assert.deepEqual(plain(calls.injections), ['sidebar.footer.action', 'plugins.row.config'])
  assert.equal(registrations.length, 2)

  const footer = registrations.find(entry => entry.options.name === 'sidebar.footer.action')
  assert.equal(footer.options.id, 'pinned-sessions-controller')
  assert.equal(footer.options.locale, plugin.internals.NS)
  const injected = footer.options.inject()
  assert.equal(injected.hooks.hideMore, hideMore)
  injected.openSession('session-1')
  injected.unpinSession('session-2')
  assert.deepEqual(plain(calls.open), ['session-1'])
  assert.deepEqual(plain(calls.unpin), ['session-2'])

  const configPage = registrations.find(entry => entry.options.name === 'plugins.row.config')
  assert.equal(configPage.options.key, '@leo.zheng/dsh-toolkit#toolkit-pinned-sessions')
  assert.equal(configPage.options.locale, plugin.internals.NS)

  assert.equal(calls.locale.length, 1)
  assert.equal(calls.locale[0].ns, plugin.internals.NS)
  assert.deepEqual(plain(Object.keys(calls.locale[0].dictionaries.en).sort()), plain(Object.keys(calls.locale[0].dictionaries.zh).sort()))
})

test('slot injection defers registration until each owner declaration exists', () => {
  const { plugin } = loadPlugin()
  const { ctx, registrations, deferred } = makeContext({ deferInject: true })
  applyPlugin(plugin, ctx, undefined)
  assert.equal(registrations.length, 0)
  assert.equal(deferred.length, 2)
  for (const callback of deferred) callback()
  assert.equal(registrations.length, 2)
})

test('apply falls back to a non-hiding config reference when no config arrives', () => {
  const { plugin } = loadPlugin()
  const { ctx, registrations } = makeContext()
  applyPlugin(plugin, ctx, undefined)
  const footer = registrations.find(entry => entry.options.name === 'sidebar.footer.action')
  const injected = footer.options.inject()
  assert.equal(injected.hooks.hideMore.get(), false)
  let notified = 0
  const unsubscribe = injected.hooks.hideMore.subscribe(() => { notified += 1 })
  assert.equal(typeof unsubscribe, 'function')
  assert.equal(notified, 0)
})

/**
 * Minimal element/region stand-in for the three DOM operations the adapter uses.
 * Later sibling and parent links are getters, so insertions and removals are visible.
 */
function fakeDom() {
  const attributes = new Map()
  const more = {
    setAttribute(name) { attributes.set(name, '') },
    removeAttribute(name) { attributes.delete(name) },
    hasAttribute(name) { return attributes.has(name) },
  }
  const anchor = {}
  const region = {
    children: [anchor],
    insertBefore(child, before) {
      const at = this.children.indexOf(before)
      if (at < 0) throw new Error('reference node is not a child')
      const previous = this.children.indexOf(child)
      if (previous >= 0) this.children.splice(previous, 1)
      this.children.splice(this.children.indexOf(before), 0, child)
      child.parentNode = this
    },
  }
  anchor.parentElement = region
  Object.defineProperty(anchor, 'isConnected', { get: () => true })
  const scrollport = {
    children: [anchor],
    querySelector(selector) {
      if (selector === '[data-slot="sidebar.workspaces"]') return anchor
      if (selector === 'nav button[aria-haspopup="menu"]') return more
      return null
    },
    querySelectorAll(selector) {
      if (selector === '[data-dsh-pinned-hide-more]') return attributes.has('data-dsh-pinned-hide-more') ? [more] : []
      return []
    },
    isConnected: true,
  }
  const doc = {
    body: {},
    querySelector(selector) {
      return selector === '[data-sidebar-scrollport]' ? scrollport : null
    },
  }
  const host = {
    parentNode: null,
  }
  Object.defineProperty(host, 'nextSibling', {
    get() {
      if (this.parentNode === null) return null
      const at = this.parentNode.children.indexOf(this)
      return this.parentNode.children[at + 1] ?? null
    },
  })
  return { doc, host, scrollport, anchor, region, more, attributes }
}

test('ensureHost inserts the host immediately before the Workspace browser', () => {
  const { plugin } = loadPlugin()
  const { ensureHost } = plugin.internals
  const { doc, host, scrollport, anchor, region } = fakeDom()

  let result = ensureHost(doc, host)
  assert.equal(result.mounted, true)
  assert.equal(result.scrollport, scrollport)
  assert.equal(result.anchor, anchor)
  assert.deepEqual([...region.children], [host, anchor])
  assert.equal(host.nextSibling, anchor)

  const before = region.children.slice()
  result = ensureHost(doc, host)
  assert.deepEqual([...region.children], before, 'a correct position is left alone')
  assert.equal(result.mounted, true)
})

test('ensureHost reports an absent scrollport or anchor without throwing', () => {
  const { plugin } = loadPlugin()
  const { ensureHost } = plugin.internals
  assert.deepEqual(plain(ensureHost({ querySelector: () => null }, {})), {
    scrollport: null,
    anchor: null,
    mounted: false,
  })
  const scrollport = { querySelector: () => null }
  const result = ensureHost({ querySelector: () => scrollport }, {})
  assert.equal(result.scrollport, scrollport)
  assert.equal(result.anchor, null)
  assert.equal(result.mounted, false)
})

test('applyHideMore marks only the sidebar More trigger and removes the mark again', () => {
  const { plugin } = loadPlugin()
  const { applyHideMore } = plugin.internals
  const { scrollport, more } = fakeDom()

  assert.equal(applyHideMore(scrollport, true), true)
  assert.equal(more.hasAttribute('data-dsh-pinned-hide-more'), true)
  assert.equal(applyHideMore(scrollport, true), true, 'marking is idempotent')
  assert.equal(applyHideMore(scrollport, false), false)
  assert.equal(more.hasAttribute('data-dsh-pinned-hide-more'), false)
  assert.equal(applyHideMore(null, true), false)
})

test('ensureHost rejects an anchor whose parent is missing', () => {
  const { plugin } = loadPlugin()
  const { ensureHost } = plugin.internals
  const anchor = { parentElement: null }
  const scrollport = { querySelector: () => anchor }
  const result = ensureHost({ querySelector: () => scrollport }, { parentNode: null })
  assert.equal(result.anchor, null)
  assert.equal(result.mounted, false)
})

test('the controller pins hideMore to synced config rather than a global setting', async () => {
  const { plugin } = loadPlugin()
  const { ctx, registrations } = makeContext()
  let value = false
  const subscribers = new Set()
  const hideMore = {
    get: () => value,
    getSnapshot: () => value,
    subscribe(listener) {
      subscribers.add(listener)
      return () => subscribers.delete(listener)
    },
  }
  applyPlugin(plugin, ctx, { hideMore })
  const footer = registrations.find(entry => entry.options.name === 'sidebar.footer.action')
  assert.equal(footer.options.inject().hooks.hideMore, hideMore)
  value = true
  for (const listener of subscribers) listener()
  assert.equal(hideMore.get(), true)
})

test('the config page summary is a one-liner', () => {
  const react = makeHookReact()
  const { plugin } = loadPlugin(react)
  react.reset()
  const text = plugin.internals.PluginConfigPage({ view: 'summary', form: undefined, t: key => key })
  assert.equal(text, 'config.summary')
})

test('the config switch writes hideMore with the current revision and reflects the accepted value', async () => {
  const react = makeHookReact()
  const { plugin } = loadPlugin(react)
  const calls = []
  let hideMore = false
  const form = {
    get state() {
      return { status: 'ready', writable: true, revision: 7, value: { hideMore } }
    },
    mutate(ops, revision) {
      calls.push({ ops, revision })
      hideMore = ops[0].value
      return Promise.resolve(true)
    },
  }
  const render = () => {
    react.reset()
    return plugin.internals.PluginConfigPage({ view: 'page', form, t: key => key })
  }

  let node = render()
  let toggle = findNode(node, item => item.props.role === 'switch')
  assert.equal(toggle.props['aria-checked'], false)
  assert.equal(toggle.props.disabled, false)
  toggle.props.onClick()

  await new Promise(resolve => setTimeout(resolve, 0))
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [{
    ops: [{ op: 'set', path: ['hideMore'], value: true }],
    revision: 7,
  }])

  node = render()
  toggle = findNode(node, item => item.props.role === 'switch')
  assert.equal(toggle.props['aria-checked'], true)
  toggle.props.onClick()
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.equal(calls[1].ops[0].value, false)
  assert.equal(calls[1].revision, 7)
})

test('the config switch is disabled until the form is ready and writable', () => {
  const react = makeHookReact()
  const { plugin } = loadPlugin(react)
  const states = [
    { status: 'loading', writable: true, revision: 1, value: { hideMore: false } },
    { status: 'unavailable', writable: true, revision: 1, value: { hideMore: false } },
    { status: 'ready', writable: false, revision: 1, value: { hideMore: false } },
    { status: 'ready', writable: true, revision: undefined, value: { hideMore: false } },
  ]
  for (const state of states) {
    react.reset()
    const node = plugin.internals.PluginConfigPage({
      view: 'page',
      form: { state, mutate: () => { throw new Error('must not write a disabled switch') } },
      t: key => key,
    })
    const toggle = findNode(node, item => item.props.role === 'switch')
    assert.equal(toggle.props.disabled, true)
  }
  react.reset()
  const node = plugin.internals.PluginConfigPage({
    view: 'page',
    form: { state: { status: 'ready', writable: true, revision: 1, value: { hideMore: false } } },
    t: key => key,
  })
  assert.equal(findNode(node, item => item.props.role === 'switch').props.disabled, false)
})

test('a refused or rejected config write leaves the switch value and shows an alert', async () => {
  const react = makeHookReact()
  const { plugin } = loadPlugin(react)
  for (const mutate of [
    () => Promise.resolve(false),
    () => Promise.reject(new Error('transport failed')),
  ]) {
    const form = {
      state: { status: 'ready', writable: true, revision: 3, value: { hideMore: false } },
      mutate,
    }
    const render = () => {
      react.reset()
      return plugin.internals.PluginConfigPage({ view: 'page', form, t: key => key })
    }
    let node = render()
    findNode(node, item => item.props.role === 'switch').props.onClick()
    await new Promise(resolve => setTimeout(resolve, 0))
    node = render()
    const alert = findNode(node, item => item.props.role === 'alert')
    assert.ok(alert, 'failure is announced')
    assert.equal(findNode(node, item => item.props.role === 'switch').props['aria-checked'], false)
  }
})

test('owningGroupKey finds the workspace accounting for a session', () => {
  const { plugin } = loadPlugin()
  const { owningGroupKey } = plugin.internals
  const workspaces = [
    { workspaceId: 'work-a', path: '/work/a', sessionIds: ['s-a'] },
    { workspaceId: 'work-b', path: '/work/b', sessionIds: ['s-b'] },
  ]
  assert.equal(owningGroupKey(workspaces, 's-a'), 'work-a')
  assert.equal(owningGroupKey(workspaces, 's-b'), 'work-b')
  assert.equal(owningGroupKey(workspaces, 'not-listed'), '')
})

test('workspaceAncestorKeys returns nested parents from outer to inner', () => {
  const { plugin } = loadPlugin()
  const { workspaceAncestorKeys } = plugin.internals
  const workspaces = [
    { workspaceId: 'root', path: '/work', sessionIds: [] },
    { workspaceId: 'mid', path: '/work/app', sessionIds: [] },
    { workspaceId: 'leaf', path: '/work/app/web', sessionIds: [] },
    { workspaceId: 'other', path: '/work/other', sessionIds: [] },
  ]
  assert.deepEqual(plain(workspaceAncestorKeys(workspaces, 'leaf')), ['root', 'mid'])
  assert.deepEqual(plain(workspaceAncestorKeys(workspaces, 'root')), [])
  assert.deepEqual(plain(workspaceAncestorKeys(workspaces, '')), [])
  const windows = [
    { workspaceId: 'drive', path: 'C:\\work', sessionIds: [] },
    { workspaceId: 'folder', path: 'C:\\work\\app', sessionIds: [] },
  ]
  assert.deepEqual(plain(workspaceAncestorKeys(windows, 'folder')), ['drive'])
})

test('readWorkspaceGroupBy tolerates missing, invalid and wrapped values', () => {
  const { plugin } = loadPlugin()
  const { readWorkspaceGroupBy } = plugin.internals
  const windowWith = raw => ({ localStorage: { getItem: () => raw } })
  assert.equal(readWorkspaceGroupBy(windowWith(JSON.stringify({ groupBy: 'workspace-tree' }))), 'workspace-tree')
  assert.equal(readWorkspaceGroupBy(windowWith(JSON.stringify({ groupBy: 'flat' }))), 'flat')
  assert.equal(readWorkspaceGroupBy(windowWith('not json')), undefined)
  assert.equal(readWorkspaceGroupBy(windowWith(null)), undefined)
  assert.equal(readWorkspaceGroupBy(undefined), undefined)
})

function makeRevealRow(key, expanded, onExpand) {
  return {
    attrs: new Map([
      ['data-row-key', 'workspace:' + key],
      ['aria-expanded', String(expanded)],
    ]),
    clicks: 0,
    scrolls: [],
    getAttribute(name) { return this.attrs.get(name) ?? null },
    setAttribute(name, value) { this.attrs.set(name, String(value)) },
    click() {
      this.clicks += 1
      if (this.attrs.get('aria-expanded') === 'false') {
        this.attrs.set('aria-expanded', 'true')
        if (onExpand !== undefined) onExpand(this)
      }
    },
    scrollIntoView(options) { this.scrolls.push(options) },
  }
}

function makeRevealDom({ groupBy = 'workspace', rows = [] } = {}) {
  const listArea = {
    rows,
    querySelectorAll(selector) { return selector === '[data-row-key]' ? this.rows.slice() : [] },
  }
  const doc = {
    querySelector(selector) { return selector === '[data-sidebar-list-area]' ? listArea : null },
  }
  const storage = new Map([['dsh.workspace.view.v5', JSON.stringify({ groupBy })]])
  const win = {
    localStorage: { getItem: key => storage.get(key) ?? null },
    requestAnimationFrame(callback) { callback(); return 0 },
  }
  return { doc, win, listArea, storage }
}

test('revealWorkspaceInSidebar expands a collapsed workspace heading and scrolls it into view', async () => {
  const { plugin } = loadPlugin()
  const { revealWorkspaceInSidebar } = plugin.internals
  const row = makeRevealRow('work', false)
  const { doc, win } = makeRevealDom({ rows: [row] })
  assert.equal(await revealWorkspaceInSidebar({ doc, win, groupKey: 'work' }), true)
  assert.equal(row.clicks, 1)
  assert.equal(row.getAttribute('aria-expanded'), 'true')
  assert.deepEqual(plain(row.scrolls), [{ block: 'nearest', behavior: 'smooth' }])
})

test('revealWorkspaceInSidebar leaves an already expanded group expanded and only scrolls it', async () => {
  const { plugin } = loadPlugin()
  const { revealWorkspaceInSidebar } = plugin.internals
  const row = makeRevealRow('work', true)
  const { doc, win } = makeRevealDom({ rows: [row] })
  assert.equal(await revealWorkspaceInSidebar({ doc, win, groupKey: 'work' }), true)
  assert.equal(row.clicks, 0)
  assert.equal(row.scrolls.length, 1)
})

test('revealWorkspaceInSidebar ignores missing groups outside workspace-tree grouping', async () => {
  const { plugin } = loadPlugin()
  const { revealWorkspaceInSidebar } = plugin.internals
  const root = makeRevealRow('root', false)
  const { doc, win } = makeRevealDom({ groupBy: 'workspace', rows: [root] })
  assert.equal(await revealWorkspaceInSidebar({
    doc, win, groupKey: 'leaf', ancestors: ['root'],
  }), false)
  assert.equal(root.clicks, 0)
  assert.equal(root.scrolls.length, 0)
})

test('revealWorkspaceInSidebar expands collapsed ancestors in tree grouping', async () => {
  const { plugin } = loadPlugin()
  const { revealWorkspaceInSidebar } = plugin.internals
  const rows = []
  const leaf = makeRevealRow('leaf', false)
  const mid = makeRevealRow('mid', false, () => { rows.push(leaf) })
  const root = makeRevealRow('root', false, () => { rows.push(mid) })
  rows.push(root)
  const { doc, win } = makeRevealDom({ groupBy: 'workspace-tree', rows })
  assert.equal(await revealWorkspaceInSidebar({
    doc, win, groupKey: 'leaf', ancestors: ['root', 'mid'],
  }), true)
  assert.equal(root.clicks, 1)
  assert.equal(mid.clicks, 1)
  assert.equal(leaf.clicks, 1)
  assert.equal(leaf.getAttribute('aria-expanded'), 'true')
  assert.equal(leaf.scrolls.length, 1)
})

test('revealWorkspaceInSidebar stops when the click that requested it was superseded', async () => {
  const { plugin } = loadPlugin()
  const { revealWorkspaceInSidebar } = plugin.internals
  const row = makeRevealRow('work', false)
  const { doc, win } = makeRevealDom({ rows: [row] })
  assert.equal(await revealWorkspaceInSidebar({
    doc, win, groupKey: 'work', isCurrent: () => false,
  }), false)
  assert.equal(row.clicks, 0)
  assert.equal(row.scrolls.length, 0)
})

function makeSessionRow(sessionId) {
  const attrs = new Map([['data-row-key', 'session:' + sessionId]])
  return {
    scrolls: [],
    getAttribute(name) { return attrs.get(name) ?? null },
    scrollIntoView(options) { this.scrolls.push(options) },
  }
}

function makeOverflowRow(groupKey) {
  const attrs = new Map([
    ['data-row-key', 'overflow:' + groupKey],
    ['aria-expanded', 'false'],
  ])
  return {
    attrs,
    textContent: 'Show 15 more',
    clicks: 0,
    getAttribute(name) { return attrs.get(name) ?? null },
    click() { this.clicks += 1 },
    setText(value) { this.textContent = value },
  }
}

test('revealWorkspaceInSidebar scrolls the target session row when it is already rendered', async () => {
  const { plugin } = loadPlugin()
  const { revealWorkspaceInSidebar } = plugin.internals
  const header = makeRevealRow('work', true)
  const sessionRow = makeSessionRow('target')
  const { doc, win } = makeRevealDom({ rows: [header, sessionRow] })
  assert.equal(await revealWorkspaceInSidebar({
    doc, win, groupKey: 'work', sessionId: 'target',
  }), true)
  assert.equal(header.scrolls.length, 0, 'the session row replaces the heading as the scroll target')
  assert.deepEqual(plain(sessionRow.scrolls), [{ block: 'nearest', behavior: 'smooth' }])
})

test('revealWorkspaceInSidebar opens "show more" rows until the target session is rendered', async () => {
  const { plugin } = loadPlugin()
  const { revealWorkspaceInSidebar } = plugin.internals
  const header = makeRevealRow('work', true)
  const overflow = makeOverflowRow('work')
  const rows = [header, overflow]
  const target = makeSessionRow('target')
  const { doc, win } = makeRevealDom({ rows })
  overflow.click = () => {
    overflow.clicks += 1
    if (overflow.clicks < 3) {
      overflow.textContent = 'Show ' + (15 - overflow.clicks * 5) + ' more'
      return
    }
    overflow.attrs.set('aria-expanded', 'true')
    overflow.textContent = 'Show less'
    rows.push(target)
  }
  assert.equal(await revealWorkspaceInSidebar({
    doc, win, groupKey: 'work', sessionId: 'target',
  }), true)
  assert.equal(overflow.clicks, 3)
  assert.equal(target.scrolls.length, 1)
})

test('revealWorkspaceInSidebar never clicks an already fully expanded "show more" control', async () => {
  const { plugin } = loadPlugin()
  const { revealWorkspaceInSidebar } = plugin.internals
  const header = makeRevealRow('work', true)
  const overflow = makeOverflowRow('work')
  overflow.attrs.set('aria-expanded', 'true')
  const { doc, win } = makeRevealDom({ rows: [header, overflow] })
  assert.equal(await revealWorkspaceInSidebar({
    doc, win, groupKey: 'work', sessionId: 'missing-target',
  }), true)
  assert.equal(overflow.clicks, 0)
  assert.equal(header.scrolls.length, 1)
})

test('revealWorkspaceInSidebar uses an instant scroll when reduced motion is requested', async () => {
  const { plugin } = loadPlugin()
  const { revealWorkspaceInSidebar } = plugin.internals
  const header = makeRevealRow('work', true)
  const sessionRow = makeSessionRow('target')
  const { doc, win } = makeRevealDom({ rows: [header, sessionRow] })
  win.matchMedia = query => ({ matches: query === '(prefers-reduced-motion: reduce)' })
  assert.equal(await revealWorkspaceInSidebar({
    doc, win, groupKey: 'work', sessionId: 'target',
  }), true)
  assert.deepEqual(plain(sessionRow.scrolls), [{ block: 'nearest', behavior: 'auto' }])
  assert.equal(header.scrolls.length, 0)
})
