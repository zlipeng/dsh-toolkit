import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { DEFAULT_CONFIG, defineConfig } from '../config.js'

const PACKAGE = '@leo.zheng/dsh-ui-tweaks'
const plain = value => JSON.parse(JSON.stringify(value))

function makeEventTarget() {
  return {
    _listeners: new Map(),
    addEventListener(type, listener) {
      let set = this._listeners.get(type)
      if (set === undefined) {
        set = new Set()
        this._listeners.set(type, set)
      }
      set.add(listener)
    },
    removeEventListener(type, listener) {
      this._listeners.get(type)?.delete(listener)
    },
    dispatch(type, event) {
      for (const listener of [...(this._listeners.get(type) ?? [])]) listener(event)
    },
  }
}

function listenerCount(target) {
  let total = 0
  for (const listeners of target._listeners?.values() ?? []) total += listeners.size
  return total
}

/** Match the small attribute/tag selector subset the UI tweaks controller uses. */
function matchesSelector(element, selector) {
  return selector.split(',').some((part) => {
    part = part.trim()
    if (part === '' || part === ':focus-visible') return false
    const match = /^([a-zA-Z][\w-]*)?(?:\[([\w-]+)(?:=(?:"([^"]*)"|'([^']*)'))?\])?$/.exec(part)
    if (match === null) return false
    const [, tag, attr, doubleQuoted, singleQuoted] = match
    if (tag !== undefined && element.tagName.toLowerCase() !== tag.toLowerCase()) return false
    if (attr !== undefined) {
      if (!element.hasAttribute(attr)) return false
      const expected = doubleQuoted ?? singleQuoted
      if (expected !== undefined && element.getAttribute(attr) !== expected) return false
    }
    return true
  })
}

/** Fake DOM with enough event, traversal and layout surface for the UI tweaks controller. */
function makeDocument() {
  const styles = []
  const observers = []
  let doc

  const makeElement = (tag) => Object.assign({
    nodeType: 1,
    tagName: String(tag).toUpperCase(),
    ownerDocument: doc,
    parentNode: null,
    parentElement: null,
    children: [],
    attrs: new Map(),
    style: {},
    textContent: '',
    clientWidth: 0,
    scrollWidth: 0,
    _rect: { left: 0, top: 0, right: 100, bottom: 30, width: 100, height: 30 },
    _focusVisible: true,
    setAttribute(name, value) { this.attrs.set(String(name), String(value)) },
    getAttribute(name) { return this.attrs.has(name) ? this.attrs.get(name) : null },
    hasAttribute(name) { return this.attrs.has(name) },
    removeAttribute(name) { this.attrs.delete(name) },
    appendChild(child) {
      if (child.parentNode !== null) child.parentNode.removeChild(child)
      child.parentNode = this
      child.parentElement = this
      this.children.push(child)
      return child
    },
    removeChild(child) {
      const index = this.children.indexOf(child)
      if (index >= 0) {
        this.children.splice(index, 1)
        child.parentNode = null
        child.parentElement = null
      }
      return child
    },
    remove() {
      if (this.parentNode !== null) this.parentNode.removeChild(this)
      this._onRemove?.()
    },
    get firstElementChild() { return this.children[0] ?? null },
    get isConnected() {
      let node = this
      while (node.parentNode) node = node.parentNode
      return node === doc.documentElement
    },
    matches(selector) {
      if (selector === ':focus-visible') return this._focusVisible !== false
      return matchesSelector(this, selector)
    },
    closest(selector) {
      let node = this
      while (node !== null) {
        if (node.matches(selector)) return node
        node = node.parentElement
      }
      return null
    },
    querySelectorAll(selector) {
      const out = []
      const walk = (node) => {
        for (const child of node.children) {
          if (matchesSelector(child, selector)) out.push(child)
          walk(child)
        }
      }
      walk(this)
      return out
    },
    querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null },
    contains(node) {
      let current = node
      while (current !== null) {
        if (current === this) return true
        current = current.parentNode
      }
      return false
    },
    getBoundingClientRect() { return this._rect },
  }, makeEventTarget())

  doc = Object.assign({
    defaultView: null,
    documentElement: null,
    head: null,
    body: null,
    createElement(tag) {
      const element = makeElement(tag)
      if (String(tag).toLowerCase() === 'style') {
        styles.push(element)
        element._onRemove = () => {
          const index = styles.indexOf(element)
          if (index >= 0) styles.splice(index, 1)
        }
      }
      return element
    },
    querySelectorAll(selector) { return root.querySelectorAll(selector) },
    querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null },
  }, makeEventTarget())

  const root = makeElement('html')
  const head = makeElement('head')
  const body = makeElement('body')
  doc.documentElement = root
  doc.head = head
  doc.body = body
  root.appendChild(head)
  root.appendChild(body)

  const window = Object.assign({
    innerWidth: 1280,
    innerHeight: 800,
    setTimeout: (fn, ms) => setTimeout(fn, ms),
    clearTimeout: (id) => clearTimeout(id),
  }, makeEventTarget())
  window.MutationObserver = class {
    constructor(callback) {
      this.callback = callback
      this.connected = false
    }
    observe(target, options) {
      this.target = target
      this.options = options
      this.connected = true
      observers.push(this)
    }
    disconnect() { this.connected = false }
    trigger(records) {
      if (this.connected) this.callback(records, this)
    }
  }
  doc.defaultView = window
  return { document: doc, rootAttrs: root.attrs, styles, window, observers }
}

