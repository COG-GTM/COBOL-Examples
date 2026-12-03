import { fireEvent, screen } from '@testing-library/react'
import { renderPage } from '../../test/renderPage.tsx'
import TrimPage from './index.tsx'

it('re-runs TRIM on the typed value', () => {
  renderPage(<TrimPage />)
  expect(screen.getByRole('log')).toHaveTextContent('--hello world--')
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '  COBOL  ' } })
  expect(screen.getByRole('log').textContent).toContain('--COBOL--')
})
