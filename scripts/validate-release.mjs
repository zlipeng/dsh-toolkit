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

const features = ['dsh-toolkit-pinned-sessions', 'dsh-toolkit-hide-hover-archive', 'dsh-toolkit-opencode-go-header']
for (const feature of features) {
  const pkg = readJson(`packages/${feature}/package.json`)
  if (pkg.name !== feature || pkg.version !== version) {
    console.error(`${feature} is ${pkg.name}@${pkg.version}, expected ${feature}@${version}`)
    process.exit(1)
  }
  if (manifest.dependencies?.[feature] !== version) {
    console.error(`bundle dependency ${feature} must be exactly ${version}`)
    process.exit(1)
  }
  if (pkg.dsh?.bundle !== undefined) {
    console.error(`${feature} must not be a standalone bundle`)
    process.exit(1)
  }
}

console.log(`dsh-toolkit release ${version}: bundle and ${features.length} feature packages match`)
