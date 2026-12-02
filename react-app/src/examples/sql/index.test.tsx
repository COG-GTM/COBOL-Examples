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
  return { user: userEvent.setup(), log: () => screen.getByRole('log').textContent ?? '' }
}

describe('SQL example page', () => {
  it('starts at the main menu', () => {
    const { log } = renderPage()
    expect(log()).toContain('COBOL SQL DB Example Program')
    expect(log()).toContain('4) Exit')
  })

  it('runs the disabled-accounts cursor against the edited table', async () => {
    const { user, log } = renderPage()
    await user.click(screen.getByRole('checkbox', { name: 'Account 1 enabled' }))
    await user.click(screen.getByRole('button', { name: '2) Display disabled accounts' }))
    expect(log()).toContain('Selection: 2')
    expect(log()).toContain('00001 | John     | Tester   | 1555555010 | 123 Fake St, Nowhere   | N')
    expect(log()).toContain('00005 | Bob      |')
    expect(log()).not.toContain('00002 | Mike')
  })

  it('queries with LIKE and finds an inserted account', async () => {
    const { user, log } = renderPage()
    const table = screen.getByRole('form', { name: 'Accounts table' })
    await user.type(within(table).getByLabelText('New first name'), 'Ann')
    await user.type(within(table).getByLabelText('New last name'), 'Lake')
    await user.type(within(table).getByLabelText('New phone'), '1555550221')
    await user.type(within(table).getByLabelText('New address'), '112 Lake St, Nowhere')
    await user.click(screen.getByRole('button', { name: 'Insert account' }))

    const search = screen.getByLabelText('Search value')
    await user.clear(search)
    await user.type(search, 'Lake')
    await user.click(screen.getByRole('button', { name: '3) Query accounts' }))
    expect(log()).toContain('Length: +00006')
    expect(log()).toContain('00012 | Ann      | Lake     | 1555550221 | 112 Lake St, Nowhere   | Y')

    const againSearch = screen.getByLabelText('Search value')
    await user.clear(againSearch)
    await user.type(againSearch, 'Sea')
    await user.click(screen.getByRole('button', { name: 'Y) Search again' }))
    expect(log()).toContain('Search again? (Y/[N]) Y')
    expect(log()).toContain('00008 | Jane     |')
    await user.click(screen.getByRole('button', { name: 'N) Back to menu' }))
    expect(log()).toContain('Search again? (Y/[N]) N')
    expect(screen.getByRole('button', { name: '1) Display all accounts' })).toBeInTheDocument()
  })

  it('disconnects on exit and can run again', async () => {
    const { user, log } = renderPage()
    await user.click(screen.getByRole('button', { name: '4) Exit' }))
    expect(log()).toContain('Disconnected.')
    await user.click(screen.getByRole('button', { name: 'Run again' }))
    expect(log()).not.toContain('Disconnected.')
    expect(screen.getByRole('button', { name: '1) Display all accounts' })).toBeInTheDocument()
  })
})