/** Load the browser module through a recording __ModuleLoader__. */
function loadPlugin(react) {
  const source = fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8')
  const harness = makeDocument()
  const window = harness.window
  window.__ModuleLoader__ = { load(value) { harness.record = value } }
  vm.runInNewContext(source, {
    window,
    document: harness.document,
  })
  const record = harness.record
  assert.ok(record, 'the client module loads through __ModuleLoader__')
  assert.equal(record.id, PACKAGE)
  const required = []
  const stub = react ?? {
    createElement() { return null },
    useState() { throw new Error('not rendered in unit tests') },
  }
  const plugin = record.factory((id) => {
    required.push(id)
    if (id === 'react') return stub
    throw new Error(`unexpected module ${id}`)
  })
  return { plugin, required, document: harness, window, observers: harness.observers }
}

/** Minimal React hooks runtime for calling a function component directly. */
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

function collect(node, predicate, out = []) {
  if (node === null || node === undefined) return out
  if (Array.isArray(node)) {
    for (const child of node) collect(child, predicate, out)
    return out
  }
  if (typeof node !== 'object') return out
  if (predicate(node)) out.push(node)
  if (node.children !== undefined) collect(node.children, predicate, out)
  return out
}

function mutableRef(initial) {
  let value = initial
  const listeners = new Set()
  return {
    get() { return value },
    getSnapshot() { return value },
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    set(next) {
      value = next
      for (const listener of [...listeners]) listener()
    },
    listeners,
  }
}

function makeForm(state) {
  const sets = []
  return {
    state,
    sets,
    getSnapshot() { return state },
    subscribe() { return () => {} },
    set(field, value) {
      sets.push([field, value])
      return Promise.resolve(true)
    },
  }
}

function makeContext({ deferInject = false, form } = {}) {
  const calls = {
    effects: [],
    injections: [],
    locale: [],
    forms: [],
    registered: [],
    unregistered: [],
    sets: [],
  }
  const registrations = []
  const deferred = []
  const disposers = []
  const activeForm = form ?? makeForm({
    status: 'ready',
    writable: true,
    revision: 1,
    value: { hideHoverArchive: true, hideMore: false, goalTooltip: true },
  })
  const ctx = {
    effect(fn, label) {
      calls.effects.push(label)
      const dispose = fn()
      assert.equal(typeof dispose, 'function', `effect ${label} returns a disposer`)
      disposers.push(dispose)
      return dispose
    },
    locale: {
      register(ns, dictionaries) {
        calls.locale.push({ ns, dictionaries })
        return () => {}
      },
      bind(ns) {
        calls.bound = ns
        return (key, params) => {
          if (params === undefined) return key
          return `${key} ${JSON.stringify(params)}`
        }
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
        const record = { options, component }
        registrations.push(record)
        calls.registered.push({ name: options.name, id: options.id, key: options.key })
        let disposed = false
        return () => {
          if (disposed) return
          disposed = true
          calls.unregistered.push({ name: options.name, id: options.id, key: options.key })
        }
      },
    },
    configForms: {
      get(ns) {
        calls.forms.push(ns)
        return activeForm
      },
    },
  }
  const disposeAll = () => {
    for (const dispose of disposers.splice(0).reverse()) dispose()
  }
  return { ctx, calls, registrations, deferred, form: activeForm, disposeAll }
}

/** Append the GoalBar DOM shape used by the real composer to the fake document. */
function addGoalBar(harness, { objective = '这是一个会被截断的目标', overflow = true, error = false, editing = false } = {}) {
  const doc = harness.document
  const bar = doc.createElement('div')
  bar.setAttribute('data-goal-bar', 'true')
  const row = doc.createElement('div')
  bar.appendChild(row)

  if (editing) {
    const editor = doc.createElement('textarea')
    editor.value = objective
    row.appendChild(editor)
    doc.body.appendChild(bar)
    return { bar, row, objective: null, label: null, glyph: null, actions: null }
  }

  const glyph = doc.createElement('span')
  glyph.appendChild(doc.createElement('svg'))
  row.appendChild(glyph)
  const label = doc.createElement('span')
  label.textContent = '已暂停的目标'
  row.appendChild(label)
  const objectiveNode = doc.createElement('span')
  objectiveNode.textContent = objective
  objectiveNode.clientWidth = 200
  objectiveNode.scrollWidth = overflow ? 520 : 200
  objectiveNode._rect = { left: 300, top: 120, right: 500, bottom: 140, width: 200, height: 20 }
  row.appendChild(objectiveNode)
  let errorNode = null
  if (error) {
    errorNode = doc.createElement('span')
    errorNode.setAttribute('role', 'alert')
    errorNode.textContent = '操作错误'
    errorNode.clientWidth = 120
    errorNode.scrollWidth = 240
    row.appendChild(errorNode)
  }
  const actions = doc.createElement('div')
  row.appendChild(actions)
  doc.body.appendChild(bar)
  return { bar, row, objective: objectiveNode, label, glyph, actions, error: errorNode }
}

