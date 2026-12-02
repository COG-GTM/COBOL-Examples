import { Component, Suspense, type ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import ExamplePage from '../components/ExamplePage.tsx'
import { PAGES } from '../examples/pages.ts'
import { findExample } from '../examples/registry.ts'
import NotFound from './NotFound.tsx'

export default function ExampleRoute() {
  const { slug } = useParams()
  const example = findExample(slug)
  if (!example) return <NotFound />

  const Page = PAGES[example.slug]
  if (!Page) return <ExamplePage slug={example.slug} />

  return (
    <PageErrorBoundary key={example.slug} slug={example.slug}>
      <Suspense fallback={<p className="notice">Loading…</p>}>
        <Page />
      </Suspense>
    </PageErrorBoundary>
  )
}

// A page that fails to load or render keeps the rest of the app usable and still shows its source.
class PageErrorBoundary extends Component<{ slug: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <ExamplePage slug={this.props.slug}>
        <p className="notice" role="alert">
          This example could not be loaded. Its original COBOL source is shown below.{' '}
          <button type="button" onClick={() => window.location.reload()}>
            Reload page
          </button>
        </p>
      </ExamplePage>
    )
  }
}
