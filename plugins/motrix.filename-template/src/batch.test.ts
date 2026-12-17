import { describe, expect, it } from 'vitest'
import { previewBatch } from './batch'

describe('batch rename', () => {
  it.each([
    ['(1+)', ['1', '2', '3']],
    ['(009+)', ['009', '010', '011']],
    ['(01+2)', ['01', '03', '05']],
    ['(03-)', ['03', '02', '01']],
    ['(10-2)', ['10', '08', '06']],
    ['(00+5)', ['00', '05', '10']],
  ] as const)('expands %s in input order', (token, indices) => {
    const result = previewBatch({
      rule: `Track (Live) ${token}.mp3`,
      count: 3,
    })
    expect(result?.names).toEqual(indices.map((i) => `Track (Live) ${i}.mp3`))
  })

  it('uses the portable filename policy without expanding literal template variables', () => {
    expect(
      previewBatch({ rule: '{{title}}:(01+).zip', count: 2 })?.names
    ).toEqual(['{{title}}_01.zip', '{{title}}_02.zip'])
  })

  it.each([
    '(live)',
    '(123)',
    '(01+0)',
    '(1+2.5)',
    '(01+)(2-)',
    '(9007199254740991+)',
    `${'x'.repeat(240)}(1+)`,
  ])('rejects %s', (rule) => {
    expect(previewBatch({ rule, count: 2 })).toBeNull()
  })
  it.each([null, undefined, 1, -2, 3.4, 1001])('rejects count %s', (count) => {
    expect(previewBatch({ rule: '(1+)', count })).toBeNull()
  })
})