function activeSwitches(node) {
  return collect(node, item => item.props?.role === 'switch')
}

const text = (key, params) => params === undefined ? key : `${key} ${JSON.stringify(params)}`

test('manifest wires the host config, browser entry and display metadata', () => {
  const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  assert.equal(pkg.name, PACKAGE)
  assert.equal(pkg.exports['.'], './index.js')
  assert.equal(pkg.exports['./client'], './client.js')
  assert.equal(pkg.dsh.bundle, undefined)
  assert.equal(pkg.dsh.client.platform, 'web')
  for (const dependency of [
    '@deepseek-ai/dsh-client-locale',
    '@deepseek-ai/dsh-client-ui-layout',
    '@deepseek-ai/dsh-client-ui-sidebar',
    '@deepseek-ai/dsh-client-ui-settings',
    '@deepseek-ai/dsh-client-ui-workspace',
  ]) {
    assert.ok(pkg.dsh.client.inject.includes(dependency), `client inject includes ${dependency}`)
  }
  for (const file of ['index.js', 'config.js', 'client.js', 'locale/zh.json', 'locale/en.json', 'icon.svg', 'README.md', 'LICENSE']) {
    assert.ok(fs.existsSync(new URL(`../${file}`, import.meta.url)), `${file} exists`)
  }
  const zh = JSON.parse(fs.readFileSync(new URL('../locale/zh.json', import.meta.url), 'utf8'))
  const en = JSON.parse(fs.readFileSync(new URL('../locale/en.json', import.meta.url), 'utf8'))
  assert.equal(zh.meta.title, 'UI 优化')
  assert.equal(en.meta.title, 'UI tweaks')
  assert.ok(zh.meta.description.length > 0)
  assert.ok(en.meta.description.length > 0)
})

test('host config declares volatile booleans with the agreed defaults', () => {
  const recorded = new Map()
  const z = {
    boolean() {
      const log = []
      const node = {
        default(value) { log.push(['default', value]); return node },
        volatile() { log.push(['volatile']); return node },
        description(text) { log.push(['description', text]); return node },
      }
      recorded.set(node, log)
      return node
    },
    object(fields) { return { fields } },
  }
  const schema = defineConfig(z)
  assert.deepEqual(plain(DEFAULT_CONFIG), { hideHoverArchive: true, hideMore: false, goalTooltip: true })
  assert.deepEqual(Object.keys(schema.fields).sort(), ['goalTooltip', 'hideHoverArchive', 'hideMore'])
  for (const [field, fallback] of [['hideHoverArchive', true], ['hideMore', false], ['goalTooltip', true]]) {
    const log = recorded.get(schema.fields[field])
    assert.ok(log.some(([op]) => op === 'volatile'), `${field} is volatile`)
    assert.deepEqual(log.find(([op]) => op === 'default'), ['default', fallback])
    assert.ok(log.some(([op, text]) => op === 'description' && typeof text === 'string' && text.length > 0))
  }
})

