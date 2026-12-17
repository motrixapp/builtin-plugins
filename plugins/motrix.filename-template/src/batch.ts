import { renderTemplateDetailed } from './template-engine'

// A batch rule describes complete filenames, independent of the global template.
// The caller supplies only the number of eligible links, never download URLs.
export function previewBatch(input: unknown): { names: string[] } | null {
  if (!input || typeof input !== 'object') return null
  const { rule, count } = input as { rule?: unknown; count?: unknown }
  if (
    typeof rule !== 'string' ||
    rule.length > 512 ||
    typeof count !== 'number' ||
    !Number.isInteger(count) ||
    count < 2 ||
    count > 1000
  )
    return null

  const tokens = [...rule.matchAll(/\((\d+)([+-])(\d*)\)/g)]
  const token = tokens[0]
  if (tokens.length !== 1 || !token?.[1]) return null
  const start = Number(token[1])
  const step = Number(token[3] || '1') * (token[2] === '-' ? -1 : 1)
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(step) || !step)
    return null

  const names: string[] = []
  // Feed literal text through metadata so braces and parentheses in titles
  // are never interpreted as template expressions.
  const template = `{{meta.prefix}}{{meta.index|pad:${token[1].length}}}{{meta.suffix}}`
  const [prefix, suffix] = rule.split(token[0])
  let index = start
  for (let i = 0; i < count; i++, index += step) {
    if (!Number.isSafeInteger(index)) return null
    const result = renderTemplateDetailed(template, {
      taskId: 'batch',
      filePath: 'download',
      metadata: { prefix, index, suffix },
    })
    if (
      !result.valid ||
      result.diagnostics.some((d) => d.code === 'filename_truncated')
    )
      return null
    names.push(result.output)
  }
  return new Set(names).size === count ? { names } : null
}
