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
})
