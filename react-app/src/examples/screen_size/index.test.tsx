import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Page from './index.tsx'

function terminalRows() {
  return Array.from(screen.getByRole('group', { name: 'Terminal' }).children).map((row) =>
    (row.textContent ?? '').trimEnd(),
  )
}

describe('screen_size page', () => {
  it('reads the terminal size again each time Enter is pressed', async () => {
    const user = userEvent.setup()
    render(<Page />, { wrapper: MemoryRouter })
    expect(terminalRows()[3]).toBe('Columns:  80')
    expect(terminalRows()).toHaveLength(24)

    fireEvent.change(screen.getByLabelText('Terminal columns'), { target: { value: '120' } })
    fireEvent.change(screen.getByLabelText('Terminal lines'), { target: { value: '30' } })
    expect(terminalRows()).toHaveLength(30)
    expect(terminalRows()[3]).toBe('Columns:  80')

    const enter = screen.getByRole('button', { name: 'Press Enter' })
    await user.click(enter)
    expect(terminalRows()[3]).toBe('Columns: 120')
    expect(terminalRows()[4]).toBe('  Lines:  30')

    await user.click(enter)
    await user.click(enter)
    expect(terminalRows()[0]).toBe("Using 'CBL_GET_SCR_SIZE' to get screen size:")

    await user.click(enter)
    await user.click(enter)
    await user.click(enter)
    expect(terminalRows()[8]).toBe('Done.')

    screen.getByRole('group', { name: 'Terminal' }).focus()
    await user.keyboard('{Shift}{Control>}{Enter}{/Control}')
    await user.tab()
    expect(screen.getByRole('group', { name: 'Terminal' })).toBeInTheDocument()

    screen.getByRole('group', { name: 'Terminal' }).focus()
    await user.keyboard('x')
    expect(screen.queryByRole('group', { name: 'Terminal' })).not.toBeInTheDocument()
    expect(screen.getByText('The program has ended.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Run again' }))
    expect(terminalRows()[3]).toBe('Columns: 120')
  })

  it('does not clamp a size while it is being typed', async () => {
    const user = userEvent.setup()
    render(<Page />, { wrapper: MemoryRouter })
    const lines = screen.getByLabelText('Terminal lines')
    const cols = screen.getByLabelText('Terminal columns')
    await user.tripleClick(lines)
    await user.keyboard('33')
    await user.tripleClick(cols)
    await user.keyboard('100')
    expect(lines).toHaveValue(33)
    expect(cols).toHaveValue(100)
    await user.clear(lines)
    await user.keyboard('5')
    await user.tab()
    expect(lines).toHaveValue(12)
  })

  it('reads the new size when Enter is pressed in a size field', async () => {
    const user = userEvent.setup()
    render(<Page />, { wrapper: MemoryRouter })
    const cols = screen.getByLabelText('Terminal columns')
    await user.tripleClick(cols)
    await user.keyboard('100{Enter}')
    expect(screen.getByRole('group', { name: 'Terminal' }).textContent).toContain('Columns: 100')

    const lines = screen.getByLabelText('Terminal lines')
    await user.tripleClick(lines)
    await user.keyboard('5{Enter}')
    expect(screen.getByRole('group', { name: 'Terminal' }).textContent).toContain('Lines:  12')
  })
})
