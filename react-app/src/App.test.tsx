import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from './App.tsx'
import { EXAMPLES } from './examples/registry.ts'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  )
}

describe('app routes', () => {
  it('lists every example on the home page', () => {
    renderAt('/')
    const hrefs = screen.getAllByRole('link').map((link) => link.getAttribute('href'))
    for (const example of EXAMPLES) expect(hrefs).toContain(`/examples/${example.slug}`)
  })

  it('shows the original COBOL source on an example page', async () => {
    renderAt('/examples/display_test')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Positioned DISPLAY' }),
    ).toBeInTheDocument()
    expect(await screen.findByText(/program-id\. display-test\./)).toBeInTheDocument()
  })

  it('shows a not-found page for unknown routes', () => {
    renderAt('/examples/nope')
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })
})
