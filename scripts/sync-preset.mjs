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
