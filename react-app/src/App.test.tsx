import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from './App.tsx'
import { isPorted } from './examples/pages.ts'
import { EXAMPLES, findExample } from './examples/registry.ts'

const MIGRATED_SLUGS = [
  'trim', 'unstring', 'is_numeric', 'numval_test', 'comp_test',
  'redifines', 'json_generate', 'xml_generate', 'search',
  'merge_sort', 'report_writer',
  'sub_program', 'accept', 'read_command_args',
  'display_test', 'screen_size', 'mouse', 'display_timing',
  'sql',
]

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

  const portedSlugs = EXAMPLES.filter(({ slug }) => isPorted(slug)).map(({ slug }) => slug)
  it.each([...new Set([...MIGRATED_SLUGS, ...portedSlugs])])(
    'routes /examples/%s to its interactive page',
    async (slug) => {
      renderAt(`/examples/${slug}`)
      expect(isPorted(slug)).toBe(true)
      const outputs = findExample(slug)?.category === 'screen'
        ? await screen.findAllByRole('group', { name: 'Terminal' })
        : await screen.findAllByRole('log')
      expect(outputs[0]).toBeInTheDocument()
      await waitFor(() => expect(screen.queryByText(/has not been ported yet/)).not.toBeInTheDocument())
    },
  )

  it('shows a not-found page for unknown routes', () => {
    renderAt('/examples/nope')
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })
})
