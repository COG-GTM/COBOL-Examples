import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import ExamplePage from './ExamplePage.tsx'

function page(slug: string) {
  return (
    <MemoryRouter>
      <ExamplePage slug={slug} />
    </MemoryRouter>
  )
}

describe('SourceViewer', () => {
  it('shows the new example source when the route changes to another example', async () => {
    const { rerender } = render(page('trim'))
    expect(await screen.findByText(/program-id\. trim-function-test\./i)).toBeInTheDocument()

    rerender(page('sql'))
    expect(screen.getByRole('tab', { name: 'sql_example.cbl' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('link', { name: 'View on GitHub' })).toHaveAttribute(
      'href',
      expect.stringContaining('/sql/sql_example.cbl'),
    )
  })

  it('moves between source tabs with the arrow keys', async () => {
    render(page('sql'))
    const tabs = screen.getAllByRole('tab')
    await userEvent.click(tabs[0])
    await userEvent.keyboard('{ArrowRight}')
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true')
    expect(tabs[1]).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(tabs.at(-1)).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', tabs.at(-1)?.id)
  })
})
