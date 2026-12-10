import * as z from 'zod'

export const MAX_EXPENSE_TAGS = 10
export const MAX_EXPENSE_TAG_LENGTH = 30

const expenseTagSchema = z
  .string({ error: 'tagRequired' })
  .trim()
  .toLowerCase()
  .min(1, 'tagRequired')
  .max(MAX_EXPENSE_TAG_LENGTH, 'tagMaxLength')

export const expenseTagsSchema = z
  .array(expenseTagSchema)
  .transform((tags) => [...new Set(tags)])
  .pipe(z.array(z.string()).max(MAX_EXPENSE_TAGS, 'tagMaxCount'))
  .default([])
