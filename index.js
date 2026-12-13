/**
 * web-review — ask the human before every web lookup reaches the network.
 *
 * Mounted inside one agent preset, so the guard exists only for Sessions seated
 * on that preset. The pre-execute decision `ask` runs the tool only after the
 * approval service returns `allowed-once`; every other outcome becomes an
 * `APPROVAL_REJECTED` / `APPROVAL_CANCELLED` / `APPROVAL_UNAVAILABLE` tool error
 * the model can read.
 *
 * The approval request carries no arguments by design (the prompt attaches to
 * the tool call already shown in the conversation), so this plugin puts the
 * outgoing payload into `reason`: the approval card renders that string as its
 * title when no `displayReason` is supplied.
 *
 * Nothing is truncated by default. Long unbroken runs get zero-width break
 * opportunities so the card's title wraps instead of being clipped.
 */

export const name = 'web-review'

const DEFAULT_TOOLS = ['web_search', 'web_fetch']
const DEFAULT_LABELS = { web_search: '联网搜索', web_fetch: '打开网页' }
const BREAK_EVERY = 48
const ZERO_WIDTH_BREAK = '\u200B'

/**
 * Give long unbroken runs a place to wrap, without changing what is read.
 * @param {string} text - rendered summary.
 * @returns {string} the same text with zero-width break opportunities.
 */
function softWrap(text) {
  return text.replace(/\S{48,}/g, (run) => {
    const chunks = []
    for (let at = 0; at < run.length; at += BREAK_EVERY) {
      chunks.push(run.slice(at, at + BREAK_EVERY))
    }
    return chunks.join(ZERO_WIDTH_BREAK)
  })
}

/**
 * Describe exactly what leaves the machine for one web tool call.
 * @param {string} tool - the tool name being decided.
 * @param {unknown} args - parsed arguments of the call.
 * @param {Record<string, string>} labels - per-tool display prefixes.
 * @returns {string} the full, untruncated description.
 */
function summarize(tool, args, labels) {
  const label = labels[tool] ?? tool
  let outgoing = ''
  try {
    if (tool === 'web_search') {
      const queries = Array.isArray(args?.queries) ? args.queries : []
      const extras = Object.fromEntries(Object.entries(args ?? {}).filter(([key]) => key !== 'queries'))
      outgoing = queries.map((query) => `「${String(query)}」`).join(' ')
      if (Object.keys(extras).length > 0) outgoing += ` ＋ ${JSON.stringify(extras)}`
    } else if (tool === 'web_fetch') {
      const url = args?.url
      const extras = Object.fromEntries(Object.entries(args ?? {}).filter(([key]) => key !== 'url'))
      outgoing = typeof url === 'string' ? url : JSON.stringify(url ?? null)
      if (Object.keys(extras).length > 0) outgoing += ` ＋ ${JSON.stringify(extras)}`
    } else {
      outgoing = JSON.stringify(args ?? {})
    }
  } catch {
    outgoing = String(args)
  }
  const text = `${label}：${outgoing === '' ? '（参数缺失）' : outgoing}`
  return softWrap(text)
}

/**
 * Register the pre-execute guard for this plugin's scope.
 * @param {import('@deepseek-ai/cordis').Context} ctx - owning context.
 * @param {{ tools?: string[], labels?: Record<string, string>, maxChars?: number }} [config] - row config.
 */
export function apply(ctx, config = {}) {
  const tools = new Set(config.tools ?? DEFAULT_TOOLS)
  const labels = { ...DEFAULT_LABELS, ...(config.labels ?? {}) }
  // 0 (the default) keeps everything; a positive value truncates on demand.
  const maxChars = config.maxChars ?? 0

  ctx.on('tools/pre-execute', async (exec, next) => {
    if (!tools.has(exec.name)) return next()
    let args = exec.arguments
    if (typeof args === 'string') {
      try {
        args = JSON.parse(args)
      } catch {
        // Leave the raw string; summarize() stringifies it.
      }
    }
    let reason = summarize(exec.name, args, labels)
    if (maxChars > 0 && reason.length > maxChars) reason = `${reason.slice(0, maxChars)}…`
    return { kind: 'ask', reason }
  })
}
