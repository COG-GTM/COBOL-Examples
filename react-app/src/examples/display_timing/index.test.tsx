import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Page from './index.tsx'

function terminalRows() {
  return Array.from(screen.getByRole('group', { name: 'Terminal' }).children).map((row) =>
    (row.textContent ?? '').trimEnd(),
  )
}

describe('display_timing page', () => {
  it('times both DISPLAY styles and shows their averages', { timeout: 30000 }, async () => {
    const user = userEvent.setup()
    render(<Page refreshes={1} />, { wrapper: MemoryRouter })
    expect(terminalRows()[0]).toBe('Press enter to start...')

    await user.click(screen.getByRole('button', { name: 'Press Enter' }))
    expect(await screen.findByText(/AT ws-screen-position: \d\d\.\d\d s average/, {}, { timeout: 10000 })).toBeInTheDocument()
    const rows = terminalRows()
    for (const row of rows.slice(0, 10)) expect(row).toMatch(/^0000\d{4}$/)
    expect(rows[11]).toMatch(/^\d{12}$/)
    expect(rows[13]).toMatch(/^\d\d\.\d\d$/)

    await user.click(screen.getByRole('button', { name: 'Press Enter' }))
    expect(await screen.findByText(/LINE ws-row-idx COLUMN ws-col-idx: \d\d\.\d\d s average/, {}, { timeout: 10000 })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Press Enter' }))
    expect(await screen.findByText('The program has ended.', {}, { timeout: 10000 })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Run again' })).toBeInTheDocument()
  })
})
