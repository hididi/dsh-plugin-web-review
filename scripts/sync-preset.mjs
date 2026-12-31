// Generate cordis.patch.yml for the web-review bundle from the shipped
// `standard` agent preset, so the new preset carries exactly the capability
// composition this DSH version ships, plus the review gate.
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const require = createRequire(import.meta.url)
const install = process.env.DSH_INSTALL_DIR
const webApp = path.dirname(require.resolve('@deepseek-ai/dsh-web-app/package.json', { paths: [install] }))
const source = readFileSync(path.join(webApp, 'presets/standard.patch.yml'), 'utf8')

let out = source
  // header comment
  .replace(/^#[\s\S]*?(?=\n- insert:)/, [
    '# Agent preset web-review: the shipped `standard` composition plus one',
    '# pre-execute gate that asks the human before any web lookup. Generated from',
    "# @deepseek-ai/dsh-web-app/presets/standard.patch.yml of the running DSH.",
    '# Re-sync when the shipped standard composition gains or drops a tool.',
  ].join('\n'))
  // declaration row id
  .replace('    - id: preset-standard', '    - id: preset-web-review')
  // declaration body
  .replace(
    '        id: standard\n        order: 1',
    [
      '        id: web-review',
      '        name: 联网审查',
      "        description: '与「标准模式」能力相同，但每次联网搜索或打开网页前都要你确认，并显示即将发出的查询词和网址。'",
      '        order: 20',
    ].join('\n'),
  )

if (!out.includes('id: preset-web-review') || !out.includes('id: web-review') || !out.includes('order: 20')) {
  throw new Error('preset rewrite missed; shipped standard.patch.yml changed shape')
}

// 联网审查特有的系统提示词：保留官方身份前缀，再追加数据安全与联网规则。
// 这些规则会作为 persona 的 prefix（deployment:persona-prefix 系统段）呈现。
const standardPrefix = '              prefix: You are a coding agent powered by the {{model}} model.'
if (!out.includes(standardPrefix)) {
  throw new Error('persona prefix row not found; shipped standard.patch.yml changed shape')
}
out = out.replace(standardPrefix, [
  '              prefix: |',
  '                You are a coding agent powered by the {{model}} model.',
  '',
  '                ## 联网与数据安全规则（本会话必须遵守）',
  '',
  '                **会话开头先确认加密密码**：如果本会话还没有确认过密码，请在回复用户第一条消息之前，用 ask_user_question 问用户「本会话要用的加密密码是哪个？请直接输入」，只问这一个问题、**不要提供任何预设选项或默认密码**，让用户自己填写；如果用户跳过、回答为空或没有给出密码，就再问一次，直到拿到用户亲自输入的密码为止（不要自己编一个）。用户若在本会话第一条消息里直接给出了密码，就直接采用、不必再问。拿到后本会话一直沿用，并在第一次回复里简短确认本会话用的是哪个密码。',
  '',
  '                1. 未经我的明确同意，请不要将任何数据发送到外网；确需发送前，必须先征得我的同意。',
  '                2. 本会话中凡是要保留在本地用于分析的资料，都必须设置密码保护，使用用户在上面输入的密码。',
  '                3. 与外网发生任何网络请求（例如 web_search、web_fetch、curl、wget、git fetch/push、npm 安装等）之前，都必须先征得我的同意。',
  '                4. 本会话产生的任何数据，只要存在被其他人读取或泄露的可能，执行前都要先提醒我、等我同意后再执行；例如保存文档时，先用用户输入的密码加密再保存。',
  '',
  '                需要我确认时，请说明你要做什么、将要发送或访问的具体内容、以及可能泄露什么，并用 ask_user_question 询问我；如果我拒绝，不要重试，先按我的意见调整。',
].join('\n'))

// The shipped row resolves the bundled skills directory from the patch file's
// own `baseUrl`. This bundle lives in the profile, where that anchor cannot see
// the dsh installation, so keep the same directory but probe several anchors and
// degrade to the filesystem provider's defaults instead of failing activation.
const skillsAnchor = [
  "(() => { const p = process.getBuiltinModule('node:path'); const m = process.getBuiltinModule('node:module');",
  "const cand = []; if (typeof baseUrl !== 'undefined' && baseUrl) cand.push(baseUrl);",
  "if (process.env.DSH_INSTALL_DIR) cand.push(p.join(process.env.DSH_INSTALL_DIR, 'noop.js'));",
  "cand.push(p.join(process.cwd(), 'noop.js'));",
  "for (const c of cand) { try { return [p.join(p.dirname(m.createRequire(c).resolve('@deepseek-ai/dsh-agent-preset/package.json')), 'skills')] } catch {} }",
  'return [] })()',
].join(' ')

const before = out
out = out.replace(
  /( {14}customSkillDirs:\n {16}- !!js )[^\n]+/,
  (_match, prefix) => `              customSkillDirs: !!js ${skillsAnchor}`,
)
if (out === before) throw new Error('skills directory row not found; shipped standard.patch.yml changed shape')

// Append the gate as the last plugin row of the preset's plugin list, so other
// policy listeners decide first and this gate only asks when nothing was denied.
out = out.replace(/\s*$/, '\n') + [
  "          - id: web-review-gate",
  "            name: 'dsh-plugin-web-review'",
  '            # 想扩大审查范围时放开下面几行：',
  "            # config:",
  "            #   tools: [web_search, web_fetch, 'mcp__*']",
  "            #   commandPatterns: ['\\b(curl|wget|psql|mysql|redis-cli|ssh|scp|git (push|clone|fetch)|npm|pnpm|pip|uv|docker)\\b']",
  '            #   maxChars: 0',
  '',
].join('\n')

writeFileSync(new URL('../cordis.patch.yml', import.meta.url), out)
console.log('wrote cordis.patch.yml:', out.split('\n').length, 'lines')
