import { fireEvent, screen } from '@testing-library/react'
import { renderPage } from '../../test/renderPage.tsx'
import NumvalPage from './index.tsx'

it('re-computes the total from the typed numbers', () => {
  renderPage(<NumvalPage />)
  expect(screen.getByRole('log').textContent).toContain('Total: 15.5')
  fireEvent.change(screen.getByLabelText(/first number/), { target: { value: '10.25-' } })
  expect(screen.getByRole('log').textContent).toContain('Total: -7.25')
})
