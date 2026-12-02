import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter } from 'react-router-dom'

/** Renders a ported example page outside the app's router, for page render tests. */
export function renderPage(page: ReactElement) {
  return render(<MemoryRouter>{page}</MemoryRouter>)
}
