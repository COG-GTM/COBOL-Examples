import { fireEvent, screen } from '@testing-library/react'
import { renderPage } from '../../test/renderPage.tsx'
import CompTestPage from './index.tsx'

it('re-runs the conversion on the typed input', () => {
  renderPage(<CompTestPage />)
  expect(screen.getByRole('log').textContent).toContain('COMP: 005')
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '42' } })
  expect(screen.getByRole('log').textContent).toContain('COMP: 042')
})
