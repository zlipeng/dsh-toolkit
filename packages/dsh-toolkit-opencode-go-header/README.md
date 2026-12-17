# dsh-toolkit-opencode-go-header

Part of `@leo.zheng/dsh-toolkit`. Install the toolkit; this module ships as the bundle's `toolkit-opencode-go-header` row.

A DeepSeek Harness plugin that adds the `x-opencode-session` header to OpenCode Go inference requests.

## Why

The OpenCode Go gateway rejects requests without `x-opencode-session`
(`400 MissingSessionID`) because it cannot route them efficiently. pi-ai's
built-in `opencode-go` provider adds that header itself, but only while the
route is served straight from the installed catalog. A route that declares
`api` — required as soon as its `models` list adds model ids the installed
catalog does not describe — is built from a bare protocol implementation and
loses that wrapper.

This plugin listens to the `llm-pi-ai/request-headers` waterfall and sets the
header from the exact prepared call, so every conversation keeps its own
session id.

## Install

Install the `@leo.zheng/dsh-toolkit` bundle from npm through **Plugins → Add plugin**
(`@leo.zheng/dsh-toolkit`). This module is the bundle's `toolkit-opencode-go-header` row
and can be enabled or disabled on the bundle's page in Plugins.

## Route configuration

The plugin only supplies the header; the route still has to describe the
protocol and endpoint of any model the installed catalog does not know:

```yaml
providers:
  opencode-go:
    api: anthropic-messages
    baseURL: https://opencode.ai/inference/go
    apiKeyEnv: OPENCODE_GO_API_KEY
    models:
      - id: minimax-m4
        name: MiniMax-M4
        contextWindow: 1000000
        maxTokens: 262144
        input: [text, image]
        reasoningEfforts:
          'off':
          low: low
          medium: medium
          high: high
          xhigh: xhigh
          max: max
```

A static `x-opencode-session` on the route is unnecessary once this plugin is
active: the plugin overrides it with the real per-conversation id.

## Behavior

- Applies to every route whose resolved model `baseURL` contains `opencode.ai`.
- Uses `request.sessionId`; auxiliary calls without one get
  `dsh-aux-<provider>` so they stay routable instead of failing.
- Overrides a static `x-opencode-session` configured on the route.
- Runs synchronously and only touches the request-owned `Headers` object, as the
  waterfall requires; it registers through `ctx.on` so unload removes it.

## Display metadata

`locale/en.json` and `locale/zh.json` provide the title and description shown in
**Plugins**; `icon.svg` is the row artwork.

## Test

```sh
npm test
```

The suite exercises the waterfall listener directly: session id injection,
override of a static header, the auxiliary fallback, the host filter, and
that `next()`'s return value is passed through.

## Limits

- Depends on the `llm-pi-ai/request-headers` waterfall, so only pi-ai adapter
  inference calls are covered; model discovery is not.
- A route on `opencode.ai` using a protocol other than `anthropic-messages` also
  receives the header; the gateway ignores it there.

## License

MIT
