import { fireEvent, screen } from '@testing-library/react'
import { renderPage } from '../../test/renderPage.tsx'
import XmlGeneratePage from './index.tsx'

it('regenerates the XML from the edited record', () => {
  renderPage(<XmlGeneratePage />)
  const log = screen.getByRole('log')
  expect(log.textContent).not.toContain('<ws-record-blank>')
  fireEvent.change(screen.getByLabelText(/ws-record-blank/), { target: { value: 'filled' } })
  expect(log.textContent).toContain('<ws-record-blank>filled</ws-record-blank>')
  expect(log.textContent).toContain('XML output character count: 0148')
})
