import {
  expenseTagsSchema,
  MAX_EXPENSE_TAG_LENGTH,
  MAX_EXPENSE_TAGS,
} from './expense-tags'

describe('expenseTagsSchema', () => {
  it('trims and lowercases tags and removes case-insensitive duplicates', () => {
    expect(expenseTagsSchema.parse([' Trip ', 'trip', 'WORK'])).toEqual([
      'trip',
      'work',
    ])
  })

  it('defaults a missing tag list to empty', () => {
    expect(expenseTagsSchema.parse(undefined)).toEqual([])
  })

  it('rejects empty and whitespace-only tag names', () => {
    expect(expenseTagsSchema.safeParse(['']).success).toBe(false)
    expect(expenseTagsSchema.safeParse(['   ']).success).toBe(false)
  })

  it('rejects tag names longer than the configured maximum', () => {
    expect(
      expenseTagsSchema.safeParse(['x'.repeat(MAX_EXPENSE_TAG_LENGTH + 1)])
        .success,
    ).toBe(false)
  })

  it('limits the number of unique tags', () => {
    const tags = Array.from(
      { length: MAX_EXPENSE_TAGS + 1 },
      (_, index) => `tag-${index}`,
    )
    expect(expenseTagsSchema.safeParse(tags).success).toBe(false)
  })
})
