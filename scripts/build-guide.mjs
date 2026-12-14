// Generate 使用说明.html — one self-contained page (screenshots inlined as data
// URLs) so the guide can be read or sent as a single file, with no side assets.
//
//   ELECTRON_RUN_AS_NODE=1 "$DSH_NODE_EXECUTABLE" scripts/build-guide.mjs
//
// None of the styles or markup is loaded from the network; the page works from
// a file:// URL, an email attachment, or a chat preview.
import { readFileSync, writeFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')

/** Inline one image as a data URL. */
function inline(relative) {
  const file = path.join(root, relative)
  const bytes = readFileSync(file)
  const mime = relative.endsWith('.png') ? 'image/png' : 'image/jpeg'
  return { src: `data:${mime};base64,${bytes.toString('base64')}`, bytes: statSync(file).size }
}

const img = {
  plugins: inline('docs/images/install-1-plugins.jpg'),
  add: inline('docs/images/install-2-add.jpg'),
  dialog: inline('docs/images/install-3-dialog.jpg'),
  url: inline('docs/images/install-4-url.jpg'),
  notFound: inline('docs/images/faq-not-found.jpg'),
}

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>dsh-plugin-web-review · 使用说明</title>
<style>
  :root {
    color-scheme: light dark;
    --bg: #ffffff;
    --fg: #1c1c1e;
    --muted: #6b6b70;
    --line: #e6e6ea;
    --card: #f7f7f9;
    --accent: #0a7cff;
    --warn-bg: #fff8e6;
    --warn-line: #f0d9a0;
    --code-bg: #f2f2f5;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #131315;
      --fg: #e9e9ec;
      --muted: #9a9aa2;
      --line: #2a2a2f;
      --card: #1a1a1e;
      --accent: #62a8ff;
      --warn-bg: #2a2317;
      --warn-line: #4a3c1e;
      --code-bg: #202026;
    }
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 40px 20px 80px;
    background: var(--bg);
    color: var(--fg);
    font: 16px/1.75 -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Segoe UI", sans-serif;
  }
  main { max-width: 860px; margin: 0 auto; }
  h1 { font-size: 30px; line-height: 1.3; margin: 0 0 8px; letter-spacing: -0.01em; }
  h2 { font-size: 21px; margin: 48px 0 12px; padding-top: 18px; border-top: 1px solid var(--line); }
  h3 { font-size: 17px; margin: 28px 0 8px; }
  p, li { color: var(--fg); }
  .lead { color: var(--muted); font-size: 16px; margin: 0 0 24px; }
  .meta { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 28px; }
  .tag { font-size: 13px; color: var(--muted); border: 1px solid var(--line); border-radius: 999px; padding: 3px 12px; }
  .card { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 18px 20px; margin: 20px 0; }
  .warn { background: var(--warn-bg); border: 1px solid var(--warn-line); border-radius: 14px; padding: 14px 18px; margin: 20px 0; }
  .warn strong { display: block; margin-bottom: 4px; }
  nav { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 14px 20px 16px; margin: 0 0 8px; }
  nav ol { margin: 6px 0 0; padding-left: 22px; }
  nav a { color: var(--accent); text-decoration: none; }
  nav a:hover { text-decoration: underline; }
  figure { margin: 18px 0 24px; }
  figure img { width: 100%; height: auto; display: block; border: 1px solid var(--line); border-radius: 12px; }
  figcaption { color: var(--muted); font-size: 13px; margin-top: 8px; }
  code, kbd { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 0.92em; }
  code { background: var(--code-bg); border-radius: 5px; padding: 1px 5px; }
  pre { background: var(--code-bg); border: 1px solid var(--line); border-radius: 12px; padding: 14px 16px; overflow-x: auto; }
  pre code { background: none; padding: 0; }
  table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 15px; }
  th, td { text-align: left; padding: 9px 10px; border-bottom: 1px solid var(--line); vertical-align: top; }
  th { color: var(--muted); font-weight: 600; }
  ol, ul { padding-left: 24px; }
  li { margin: 6px 0; }
  .step { display: inline-block; min-width: 22px; height: 22px; line-height: 22px; text-align: center; border-radius: 999px; background: var(--accent); color: #fff; font-size: 13px; font-weight: 600; margin-right: 8px; }
  footer { margin-top: 56px; padding-top: 18px; border-top: 1px solid var(--line); color: var(--muted); font-size: 13px; }
</style>
</head>
<body>
<main>

<h1>dsh-plugin-web-review</h1>
<p class="lead">给 DeepSeek Harness 加一个「联网审查」模式：用这个模式开的任务，每次联网搜索或打开网页之前，都会先弹一张确认卡，把即将发出去的查询词、网址完整显示出来，你点允许才真正发出。</p>
<div class="meta">
  <span class="tag">宿主版本要求：DeepSeek Harness ^0.2.2-rc.5 或 ^0.3.0-rc.1</span>
  <span class="tag">形态：本地目录插件（不上 npm）</span>
  <span class="tag">生效范围：仅选中该预设的任务</span>
</div>

<nav>
  <strong>目录</strong>
  <ol>
    <li><a href="#install">安装</a></li>
    <li><a href="#enable">启用模式</a></li>
    <li><a href="#use">使用与判断</a></li>
    <li><a href="#faq">常见问题</a></li>
    <li><a href="#scope">审查范围与边界</a></li>
    <li><a href="#files">文件与配置</a></li>
  </ol>
</nav>

<h2 id="install">1. 安装</h2>
<p>插件从 GitHub 仓库或本地目录安装，不经过 npm。三种填法都支持：包名、GitHub 仓库地址、本地目录路径。</p>

<h3><span class="step">1</span>打开「插件」</h3>
<p>左侧栏点 <strong>插件</strong>，进入「安装、启用和配置插件」页面。</p>
<figure>
  <img src="${img.plugins.src}" alt="左侧栏的插件入口">
  <figcaption>左侧栏 → 插件</figcaption>
</figure>

<h3><span class="step">2</span>点「添加插件」</h3>
<figure>
  <img src="${img.add.src}" alt="插件页右上角的添加插件按钮">
  <figcaption>插件页右上角 → 添加插件</figcaption>
</figure>

<h3><span class="step">3</span>填安装来源</h3>
<p>在输入框里填仓库地址：</p>
<pre><code>https://github.com/hididi/dsh-plugin-web-review</code></pre>
<p>也可以填本地已克隆的目录路径，例如 <code>/Users/you/dsh-plugin-web-review</code>。填完后点 <strong>安装</strong>。</p>
<figure>
  <img src="${img.dialog.src}" alt="添加插件对话框">
  <figcaption>「添加插件」对话框：包名、GitHub 仓库地址或本地目录路径</figcaption>
</figure>
<figure>
  <img src="${img.url.src}" alt="填入仓库地址并点击安装">
  <figcaption>填入仓库地址 → 安装</figcaption>
</figure>

<div class="warn">
  <strong>安装来源请自行确认</strong>
  插件在本机以你的权限运行，来源不明的插件可能损坏 DeepSeek Harness，或读取、泄露你的数据。这个插件的全部代码就是 <code>index.js</code> 与 <code>cordis.patch.yml</code>，可以直接读。
</div>

<h2 id="enable">2. 启用模式</h2>
<p>安装后，插件会在 <strong>设置 → Agent 预设</strong> 里贡献一个名为「联网审查」的模式。</p>
<ol>
  <li>打开 <strong>设置 → Agent 预设</strong>，在「自定义」分组里确认能看到「联网审查」。</li>
  <li>想让它成为以后所有新任务的默认，点它旁边的 <strong>设为新任务默认</strong>；只想偶尔用，就不用设。</li>
</ol>
<div class="warn">
  <strong>「默认模式」和「本次选择」是两处设置</strong>
  预设一旦被卸载，保存的默认值不会自动改回标准模式，新建会话会报 <code>agent-preset/not-found</code>（见下一节）。
</div>

<h2 id="use">3. 使用与判断</h2>
<ol>
  <li>点 <strong>新会话</strong>，在输入框上方的模式座位里选 <strong>联网审查</strong>。</li>
  <li>正常提需求。模型一旦要用 <code>web_search</code> 或 <code>web_fetch</code>，会先出现确认卡。</li>
  <li>确认卡标题就是即将发出的内容，例如：
    <pre><code>联网搜索：「deepseek harness 插件」「dsh approval seam」
打开网页：https://example.com/page?q=1</code></pre>
    多个查询词全部列出，不截断；调用里如果有别的参数，也会附在末尾。
  </li>
  <li>判断后再决定：<strong>允许</strong>就发出这一次；<strong>拒绝</strong>则这次调用失败，模型会收到 <code>APPROVAL_REJECTED</code> 并据此调整，不会重试到你点允许为止。</li>
</ol>
<div class="card">
  <strong>什么时候该拒绝</strong>
  <ul>
    <li>查询词里带了不该外发的内部名词、主机名、人名、客户名；</li>
    <li>要抓的 URL 指向内网或带签名的私有链接；</li>
    <li>明明本地文件里有答案，不需要联网。</li>
  </ul>
</div>

<h2 id="faq">4. 常见问题</h2>

<h3>新建会话失败：<code>agent-preset/not-found</code></h3>
<figure>
  <img src="${img.notFound.src}" alt="新建会话失败提示">
  <figcaption>界面里选过的预设已经被卸载，于是新建会话时找不到它</figcaption>
</figure>
<p>原因不是装坏了，而是「界面里选过的预设」和「实际存在的预设」对不上：</p>
<ul>
  <li>新建任务页的模式座位还暂存着已经卸载的预设，创建会话时被发给宿主，宿主在名单里找不到；</li>
  <li>或者保存的默认模式指向了已卸载的预设。</li>
</ul>
<p>处理：刷新页面（或用模式座位换一个存在的预设，例如「标准模式」）；也可以直接把插件重新装上，让那个预设重新存在。</p>

<h3>确认卡上的内容还是被截断在 300 字符</h3>
<p>说明进程里还在跑旧模块。代码本身已经没有长度上限（<code>maxChars</code> 默认 0），重启一次 DeepSeek Harness 即可。只改 <code>cordis.patch.yml</code> 里的配置不需要重启。</p>

<h3>定时任务、后台自动化里从来不弹窗？</h3>
<p>不是没生效，而是被拒绝了。无人值守场景（定时任务、ACP、headless）没有能应答的人，会话的审批策略为 <code>never</code> 时也一样，<code>ask</code> 会解析为「不可用」，按失败即拒绝处理。所以这个模式只适合人坐在跟前的会话，别用在后台自动任务上。</p>

<h3>为什么只能审联网，不能审别的？</h3>
<p>因为它拦的是工具调用这一层。默认名单只有 <code>web_search</code> 与 <code>web_fetch</code>；想扩到 MCP 工具、外网数据库命令、浏览器工具等，改下一节的名单即可。</p>

<h2 id="scope">5. 审查范围与边界</h2>
<p>拦得住的和拦不住的，说清楚比说漂亮重要：</p>
<table>
  <thead>
    <tr><th>出网点</th><th>能否纳入</th></tr>
  </thead>
  <tbody>
    <tr><td><code>web_search</code> / <code>web_fetch</code></td><td>已纳入</td></tr>
    <tr><td><code>mcp__*</code>（远程 MCP、浏览器工具）</td><td>改名单即可，支持前缀匹配</td></tr>
    <tr><td><code>bash</code> 里的 curl / psql / ssh / git push / npm install 等</td><td>可按命令模式纳入，脚本内部的请求拦不到</td></tr>
    <tr><td><code>plugin_manager</code> 安装动作</td><td>可纳入，会从 registry 或 git 拉包</td></tr>
    <tr><td>模型请求本身（每轮对话都发给模型提供商）</td><td>拦不到，只能靠路由与上传设置</td></tr>
    <tr><td>会话日志上传、反馈遥测、产品分析</td><td>拦不到，由设置开关控制</td></tr>
    <tr><td>连接器 CLI（飞书 / 钉钉 / 企微等）</td><td>拦不到，外网访问发生在厂商 CLI 进程里</td></tr>
  </tbody>
</table>
<p>另外，DeepSeek Harness 的沙箱是文件系统维度的（读放行、写限制在工作区与临时目录），<strong>没有网络策略</strong>；所以「能不能联外网」只能在工具层拦，不要指望操作系统层面兜底。</p>

<h2 id="files">6. 文件与配置</h2>
<table>
  <thead>
    <tr><th>文件</th><th>作用</th></tr>
  </thead>
  <tbody>
    <tr><td><code>index.js</code></td><td>门禁本体：在 <code>tools/pre-execute</code> 上对名单内的工具返回 <code>ask</code></td></tr>
    <tr><td><code>cordis.patch.yml</code></td><td>预设声明与门禁名单（由 <code>scripts/sync-preset.mjs</code> 生成）</td></tr>
    <tr><td><code>scripts/sync-preset.mjs</code></td><td>从当前 DeepSeek Harness 的 standard 预设同步能力组合</td></tr>
    <tr><td><code>docs/DETAIL.md</code></td><td>插件详情页正文</td></tr>
  </tbody>
</table>
<p>调整审查范围，改预设里门禁那一行的配置：</p>
<pre><code>- id: web-review-gate
  name: 'dsh-plugin-web-review'
  config:
    tools: [web_search, web_fetch]   # 支持 mcp__* 这类前缀
    maxChars: 0                      # 0 = 不截断</code></pre>
<p>改完只需重新装配插件；改 <code>index.js</code> 需要重启一次。</p>

<footer>
  dsh-plugin-web-review · 单文件说明（截图已内嵌，可直接转发或离线打开）<br>
  生成方式：<code>ELECTRON_RUN_AS_NODE=1 "$DSH_NODE_EXECUTABLE" scripts/build-guide.mjs</code>
</footer>

</main>
</body>
</html>
`

const out = path.join(root, '使用说明.html')
writeFileSync(out, html)
console.log('wrote', path.relative(root, out), Math.round(html.length / 1024) + ' KiB',
  'images', Object.entries(img).map(([k, v]) => k + '=' + Math.round(v.bytes / 1024) + 'KiB').join(' '))
