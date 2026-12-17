import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'

const PACKAGE = 'dsh-toolkit-hide-hover-archive'
const SLOT = 'sidebar.workspaces.session.row.action'

function loadPlugin() {
  const source = fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8')
  let record
  vm.runInNewContext(source, {
    window: { __ModuleLoader__: { load(value) { record = value } } },
  })
  assert.ok(record, 'the client module loads through __ModuleLoader__')
  assert.equal(record.id, PACKAGE)
  return record.factory(() => {
    throw new Error('the client module must not import runtime packages')
  })
}

test('shadows the archive hover cell with an empty component', () => {
  const plugin = loadPlugin()
  const calls = []

  plugin.apply({
    slots: {
      inject(name, callback) {
        calls.push({ kind: 'inject', name })
        return callback()
      },
      register(options, component) {
        calls.push({ kind: 'register', options, component })
        return () => {}
      },
    },
  })

  const injection = calls.find(call => call.kind === 'inject')
  const registration = calls.find(call => call.kind === 'register')
  assert.equal(injection.name, SLOT)
  assert.equal(plugin.inject.length, 1)
  assert.equal(plugin.inject[0], 'slots')
  assert.equal(registration.options.name, SLOT)
  assert.equal(registration.options.id, 'archive')
  assert.ok(registration.options.priority < 0)
  assert.equal(registration.component({ sessionId: 'session-1', displayTitle: 'Demo' }), null)
})

test('defers registration until the row-action slot is declared', () => {
  const plugin = loadPlugin()
  let registered = 0
  let injected
  let callback

  plugin.apply({
    slots: {
      inject(name, next) {
        injected = name
        callback = next
      },
      register() {
        registered += 1
        return () => {}
      },
    },
  })

  assert.equal(registered, 0)
  assert.equal(injected, SLOT)
  callback()
  assert.equal(registered, 1)
})

test('returns the slot registration disposer from the injection callback', () => {
  const plugin = loadPlugin()
  const dispose = () => {}
  let returned

  plugin.apply({
    slots: {
      inject(name, callback) {
        returned = callback()
      },
      register() {
        return dispose
      },
    },
  })

  assert.equal(returned, dispose)
})

test('package manifest wires the client entry for the toolkit bundle', () => {
  const manifest = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  assert.equal(manifest.name, PACKAGE)
  assert.equal(manifest.exports['./client'], './client.js')
  assert.equal(manifest.dsh.bundle, undefined)
  assert.equal(manifest.dsh.client.platform, 'web')
  assert.ok(manifest.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-workspace'))
  for (const file of ['client.js', 'index.js', 'icon.svg', 'locale/en.json', 'locale/zh.json']) {
    assert.ok(fs.existsSync(new URL(`../${file}`, import.meta.url)), `${file} exists`)
  }
})

test('host half loads without applying host behavior', async () => {
  const host = await import('../index.js')
  assert.equal(typeof host.apply, 'function')
  assert.doesNotThrow(() => host.apply({}))
})
