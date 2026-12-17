import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const read = relative => fs.readFileSync(path.join(ROOT, relative), 'utf8')
const readJson = relative => JSON.parse(read(relative))

const FEATURES = [
  { row: 'toolkit-pinned-sessions', pkg: 'dsh-toolkit-pinned-sessions', dir: 'packages/dsh-toolkit-pinned-sessions', client: true },
  { row: 'toolkit-hide-hover-archive', pkg: 'dsh-toolkit-hide-hover-archive', dir: 'packages/dsh-toolkit-hide-hover-archive', client: true },
  { row: 'toolkit-opencode-go-header', pkg: 'dsh-toolkit-opencode-go-header', dir: 'packages/dsh-toolkit-opencode-go-header', client: false },
]

test('the bundle declares the three feature packages at the same version', () => {
  const root = readJson('package.json')
  assert.equal(root.name, '@leo.zheng/dsh-toolkit')
  assert.equal(root.dsh.bundle.patch, './cordis.patch.yml')
  assert.deepEqual(Object.keys(root.dependencies).sort(), FEATURES.map(f => f.pkg).sort())
  for (const feature of FEATURES) {
    assert.equal(root.dependencies[feature.pkg], root.version)
    const pkg = readJson(`${feature.dir}/package.json`)
    assert.equal(pkg.name, feature.pkg)
    assert.equal(pkg.version, root.version)
    assert.equal(pkg.dsh?.bundle, undefined, 'feature packages are not standalone bundles')
    assert.ok(read(`${feature.dir}/README.md`).length > 0)
    assert.ok(fs.existsSync(path.join(ROOT, feature.dir, 'icon.svg')))
  }
})

test('the bundle patch inserts one independent row per feature', () => {
  const patch = read('cordis.patch.yml')
  for (const feature of FEATURES) {
    assert.match(patch, new RegExp(`- id: ${feature.row}\\s+name: ${feature.pkg}`))
  }
  assert.equal((patch.match(/^ {4}- id:/gm) ?? []).length, FEATURES.length)
})

test('client features declare a browser entry; the header feature is host-only', () => {
  for (const feature of FEATURES) {
    const pkg = readJson(`${feature.dir}/package.json`)
    if (feature.client) {
      assert.equal(pkg.dsh.client.platform, 'web')
      assert.equal(pkg.exports['./client'], './client.js')
      assert.ok(fs.existsSync(path.join(ROOT, feature.dir, 'client.js')))
    } else {
      assert.equal(pkg.dsh, undefined)
    }
    assert.ok(fs.existsSync(path.join(ROOT, feature.dir, 'index.js')))
  }
})

test('the bundle package has display metadata and publish files', () => {
  const root = readJson('package.json')
  for (const file of ['index.js', 'cordis.patch.yml', 'icon.svg', 'README.md', 'LICENSE']) {
    assert.ok(root.files.includes(file), `files includes ${file}`)
    assert.ok(fs.existsSync(path.join(ROOT, file)), `${file} exists`)
  }
  for (const locale of ['en', 'zh']) {
    const meta = readJson(`locale/${locale}.json`).meta
    assert.ok(meta.title.length > 0)
    assert.ok(meta.description.length > 0)
  }
})
