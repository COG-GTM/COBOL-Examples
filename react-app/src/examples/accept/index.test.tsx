import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Page from './index.tsx'

function renderPage() {
  return render(
    <MemoryRouter>
      <Page />
    </MemoryRouter>,
  )
}

describe('accept page', () => {
  it('renders all three programs', () => {
    renderPage()
    expect(screen.getByRole('log', { name: 'accept.cbl console' })).toHaveTextContent(
      'You entered: test',
    )
    expect(screen.getByRole('log', { name: 'accept-secure.cbl screen' })).toHaveTextContent(
      'Enter password: ********',
    )
    expect(screen.getByRole('log', { name: 'accept_from.cbl console' })).toHaveTextContent(
      'accept from argument-value: this is one cmd arg',
    )
  })

  it('blanks the TIMEOUT field when the timer expires', async () => {
    const user = userEvent.setup()
    renderPage()
    const log = screen.getByRole('log', { name: 'accept.cbl screen' })
    expect(log).toHaveTextContent('Enter value or wait 3 seconds: typed')
    await user.click(screen.getByLabelText('Let the 3 seconds expire'))
    expect(log).not.toHaveTextContent('typed')
  })

  it('uppercases UPPER input and re-reads the environment variable', async () => {
    const user = userEvent.setup()
    renderPage()
    const upper = screen.getByLabelText('UPPER')
    await user.clear(upper)
    await user.type(upper, 'yes')
    expect(screen.getByRole('log', { name: 'accept.cbl screen' })).toHaveTextContent(
      'You entered: YES',
    )

    await user.type(screen.getByLabelText(/COB_TEST_ENV_KEY/), 'preset')
    const log = screen.getByRole('log', { name: 'accept_from.cbl console' })
    expect(log).toHaveTextContent('accept from environment: preset')
    expect(log).toHaveTextContent('accept from exception status: 000000000')
  })

  it('commits AUTO-SKIP at 16 characters or on Enter and moves to NO-ECHO', async () => {
    const user = userEvent.setup()
    renderPage()
    const input = screen.getByLabelText(/AUTO-SKIP/)
    const noEcho = screen.getByLabelText(/NO-ECHO/)
    const log = screen.getByRole('log', { name: 'accept.cbl screen' })
    await user.clear(input)
    await user.type(input, 'abcdefghijklmnO')
    expect(input).toHaveFocus()
    expect(log).not.toHaveTextContent('You entered: abcdefghijklmnO')
    await user.type(input, 'P')
    expect(noEcho).toHaveFocus()
    expect(log).toHaveTextContent('You entered: abcdefghijklmnOP')
    await user.clear(input)
    await user.type(input, 'short{Enter}')
    expect(noEcho).toHaveFocus()
    expect(log).toHaveTextContent('You entered: short')
  })

  it('reveals SECURE and NO-ECHO values only after Enter', async () => {
    const user = userEvent.setup()
    renderPage()
    const secure = screen.getByRole('log', { name: 'accept-secure.cbl screen' })
    const password = screen.getByLabelText(/SECURE/)
    await user.clear(password)
    await user.type(password, 'hunter2')
    expect(secure).toHaveTextContent('Enter password: *******')
    expect(secure).not.toHaveTextContent('hunter2')
    await user.type(password, '{Enter}')
    expect(secure).toHaveTextContent('You entered: hunter2')

    const accept = screen.getByRole('log', { name: 'accept.cbl screen' })
    const noEcho = screen.getByLabelText(/NO-ECHO/)
    await user.clear(noEcho)
    await user.type(noEcho, 'swordfish')
    expect(accept).not.toHaveTextContent('swordfish')
    await user.type(noEcho, '{Enter}')
    expect(accept).toHaveTextContent('You entered: swordfish')
  })
})
