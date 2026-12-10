import '@testing-library/jest-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import { ExpenseTagsInput } from './expense-tags-input'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: { tag: string }) =>
    key === 'tagsField.remove' ? `Remove tag ${values?.tag}` : key,
}))

describe('ExpenseTagsInput', () => {
  it('adds a trimmed lowercase tag when Enter is pressed', () => {
    const onChange = jest.fn()
    render(<ExpenseTagsInput value={[]} onChange={onChange} />)

    const input = screen.getByRole('textbox', { name: 'tagsField.label' })
    fireEvent.change(input, { target: { value: ' Trip ' } })
    fireEvent.keyDown(input, { key: 'Enter' })

    expect(onChange).toHaveBeenCalledWith(['trip'])
  })

  it('does not add an existing tag again with different casing', () => {
    const onChange = jest.fn()
    render(<ExpenseTagsInput value={['trip']} onChange={onChange} />)

    const input = screen.getByRole('textbox', { name: 'tagsField.label' })
    fireEvent.change(input, { target: { value: 'TRIP' } })
    fireEvent.click(screen.getByRole('button', { name: 'tagsField.add' }))

    expect(onChange).not.toHaveBeenCalled()
  })

  it('removes a selected tag', () => {
    const onChange = jest.fn()
    render(<ExpenseTagsInput value={['trip', 'work']} onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'Remove tag trip' }))

    expect(onChange).toHaveBeenCalledWith(['work'])
  })
})
