import { render, screen } from '@testing-library/react'
import { lazy } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import ExampleRoute from './ExampleRoute.tsx'

vi.mock('../examples/pages.ts', () => ({
  PAGES: { trim: lazy(() => Promise.reject(new Error('Failed to fetch dynamically imported module'))) },
}))

describe('ExampleRoute', () => {
  it('shows only the COBOL source for an example not yet ported', async () => {
    render(
      <MemoryRouter initialEntries={['/examples/display_test']}>
        <Routes>
          <Route path="/examples/:slug" element={<ExampleRoute />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Positioned DISPLAY' })).toBeInTheDocument()
    expect(screen.getByText(/has not been ported yet/)).toBeInTheDocument()
    expect((await screen.findAllByText(/program-id\./i)).length).toBeGreaterThan(0)
  })

  it('keeps the page and its source when the example fails to load', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <MemoryRouter initialEntries={['/examples/trim']}>
        <Routes>
          <Route path="/examples/:slug" element={<ExampleRoute />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(await screen.findByRole('alert')).toHaveTextContent('could not be loaded')
    expect(screen.getByRole('button', { name: 'Reload page' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(await screen.findByText(/program-id\. trim-function-test\./)).toBeInTheDocument()
  })
})
