# 联网审查

`联网审查` 是一个 Agent 预设：能力组合与随包的「标准模式」一致，只多一条拦截规则——**每次联网搜索或打开网页真正发出之前，先等人确认**。

## 它做什么

- 会话选中这个预设之后，每次 `web_search` / `web_fetch` 调用都会先出现确认卡。
- 卡片标题就是即将发出的内容，例如：

  - `联网搜索：「deepseek harness 插件」「dsh approval seam」`
  - `打开网页：https://example.com/some/page?q=1`

  多个查询词全部列出；**默认不截断**，调用里附带的其他参数也会追加显示；超长的连续串会换行，卡面高度不够时纵向滚动。
- 只有点允许，调用才会发出。拒绝或撤回都会变成一条工具错误（`APPROVAL_REJECTED` / `APPROVAL_CANCELLED`），模型能看到并据此调整。

- 预设还带一段**系统提示词**（数据安全规则）：会话开头先让你自己输入本会话要用的加密密码（没有固定密码/默认密码）；未经同意不向外网发送任何数据、本地留存资料用你输入的密码加密、任何外网请求先征得同意、可能被他人读取的数据先提醒再执行。详见 README 的「系统提示词」一节。

## 怎么用

1. 新任务页面的模式座位里选 `联网审查`；已经开着的会话可以在输入框上方的座位里切换（只影响这个会话）。
2. 触发一次联网调用，确认卡片出现后自己判断：要发出去的数据对不对，再决定允许还是拒绝。
3. 想关掉，把该会话切回「标准模式」即可。其他会话完全不受影响。

> 预设只能在任务开始时确定。已经有对话轮次的会话固定了组合，切不进来，需要新开任务。

## 配置项

改 `cordis.patch.yml` 里门禁那一行的 `config` 即可，不需要改代码：

| 字段 | 默认 | 作用 |
|---|---|---|
| `tools` | `[web_search, web_fetch]` | 精确工具名；以 `*` 结尾表示前缀匹配，例如 `'mcp__*'` |
| `commandPatterns` | `[]` | 对 shell 工具 `command` 做不区分大小写的正则匹配；命中才询问。留空表示不按命令拦截 |
| `commandTools` | `[bash, pwsh]` | 参与 `commandPatterns` 匹配的 shell 工具名 |
| `commandLabel` | `外联命令` | 命令命中时卡片标题的前缀 |
| `labels` | `联网搜索` / `打开网页` | 各工具标题前缀，按需覆盖 |
| `maxChars` | `0` | `0` 表示不截断；正数则在该长度处截断 |

示例：

```yaml
- id: web-review-gate
  name: 'dsh-plugin-web-review'
  config:
    tools: [web_search, web_fetch, 'mcp__*']
    commandPatterns: ['\b(curl|wget|psql|mysql|redis-cli|ssh|scp|git (push|clone|fetch)|npm|pnpm|pip|uv|docker)\b']
    maxChars: 0
```

## 边界与已知限制

- **只对这个预设下的会话生效。** 其他预设的会话照常直接联网。
- **只拦工具调用这一层。** 模型请求本身、会话日志上传、遥测、连接器 CLI 的外网访问都拦不到；DSH 的沙箱是文件系统维度的，没有网络策略。
- **命令模式必然有漏有误。** `python -c "import requests…"` 这类拦不到，`npm run build` 这类会误报。
- **必须有能应答的人。** 无人值守场景（headless、ACP、定时任务）没有应答者，或会话审批策略为 `never` 时，确认会解析为「不可用」，按规则**拒绝**该调用。
- **卡片只显示标题这一行。** 内置的审批详情区只渲染 shell 命令，不渲染 HTTP 请求体；请求头、鉴权信息不在卡面上。
- 预设的插件列表是从生成时的 DSH 版本随包 `standard` 复制的一份，升级 DSH 后若 standard 增删工具，需要重新运行 `scripts/sync-preset.mjs`。
- 改 `index.js` 后需要重启一次 DeepSeek Harness 才会加载新模块；只改 `cordis.patch.yml` 里的配置不需要。
