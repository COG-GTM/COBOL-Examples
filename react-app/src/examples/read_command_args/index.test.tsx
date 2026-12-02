import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Page from './index.tsx'

describe('read_command_args page', () => {
  it('re-runs both programs as the arguments change', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <Page />
      </MemoryRouter>,
    )
    const full = screen.getByRole('log', { name: 'read_cmd_line_args output' })
    const specific = screen.getByRole('log', { name: 'read_specific_cmd_line_args output' })
    expect(full).toHaveTextContent("You entered the '--test' cmd arg!")
    expect(specific.textContent?.split('\n').map((l) => l.trimEnd())).toEqual([
      'foo',
      '--TEST',
      'a b',
    ])

    const input = screen.getByLabelText(/Command-line arguments/)
    await user.clear(input)
    await user.type(input, "one 'two three'")
    expect(full).toHaveTextContent('Full command line args: one two three')
    expect(full).not.toHaveTextContent('You entered')
    expect(specific.textContent?.split('\n').map((l) => l.trimEnd())).toEqual(['one', 'two three'])
  })
})
