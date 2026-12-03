import { fireEvent, screen, within } from '@testing-library/react'
import { renderPage } from '../../test/renderPage.tsx'
import RedefinesPage from './index.tsx'

it('re-renders the customer view when a record type changes', () => {
  renderPage(<RedefinesPage />)
  const log = screen.getByRole('log')
  expect(log.textContent).toContain('First Name: SET CORP V')
  const third = screen.getByRole('group', { name: 'Customer 3' })
  fireEvent.change(within(third).getByLabelText('Customer type'), { target: { value: 'corp' } })
  expect(log.textContent).toContain('Company name: SET CORP VALUE')
  expect(log.textContent).toContain('3. Corp record with corp name entered.')
})

it('shows the COMP-2 view of typed text', () => {
  renderPage(<RedefinesPage />)
  fireEvent.change(screen.getByLabelText(/ws-data-disp-value/), { target: { value: 'AAAAAAAA' } })
  expect(screen.getByRole('log').textContent).toContain('ws-data-comp-value comp-2: 2261634.509803921')
  expect(screen.getByText('41 41 41 41 41 41 41 41 20 20')).toBeInTheDocument()
})

it('leaves the COMP-2 move out of the run when the number field is cleared', () => {
  renderPage(<RedefinesPage />)
  fireEvent.change(screen.getByLabelText(/ws-data-comp-value/), { target: { value: '' } })
  expect(screen.getByText('Enter a number to move into the COMP-2 field.')).toBeInTheDocument()
  expect(screen.getByRole('log').textContent).not.toContain('Value entered in ws-data-comp-value')
})
