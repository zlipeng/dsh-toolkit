import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { DEFAULT_CONFIG, defineConfig } from '../config.js'

const PACKAGE = '@leo.zheng/dsh-ui-tweaks'
const plain = value => JSON.parse(JSON.stringify(value))

/** Minimal fake document for style injection and root-attribute assertions. */
function makeDocument() {
  const styles = []
  const rootAttrs = new Map()
  const documentElement = {
    setAttribute(name, value) { rootAttrs.set(name, String(value)) },
    removeAttribute(name) { rootAttrs.delete(name) },
    hasAttribute(name) { return rootAttrs.has(name) },
  }
  const document = {
    documentElement,
    body: {},
    createElement(tag) {
      const node = {
        tagName: String(tag).toUpperCase(),
        textContent: '',
        attrs: new Map(),
        setAttribute(name, value) { this.attrs.set(name, String(value)) },
        remove() {
          const index = styles.indexOf(node)
          if (index >= 0) styles.splice(index, 1)
        },
      }
      return node
    },
    querySelectorAll(selector) {
      if (selector.startsWith('style[') && selector.endsWith(']')) {
        const attr = selector.slice(6, -1)
        return styles.filter(style => style.attrs.has(attr))
      }
      return []
    },
    head: { appendChild(node) { styles.push(node) } },
  }
  return { document, rootAttrs, styles }
}

/** Load the browser module through a recording __ModuleLoader__. */
function loadPlugin(react) {
  const source = fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8')
  const document = makeDocument()
  let record
  vm.runInNewContext(source, {
    window: { __ModuleLoader__: { load(value) { record = value } } },
    document: document.document,
  })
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
  return { plugin, required, document }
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
    value: { hideHoverArchive: true, hideMore: false },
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
  assert.deepEqual(plain(DEFAULT_CONFIG), { hideHoverArchive: true, hideMore: false })
  assert.deepEqual(Object.keys(schema.fields).sort(), ['hideHoverArchive', 'hideMore'])
  for (const [field, fallback] of [['hideHoverArchive', true], ['hideMore', false]]) {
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
    'feature.hideHoverArchive.title', 'feature.hideHoverArchive.description',
    'feature.hideMore.title', 'feature.hideMore.description',
  ]) {
    assert.ok(key in dictionaries.zh, `zh has ${key}`)
    assert.ok(key in dictionaries.en, `en has ${key}`)
  }

  assert.ok(calls.effects.includes('dsh-ui-tweaks: hideHoverArchive'))
  assert.ok(calls.effects.includes('dsh-ui-tweaks: hideMore'))
  assert.equal(calls.effects.length, 4)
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
  disposeAll()
  assert.equal(document.styles.length, 0)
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
    value: { hideHoverArchive: true, hideMore: false },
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
  assert.deepEqual(plain(stats), ['2', '1', '1'])

  const cards = collect(node, item => item.props?.['data-feature'] !== undefined)
  assert.deepEqual(cards.map(item => item.props['data-feature']), ['hideHoverArchive', 'hideMore'])
  assert.deepEqual(cards.map(item => item.props['data-enabled']), ['true', 'false'])

  const switches = activeSwitches(node)
  assert.equal(switches.length, 2)
  assert.deepEqual(plain(switches.map(item => item.props['aria-checked'])), [true, false])
  assert.deepEqual(plain(switches.map(item => item.props.disabled)), [false, false])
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
    value: { hideHoverArchive: true, hideMore: false },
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
  assert.deepEqual(plain(collect(render(), item => item.props?.className === 'dsh-uit-stat-value').map(item => item.children[0])), ['2', '1', '1'])
})

test('panel disables every switch until the config form is ready and writable', async () => {
  for (const [state, expectedStatus] of [
    [{ status: 'loading', writable: true, revision: 1, value: undefined }, 'loading'],
    [{ status: 'unavailable', writable: true, revision: 1, value: undefined }, 'unavailable'],
    [{ status: 'ready', writable: false, revision: 1, value: { hideHoverArchive: true, hideMore: false } }, 'readonly'],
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
    assert.ok(switches.length === 2)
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
      value: { hideHoverArchive: true, hideMore: false },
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
