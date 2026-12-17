/**
 * Host half: declares the browser-synced configuration and leaves the UI to
 * the client half.
 *
 * A plugin installed from a local directory is linked from the workspace, so
 * Node resolves its bare imports beside the workspace rather than beside the
 * profile's shared node_modules. Try the normal import first, then anchor the
 * resolution at the profile directory (the Host's cwd on Desktop, or
 * DSH_PROFILE_DIR when a launcher exports it).
 */
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { defineConfig } from './config.js'

let z
try {
  z = (await import('@deepseek-ai/schemastery')).default
} catch (firstError) {
  const anchors = [process.env.DSH_PROFILE_DIR, process.cwd()].filter(Boolean)
  let lastError = firstError
  for (const dir of anchors) {
    try {
      const require = createRequire(join(dir, 'package.json'))
      const file = require.resolve('@deepseek-ai/schemastery')
      z = (await import(pathToFileURL(file).href)).default
      break
    } catch (error) {
      lastError = error
    }
  }
  if (z === undefined) throw lastError
}

export const Config = defineConfig(z)

export function apply() {}
