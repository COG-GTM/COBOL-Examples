import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Page from './index.tsx'

function terminalRows() {
  return Array.from(screen.getByRole('group', { name: 'Terminal' }).children).map((row) =>
    (row.textContent ?? '').trimEnd(),
  )
}

describe('display_test page', () => {
  it('steps through the DISPLAY statements onto the terminal', async () => {
    const user = userEvent.setup()
    render(<Page />, { wrapper: MemoryRouter })
    expect(terminalRows()[4]).toBe('')

    await user.click(screen.getByRole('button', { name: 'Step' }))
    expect(terminalRows()[4]).toBe('    hello world')
    expect(terminalRows()[5]).toBe('')

    await user.click(screen.getByRole('button', { name: 'Run to end' }))
    expect(terminalRows()[9]).toBe('    hello world')
    expect(terminalRows()[10]).toBe('end of program, please press a key to exit')

    screen.getByRole('group', { name: 'Terminal' }).focus()
    await user.keyboard('{Shift}{Control>}a{/Control}')
    await user.tab()
    expect(screen.queryByText('The program has ended.')).not.toBeInTheDocument()
    screen.getByRole('group', { name: 'Terminal' }).focus()
    await user.keyboard('{Control>}{Alt>}q{/Alt}{/Control}')
    expect(screen.getByText('The program has ended.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Step' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Reset' }))
    expect(terminalRows()[4]).toBe('')
    expect(screen.getByRole('group', { name: 'Terminal' })).not.toHaveClass('bell')
  })

  it('keeps running when the browser cannot play the bell', async () => {
    vi.stubGlobal(
      'AudioContext',
      class {
        constructor() {
          throw new Error('audio unavailable')
        }
      },
    )
    const user = userEvent.setup()
    render(<Page />, { wrapper: MemoryRouter })
    await user.click(screen.getByRole('button', { name: 'Run to end' }))
    expect(terminalRows()[10]).toBe('end of program, please press a key to exit')
    expect(screen.getByRole('group', { name: 'Terminal' })).toHaveClass('bell')
    vi.unstubAllGlobals()
  })

  it('fills the screen with dots when asked', async () => {
    const user = userEvent.setup()
    render(<Page />, { wrapper: MemoryRouter })
    await user.click(screen.getByRole('checkbox', { name: /Fill the screen/ }))
    expect(terminalRows()[0]).toBe('.'.repeat(80))
  })
})
