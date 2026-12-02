import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from './App.tsx'
import { isPorted } from './examples/pages.ts'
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
    expect(screen.getByRole('heading', { level: 1, name: 'Positioned DISPLAY' })).toBeInTheDocument()
    expect(await screen.findByText(/program-id\. display-test\./)).toBeInTheDocument()
  })

  it('discovers every strings & numbers port', () => {
    for (const slug of ['trim', 'unstring', 'is_numeric', 'numval_test', 'comp_test']) {
      expect(isPorted(slug)).toBe(true)
    }
  })

  it('discovers every records port', () => {
    for (const slug of ['redifines', 'json_generate', 'xml_generate', 'search']) {
      expect(isPorted(slug)).toBe(true)
    }
  })

  it.each(EXAMPLES.filter((e) => isPorted(e.slug)).map((e) => e.slug))(
    'routes /examples/%s to its interactive page',
    async (slug) => {
      renderAt(`/examples/${slug}`)
      expect(await screen.findByRole('log')).toBeInTheDocument()
      await waitFor(() => expect(screen.queryByText(/has not been ported yet/)).not.toBeInTheDocument())
    },
  )

  it('shows a not-found page for unknown routes', () => {
    renderAt('/examples/nope')
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })
})
