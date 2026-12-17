/** Header the OpenCode Go gateway requires on every inference request. */
const HEADER = 'x-opencode-session'

/** Gateway host this plugin applies to; any route pointing there is covered. */
const HOST = 'opencode.ai'

/** Value used for auxiliary calls that carry no Session id, so they stay routable. */
const FALLBACK_PREFIX = 'dsh-aux-'

export const name = 'opencode-session-header'

/**
 * Contribute the per-conversation routing header the OpenCode Go gateway demands.
 *
 * The header normally comes from pi-ai's catalog provider, which wraps its
 * protocol implementations with `withOpenCodeSessionHeader`. A route that
 * declares `api` (needed once its `models` list adds model ids the installed
 * catalog does not describe) bypasses that wrapper, so this listener supplies
 * the header from the exact prepared call instead.
 *
 * @param ctx - plugin context.
 */
export function apply(ctx) {
  ctx.on('llm-pi-ai/request-headers', (request, headers, next) => {
    const baseURL = typeof request.baseURL === 'string' ? request.baseURL : ''
    if (baseURL.includes(HOST)) {
      const session = request.sessionId === undefined ? `${FALLBACK_PREFIX}${request.provider}` : String(request.sessionId)
      headers.set(HEADER, session)
    }
    return next()
  })
}