test('apply wires dictionaries, styles, the panel entry and the main page', async () => {
  const { plugin, required } = loadPlugin()
  const { ctx, calls, registrations, form, disposeAll } = makeContext()
  assert.deepEqual(plain(plugin.inject), ['slots', 'locale', 'configForms'])
  assert.deepEqual(plain(required), ['react'])
  plugin.apply(ctx)

  assert.equal(calls.bound, plugin.internals.NS)
  assert.equal(calls.forms[0], 'toolkit-ui-tweaks')
  assert.deepEqual(plain(calls.injections), [
    'sidebar.workspaces.session.row.action',
    'sidebar.panellist',
    'main',
  ])
  assert.equal(registrations.length, 3)

  const archive = registrations.find(entry => entry.options.name === 'sidebar.workspaces.session.row.action')
  assert.equal(archive.options.id, 'archive')
  assert.equal(archive.options.order, 100)
  assert.ok(archive.options.priority < 0)
  assert.equal(archive.component({}), null)

  const panelEntry = registrations.find(entry => entry.options.name === 'sidebar.panellist')
  assert.equal(panelEntry.options.id, 'dsh-ui-tweaks')
  assert.equal(panelEntry.options.order, 30)
  assert.equal(panelEntry.options.locale, plugin.internals.NS)
  assert.equal(panelEntry.options.label(), 'panel.title')
  assert.equal(typeof panelEntry.component, 'function')

  const page = registrations.find(entry => entry.options.name === 'main')
  assert.equal(page.options.key, 'dsh-ui-tweaks')
  assert.equal(page.options.locale, plugin.internals.NS)
  const injected = page.options.inject()
  assert.equal(injected.hooks.configForm, form)
  assert.equal(typeof injected.setFeature, 'function')
  await injected.setFeature('hideMore', true)
  assert.deepEqual(plain(form.sets), [['hideMore', true]])

  assert.equal(calls.locale.length, 1)
  assert.equal(calls.locale[0].ns, plugin.internals.NS)
  const dictionaries = calls.locale[0].dictionaries
  assert.deepEqual(plain(Object.keys(dictionaries.zh).sort()), plain(Object.keys(dictionaries.en).sort()))
  for (const key of [
    'panel.title', 'panel.subtitle', 'overview.available', 'overview.enabled', 'overview.disabled',
    'section.features', 'status.synced', 'status.loading', 'status.readonly', 'status.unavailable',
    'toggle.aria', 'save.failed', 'footer.note',
    'group.goal',
    'feature.hideHoverArchive.title', 'feature.hideHoverArchive.description',
    'feature.hideMore.title', 'feature.hideMore.description',
    'feature.goalTooltip.title', 'feature.goalTooltip.description',
  ]) {
    assert.ok(key in dictionaries.zh, `zh has ${key}`)
    assert.ok(key in dictionaries.en, `en has ${key}`)
  }

  assert.ok(calls.effects.includes('dsh-ui-tweaks: hideHoverArchive'))
  assert.ok(calls.effects.includes('dsh-ui-tweaks: hideMore'))
  assert.ok(calls.effects.includes('dsh-ui-tweaks: goalTooltip'))
  assert.equal(calls.effects.length, 5)
  disposeAll()
})

