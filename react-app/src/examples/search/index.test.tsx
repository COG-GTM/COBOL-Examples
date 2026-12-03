import { fireEvent, screen } from '@testing-library/react'
import { renderPage } from '../../test/renderPage.tsx'
import SearchPage from './index.tsx'

it('re-runs the searches as ids are typed', () => {
  renderPage(<SearchPage />)
  const log = screen.getByRole('log')
  expect(log.textContent).toContain('Item Name: test item 3')
  expect(screen.getByText('Rows checked: 2, 3; found at row 3')).toBeInTheDocument()
  fireEvent.change(screen.getByLabelText(/Binary search id-1/), { target: { value: '1' } })
  expect(log.textContent).toContain('Item Name: test item 1')
  fireEvent.change(screen.getByLabelText(/Sequential search id/), { target: { value: '4' } })
  expect(log.textContent).toContain('Item not found.')
  expect(screen.getByText('Rows checked: 1, 2, 3; AT END')).toBeInTheDocument()
})
