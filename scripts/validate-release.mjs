import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const readJson = relative => JSON.parse(fs.readFileSync(path.join(root, relative), 'utf8'))
const tag = process.env.GITHUB_REF_NAME ?? process.argv[2] ?? ''
const version = tag.startsWith('v') ? tag.slice(1) : tag
const manifest = readJson('package.json')

if (!version || manifest.version !== version) {
  console.error(`release tag ${tag || '(missing)'} does not match package.json version ${manifest.version}`)
  process.exit(1)
}

const features = [
  { dir: 'dsh-toolkit-pinned-sessions', name: 'dsh-toolkit-pinned-sessions' },
  { dir: 'dsh-ui-tweaks', name: '@leo.zheng/dsh-ui-tweaks' },
  { dir: 'dsh-toolkit-opencode-go-header', name: 'dsh-toolkit-opencode-go-header' },
]
for (const feature of features) {
  const pkg = readJson(`packages/${feature.dir}/package.json`)
  if (pkg.name !== feature.name) {
    console.error(`expected package ${feature.name}, found ${pkg.name}`)
    process.exit(1)
  }
  if (manifest.dependencies?.[feature.name] !== pkg.version) {
    console.error(`bundle dependency ${feature.name} must be exactly its package version ${pkg.version}`)
    process.exit(1)
  }
  if (pkg.dsh?.bundle !== undefined) {
    console.error(`${feature.name} must not be a standalone bundle`)
    process.exit(1)
  }
}

console.log(`dsh-toolkit release ${version}: bundle and ${features.length} pinned feature dependencies match`)
