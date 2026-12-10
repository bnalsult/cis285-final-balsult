import '@testing-library/jest-dom'
import { getCurrency } from '@/lib/currency'
import { render, screen } from '@testing-library/react'
import { ExpenseCard } from './expense-card'

jest.mock('next-intl', () => ({
  useLocale: () => 'en-US',
  useTranslations: () => {
    const translate = (key: string) => key
    translate.rich = (_key: string, values: { paidBy: string }) => values.paidBy
    return translate
  },
}))

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
}))

jest.mock('./active-user-balance', () => ({
  ActiveUserBalance: () => null,
}))

jest.mock('./category-icon', () => ({
  CategoryIcon: () => null,
}))

jest.mock('./documents-count', () => ({
  DocumentsCount: () => null,
}))

describe('ExpenseCard tags', () => {
  const expense = {
    amount: 4200,
    category: null,
    createdAt: new Date('2026-12-01T12:00:00Z'),
    expenseDate: new Date('2026-12-01T00:00:00Z'),
    id: 'expense-1',
    isReimbursement: false,
    originalAmount: null,
    originalCurrency: null,
    paidBy: { id: 'participant-1', name: 'Alex' },
    paidFor: [
      {
        participant: { id: 'participant-1', name: 'Alex' },
        shares: 1,
      },
    ],
    recurrenceRule: 'NONE',
    splitMode: 'EVENLY',
    tags: ['trip', 'work'],
    title: 'Airport taxi',
    _count: { documents: 0 },
  } satisfies Parameters<typeof ExpenseCard>[0]['expense']

  it('displays the tags assigned to the expense', () => {
    render(
      <ExpenseCard
        expense={expense}
        currency={getCurrency('USD', 'en-US')}
        groupId="group-1"
        participantCount={1}
      />,
    )

    expect(screen.getByText('trip')).toBeInTheDocument()
    expect(screen.getByText('work')).toBeInTheDocument()
  })

  it('does not render a tag container for an untagged expense', () => {
    const { container } = render(
      <ExpenseCard
        expense={{ ...expense, tags: [] }}
        currency={getCurrency('USD', 'en-US')}
        groupId="group-1"
        participantCount={1}
      />,
    )

    expect(container.querySelector('.mb-1.flex.flex-wrap')).toBeNull()
  })
})
