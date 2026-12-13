# dsh-plugin-web-review

A [DeepSeek Harness](https://github.com/deepseek-ai) bundle that adds one agent preset, **联网审查 / Web review**: a task that can use the same tools as the shipped standard preset, except that every `web_search` and `web_fetch` call waits for your approval first.

The approval card shows exactly what is about to leave the machine:

```
联网搜索：「deepseek harness 插件」「dsh approval seam」
打开网页：https://example.com/page?q=1
```

Nothing is sent until you allow it. A rejection becomes an `APPROVAL_REJECTED` tool error the model can read and react to.

## Install

This bundle is installed from a local directory; it is not published to npm.

```sh
git clone https://github.com/hididi/dsh-plugin-web-review
```

Then in DSH open **Plugins → Add plugin** and point it at the cloned
`dsh-plugin-web-review` directory.

## Use

1. Open **Settings → Agent presets** and confirm **联网审查** is listed under 自定义 / Custom.
2. Start a **new** task and pick 联网审查 in the agent-preset seat. The preset is fixed when a task starts, so an existing conversation cannot switch into it.
3. Every web lookup in that task now asks first.

## Limits

- Only tasks seated on this preset are guarded; other presets keep calling the web directly.
- Unattended runs (headless, ACP, scheduled tasks) and sessions whose approval policy is `never` have no answerer, so the ask resolves as unavailable and the call is **denied** — do not use this preset for background automation.
- The card shows the outgoing queries and URLs, not request headers or credentials.
- The preset's plugin list is a copy of the shipped `standard` composition of the DSH version it was generated against; re-sync it after a DSH upgrade (`scripts/sync-preset.mjs`).

## License

MIT
