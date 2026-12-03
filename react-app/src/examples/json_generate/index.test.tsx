import { fireEvent, screen } from '@testing-library/react'
import { renderPage } from '../../test/renderPage.tsx'
import JsonGeneratePage from './index.tsx'

it('regenerates the JSON from the edited record', () => {
  renderPage(<JsonGeneratePage />)
  const log = screen.getByRole('log')
  expect(log.textContent).toContain('"enabled":"true"')
  fireEvent.change(screen.getByLabelText(/ws-record-blank/), { target: { value: 'filled' } })
  fireEvent.change(screen.getByLabelText(/ws-record-flag/), { target: { value: 'false' } })
  expect(log.textContent).toContain('"ws-record-blank":"filled","enabled":"false"')
})
