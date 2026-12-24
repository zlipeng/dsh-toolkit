import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const read = relative => fs.readFileSync(path.join(ROOT, relative), 'utf8')
const readJson = relative => JSON.parse(read(relative))
const readBytes = relative => fs.readFileSync(path.join(ROOT, relative))

const FEATURES = [
  { row: 'toolkit-pinned-sessions', pkg: 'dsh-toolkit-pinned-sessions', dir: 'packages/dsh-toolkit-pinned-sessions', client: true },
  { row: 'toolkit-ui-tweaks', pkg: '@leo.zheng/dsh-ui-tweaks', dir: 'packages/dsh-ui-tweaks', client: true },
  { row: 'toolkit-opencode-go-header', pkg: 'dsh-toolkit-opencode-go-header', dir: 'packages/dsh-toolkit-opencode-go-header', client: false },
]

test('the bundle pins each feature package to its declared version', () => {
  const root = readJson('package.json')
  assert.equal(root.name, '@leo.zheng/dsh-toolkit')
  assert.equal(root.dsh.bundle.patch, './cordis.patch.yml')
  assert.deepEqual(Object.keys(root.dependencies).sort(), FEATURES.map(f => f.pkg).sort())
  for (const feature of FEATURES) {
    const pkg = readJson(`${feature.dir}/package.json`)
    assert.equal(pkg.name, feature.pkg)
    assert.equal(root.dependencies[feature.pkg], pkg.version)
    assert.equal(pkg.dsh?.bundle, undefined, 'feature packages are not standalone bundles')
    assert.ok(read(`${feature.dir}/README.md`).length > 0)
    assert.ok(fs.existsSync(path.join(ROOT, feature.dir, 'icon.svg')))
  }
})

test('the bundle patch inserts one independent row per feature', () => {
  const patch = read('cordis.patch.yml')
  for (const feature of FEATURES) {
    assert.match(patch, new RegExp(`- id: ${feature.row}\\s+name: ['"]?${feature.pkg}['"]?`))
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

test('all published manifests have the release fields the catalog and DSH need', () => {
  const manifests = [
    { dir: '.', file: 'package.json' },
    ...FEATURES.map(feature => ({ dir: feature.dir, file: `${feature.dir}/package.json` })),
  ]
  const installHooks = ['preinstall', 'install', 'postinstall', 'prepare', 'prepack', 'postpack', 'prepublishOnly']

  for (const { dir, file } of manifests) {
    const pkg = readJson(file)
    assert.equal(pkg.repository?.url, 'git+https://github.com/zlipeng/dsh-toolkit.git', `${file} repository`)
    if (dir !== '.') assert.equal(pkg.repository?.directory, dir, `${file} repository.directory`)
    assert.equal(pkg.engines?.dsh, '^0.3.0-rc.2 || ^0.4.0-alpha.1', `${file} DSH compatibility`)
    assert.ok(pkg.engines?.node, `${file} Node compatibility`)
    assert.ok(pkg.exports?.['.'], `${file} exports the main entry`)
    for (const hook of installHooks) assert.equal(pkg.scripts?.[hook], undefined, `${file} has no ${hook} hook`)
    for (const target of Object.values(pkg.exports ?? {})) {
      if (typeof target !== 'string' || target.includes('*')) continue
      assert.ok(fs.existsSync(path.join(ROOT, dir, target)), `${file} exports existing file ${target}`)
    }
  }
})

test('the screenshot manifest follows the catalog convention', () => {
  const screenshots = readJson('screenshots.json')
  const readme = read('README.md')
  assert.ok(Array.isArray(screenshots), 'screenshots.json is an array')
  assert.ok(screenshots.length >= 1 && screenshots.length <= 8, 'screenshots.json lists 1-8 images')
  assert.equal(new Set(screenshots).size, screenshots.length, 'screenshot paths are unique')

  const arePng = bytes => bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  const areJpeg = bytes => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  const areWebp = bytes => bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WEBP'

  for (const screenshot of screenshots) {
    assert.equal(typeof screenshot, 'string')
    assert.ok(screenshot.trim() === screenshot && screenshot.length > 0, 'screenshot paths are trimmed and non-empty')
    assert.ok(!screenshot.startsWith('/') && !screenshot.split('/').includes('..'), 'screenshot paths stay inside the repository')
    assert.ok(!/^[a-z][a-z0-9+.-]*:/i.test(screenshot), 'screenshot paths are relative')
    assert.match(screenshot, /\.(?:png|jpe?g|webp)$/i, 'screenshot is a supported raster image')
    const bytes = readBytes(screenshot)
    assert.ok(bytes.length > 0, `${screenshot} is non-empty`)
    assert.ok(arePng(bytes) || areJpeg(bytes) || areWebp(bytes), `${screenshot} has a supported raster signature`)
    assert.ok(readme.includes(screenshot), `README references ${screenshot}`)
  }
})
