import { fireEvent, screen } from '@testing-library/react'
import { renderPage } from '../../test/renderPage.tsx'
import IsNumericPage from './index.tsx'

it('re-runs the class tests on the typed values', () => {
  renderPage(<IsNumericPage />)
  expect(screen.getByRole('log').textContent).toContain('123        is not numeric.')
  fireEvent.change(screen.getByLabelText('(plain) Enter a value'), { target: { value: '1234567890' } })
  expect(screen.getByRole('log').textContent).toContain('1234567890 is numeric!')
})
