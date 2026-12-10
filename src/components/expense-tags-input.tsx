'use client'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  expenseTagsSchema,
  MAX_EXPENSE_TAG_LENGTH,
  MAX_EXPENSE_TAGS,
} from '@/lib/expense-tags'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

export function ExpenseTagsInput({
  value,
  onChange,
}: {
  value: string[]
  onChange: (tags: string[]) => void
}) {
  const t = useTranslations('ExpenseForm')
  const [draft, setDraft] = useState('')
  const tag = draft.trim().toLowerCase()
  const alreadyAdded = value.includes(tag)
  const canAdd =
    tag.length > 0 &&
    tag.length <= MAX_EXPENSE_TAG_LENGTH &&
    !alreadyAdded &&
    value.length < MAX_EXPENSE_TAGS

  const addTag = () => {
    const parsedTags = expenseTagsSchema.safeParse([...value, draft])
    if (!parsedTags.success || parsedTags.data.length === value.length) return

    onChange(parsedTags.data)
    setDraft('')
  }

  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((valueTag) => (
            <Badge
              key={valueTag}
              variant="secondary"
              className="flex items-center gap-1"
            >
              {valueTag}
              <button
                type="button"
                aria-label={t('tagsField.remove', { tag: valueTag })}
                className="rounded-full hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() =>
                  onChange(
                    value.filter((currentTag) => currentTag !== valueTag),
                  )
                }
              >
                ×
              </button>
            </Badge>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <Input
          value={draft}
          maxLength={MAX_EXPENSE_TAG_LENGTH}
          aria-label={t('tagsField.label')}
          placeholder={t('tagsField.placeholder')}
          disabled={value.length >= MAX_EXPENSE_TAGS}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ',') {
              event.preventDefault()
              addTag()
            }
          }}
        />
        <Button
          type="button"
          variant="secondary"
          onClick={addTag}
          disabled={!canAdd}
        >
          {t('tagsField.add')}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        {t('tagsField.description')}
      </p>
    </div>
  )
}
