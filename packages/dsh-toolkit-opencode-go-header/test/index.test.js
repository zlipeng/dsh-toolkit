import test from 'node:test'
import assert from 'node:assert/strict'

import { apply } from '../index.js'

/** Register the plugin on a stub context and return its waterfall listener. */
function listener() {
  let registered
  apply({
    on(event, handler) {
      assert.equal(event, 'llm-pi-ai/request-headers')
      registered = handler
    },
  })
  assert.equal(typeof registered, 'function')
  return registered
}

const GATEWAY = 'https://opencode.ai/inference/go'

test('sets the session header from the prepared call', () => {
  const headers = new Headers()
  const result = listener()(
    { provider: 'opencode-go', model: 'minimax-m4', baseURL: GATEWAY, sessionId: 'session-1' },
    headers,
    () => headers,
  )

  assert.equal(result.get('x-opencode-session'), 'session-1')
})

test('overrides a static route header', () => {
  const headers = new Headers({ 'x-opencode-session': 'static' })
  const result = listener()(
    { provider: 'opencode-go', baseURL: GATEWAY, sessionId: 'session-2' },
    headers,
    () => headers,
  )

  assert.equal(result.get('x-opencode-session'), 'session-2')
})

test('keeps auxiliary calls routable without a session id', () => {
  const headers = new Headers()
  const result = listener()(
    { provider: 'opencode-go', baseURL: GATEWAY, purpose: 'title' },
    headers,
    () => headers,
  )

  assert.equal(result.get('x-opencode-session'), 'dsh-aux-opencode-go')
})

test('leaves other gateways untouched', () => {
  const headers = new Headers()
  const result = listener()(
    { provider: 'acme', baseURL: 'https://gateway.acme.example/v1', sessionId: 'session-3' },
    headers,
    () => headers,
  )

  assert.equal(result.has('x-opencode-session'), false)
})

test('continues the waterfall and returns its value', () => {
  let called = false
  const sentinel = new Headers({ 'x-final': 'yes' })
  const result = listener()(
    { provider: 'opencode-go', baseURL: GATEWAY, sessionId: 'session-4' },
    new Headers(),
    () => {
      called = true
      return sentinel
    },
  )

  assert.equal(called, true)
  assert.equal(result, sentinel)
})
