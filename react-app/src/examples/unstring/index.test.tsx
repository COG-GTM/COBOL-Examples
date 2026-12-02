import { fireEvent, screen } from '@testing-library/react'
import { renderPage } from '../../test/renderPage.tsx'
import UnstringPage from './index.tsx'

it('re-runs UNSTRING on the typed source string', () => {
  renderPage(<UnstringPage />)
  expect(screen.getByRole('log').textContent).toContain('PART2: World')
  fireEvent.change(screen.getByLabelText(/Examples 1-3/), { target: { value: 'Grace Hopper' } })
  expect(screen.getByRole('log').textContent).toContain('PART2: Hopper')
})
