# dsh-plugin-web-review（联网审查）

给 DeepSeek Harness 加一个「联网审查」Agent 预设：用这个模式开的任务，**每次联网搜索或打开网页之前都要先经你确认**，确认卡上直接显示即将发出去的查询词和完整网址，你点允许才真正发出。

```
联网搜索：「deepseek harness 插件」「dsh approval seam」
打开网页：https://example.com/page?q=1
```

点拒绝，这次调用就失败（模型会收到 `APPROVAL_REJECTED` 并据此调整），不会偷偷发出去。

- 形态：本地目录插件，不上 npm、不联网校验。
- 生效范围：只有**选中这个预设的任务**被审查，其他预设的任务照常直接联网。
- 完整图文说明（单文件，截图已内嵌）：[使用说明.html](使用说明.html) —— 双击用浏览器打开即可，也可以直接转发。

## 安装

1. 打开 **插件** → **添加插件**。
2. 填写 GitHub 仓库地址或本地目录：

   ```text
   https://github.com/hididi/dsh-plugin-web-review
   ```

3. 点 **安装**。

![添加插件对话框](docs/images/install-3-dialog.jpg)

安装来源请自行确认：插件在本机以你的权限运行。这个插件的全部运行代码就是 `index.js` 与 `cordis.patch.yml`，可以直接读。

## 启用

安装后打开 **设置 → Agent 预设**，在「自定义」分组里确认出现 **联网审查**。想让它成为以后所有新任务的默认，点它旁边的 **设为新任务默认**；只想偶尔用就不用设。

## 使用

1. 新建任务，在输入框上方的模式座位里选 **联网审查**。
2. 正常提需求。模型一调用 `web_search` / `web_fetch`，就会出现确认卡。
3. 看卡上的查询词与网址，判断后点 **允许** 或 **拒绝**。

> 预设只能在任务开始时确定：已经聊过几轮的会话不能切进来，要新开一个任务。

## 审查范围

默认只审 `web_search` 与 `web_fetch`。可以只改配置扩大范围（`cordis.patch.yml` 里门禁那一行的 `config`）：

```yaml
- id: web-review-gate
  name: 'dsh-plugin-web-review'
  config:
    tools: [web_search, web_fetch, 'mcp__*']   # 精确名，或以 * 结尾做前缀匹配
    commandPatterns: ['\b(curl|wget|psql|mysql|redis-cli|ssh|scp|git (push|clone|fetch)|npm|pnpm|pip|uv|docker)\b']
    maxChars: 0                                  # 0 = 不截断
```

| 出网点 | 能否纳入 |
|---|---|
| `web_search` / `web_fetch` | 已纳入 |
| `mcp__*`（远程 MCP、浏览器工具） | 改 `tools` 即可，支持前缀匹配 |
| `bash` 里的 curl / psql / ssh / git push / npm install | 用 `commandPatterns` 按命令模式纳入；脚本内部的请求拦不到 |
| `plugin_manager` 安装动作 | 加入 `tools` 即可（会从 registry 或 git 拉包） |
| 模型请求本身（每轮对话都发给模型提供商） | 拦不到，只能靠路由与上传设置 |
| 会话日志上传、反馈遥测、产品分析 | 拦不到，由设置开关控制 |
| 连接器 CLI（飞书 / 钉钉 / 企微等） | 拦不到，外网访问发生在厂商 CLI 进程里 |

另外，DeepSeek Harness 的沙箱是文件系统维度的（读放行、写限制在工作区与临时目录），**没有网络策略**；所以「能不能联外网」只能在工具层拦。

## 系统提示词（内置数据安全规则）

预设自带一段系统提示词，写在 `cordis.patch.yml` 的 `persona.prefix` 里（作为会话系统提示的开头，所有使用该预设的会话都会带上）：

**会话开头先确认加密密码**：新会话的第一次回复之前，模型会用 `ask_user_question` 问你「本会话要用的加密密码是哪个？请直接输入」。**不提供任何预设选项或默认密码**，由你自己在回答框里输入；跳过或没给密码时会再问一次，直到你给出密码为止。也可以直接在第一条消息里给出密码。选定后本会话一直沿用。

> 提示词里**不写死任何密码**（插件仓库是公开的），密码只存在于当前会话上下文里，每个会话各用各的。

其余规则：

1. 未经我的明确同意，请不要将任何数据发送到外网；确需发送前，必须先征得我的同意。
2. 本会话中凡是要保留在本地用于分析的资料，都必须设置密码保护，使用你自己输入的密码。
3. 与外网发生任何网络请求（例如 `web_search`、`web_fetch`、`curl`、`wget`、`git fetch/push`、`npm` 安装等）之前，都必须先征得我的同意。
4. 本会话产生的任何数据，只要存在被其他人读取或泄露的可能，执行前都要先提醒我、等我同意后再执行；例如保存文档时，先用你自己输入的密码加密再保存。

需要确认时，模型会说明要做什么、将发送或访问的内容、以及可能泄露什么，并用 `ask_user_question` 询问你。

> 这是**提示词层面的约束**（让模型自觉先问、先加密）；真正强制拦截的仍是 `web_search` / `web_fetch` 的确认卡。想让 shell 命令也被弹窗拦截，按「审查范围」一节配置 `commandPatterns`。
>
> 想改这几条规则：改 `cordis.patch.yml` 里 `persona` 的 `prefix`，并同步改 `scripts/sync-preset.mjs` 里的 `standardPrefix` 段落（否则下次同步会覆盖）。改完重新安装插件并新开会话生效。

## 常见问题

**新建会话失败：`agent-preset/not-found: Unknown agent preset: web-review`**
界面里暂存/保存的预设选择指向了已被卸载的预设。刷新页面，或在模式座位里换成一个存在的预设（如「标准模式」）；也可以把插件重新装上，让那个预设重新存在。

**确认卡上的内容还是被截断在 300 字符**
说明进程里跑的还是旧模块。代码本身没有长度上限（`maxChars` 默认 0），重启一次 DeepSeek Harness 即可；只改 `cordis.patch.yml` 里的配置不需要重启。

**定时任务、后台自动化里从来不弹窗？**
不是没生效，而是被拒绝了：无人值守场景（定时任务、ACP、headless）没有能应答的人，会话审批策略为 `never` 时同理，`ask` 会解析为「不可用」并按失败即拒绝处理。这个预设只适合人坐在跟前的会话。

## 目录结构

| 文件 | 作用 |
|---|---|
| `index.js` | 门禁本体：在 `tools/pre-execute` 上对名单内的调用返回 `ask` |
| `cordis.patch.yml` | 预设声明与门禁名单（由 `scripts/sync-preset.mjs` 生成） |
| `scripts/sync-preset.mjs` | 从当前 DeepSeek Harness 的 standard 预设同步能力组合 |
| `scripts/build-guide.mjs` | 生成单文件 `使用说明.html`（截图内嵌为 data URL） |
| `docs/DETAIL.md` | 插件详情页正文 |
| `docs/images/` | 说明用截图 |

## 实现要点

审批走 DSH 自己的审批 seam：门禁在 `tools/pre-execute` 返回 `{ kind: 'ask', reason }`，注册表会调用审批服务，只有人允许（`allowed-once`）才继续执行，其余结果一律变成失败的工具结果。`reason` 会被审批卡片当作标题渲染，所以「要发出去什么」直接写在这里；没有任何自定义 UI，全部复用宿主组件。

## 许可

MIT
