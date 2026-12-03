import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Page from './index.tsx'

describe('sub_program page', () => {
  it('runs main_app with the entered values', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <Page />
      </MemoryRouter>,
    )
    const log = screen.getByRole('log', { name: 'main_app output' })
    expect(log).toHaveTextContent('Main app: hello world')
    await user.clear(screen.getByLabelText('Enter value for #1'))
    await user.type(screen.getByLabelText('Enter value for #1'), 'foo')
    expect(log).toHaveTextContent('In sub program: foo world')
    expect(screen.getByRole('table', { name: 'Storage' })).toHaveTextContent(
      /main-app.*foo\s+world/,
    )
  })

  it('keeps sub-app WORKING-STORAGE until CANCEL', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <Page />
      </MemoryRouter>,
    )
    const storage = screen.getByRole('table', { name: 'Storage' })
    await user.click(screen.getByRole('button', { name: 'CALL BY CONTENT' }))
    expect(storage).toHaveTextContent(/sub-app.*hello\s+world/)
    expect(storage).toHaveTextContent(/main-app.*hello\s+world/)

    await user.click(screen.getByRole('button', { name: 'CALL BY REFERENCE' }))
    expect(storage).toHaveTextContent(/main-app.*replace1\s+replace2/)

    await user.click(screen.getByRole('button', { name: 'CANCEL' }))
    expect(storage).not.toHaveTextContent(/sub-app.*hello/)
    expect(screen.getByRole('log', { name: 'Call log' })).toHaveTextContent(
      'Cancelling sub program',
    )
  })
})