test('style rule hides the sidebar More button only under the enabled root attribute', () => {
  const { plugin, document } = loadPlugin()
  const { ctx, disposeAll } = makeContext()
  plugin.apply(ctx)
  assert.equal(document.styles.length, 1)
  const css = document.styles[0].textContent
  assert.match(css, /\[data-dsh-ui-tweaks-hide-more\] \[data-sidebar-scrollport\] nav button\[aria-haspopup="menu"\]\s*\{\s*display: none !important;\s*\}/)
  assert.match(css, /\.dsh-uit-page\s*\{[^}]*overflow-y: auto/)
  assert.match(css, /\.dsh-uit-switch\[aria-checked="true"\]::after/)
  assert.match(css, /\.dsh-uit-goal-tip\s*\{[^}]*background: var\(--dsw-alias-hovercard-bg/)
  assert.match(css, /\.dsh-uit-goal-tip\s*\{[^}]*color: var\(--dsw-alias-hovercard-label-primary/)
  assert.match(css, /\.dsh-uit-goal-tip\[hidden\]\s*\{\s*display: none;/)
  disposeAll()
  assert.equal(document.styles.length, 0)
})

test('goalTooltip helpers locate the objective cell and place the card inside the viewport', () => {
  const { plugin, document: harness } = loadPlugin()
  const helpers = plugin.internals
  const normal = addGoalBar(harness, { objective: '一个很长的目标文本', overflow: true })
  const withError = addGoalBar(harness, { objective: '带错误提示的目标文本', overflow: true, error: true })
  const editing = addGoalBar(harness, { objective: '正在编辑的目标', editing: true })

  assert.equal(helpers.findGoalObjective(normal.bar), normal.objective)
  assert.equal(helpers.findGoalObjective(withError.bar), withError.objective)
  assert.equal(helpers.findGoalObjective(editing.bar), null)
  assert.equal(helpers.isGoalObjectiveTruncated(normal.objective), true)
  normal.objective.clientWidth = 0
  assert.equal(helpers.isGoalObjectiveTruncated(normal.objective), false)
  normal.objective.clientWidth = 200
  normal.objective.scrollWidth = 200
  assert.equal(helpers.isGoalObjectiveTruncated(normal.objective), false)

  const below = helpers.placeGoalTooltip({
    anchor: { left: 100, top: 200, right: 300, bottom: 220 },
    width: 320,
    height: 60,
    viewportWidth: 1280,
    viewportHeight: 800,
  })
  assert.deepEqual(plain(below), { side: 'bottom', left: 100, top: 228, width: 320, height: 60 })

  const above = helpers.placeGoalTooltip({
    anchor: { left: 300, top: 700, right: 500, bottom: 720 },
    width: 320,
    height: 100,
    viewportWidth: 1280,
    viewportHeight: 800,
  })
  assert.deepEqual(plain(above), { side: 'top', left: 300, top: 592, width: 320, height: 100 })

  const clamped = helpers.placeGoalTooltip({
    anchor: { left: 1200, top: 100, right: 1250, bottom: 120 },
    width: 320,
    height: 60,
    viewportWidth: 1280,
    viewportHeight: 800,
  })
  assert.equal(clamped.left, 948)
})

test('goalTooltip marks truncated objectives focusable and follows the synced toggle', () => {
  const { plugin, document: harness } = loadPlugin()
  const { ctx, disposeAll } = makeContext()
  const longGoal = addGoalBar(harness, { overflow: true })
  const shortGoal = addGoalBar(harness, { overflow: false })
  const goalTooltip = mutableRef(true)
  plugin.apply(ctx, { hideHoverArchive: mutableRef(false), hideMore: mutableRef(false), goalTooltip })

  assert.equal(longGoal.objective.getAttribute('tabindex'), '0')
  assert.ok(longGoal.objective.hasAttribute('data-dsh-ui-tweaks-goal-focusable'))
  assert.equal(shortGoal.objective.hasAttribute('tabindex'), false)
  assert.equal(shortGoal.objective.hasAttribute('data-dsh-ui-tweaks-goal-focusable'), false)
  assert.ok(harness.document.querySelector('[data-dsh-ui-tweaks-goal-tip]') !== null)

  shortGoal.objective.scrollWidth = 600
  longGoal.objective.scrollWidth = 200
  harness.window.dispatch('resize', {})
  assert.equal(shortGoal.objective.getAttribute('tabindex'), '0')
  assert.equal(longGoal.objective.hasAttribute('tabindex'), false)
  assert.equal(longGoal.objective.hasAttribute('data-dsh-ui-tweaks-goal-focusable'), false)

  goalTooltip.set(false)
  assert.equal(shortGoal.objective.hasAttribute('tabindex'), false)
  assert.equal(harness.document.querySelector('[data-dsh-ui-tweaks-goal-tip]'), null)
  assert.equal(listenerCount(harness.document), 0)
  assert.equal(listenerCount(harness.window), 0)

  goalTooltip.set(true)
  assert.equal(shortGoal.objective.getAttribute('tabindex'), '0')
  assert.ok(harness.document.querySelector('[data-dsh-ui-tweaks-goal-tip]') !== null)
  assert.equal(longGoal.objective.hasAttribute('tabindex'), false)

  disposeAll()
  assert.equal(shortGoal.objective.hasAttribute('tabindex'), false)
  assert.equal(shortGoal.objective.hasAttribute('data-dsh-ui-tweaks-goal-focusable'), false)
  assert.equal(harness.document.querySelector('[data-dsh-ui-tweaks-goal-tip]'), null)
  assert.equal(goalTooltip.listeners.size, 0)
  for (const observer of harness.observers) assert.equal(observer.connected, false)
  assert.equal(listenerCount(harness.document), 0)
  assert.equal(listenerCount(harness.window), 0)
})

test('goalTooltip watches for goal bars mounted after activation', () => {
  const { plugin, document: harness } = loadPlugin()
  const { ctx, disposeAll } = makeContext()
  plugin.apply(ctx, {
    hideHoverArchive: mutableRef(false),
    hideMore: mutableRef(false),
    goalTooltip: mutableRef(true),
  })
  const observer = harness.observers.at(-1)
  assert.ok(observer, 'a mutation observer is installed')
  assert.equal(observer.connected, true)

  const goal = addGoalBar(harness, { overflow: true })
  assert.equal(goal.objective.hasAttribute('tabindex'), false)
  observer.trigger([{ target: harness.document.body, addedNodes: [goal.bar], removedNodes: [] }])
  assert.equal(goal.objective.getAttribute('tabindex'), '0')

  disposeAll()
  assert.equal(observer.connected, false)
})

test('goalTooltip shows the full objective after a hover delay only while it is truncated and hides on leave', async () => {
  const { plugin, document: harness } = loadPlugin()
  const { ctx, disposeAll } = makeContext()
  const fullText = '这是一个被截断的目标：请完整阅读每一个字，不要遗漏任何内容。'.repeat(2)
  const longGoal = addGoalBar(harness, { objective: fullText, overflow: true })
  const shortGoal = addGoalBar(harness, { objective: '短目标', overflow: false })
  plugin.apply(ctx, {
    hideHoverArchive: mutableRef(false),
    hideMore: mutableRef(false),
    goalTooltip: mutableRef(true),
  })
  const doc = harness.document
  const tip = doc.querySelector('[data-dsh-ui-tweaks-goal-tip]')
  assert.ok(tip)
  assert.equal(tip.hasAttribute('hidden'), true)
  tip._rect = { width: 320, height: 64 }

  doc.dispatch('pointerover', { target: longGoal.objective, pointerType: 'mouse' })
  await new Promise(resolve => setTimeout(resolve, 60))
  assert.equal(tip.hasAttribute('hidden'), true)

  await new Promise(resolve => setTimeout(resolve, 480))
  assert.equal(tip.hasAttribute('hidden'), false)
  assert.equal(tip.textContent, fullText)
  assert.equal(tip.getAttribute('role'), 'tooltip')
  assert.equal(tip.getAttribute('data-side'), 'bottom')
  assert.equal(tip.style.left, '300px')
  assert.equal(tip.style.top, '148px')

  doc.dispatch('pointerout', { target: longGoal.objective, pointerType: 'mouse' })
  await new Promise(resolve => setTimeout(resolve, 560))
  assert.equal(tip.hasAttribute('hidden'), true)

  doc.dispatch('pointerover', { target: longGoal.objective, pointerType: 'mouse' })
  await new Promise(resolve => setTimeout(resolve, 60))
  doc.dispatch('pointerout', { target: longGoal.objective, pointerType: 'mouse' })
  await new Promise(resolve => setTimeout(resolve, 480))
  assert.equal(tip.hasAttribute('hidden'), true)

  doc.dispatch('pointerover', { target: shortGoal.objective, pointerType: 'mouse' })
  await new Promise(resolve => setTimeout(resolve, 540))
  assert.equal(tip.hasAttribute('hidden'), true)

  disposeAll()
  assert.equal(doc.querySelector('[data-dsh-ui-tweaks-goal-tip]'), null)
})

test('goalTooltip shows on keyboard focus and dismisses on blur or Escape', () => {
  const { plugin, document: harness } = loadPlugin()
  const { ctx, disposeAll } = makeContext()
  const goal = addGoalBar(harness, { objective: '一个只能通过键盘聚焦查看的完整目标', overflow: true })
  plugin.apply(ctx, {
    hideHoverArchive: mutableRef(false),
    hideMore: mutableRef(false),
    goalTooltip: mutableRef(true),
  })
  const doc = harness.document
  const tip = doc.querySelector('[data-dsh-ui-tweaks-goal-tip]')
  tip._rect = { width: 320, height: 64 }

  doc.dispatch('focusin', { target: goal.objective })
  assert.equal(tip.hasAttribute('hidden'), false)
  assert.equal(tip.textContent, goal.objective.textContent)

  doc.dispatch('scroll', { target: tip })
  assert.equal(tip.hasAttribute('hidden'), false, 'scrolling the tooltip itself keeps it open')
  doc.dispatch('scroll', { target: doc.body })
  assert.equal(tip.hasAttribute('hidden'), true, 'scrolling the page dismisses the tooltip')

  doc.dispatch('focusout', { target: goal.objective })
  assert.equal(tip.hasAttribute('hidden'), true)

  doc.dispatch('focusin', { target: goal.objective })
  assert.equal(tip.hasAttribute('hidden'), false)
  doc.dispatch('keydown', { key: 'Escape' })
  assert.equal(tip.hasAttribute('hidden'), true)

  goal.objective._focusVisible = false
  doc.dispatch('focusout', { target: goal.objective })
  doc.dispatch('focusin', { target: goal.objective })
  assert.equal(tip.hasAttribute('hidden'), true)

  disposeAll()
})

test('goalTooltip stays open while the pointer moves onto the card and closes after leaving it', async () => {
  const { plugin, document: harness } = loadPlugin()
  const { ctx, disposeAll } = makeContext()
  const goal = addGoalBar(harness, { objective: '一个需要移入卡片查看滚动的很长目标文本', overflow: true })
  plugin.apply(ctx, {
    hideHoverArchive: mutableRef(false),
    hideMore: mutableRef(false),
    goalTooltip: mutableRef(true),
  })
  const doc = harness.document
  const tip = doc.querySelector('[data-dsh-ui-tweaks-goal-tip]')
  tip._rect = { left: 300, top: 148, right: 620, bottom: 212, width: 320, height: 64 }

  doc.dispatch('pointerover', { target: goal.objective, pointerType: 'mouse' })
  await new Promise(resolve => setTimeout(resolve, 540))
  assert.equal(tip.hasAttribute('hidden'), false)

  doc.dispatch('pointerout', { target: goal.objective, pointerType: 'mouse' })
  doc.dispatch('pointermove', { clientX: 350, clientY: 160, pointerType: 'mouse' })
  await new Promise(resolve => setTimeout(resolve, 560))
  assert.equal(tip.hasAttribute('hidden'), false, 'moving onto the tooltip cancels the grace hide')

  doc.dispatch('pointermove', { clientX: 10, clientY: 10, pointerType: 'mouse' })
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(tip.hasAttribute('hidden'), true)
  disposeAll()
})

test('hideHoverArchive installs and removes the archive shadow with the synced value', () => {
  const { plugin } = loadPlugin()
  const { ctx, calls, disposeAll } = makeContext()
  const hideHoverArchive = mutableRef(true)
  const hideMore = mutableRef(false)
  plugin.apply(ctx, { hideHoverArchive, hideMore })

  const activeArchives = () => calls.registered.filter(item => item.name === 'sidebar.workspaces.session.row.action' && item.id === 'archive').length
    - calls.unregistered.filter(item => item.name === 'sidebar.workspaces.session.row.action' && item.id === 'archive').length
  assert.equal(activeArchives(), 1)

  hideHoverArchive.set(false)
  assert.equal(activeArchives(), 0)
  hideHoverArchive.set(true)
  assert.equal(activeArchives(), 1)
  assert.equal(calls.registered.filter(item => item.id === 'archive').length, 2)
  assert.equal(hideHoverArchive.listeners.size, 1)

  disposeAll()
  assert.equal(activeArchives(), 0)
  assert.equal(hideHoverArchive.listeners.size, 0)
  assert.equal(hideMore.listeners.size, 0)
})

test('hideHoverArchive leaves the built-in row action untouched when disabled from the start', () => {
  const { plugin } = loadPlugin()
  const { ctx, calls, disposeAll } = makeContext()
  plugin.apply(ctx, { hideHoverArchive: mutableRef(false), hideMore: mutableRef(false) })
  assert.equal(calls.registered.filter(item => item.id === 'archive').length, 0)
  assert.ok(calls.injections.every(name => name !== 'sidebar.workspaces.session.row.action'))
  disposeAll()
})

test('hideMore follows the synced value through the document root attribute and cleans up', () => {
  const { plugin, document } = loadPlugin()
  const { ctx, disposeAll } = makeContext()
  const hideMore = mutableRef(false)
  const hideHoverArchive = mutableRef(false)
  plugin.apply(ctx, { hideHoverArchive, hideMore })
  const attr = 'data-dsh-ui-tweaks-hide-more'
  assert.equal(document.document.documentElement.hasAttribute(attr), false)

  hideMore.set(true)
  assert.equal(document.document.documentElement.hasAttribute(attr), true)
  hideMore.set(false)
  assert.equal(document.document.documentElement.hasAttribute(attr), false)
  hideMore.set(true)
  assert.equal(document.document.documentElement.hasAttribute(attr), true)

  disposeAll()
  assert.equal(document.document.documentElement.hasAttribute(attr), false)
  assert.equal(document.rootAttrs.size, 0)
})

test('panel renders the overview counts, feature cards and one switch per feature', () => {
  const react = makeHookReact()
  const { plugin } = loadPlugin(react)
  const state = {
    status: 'ready',
    writable: true,
    revision: 4,
    value: { hideHoverArchive: true, hideMore: false, goalTooltip: true },
  }
  react.reset()
  const node = plugin.internals.UiTweaksPanelPage({
    t: text,
    useConfigForm: selector => selector(state),
    setFeature: () => Promise.resolve(true),
  })
  assert.equal(node.props['data-dsh-ui-tweaks-panel'], '')
  assert.equal(collect(node, item => item.props?.className === 'dsh-uit-title')[0].children[0], 'panel.title')
  assert.equal(collect(node, item => item.props?.className === 'dsh-uit-subtitle')[0].children[0], 'panel.subtitle')

  const stats = collect(node, item => item.props?.className === 'dsh-uit-stat-value').map(item => item.children[0])
  assert.deepEqual(plain(stats), ['3', '2', '1'])

  const cards = collect(node, item => item.props?.['data-feature'] !== undefined)
  assert.deepEqual(cards.map(item => item.props['data-feature']), ['hideHoverArchive', 'hideMore', 'goalTooltip'])
  assert.deepEqual(cards.map(item => item.props['data-enabled']), ['true', 'false', 'true'])

  const switches = activeSwitches(node)
  assert.equal(switches.length, 3)
  assert.deepEqual(plain(switches.map(item => item.props['aria-checked'])), [true, false, true])
  assert.deepEqual(plain(switches.map(item => item.props.disabled)), [false, false, false])
  assert.equal(switches[0].props['aria-label'], 'toggle.aria {"name":"feature.hideHoverArchive.title"}')
  assert.equal(collect(node, item => item.props?.role === 'status')[0].props['data-state'], 'ready')
  assert.equal(collect(node, item => item.props?.role === 'status')[0].children[0], 'status.synced')
})

test('panel writes toggles through setFeature and reflects the accepted snapshot', async () => {
  const react = makeHookReact()
  const { plugin } = loadPlugin(react)
  const state = {
    status: 'ready',
    writable: true,
    revision: 4,
    value: { hideHoverArchive: true, hideMore: false, goalTooltip: true },
  }
  const calls = []
  const setFeature = (field, value) => {
    calls.push([field, value])
    state.value = { ...state.value, [field]: value }
    return Promise.resolve(true)
  }
  const render = () => {
    react.reset()
    return plugin.internals.UiTweaksPanelPage({ t: text, useConfigForm: selector => selector(state), setFeature })
  }

  let switches = activeSwitches(render())
  switches[1].props.onClick()
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.deepEqual(plain(calls), [['hideMore', true]])
  switches = activeSwitches(render())
  assert.equal(switches[1].props['aria-checked'], true)
  assert.equal(switches[1].props.disabled, false)

  switches[0].props.onClick()
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.deepEqual(plain(calls), [['hideMore', true], ['hideHoverArchive', false]])
  switches = activeSwitches(render())
  assert.equal(switches[0].props['aria-checked'], false)
  assert.deepEqual(plain(collect(render(), item => item.props?.className === 'dsh-uit-stat-value').map(item => item.children[0])), ['3', '2', '1'])
})

test('panel disables every switch until the config form is ready and writable', async () => {
  for (const [state, expectedStatus] of [
    [{ status: 'loading', writable: true, revision: 1, value: undefined }, 'loading'],
    [{ status: 'unavailable', writable: true, revision: 1, value: undefined }, 'unavailable'],
    [{ status: 'ready', writable: false, revision: 1, value: { hideHoverArchive: true, hideMore: false, goalTooltip: true } }, 'readonly'],
  ]) {
    const react = makeHookReact()
    const { plugin } = loadPlugin(react)
    let writes = 0
    const render = () => {
      react.reset()
      return plugin.internals.UiTweaksPanelPage({
        t: text,
        useConfigForm: selector => selector(state),
        setFeature: () => { writes += 1; return Promise.resolve(true) },
      })
    }
    let switches = activeSwitches(render())
    assert.equal(switches.length, 3)
    assert.ok(switches.every(item => item.props.disabled === true), `${expectedStatus} disables switches`)
    const badge = collect(render(), item => item.props?.role === 'status')[0]
    assert.equal(badge.props['data-state'], expectedStatus)
    const statusKey = expectedStatus === 'ready' ? 'synced' : expectedStatus
    assert.equal(badge.children[0], `status.${statusKey}`)
    switches[1].props.onClick()
    await new Promise(resolve => setTimeout(resolve, 0))
    assert.equal(writes, 0, 'disabled switches never write')
  }
})

test('panel keeps the original value and announces a refused or rejected write', async () => {
  const outcomes = [
    () => Promise.resolve(false),
    () => Promise.reject(new Error('transport failed')),
  ]
  for (const setFeature of outcomes) {
    const react = makeHookReact()
    const { plugin } = loadPlugin(react)
    const state = {
      status: 'ready',
      writable: true,
      revision: 3,
      value: { hideHoverArchive: true, hideMore: false, goalTooltip: true },
    }
    const render = () => {
      react.reset()
      return plugin.internals.UiTweaksPanelPage({ t: text, useConfigForm: selector => selector(state), setFeature })
    }
    activeSwitches(render())[1].props.onClick()
    await new Promise(resolve => setTimeout(resolve, 0))
    const node = render()
    const alert = collect(node, item => item.props?.role === 'alert')
    assert.equal(alert.length, 1)
    assert.equal(alert[0].children[0], 'save.failed')
    const switches = activeSwitches(node)
    assert.equal(switches[1].props['aria-checked'], false)
    assert.equal(switches[1].props.disabled, false)
    assert.equal(switches[1].props['aria-busy'], undefined)
  }
})

test('plugin cleanup restores the built-in rows and unregisters every slot contribution', () => {
  const { plugin, document } = loadPlugin()
  const { ctx, calls, disposeAll } = makeContext()
  const hideHoverArchive = mutableRef(true)
  const hideMore = mutableRef(true)
  plugin.apply(ctx, { hideHoverArchive, hideMore })
  assert.equal(document.document.documentElement.hasAttribute('data-dsh-ui-tweaks-hide-more'), true)

  disposeAll()
  assert.equal(document.styles.length, 0)
  assert.equal(document.document.documentElement.hasAttribute('data-dsh-ui-tweaks-hide-more'), false)
  const unregisteredNames = calls.unregistered.map(item => item.name).sort()
  assert.deepEqual(plain(unregisteredNames), ['sidebar.workspaces.session.row.action'])
  assert.equal(hideHoverArchive.listeners.size, 0)
  assert.equal(hideMore.listeners.size, 0)
})

test('slot injection may be deferred until the owner declares its slot', () => {
  const { plugin } = loadPlugin()
  const { ctx, registrations, deferred } = makeContext({ deferInject: true })
  plugin.apply(ctx, { hideHoverArchive: mutableRef(true), hideMore: mutableRef(false) })
  assert.equal(registrations.length, 0)
  assert.equal(deferred.length, 3)
  for (const callback of deferred) callback()
  assert.equal(registrations.length, 3)
})
