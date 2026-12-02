import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Page from './index.tsx'

function renderPage() {
  render(
    <MemoryRouter>
      <Page />
    </MemoryRouter>,
  )
  return screen.getByRole('log', { name: 'Program output' })
}

describe('merge_sort page', () => {
  it('shows the merged and sorted program output for the test data', () => {
    const output = renderPage()
    expect(output.textContent).toMatch(/^Creating test data files\.\.\.\nMerging and sorting files\.\.\.\n00001last-1 /)
    expect(output.textContent).toMatch(/Sorting merged file on descending contract id\.\.\.\.\n00005last-5 /)
  })

  it('keeps the low five digits of a pasted oversized id without float rounding', async () => {
    const user = userEvent.setup()
    const output = renderPage()
    const file2 = within(screen.getByRole('region', { name: 'test-file-2.txt' }))
    await user.click(file2.getByRole('button', { name: 'Add record' }))
    const contract = file2.getByRole('spinbutton', { name: 'Contract id, record 6' })
    await user.clear(contract)
    await user.click(contract)
    await user.paste('12345678901234567')
    expect(output.textContent).toMatch(/descending contract id\.\.\.\.\n0{5} +34567/)

    await user.clear(contract)
    await user.paste('1e3')
    expect(output.textContent).toMatch(/files\.\.\.\n0{5} +01000 /)
  })

  it('re-runs the merge when a record is edited, added or removed', async () => {
    const user = userEvent.setup()
    const output = renderPage()
    const file2 = within(screen.getByRole('region', { name: 'test-file-2.txt' }))

    await user.click(file2.getByRole('button', { name: 'Add record' }))
    const contract = file2.getByRole('spinbutton', { name: 'Contract id, record 6' })
    await user.clear(contract)
    await user.type(contract, '99999')
    await user.type(file2.getByRole('textbox', { name: 'Last name, record 6' }), 'new-customer')
    expect(output.textContent).toMatch(/descending contract id\.\.\.\.\n00000new-customer +99999/)

    const file1 = within(screen.getByRole('region', { name: 'test-file-1.txt' }))
    await user.click(file1.getByRole('button', { name: 'Remove record 1' }))
    expect(output.textContent).not.toContain('last-1 ')

    await user.click(screen.getByRole('button', { name: "Reset to the program's test data" }))
    expect(output.textContent).toContain('00001last-1 ')
    expect(output.textContent).not.toContain('new-customer')
  })
})
